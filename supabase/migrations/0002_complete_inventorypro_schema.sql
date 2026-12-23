-- Complete InventoryPro schema. Applies after 0001_initial_multi_company_schema.sql.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Keep existing stock data and references intact while adopting the requested name.
do $$ begin
  if to_regclass('public.stock_levels') is not null and to_regclass('public.warehouse_stock') is null then
    alter table public.stock_levels rename to warehouse_stock;
  end if;
end $$;

alter table public.companies add column if not exists allow_negative_stock boolean not null default false;
alter table public.warehouse_stock alter column quantity type numeric(14,3) using quantity::numeric(14,3);
alter table public.stock_movements alter column quantity_delta type numeric(14,3) using quantity_delta::numeric(14,3);
alter table public.warehouse_stock drop constraint if exists stock_levels_quantity_check;
-- Negative balance validation is performed by apply_stock_movement while holding
-- the company and stock rows in the same transaction. PostgreSQL CHECK constraints
-- cannot safely read another table.

-- A tenant-composite foreign key prevents cross-company references even if an API
-- caller supplies valid IDs belonging to different companies.
create unique index if not exists companies_id_id_uq on public.companies(id, id);
create unique index if not exists products_company_id_id_uq on public.products(company_id, id);
create unique index if not exists warehouses_company_id_id_uq on public.warehouses(company_id, id);

create table public.roles (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
  key text not null check (key ~ '^[a-z][a-z0-9_]*$'), name text not null check (length(trim(name)) between 1 and 80),
  is_system boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(company_id,key), unique(company_id,id)
);
create table public.permissions (
  id uuid primary key default gen_random_uuid(), key text not null unique check (key ~ '^[a-z][a-z0-9_.]*$'),
  description text not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.company_members add column if not exists role_id uuid;
alter table public.company_members add constraint company_members_role_fk foreign key(company_id,role_id) references public.roles(company_id,id);
create table public.role_permissions (
  company_id uuid not null, role_id uuid not null, permission_id uuid not null references public.permissions(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(role_id,permission_id),
  foreign key(company_id,role_id) references public.roles(company_id,id) on delete cascade
);

create table public.product_categories (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 120), parent_id uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(company_id,name), unique(company_id,id), foreign key(company_id,parent_id) references public.product_categories(company_id,id)
);
create table public.brands (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 120), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(company_id,name), unique(company_id,id)
);
create table public.units (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 name text not null, abbreviation text not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(company_id,abbreviation), unique(company_id,id)
);
alter table public.products add column if not exists category_id uuid;
alter table public.products add column if not exists brand_id uuid;
alter table public.products add column if not exists unit_id uuid;
alter table public.products add constraint products_category_fk foreign key(company_id,category_id) references public.product_categories(company_id,id);
alter table public.products add constraint products_brand_fk foreign key(company_id,brand_id) references public.brands(company_id,id);
alter table public.products add constraint products_unit_fk foreign key(company_id,unit_id) references public.units(company_id,id);

alter table public.warehouse_stock add constraint warehouse_stock_product_tenant_fk foreign key(company_id,product_id) references public.products(company_id,id);
alter table public.warehouse_stock add constraint warehouse_stock_warehouse_tenant_fk foreign key(company_id,warehouse_id) references public.warehouses(company_id,id);
alter table public.stock_movements add constraint stock_movements_product_tenant_fk foreign key(company_id,product_id) references public.products(company_id,id);
alter table public.stock_movements add constraint stock_movements_warehouse_tenant_fk foreign key(company_id,warehouse_id) references public.warehouses(company_id,id);

create table public.suppliers (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 name text not null, email text, phone text, address text, tax_id text, is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(company_id,id)
);
create table public.customers (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 name text not null, email text, phone text, address text, tax_id text, is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(company_id,id)
);
create table public.purchase_orders (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 supplier_id uuid not null, order_number text not null, status text not null default 'draft' check(status in ('draft','submitted','partially_received','received','cancelled')),
 ordered_at timestamptz, expected_at timestamptz, notes text, created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(company_id,order_number), unique(company_id,id),
 foreign key(company_id,supplier_id) references public.suppliers(company_id,id)
);
create table public.purchase_order_items (
 id uuid primary key default gen_random_uuid(), company_id uuid not null, purchase_order_id uuid not null, product_id uuid not null,
 quantity_ordered numeric(14,3) not null check(quantity_ordered>0), quantity_received numeric(14,3) not null default 0 check(quantity_received>=0 and quantity_received<=quantity_ordered), unit_cost numeric(14,2) not null check(unit_cost>=0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 foreign key(company_id,purchase_order_id) references public.purchase_orders(company_id,id) on delete cascade,
 foreign key(company_id,product_id) references public.products(company_id,id)
);
create table public.sales_orders (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 customer_id uuid, order_number text not null, status text not null default 'draft' check(status in ('draft','confirmed','partially_fulfilled','fulfilled','cancelled')),
 ordered_at timestamptz, notes text, created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(company_id,order_number), unique(company_id,id),
 foreign key(company_id,customer_id) references public.customers(company_id,id)
);
create table public.sales_order_items (
 id uuid primary key default gen_random_uuid(), company_id uuid not null, sales_order_id uuid not null, product_id uuid not null,
 quantity_ordered numeric(14,3) not null check(quantity_ordered>0), quantity_fulfilled numeric(14,3) not null default 0 check(quantity_fulfilled>=0 and quantity_fulfilled<=quantity_ordered), unit_price numeric(14,2) not null check(unit_price>=0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 foreign key(company_id,sales_order_id) references public.sales_orders(company_id,id) on delete cascade,
 foreign key(company_id,product_id) references public.products(company_id,id)
);
create table public.stock_adjustments (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 product_id uuid not null, warehouse_id uuid not null, quantity_delta numeric(14,3) not null check(quantity_delta<>0), reason text not null,
 created_by uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 foreign key(company_id,product_id) references public.products(company_id,id), foreign key(company_id,warehouse_id) references public.warehouses(company_id,id)
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 user_id uuid references public.profiles(id) on delete cascade, kind text not null, title text not null, body text,
 read_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 actor_id uuid references public.profiles(id) on delete set null, action text not null, table_name text not null, record_id uuid,
 old_data jsonb, new_data jsonb, created_at timestamptz not null default now()
);
create table public.product_barcodes (
 id uuid primary key default gen_random_uuid(), company_id uuid not null, product_id uuid not null, barcode text not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(company_id,barcode),
 foreign key(company_id,product_id) references public.products(company_id,id) on delete cascade
);
create table public.inventory_forecasts (
 id uuid primary key default gen_random_uuid(), company_id uuid not null, product_id uuid not null, warehouse_id uuid,
 forecast_date date not null, predicted_quantity numeric(14,3) not null, confidence numeric(5,4) check(confidence between 0 and 1), model_version text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 foreign key(company_id,product_id) references public.products(company_id,id) on delete cascade,
 foreign key(company_id,warehouse_id) references public.warehouses(company_id,id) on delete cascade
);

-- Canonical permission catalog and company role defaults.
insert into public.permissions(key,description) values
 ('company.manage','Manage company settings'),('members.manage','Manage company members and roles'),
 ('catalog.manage','Manage products and catalog'),('warehouses.manage','Manage warehouses'),
 ('stock.read','View stock'),('stock.write','Record stock movements'),('orders.manage','Manage purchase and sales orders'),('reports.read','View reports')
on conflict(key) do nothing;
insert into public.roles(company_id,key,name,is_system)
select c.id,r.key,r.name,true from public.companies c cross join (values ('owner','Owner'),('admin','Administrator'),('manager','Manager'),('staff','Staff')) r(key,name)
on conflict(company_id,key) do nothing;
update public.company_members cm set role_id=r.id from public.roles r where r.company_id=cm.company_id and r.key=cm.role and cm.role_id is null;
insert into public.role_permissions(company_id,role_id,permission_id)
select r.company_id,r.id,p.id from public.roles r join public.permissions p on
 (r.key='owner') or (r.key='admin' and p.key<>'company.manage') or
 (r.key='manager' and p.key in ('catalog.manage','warehouses.manage','stock.read','stock.write','orders.manage','reports.read')) or
 (r.key='staff' and p.key in ('stock.read','stock.write')) on conflict do nothing;

create or replace function private.bootstrap_company_roles() returns trigger language plpgsql security definer set search_path=''
as $$ begin
 insert into public.roles(company_id,key,name,is_system) values
  (new.id,'owner','Owner',true),(new.id,'admin','Administrator',true),(new.id,'manager','Manager',true),(new.id,'staff','Staff',true)
 on conflict(company_id,key) do nothing;
 insert into public.role_permissions(company_id,role_id,permission_id)
 select r.company_id,r.id,p.id from public.roles r join public.permissions p on
  (r.key='owner') or (r.key='admin' and p.key<>'company.manage') or
  (r.key='manager' and p.key in ('catalog.manage','warehouses.manage','stock.read','stock.write','orders.manage','reports.read')) or
  (r.key='staff' and p.key in ('stock.read','stock.write')) where r.company_id=new.id on conflict do nothing;
 return new;
end; $$;
create trigger companies_bootstrap_roles after insert on public.companies for each row execute function private.bootstrap_company_roles();
create or replace function private.assign_member_role() returns trigger language plpgsql security definer set search_path=''
as $$ begin
 if new.role_id is null then select id into new.role_id from public.roles where company_id=new.company_id and key=new.role; end if;
 return new;
end; $$;
create trigger company_members_assign_role before insert or update of company_id,role on public.company_members for each row execute function private.assign_member_role();

create or replace function private.has_company_permission(p_company_id uuid,p_permission text)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.company_members cm join public.roles r on r.id=cm.role_id
 join public.role_permissions rp on rp.role_id=r.id join public.permissions p on p.id=rp.permission_id
 where cm.company_id=p_company_id and cm.user_id=(select auth.uid()) and cm.status='active' and p.key=p_permission); $$;

create or replace function public.apply_stock_movement(
 p_company_id uuid,p_product_id uuid,p_warehouse_id uuid,p_quantity_delta numeric,
 p_movement_type text,p_reference text default null,p_notes text default null
) returns public.stock_movements language plpgsql security definer set search_path=''
as $$
declare v_company public.companies; v_movement public.stock_movements; v_user uuid := (select auth.uid()); v_qty numeric(14,3);
begin
 if v_user is null or not private.is_company_member(p_company_id) then raise exception 'Active company membership required' using errcode='42501'; end if;
 if not private.has_company_permission(p_company_id,'stock.write') then raise exception 'Stock write permission required' using errcode='42501'; end if;
 if p_quantity_delta=0 or p_movement_type not in ('in','out','adjustment','transfer') then raise exception 'Invalid movement'; end if;
 if (p_movement_type='in' and p_quantity_delta<0) or (p_movement_type='out' and p_quantity_delta>0) then raise exception 'Movement sign does not match type'; end if;
 select * into v_company from public.companies where id=p_company_id for update;
 if not found or not exists(select 1 from public.products where id=p_product_id and company_id=p_company_id) or not exists(select 1 from public.warehouses where id=p_warehouse_id and company_id=p_company_id) then raise exception 'Company, product, or warehouse mismatch'; end if;
 insert into public.warehouse_stock(company_id,product_id,warehouse_id,quantity) values(p_company_id,p_product_id,p_warehouse_id,0)
 on conflict(product_id,warehouse_id) do nothing;
 update public.warehouse_stock set quantity=quantity+p_quantity_delta,updated_at=now()
 where company_id=p_company_id and product_id=p_product_id and warehouse_id=p_warehouse_id
 returning quantity into v_qty;
 if v_qty<0 and not v_company.allow_negative_stock then raise exception 'Insufficient stock' using errcode='23514'; end if;
 insert into public.stock_movements(company_id,product_id,warehouse_id,movement_type,quantity_delta,reference,notes,performed_by)
 values(p_company_id,p_product_id,p_warehouse_id,p_movement_type,p_quantity_delta,p_reference,p_notes,v_user) returning * into v_movement;
 return v_movement;
end; $$;
revoke all on function public.apply_stock_movement(uuid,uuid,uuid,numeric,text,text,text) from public,anon;
grant execute on function public.apply_stock_movement(uuid,uuid,uuid,numeric,text,text,text) to authenticated;

create or replace function private.log_audit_change() returns trigger language plpgsql security definer set search_path=''
as $$ declare v_company uuid; begin
 v_company := coalesce((to_jsonb(new)->>'company_id')::uuid,(to_jsonb(old)->>'company_id')::uuid);
 insert into public.audit_logs(company_id,actor_id,action,table_name,record_id,old_data,new_data)
 values(v_company,(select auth.uid()),tg_op,tg_table_name,coalesce((to_jsonb(new)->>'id')::uuid,(to_jsonb(old)->>'id')::uuid),case when tg_op<>'INSERT' then to_jsonb(old) end,case when tg_op<>'DELETE' then to_jsonb(new) end);
 if tg_op='DELETE' then return old; end if; return new; end; $$;
create trigger audit_products after insert or update or delete on public.products for each row execute function private.log_audit_change();
create trigger audit_warehouse_stock after insert or update or delete on public.warehouse_stock for each row execute function private.log_audit_change();

-- Updated timestamps and tenant isolation policies for every company-owned table.
do $$ declare t text; begin
 foreach t in array array['roles','role_permissions','product_categories','brands','units','suppliers','customers','purchase_orders','purchase_order_items','sales_orders','sales_order_items','stock_adjustments','notifications','audit_logs','product_barcodes','inventory_forecasts'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('create policy tenant_select on public.%I for select to authenticated using (private.is_company_member(company_id))',t);
  if t not in ('audit_logs') then
   execute format('create policy tenant_insert on public.%I for insert to authenticated with check (private.has_company_role(company_id,array[''owner'',''admin'',''manager'']))',t);
   execute format('create policy tenant_update on public.%I for update to authenticated using (private.has_company_role(company_id,array[''owner'',''admin'',''manager''])) with check (private.has_company_role(company_id,array[''owner'',''admin'',''manager'']))',t);
   execute format('create policy tenant_delete on public.%I for delete to authenticated using (private.has_company_role(company_id,array[''owner'',''admin'']))',t);
  end if;
 end loop;
end $$;
alter table public.role_permissions enable row level security;
create policy role_permissions_select on public.role_permissions for select to authenticated using(private.is_company_member(company_id));
create policy role_permissions_manage on public.role_permissions for all to authenticated using(private.has_company_role(company_id,array['owner','admin'])) with check(private.has_company_role(company_id,array['owner','admin']));

-- Inventory, movements and notifications get explicit access rules.
drop policy if exists stock_levels_select_member on public.warehouse_stock;
drop policy if exists stock_levels_insert_member on public.warehouse_stock;
drop policy if exists stock_levels_update_member on public.warehouse_stock;
create policy warehouse_stock_select on public.warehouse_stock for select to authenticated using(private.is_company_member(company_id));
create policy warehouse_stock_deny_write on public.warehouse_stock for all to authenticated using(false) with check(false);
drop policy if exists stock_movements_insert_member on public.stock_movements;
create policy stock_movements_no_direct_write on public.stock_movements for all to authenticated using(false) with check(false);
create policy notifications_owner_read on public.notifications for select to authenticated using(private.is_company_member(company_id) and (user_id is null or user_id=(select auth.uid())));
create policy notifications_owner_update on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

-- Index tenant filters and common foreign-key lookups.
create index on public.products(company_id,name); create index on public.warehouse_stock(company_id,warehouse_id,product_id);
create index on public.stock_movements(company_id,product_id,created_at desc); create index on public.purchase_orders(company_id,status,created_at desc);
create index on public.sales_orders(company_id,status,created_at desc); create index on public.notifications(company_id,user_id,created_at desc);
create index on public.audit_logs(company_id,created_at desc); create index on public.inventory_forecasts(company_id,forecast_date);

-- Add timestamp maintenance to new mutable tables.
do $$ declare t text; begin foreach t in array array['roles','permissions','product_categories','brands','units','suppliers','customers','purchase_orders','purchase_order_items','sales_orders','sales_order_items','stock_adjustments','notifications','product_barcodes','inventory_forecasts'] loop
 execute format('create trigger %I before update on public.%I for each row execute function private.set_updated_at()', 'trg_'||t||'_updated_at',t);
end loop; end $$;
