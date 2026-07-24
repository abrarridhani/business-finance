begin;

create table if not exists public.telegram_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  telegram_user_id bigint not null unique,
  telegram_chat_id bigint not null unique,
  telegram_username text,
  active_business_id uuid references public.businesses(id) on delete set null,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.telegram_link_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.telegram_sessions (
  id uuid primary key default gen_random_uuid(),
  telegram_chat_id bigint not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete cascade,
  command text not null,
  step text not null,
  payload jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.telegram_processed_updates (
  update_id bigint primary key,
  processed_at timestamptz not null default now()
);

create index if not exists telegram_connections_user_id_idx
  on public.telegram_connections(user_id);

create unique index if not exists telegram_connections_one_per_user_idx
  on public.telegram_connections(user_id);

create index if not exists telegram_link_tokens_user_id_idx
  on public.telegram_link_tokens(user_id);

alter table public.telegram_connections enable row level security;
alter table public.telegram_link_tokens enable row level security;
alter table public.telegram_sessions enable row level security;
alter table public.telegram_processed_updates enable row level security;

drop policy if exists "telegram_connections_select_own"
  on public.telegram_connections;
create policy "telegram_connections_select_own"
on public.telegram_connections
for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "telegram_connections_delete_own"
  on public.telegram_connections;
create policy "telegram_connections_delete_own"
on public.telegram_connections
for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "telegram_link_tokens_select_own"
  on public.telegram_link_tokens;
create policy "telegram_link_tokens_select_own"
on public.telegram_link_tokens
for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "telegram_link_tokens_insert_own"
  on public.telegram_link_tokens;
create policy "telegram_link_tokens_insert_own"
on public.telegram_link_tokens
for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "telegram_link_tokens_delete_own"
  on public.telegram_link_tokens;
create policy "telegram_link_tokens_delete_own"
on public.telegram_link_tokens
for delete
to authenticated
using (user_id = (select auth.uid()));

commit;
