-- InventoryPro Multi-Company SaaS Initial Schema
-- Target: Supabase PostgreSQL 15+

-- Extensions
create extension if not exists "pgcrypto";

-- Private schema for internal security helpers (not exposed via PostgREST)
create schema if not exists private;
revoke all on schema private from public;

-- ============================================================================
-- TABLES
-- ============================================================================

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  currency text not null default 'USD' check (char_length(currency) = 3),
  timezone text not null default 'UTC',
  plan_tier text not null default 'free' check (plan_tier in ('free', 'starter', 'growth', 'enterprise')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  default_company_id uuid references public.companies(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.company_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'staff' check (role in ('owner', 'admin', 'manager', 'staff')),
  status text not null default 'active' check (status in ('active', 'invited', 'suspended')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (company_id, user_id)
);

create table if not exists public.warehouses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  code text not null check (char_length(trim(code)) between 1 and 32),
  address text,
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (company_id, code)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sku text not null check (char_length(trim(sku)) between 1 and 64),
  name text not null check (char_length(trim(name)) between 1 and 160),
  description text,
  category text,
  unit text not null default 'pcs',
  cost_price numeric(12, 2) not null default 0 check (cost_price >= 0),
  selling_price numeric(12, 2) not null default 0 check (selling_price >= 0),
  reorder_point integer not null default 10 check (reorder_point >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (company_id, sku)
);

create table if not exists public.stock_levels (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  warehouse_id uuid not null references public.warehouses(id) on delete cascade,
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (product_id, warehouse_id)
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  warehouse_id uuid not null references public.warehouses(id) on delete cascade,
  movement_type text not null check (movement_type in ('in', 'out', 'adjustment', 'transfer')),
  quantity_delta integer not null check (quantity_delta <> 0),
  reference text,
  notes text,
  performed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- INDEXES
-- ============================================================================

create index if not exists idx_company_members_user_id on public.company_members (user_id);
create index if not exists idx_company_members_company_id on public.company_members (company_id);
create index if not exists idx_warehouses_company_id on public.warehouses (company_id);
create index if not exists idx_products_company_id on public.products (company_id);
create index if not exists idx_stock_levels_company_id on public.stock_levels (company_id);
create index if not exists idx_stock_levels_product_id on public.stock_levels (product_id);
create index if not exists idx_stock_movements_company_created on public.stock_movements (company_id, created_at desc);

-- ============================================================================
-- TRIGGERS & HELPER FUNCTIONS
-- ============================================================================

create or replace function private.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create trigger trg_companies_updated_at
  before update on public.companies
  for each row execute function private.set_updated_at();

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger trg_company_members_updated_at
  before update on public.company_members
  for each row execute function private.set_updated_at();

create trigger trg_warehouses_updated_at
  before update on public.warehouses
  for each row execute function private.set_updated_at();

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function private.set_updated_at();

create trigger trg_stock_levels_updated_at
  before update on public.stock_levels
  for each row execute function private.set_updated_at();

-- Auto-create profile when a new auth user signs up
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Membership check helpers for RLS
create or replace function private.is_company_member(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.company_members cm
    where cm.company_id = p_company_id
      and cm.user_id = (select auth.uid())
      and cm.status = 'active'
  );
$$;

create or replace function private.has_company_role(p_company_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.company_members cm
    where cm.company_id = p_company_id
      and cm.user_id = (select auth.uid())
      and cm.status = 'active'
      and cm.role = any(p_roles)
  );
$$;

-- Atomic company creation RPC for authenticated users
create or replace function public.create_company_with_owner(
  p_name text,
  p_slug text,
  p_currency text default 'USD',
  p_timezone text default 'UTC'
)
returns public.companies
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_company public.companies;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.companies (name, slug, currency, timezone)
  values (trim(p_name), lower(trim(p_slug)), upper(trim(p_currency)), trim(p_timezone))
  returning * into v_company;

  insert into public.company_members (company_id, user_id, role, status)
  values (v_company.id, v_user_id, 'owner', 'active');

  insert into public.warehouses (company_id, name, code, is_default)
  values (v_company.id, 'Main Warehouse', 'MAIN', true);

  update public.profiles
  set default_company_id = coalesce(default_company_id, v_company.id)
  where id = v_user_id;

  return v_company;
end;
$$;

revoke all on function public.create_company_with_owner(text, text, text, text) from public;
grant execute on function public.create_company_with_owner(text, text, text, text) to authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.company_members enable row level security;
alter table public.warehouses enable row level security;
alter table public.products enable row level security;
alter table public.stock_levels enable row level security;
alter table public.stock_movements enable row level security;

-- Profiles: users can view and update their own profile
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Companies: members can view; owners/admins can update
create policy "companies_select_member"
  on public.companies for select
  to authenticated
  using (private.is_company_member(id));

create policy "companies_update_admin"
  on public.companies for update
  to authenticated
  using (private.has_company_role(id, array['owner', 'admin']))
  with check (private.has_company_role(id, array['owner', 'admin']));

-- Company members: members can read roster; owners/admins manage members
create policy "company_members_select_member"
  on public.company_members for select
  to authenticated
  using (private.is_company_member(company_id));

create policy "company_members_insert_admin"
  on public.company_members for insert
  to authenticated
  with check (private.has_company_role(company_id, array['owner', 'admin']));

create policy "company_members_update_admin"
  on public.company_members for update
  to authenticated
  using (private.has_company_role(company_id, array['owner', 'admin']))
  with check (private.has_company_role(company_id, array['owner', 'admin']));

create policy "company_members_delete_admin"
  on public.company_members for delete
  to authenticated
  using (private.has_company_role(company_id, array['owner', 'admin']));

-- Warehouses
create policy "warehouses_select_member"
  on public.warehouses for select
  to authenticated
  using (private.is_company_member(company_id));

create policy "warehouses_insert_manager"
  on public.warehouses for insert
  to authenticated
  with check (private.has_company_role(company_id, array['owner', 'admin', 'manager']));

create policy "warehouses_update_manager"
  on public.warehouses for update
  to authenticated
  using (private.has_company_role(company_id, array['owner', 'admin', 'manager']))
  with check (private.has_company_role(company_id, array['owner', 'admin', 'manager']));

create policy "warehouses_delete_admin"
  on public.warehouses for delete
  to authenticated
  using (private.has_company_role(company_id, array['owner', 'admin']));

-- Products
create policy "products_select_member"
  on public.products for select
  to authenticated
  using (private.is_company_member(company_id));

create policy "products_insert_manager"
  on public.products for insert
  to authenticated
  with check (private.has_company_role(company_id, array['owner', 'admin', 'manager']));

create policy "products_update_manager"
  on public.products for update
  to authenticated
  using (private.has_company_role(company_id, array['owner', 'admin', 'manager']))
  with check (private.has_company_role(company_id, array['owner', 'admin', 'manager']));

create policy "products_delete_admin"
  on public.products for delete
  to authenticated
  using (private.has_company_role(company_id, array['owner', 'admin']));

-- Stock Levels
create policy "stock_levels_select_member"
  on public.stock_levels for select
  to authenticated
  using (private.is_company_member(company_id));

create policy "stock_levels_insert_member"
  on public.stock_levels for insert
  to authenticated
  with check (private.is_company_member(company_id));

create policy "stock_levels_update_member"
  on public.stock_levels for update
  to authenticated
  using (private.is_company_member(company_id))
  with check (private.is_company_member(company_id));

-- Stock Movements (append-only audit log)
create policy "stock_movements_select_member"
  on public.stock_movements for select
  to authenticated
  using (private.is_company_member(company_id));

create policy "stock_movements_insert_member"
  on public.stock_movements for insert
  to authenticated
  with check (private.is_company_member(company_id));
