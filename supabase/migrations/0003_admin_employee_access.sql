-- Lock application roles to ADMIN and EMPLOYEE and scope employees to assigned warehouses.
alter table public.company_members drop constraint if exists company_members_role_check;
alter table public.company_members drop constraint if exists company_members_role_check1;
update public.company_members set role=case when role in ('owner','admin') then 'admin' else 'employee' end;
alter table public.company_members add constraint company_members_role_check check(role in ('admin','employee'));

insert into public.roles(company_id,key,name,is_system)
select c.id,r.key,r.name,true from public.companies c cross join (values ('admin','Admin'),('employee','Employee')) r(key,name)
on conflict(company_id,key) do update set name=excluded.name,is_system=true;
update public.company_members cm set role_id=r.id from public.roles r where r.company_id=cm.company_id and r.key=cm.role;
insert into public.role_permissions(company_id,role_id,permission_id)
select r.company_id,r.id,p.id from public.roles r join public.permissions p on
 (r.key='admin') or (r.key='employee' and p.key in ('stock.read','stock.write'))
on conflict do nothing;
delete from public.role_permissions rp using public.roles r where r.id=rp.role_id and r.key in ('owner','manager','staff');
delete from public.roles where key not in ('admin','employee');
alter table public.roles add constraint roles_two_application_roles_check check(key in ('admin','employee'));

create or replace function private.bootstrap_company_roles() returns trigger language plpgsql security definer set search_path=''
as $$ begin
 insert into public.roles(company_id,key,name,is_system) values (new.id,'admin','Admin',true),(new.id,'employee','Employee',true);
 insert into public.role_permissions(company_id,role_id,permission_id)
 select r.company_id,r.id,p.id from public.roles r join public.permissions p on
  (r.key='admin') or (r.key='employee' and p.key in ('stock.read','stock.write')) where r.company_id=new.id on conflict do nothing;
 return new;
end; $$;

create or replace function private.assign_member_role() returns trigger language plpgsql security definer set search_path=''
as $$ begin
 select id into new.role_id from public.roles where company_id=new.company_id and key=new.role;
 if new.role_id is null then raise exception 'Unsupported company role' using errcode='23514'; end if;
 return new;
end; $$;
drop trigger if exists company_members_assign_role on public.company_members;
create trigger company_members_assign_role before insert or update of company_id,role,role_id on public.company_members for each row execute function private.assign_member_role();

create table public.employee_warehouse_assignments (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade, warehouse_id uuid not null,
 assigned_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(company_id,user_id,warehouse_id),
 foreign key(company_id,user_id) references public.company_members(company_id,user_id) on delete cascade,
 foreign key(company_id,warehouse_id) references public.warehouses(company_id,id) on delete cascade
);
alter table public.employee_warehouse_assignments enable row level security;
create policy employee_assignment_select on public.employee_warehouse_assignments for select to authenticated
 using(private.is_company_member(company_id) and (user_id=(select auth.uid()) or private.has_company_role(company_id,array['admin'])));
create policy employee_assignment_manage on public.employee_warehouse_assignments for all to authenticated
 using(private.has_company_role(company_id,array['admin'])) with check(private.has_company_role(company_id,array['admin']));

create or replace function private.can_access_warehouse(p_company_id uuid,p_warehouse_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select private.has_company_role(p_company_id,array['admin']) or exists(
 select 1 from public.employee_warehouse_assignments a where a.company_id=p_company_id
 and a.warehouse_id=p_warehouse_id and a.user_id=(select auth.uid())) $$;

-- Remove older broad policies and reapply explicit company/admin rules.
do $$ declare t text; p record; begin
 foreach t in array array['companies','company_members','warehouses','products','warehouse_stock','stock_movements','roles','role_permissions','product_categories','brands','units','suppliers','customers','purchase_orders','purchase_order_items','sales_orders','sales_order_items','stock_adjustments','notifications','audit_logs','product_barcodes','inventory_forecasts'] loop
  for p in select policyname from pg_policies where schemaname='public' and tablename=t loop
   execute format('drop policy %I on public.%I',p.policyname,t);
  end loop;
 end loop;
end $$;

create policy companies_read_member on public.companies for select to authenticated using(private.is_company_member(id));
create policy companies_admin_update on public.companies for update to authenticated using(private.has_company_role(id,array['admin'])) with check(private.has_company_role(id,array['admin']));
create policy company_members_read_member on public.company_members for select to authenticated using(user_id=(select auth.uid()) or private.has_company_role(company_id,array['admin']));
create policy company_members_admin_insert on public.company_members for insert to authenticated with check(private.has_company_role(company_id,array['admin']) and role='employee');
create policy company_members_admin_update on public.company_members for update to authenticated using(private.has_company_role(company_id,array['admin']) and role='employee') with check(private.has_company_role(company_id,array['admin']) and role='employee');
create policy company_members_admin_delete on public.company_members for delete to authenticated using(private.has_company_role(company_id,array['admin']) and role='employee');
create policy profiles_select_company_member on public.profiles for select to authenticated
 using(id=(select auth.uid()) or exists(select 1 from public.company_members cm where cm.user_id=profiles.id and private.has_company_role(cm.company_id,array['admin'])));
create policy profiles_update_self on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));

do $$ declare t text; begin
 foreach t in array array['warehouses','products','roles','role_permissions','product_categories','brands','units','suppliers','customers','purchase_orders','purchase_order_items','sales_orders','sales_order_items','stock_adjustments','product_barcodes','inventory_forecasts'] loop
  execute format('create policy tenant_read_member on public.%I for select to authenticated using(private.is_company_member(company_id))',t);
  execute format('create policy tenant_admin_insert on public.%I for insert to authenticated with check(private.has_company_role(company_id,array[''admin'']))',t);
  execute format('create policy tenant_admin_update on public.%I for update to authenticated using(private.has_company_role(company_id,array[''admin''])) with check(private.has_company_role(company_id,array[''admin'']))',t);
  execute format('create policy tenant_admin_delete on public.%I for delete to authenticated using(private.has_company_role(company_id,array[''admin'']))',t);
 end loop;
end $$;
drop policy tenant_admin_insert on public.roles;
drop policy tenant_admin_update on public.roles;
drop policy tenant_admin_delete on public.roles;
drop policy tenant_admin_insert on public.role_permissions;
drop policy tenant_admin_update on public.role_permissions;
drop policy tenant_admin_delete on public.role_permissions;
create policy warehouse_stock_read_assigned on public.warehouse_stock for select to authenticated using(private.can_access_warehouse(company_id,warehouse_id));
create policy stock_movements_read_assigned on public.stock_movements for select to authenticated using(private.can_access_warehouse(company_id,warehouse_id));
create policy notifications_read_own on public.notifications for select to authenticated using(private.is_company_member(company_id) and (user_id is null or user_id=(select auth.uid())));
create policy notifications_update_own on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy audit_logs_admin_read on public.audit_logs for select to authenticated using(private.has_company_role(company_id,array['admin']));

drop policy tenant_read_member on public.warehouses;
create policy warehouses_read_assigned on public.warehouses for select to authenticated using(private.can_access_warehouse(company_id,id));
do $$ declare t text; begin
 foreach t in array array['suppliers','customers','purchase_orders','purchase_order_items','sales_orders','sales_order_items','inventory_forecasts'] loop
  execute format('drop policy tenant_read_member on public.%I',t);
  execute format('create policy tenant_read_admin on public.%I for select to authenticated using(private.has_company_role(company_id,array[''admin'']))',t);
 end loop;
end $$;
drop policy tenant_read_member on public.stock_adjustments;
create policy stock_adjustments_read_assigned on public.stock_adjustments for select to authenticated using(private.can_access_warehouse(company_id,warehouse_id));

create or replace function public.create_company_with_owner(p_name text,p_slug text,p_currency text default 'USD',p_timezone text default 'UTC')
returns public.companies language plpgsql security definer set search_path=''
as $$ declare v_user_id uuid := (select auth.uid()); v_company public.companies; begin
 if v_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if exists(select 1 from public.company_members where user_id=v_user_id and role='employee') then raise exception 'Employees cannot register companies'; end if;
 if not exists(select 1 from public.profiles where id=v_user_id) then raise exception 'Verified profile required'; end if;
 insert into public.companies(name,slug,currency,timezone) values(trim(p_name),lower(trim(p_slug)),upper(trim(p_currency)),trim(p_timezone)) returning * into v_company;
 insert into public.company_members(company_id,user_id,role,status) values(v_company.id,v_user_id,'admin','active');
 insert into public.warehouses(company_id,name,code,is_default) values(v_company.id,'Main Warehouse','MAIN',true);
 update public.profiles set default_company_id=coalesce(default_company_id,v_company.id) where id=v_user_id;
 return v_company;
end; $$;
revoke all on function public.create_company_with_owner(text,text,text,text) from public,anon;
grant execute on function public.create_company_with_owner(text,text,text,text) to authenticated;

create or replace function public.update_own_profile(p_full_name text,p_avatar_url text default null)
returns public.profiles language plpgsql security definer set search_path=''
as $$ declare v_user uuid := (select auth.uid()); v_profile public.profiles; begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 update public.profiles set full_name=nullif(trim(p_full_name),''),avatar_url=p_avatar_url where id=v_user returning * into v_profile;
 return v_profile;
end; $$;
revoke all on function public.update_own_profile(text,text) from public,anon;
grant execute on function public.update_own_profile(text,text) to authenticated;

create or replace function public.apply_stock_movement(p_company_id uuid,p_product_id uuid,p_warehouse_id uuid,p_quantity_delta numeric,p_movement_type text,p_reference text default null,p_notes text default null)
returns public.stock_movements language plpgsql security definer set search_path=''
as $$ declare v_company public.companies; v_movement public.stock_movements; v_qty numeric(14,3); v_user uuid := (select auth.uid()); begin
 if v_user is null or not private.is_company_member(p_company_id) or not private.can_access_warehouse(p_company_id,p_warehouse_id) then raise exception 'Warehouse access required' using errcode='42501'; end if;
 if not private.has_company_permission(p_company_id,'stock.write') then raise exception 'Inventory permission required' using errcode='42501'; end if;
 if p_quantity_delta=0 or p_movement_type not in ('in','out','adjustment','transfer') then raise exception 'Invalid movement'; end if;
 if (p_movement_type='in' and p_quantity_delta<0) or (p_movement_type='out' and p_quantity_delta>0) then raise exception 'Movement sign does not match type'; end if;
 select * into v_company from public.companies where id=p_company_id for update;
 if not found or not exists(select 1 from public.products where id=p_product_id and company_id=p_company_id) or not exists(select 1 from public.warehouses where id=p_warehouse_id and company_id=p_company_id) then raise exception 'Company, product, or warehouse mismatch'; end if;
 insert into public.warehouse_stock(company_id,product_id,warehouse_id,quantity) values(p_company_id,p_product_id,p_warehouse_id,0) on conflict(product_id,warehouse_id) do nothing;
 update public.warehouse_stock set quantity=quantity+p_quantity_delta,updated_at=now() where company_id=p_company_id and product_id=p_product_id and warehouse_id=p_warehouse_id returning quantity into v_qty;
 if v_qty<0 and not v_company.allow_negative_stock then raise exception 'Insufficient stock' using errcode='23514'; end if;
 insert into public.stock_movements(company_id,product_id,warehouse_id,movement_type,quantity_delta,reference,notes,performed_by) values(p_company_id,p_product_id,p_warehouse_id,p_movement_type,p_quantity_delta,p_reference,p_notes,v_user) returning * into v_movement;
 return v_movement;
end; $$;
revoke all on function public.apply_stock_movement(uuid,uuid,uuid,numeric,text,text,text) from public,anon;
grant execute on function public.apply_stock_movement(uuid,uuid,uuid,numeric,text,text,text) to authenticated;

create trigger employee_warehouse_assignments_updated_at before update on public.employee_warehouse_assignments for each row execute function private.set_updated_at();
create trigger audit_company_members after insert or update or delete on public.company_members for each row execute function private.log_audit_change();
create trigger audit_employee_assignments after insert or update or delete on public.employee_warehouse_assignments for each row execute function private.log_audit_change();
