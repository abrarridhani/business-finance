begin;

create extension if not exists pgcrypto;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  business_type text,
  opening_balance numeric not null default 0 check (opening_balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists businesses_user_id_idx
  on public.businesses(user_id);

alter table public.businesses
  add column if not exists business_type text;

alter table public.sales
  add column if not exists business_id uuid;

alter table public.expenses
  add column if not exists business_id uuid;

alter table public.balance_adjustments
  add column if not exists business_id uuid;

/*
 * Buat bisnis pertama dari pengaturan lama.
 * NOT EXISTS membuat migrasi aman ketika dijalankan ulang.
 */
insert into public.businesses (
  user_id,
  name,
  opening_balance
)
select
  settings.user_id,
  coalesce(
    nullif(trim(settings.business_name), ''),
    'Bisnis Utama'
  ),
  coalesce(settings.opening_balance, 0)
from public.business_settings as settings
where settings.user_id is not null
  and not exists (
    select 1
    from public.businesses as existing
    where existing.user_id = settings.user_id
  );

/*
 * Pengguna yang mempunyai transaksi tetapi belum mempunyai
 * business_settings tetap memperoleh bisnis default.
 */
with legacy_users as (
  select user_id from public.sales where user_id is not null
  union
  select user_id from public.expenses where user_id is not null
  union
  select user_id
  from public.balance_adjustments
  where user_id is not null
)
insert into public.businesses (user_id, name, opening_balance)
select legacy_users.user_id, 'Bisnis Utama', 0
from legacy_users
where not exists (
  select 1
  from public.businesses as existing
  where existing.user_id = legacy_users.user_id
);

/*
 * Semua data lama masuk ke bisnis pertama milik pengguna.
 * user_id dipertahankan selama masa transisi dan rollback.
 */
update public.sales as transaction
set business_id = (
  select business.id
  from public.businesses as business
  where business.user_id = transaction.user_id
  order by business.created_at, business.id
  limit 1
)
where transaction.business_id is null;

update public.expenses as transaction
set business_id = (
  select business.id
  from public.businesses as business
  where business.user_id = transaction.user_id
  order by business.created_at, business.id
  limit 1
)
where transaction.business_id is null;

update public.balance_adjustments as transaction
set business_id = (
  select business.id
  from public.businesses as business
  where business.user_id = transaction.user_id
  order by business.created_at, business.id
  limit 1
)
where transaction.business_id is null;

/*
 * Hentikan migrasi dan rollback seluruh transaksi apabila ada
 * data lama yang belum berhasil dipetakan.
 */
do $$
begin
  if exists (
    select 1 from public.sales where business_id is null
  ) then
    raise exception 'Migrasi dibatalkan: sales masih memiliki business_id NULL';
  end if;

  if exists (
    select 1 from public.expenses where business_id is null
  ) then
    raise exception 'Migrasi dibatalkan: expenses masih memiliki business_id NULL';
  end if;

  if exists (
    select 1
    from public.balance_adjustments
    where business_id is null
  ) then
    raise exception 'Migrasi dibatalkan: balance_adjustments masih memiliki business_id NULL';
  end if;
end
$$;

alter table public.sales
  alter column business_id set not null;

alter table public.expenses
  alter column business_id set not null;

alter table public.balance_adjustments
  alter column business_id set not null;

alter table public.sales
  drop constraint if exists sales_business_id_fkey;
alter table public.sales
  add constraint sales_business_id_fkey
  foreign key (business_id)
  references public.businesses(id)
  on delete restrict;

alter table public.expenses
  drop constraint if exists expenses_business_id_fkey;
alter table public.expenses
  add constraint expenses_business_id_fkey
  foreign key (business_id)
  references public.businesses(id)
  on delete restrict;

alter table public.balance_adjustments
  drop constraint if exists balance_adjustments_business_id_fkey;
alter table public.balance_adjustments
  add constraint balance_adjustments_business_id_fkey
  foreign key (business_id)
  references public.businesses(id)
  on delete restrict;

create index if not exists sales_business_id_sale_date_idx
  on public.sales(business_id, sale_date);

create index if not exists expenses_business_id_expense_date_idx
  on public.expenses(business_id, expense_date);

create index if not exists balance_adjustments_business_id_date_idx
  on public.balance_adjustments(business_id, adjustment_date);

alter table public.businesses enable row level security;
alter table public.sales enable row level security;
alter table public.expenses enable row level security;
alter table public.balance_adjustments enable row level security;

/*
 * Policy lama berbasis user_id bersifat permissive (OR). Semua
 * policy pada tabel transaksi harus diganti agar business_id
 * benar-benar menjadi batas isolasi.
 */
do $$
declare
  target_table text;
  policy_record record;
begin
  foreach target_table in array array[
    'businesses',
    'sales',
    'expenses',
    'balance_adjustments'
  ]
  loop
    for policy_record in
      select policyname
      from pg_policies
      where schemaname = 'public'
        and tablename = target_table
    loop
      execute format(
        'drop policy if exists %I on public.%I',
        policy_record.policyname,
        target_table
      );
    end loop;
  end loop;
end
$$;

create policy "businesses_select_own"
on public.businesses
for select
to authenticated
using (user_id = (select auth.uid()));

create policy "businesses_insert_own"
on public.businesses
for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "businesses_update_own"
on public.businesses
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "businesses_delete_own"
on public.businesses
for delete
to authenticated
using (user_id = (select auth.uid()));

create policy "sales_own_business"
on public.sales
for all
to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.businesses
    where businesses.id = sales.business_id
      and businesses.user_id = (select auth.uid())
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.businesses
    where businesses.id = sales.business_id
      and businesses.user_id = (select auth.uid())
  )
);

create policy "expenses_own_business"
on public.expenses
for all
to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.businesses
    where businesses.id = expenses.business_id
      and businesses.user_id = (select auth.uid())
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.businesses
    where businesses.id = expenses.business_id
      and businesses.user_id = (select auth.uid())
  )
);

create policy "balance_adjustments_own_business"
on public.balance_adjustments
for all
to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.businesses
    where businesses.id = balance_adjustments.business_id
      and businesses.user_id = (select auth.uid())
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.businesses
    where businesses.id = balance_adjustments.business_id
      and businesses.user_id = (select auth.uid())
  )
);

commit;

/*
 * Pemeriksaan pascamigrasi (jalankan terpisah setelah COMMIT):
 *
 * select count(*) from public.businesses;
 * select count(*) from public.sales where business_id is null;
 * select count(*) from public.expenses where business_id is null;
 * select count(*) from public.balance_adjustments where business_id is null;
 */
