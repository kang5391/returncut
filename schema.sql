-- ReturnCut Next.js + Supabase schema
create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  created_at timestamptz default now()
);

create table if not exists salons (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);

create table if not exists designers (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  name text not null,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  primary_designer_id uuid references designers(id) on delete set null,
  name text not null,
  phone text,
  memo text,
  created_at timestamptz default now()
);

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  name text not null,
  default_cycle_days integer not null default 30,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists visits (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  designer_id uuid references designers(id) on delete set null,
  service_id uuid references services(id) on delete set null,
  visit_date date not null,
  amount integer not null default 0,
  rebooked boolean not null default false,
  notes text,
  created_at timestamptz default now()
);

create table if not exists message_logs (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  designer_id uuid references designers(id) on delete set null,
  channel text not null default 'manual',
  status text not null default 'generated',
  message_text text not null,
  created_at timestamptz default now()
);

create table if not exists risk_scores (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  score integer not null,
  level text not null check (level in ('high','mid','low')),
  days_since_last_visit integer not null,
  expected_cycle_days integer not null,
  calculated_at timestamptz default now()
);

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references salons(id) on delete cascade,
  plan_name text not null,
  status text not null default 'trial',
  current_period_end date,
  created_at timestamptz default now()
);

create or replace function is_salon_owner(target_salon_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from salons s
    where s.id = target_salon_id
      and s.owner_user_id = auth.uid()
  );
$$;

alter table profiles enable row level security;
alter table salons enable row level security;
alter table designers enable row level security;
alter table customers enable row level security;
alter table services enable row level security;
alter table visits enable row level security;
alter table message_logs enable row level security;
alter table risk_scores enable row level security;
alter table subscriptions enable row level security;

drop policy if exists profiles_select_own on profiles;
drop policy if exists profiles_insert_own on profiles;
drop policy if exists profiles_update_own on profiles;
drop policy if exists salons_select_own on salons;
drop policy if exists salons_insert_own on salons;
drop policy if exists salons_update_own on salons;
drop policy if exists designers_all_owner on designers;
drop policy if exists customers_all_owner on customers;
drop policy if exists services_all_owner on services;
drop policy if exists visits_all_owner on visits;
drop policy if exists message_logs_all_owner on message_logs;
drop policy if exists risk_scores_all_owner on risk_scores;
drop policy if exists subscriptions_all_owner on subscriptions;

create policy profiles_select_own on profiles for select using (auth.uid() = id);
create policy profiles_insert_own on profiles for insert with check (auth.uid() = id);
create policy profiles_update_own on profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy salons_select_own on salons for select using (owner_user_id = auth.uid());
create policy salons_insert_own on salons for insert with check (owner_user_id = auth.uid());
create policy salons_update_own on salons for update using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());
create policy designers_all_owner on designers for all using (is_salon_owner(salon_id)) with check (is_salon_owner(salon_id));
create policy customers_all_owner on customers for all using (is_salon_owner(salon_id)) with check (is_salon_owner(salon_id));
create policy services_all_owner on services for all using (is_salon_owner(salon_id)) with check (is_salon_owner(salon_id));
create policy visits_all_owner on visits for all using (is_salon_owner(salon_id)) with check (is_salon_owner(salon_id));
create policy message_logs_all_owner on message_logs for all using (is_salon_owner(salon_id)) with check (is_salon_owner(salon_id));
create policy risk_scores_all_owner on risk_scores for all using (is_salon_owner(salon_id)) with check (is_salon_owner(salon_id));
create policy subscriptions_all_owner on subscriptions for all using (is_salon_owner(salon_id)) with check (is_salon_owner(salon_id));

create index if not exists idx_designers_salon_id on designers(salon_id);
create index if not exists idx_customers_salon_id on customers(salon_id);
create index if not exists idx_services_salon_id on services(salon_id);
create index if not exists idx_visits_salon_id on visits(salon_id);
create index if not exists idx_visits_customer_id on visits(customer_id);
create index if not exists idx_message_logs_salon_id on message_logs(salon_id);
