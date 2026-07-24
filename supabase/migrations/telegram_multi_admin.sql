begin;

drop index if exists public.telegram_connections_one_per_user_idx;

create table if not exists public.telegram_connection_businesses (
  connection_id uuid not null
    references public.telegram_connections(id) on delete cascade,
  business_id uuid not null
    references public.businesses(id) on delete cascade,
  can_view_summary boolean not null default true,
  can_create_sales boolean not null default false,
  can_create_expenses boolean not null default false,
  can_manage_balance boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (connection_id, business_id)
);

create index if not exists telegram_connection_businesses_business_idx
  on public.telegram_connection_businesses(business_id);

-- Koneksi yang telah ada tetap dapat digunakan setelah migrasi.
insert into public.telegram_connection_businesses (
  connection_id,
  business_id,
  can_view_summary,
  can_create_sales,
  can_create_expenses,
  can_manage_balance
)
select
  connection.id,
  business.id,
  true,
  true,
  true,
  true
from public.telegram_connections as connection
join public.businesses as business
  on business.user_id = connection.user_id
on conflict (connection_id, business_id) do nothing;

alter table public.telegram_connection_businesses
  enable row level security;

drop policy if exists "telegram_connection_businesses_select_own"
  on public.telegram_connection_businesses;
create policy "telegram_connection_businesses_select_own"
on public.telegram_connection_businesses
for select
to authenticated
using (
  exists (
    select 1
    from public.telegram_connections as connection
    where connection.id =
      telegram_connection_businesses.connection_id
      and connection.user_id = (select auth.uid())
  )
);

drop policy if exists "telegram_connection_businesses_insert_own"
  on public.telegram_connection_businesses;
create policy "telegram_connection_businesses_insert_own"
on public.telegram_connection_businesses
for insert
to authenticated
with check (
  exists (
    select 1
    from public.telegram_connections as connection
    join public.businesses as business
      on business.id =
        telegram_connection_businesses.business_id
    where connection.id =
      telegram_connection_businesses.connection_id
      and connection.user_id = (select auth.uid())
      and business.user_id = (select auth.uid())
  )
);

drop policy if exists "telegram_connection_businesses_update_own"
  on public.telegram_connection_businesses;
create policy "telegram_connection_businesses_update_own"
on public.telegram_connection_businesses
for update
to authenticated
using (
  exists (
    select 1
    from public.telegram_connections as connection
    where connection.id =
      telegram_connection_businesses.connection_id
      and connection.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.telegram_connections as connection
    join public.businesses as business
      on business.id =
        telegram_connection_businesses.business_id
    where connection.id =
      telegram_connection_businesses.connection_id
      and connection.user_id = (select auth.uid())
      and business.user_id = (select auth.uid())
  )
);

drop policy if exists "telegram_connection_businesses_delete_own"
  on public.telegram_connection_businesses;
create policy "telegram_connection_businesses_delete_own"
on public.telegram_connection_businesses
for delete
to authenticated
using (
  exists (
    select 1
    from public.telegram_connections as connection
    where connection.id =
      telegram_connection_businesses.connection_id
      and connection.user_id = (select auth.uid())
  )
);

commit;
