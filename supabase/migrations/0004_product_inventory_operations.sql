-- Product catalog fields and atomic inventory operations.
alter table public.products add column tax_percentage numeric(5,2) not null default 0 check(tax_percentage between 0 and 100);
alter table public.products add column min_stock numeric(14,3) not null default 0 check(min_stock >= 0);
alter table public.products add column max_stock numeric(14,3) check(max_stock is null or max_stock >= min_stock);
alter table public.products add column image_url text;
alter table public.products add column archived_at timestamptz;
update public.products set min_stock=reorder_point where min_stock=0 and reorder_point>0;
create index products_company_active_name_idx on public.products(company_id,is_active,name);
create index product_barcodes_product_idx on public.product_barcodes(company_id,product_id);
create or replace function private.prevent_product_company_move() returns trigger language plpgsql set search_path=''
as $$ begin
 if new.company_id is distinct from old.company_id then raise exception 'Product company cannot be changed' using errcode='23514'; end if;
 return new;
end; $$;
create trigger products_company_immutable before update of company_id on public.products for each row execute function private.prevent_product_company_move();

-- Maintain one stock row per product and company warehouse so employees can
-- receive a product at an assigned warehouse even when its current quantity is zero.
insert into public.warehouse_stock(company_id,product_id,warehouse_id,quantity)
select p.company_id,p.id,w.id,0 from public.products p join public.warehouses w on w.company_id=p.company_id
on conflict(product_id,warehouse_id) do nothing;
create or replace function private.seed_product_warehouse_stock() returns trigger language plpgsql security definer set search_path=''
as $$ begin
 insert into public.warehouse_stock(company_id,product_id,warehouse_id,quantity)
 select new.company_id,new.id,w.id,0 from public.warehouses w where w.company_id=new.company_id
 on conflict(product_id,warehouse_id) do nothing;
 return new;
end; $$;
create trigger products_seed_warehouse_stock after insert on public.products for each row execute function private.seed_product_warehouse_stock();
create or replace function private.seed_warehouse_product_stock() returns trigger language plpgsql security definer set search_path=''
as $$ begin
 insert into public.warehouse_stock(company_id,product_id,warehouse_id,quantity)
 select new.company_id,p.id,new.id,0 from public.products p where p.company_id=new.company_id
 on conflict(product_id,warehouse_id) do nothing;
 return new;
end; $$;
create trigger warehouses_seed_product_stock after insert on public.warehouses for each row execute function private.seed_warehouse_product_stock();

create or replace function private.can_access_warehouse(p_company_id uuid,p_warehouse_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select private.is_company_member(p_company_id) and (private.has_company_role(p_company_id,array['admin']) or exists(
 select 1 from public.employee_warehouse_assignments a where a.company_id=p_company_id and a.warehouse_id=p_warehouse_id and a.user_id=(select auth.uid()))) $$;

drop policy tenant_read_member on public.products;
create policy products_read_assigned on public.products for select to authenticated using(
 private.has_company_role(company_id,array['admin']) or exists(select 1 from public.warehouse_stock ws
 where ws.company_id=products.company_id and ws.product_id=products.id and private.can_access_warehouse(ws.company_id,ws.warehouse_id))
);
drop policy stock_movements_read_assigned on public.stock_movements;
create policy stock_movements_read_personal_or_admin on public.stock_movements for select to authenticated using(
 private.has_company_role(company_id,array['admin']) or (performed_by=(select auth.uid()) and private.can_access_warehouse(company_id,warehouse_id))
);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('inventory-product-images','inventory-product-images',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
create or replace function private.try_uuid(p_value text) returns uuid language plpgsql immutable set search_path=''
as $$ begin return p_value::uuid; exception when invalid_text_representation then return null; end; $$;
create policy product_images_admin_read on storage.objects for select to authenticated using(
 bucket_id='inventory-product-images' and (private.has_company_role(private.try_uuid((storage.foldername(name))[1]),array['admin']) or exists(
  select 1 from public.warehouse_stock ws where ws.company_id=private.try_uuid((storage.foldername(name))[1]) and ws.product_id=private.try_uuid((storage.foldername(name))[2]) and private.can_access_warehouse(ws.company_id,ws.warehouse_id)))
);
create policy product_images_admin_insert on storage.objects for insert to authenticated with check(
 bucket_id='inventory-product-images' and private.has_company_role(private.try_uuid((storage.foldername(name))[1]),array['admin'])
);
create policy product_images_admin_update on storage.objects for update to authenticated using(
 bucket_id='inventory-product-images' and private.has_company_role(private.try_uuid((storage.foldername(name))[1]),array['admin'])
) with check(bucket_id='inventory-product-images' and private.has_company_role(private.try_uuid((storage.foldername(name))[1]),array['admin']));
create policy product_images_admin_delete on storage.objects for delete to authenticated using(
 bucket_id='inventory-product-images' and private.has_company_role(private.try_uuid((storage.foldername(name))[1]),array['admin'])
);

-- Generate immutable unique barcodes and persist company-owned SKU aliases.
create or replace function public.generate_product_barcode(p_company_id uuid,p_product_id uuid)
returns text language plpgsql security definer set search_path=''
as $$ declare v_barcode text; begin
 if not private.has_company_role(p_company_id,array['admin']) then raise exception 'Admin access required' using errcode='42501'; end if;
 if not exists(select 1 from public.products where id=p_product_id and company_id=p_company_id) then raise exception 'Product not found'; end if;
 loop
  v_barcode := lpad((floor(random()*1000000000000)::bigint)::text,12,'0');
  v_barcode := v_barcode || (
   (10 - ((select sum(substr(v_barcode,i,1)::int * case when i%2=0 then 3 else 1 end) from generate_series(1,12) as g(i)) % 10)) % 10
  )::text;
  exit when not exists(select 1 from public.product_barcodes where company_id=p_company_id and barcode=v_barcode);
 end loop;
 insert into public.product_barcodes(company_id,product_id,barcode) values(p_company_id,p_product_id,v_barcode);
 return v_barcode;
end; $$;
revoke all on function public.generate_product_barcode(uuid,uuid) from public,anon;
grant execute on function public.generate_product_barcode(uuid,uuid) to authenticated;

create or replace function public.apply_stock_movement(p_company_id uuid,p_product_id uuid,p_warehouse_id uuid,p_quantity_delta numeric,p_movement_type text,p_reference text default null,p_notes text default null)
returns public.stock_movements language plpgsql security definer set search_path=''
as $$ declare v_company public.companies; v_product public.products; v_movement public.stock_movements; v_qty numeric(14,3); v_user uuid := (select auth.uid()); begin
 if v_user is null or not private.is_company_member(p_company_id) or not private.can_access_warehouse(p_company_id,p_warehouse_id) then raise exception 'Warehouse access required' using errcode='42501'; end if;
 if not private.has_company_permission(p_company_id,'stock.write') then raise exception 'Inventory permission required' using errcode='42501'; end if;
 if p_quantity_delta=0 or p_movement_type not in ('in','out','adjustment') then raise exception 'Unsupported movement'; end if;
 if p_movement_type='adjustment' and not private.has_company_role(p_company_id,array['admin']) then raise exception 'Only admins can adjust stock' using errcode='42501'; end if;
 if (p_movement_type='in' and p_quantity_delta<0) or (p_movement_type='out' and p_quantity_delta>0) then raise exception 'Movement sign does not match type'; end if;
 select * into v_company from public.companies where id=p_company_id for update;
 select * into v_product from public.products where id=p_product_id and company_id=p_company_id and is_active for update;
 if not found or not exists(select 1 from public.warehouses where id=p_warehouse_id and company_id=p_company_id) then raise exception 'Company, active product, or warehouse mismatch'; end if;
 insert into public.warehouse_stock(company_id,product_id,warehouse_id,quantity) values(p_company_id,p_product_id,p_warehouse_id,0) on conflict(product_id,warehouse_id) do nothing;
 update public.warehouse_stock set quantity=quantity+p_quantity_delta,updated_at=now() where company_id=p_company_id and product_id=p_product_id and warehouse_id=p_warehouse_id returning quantity into v_qty;
 if v_qty<0 and not v_company.allow_negative_stock then raise exception 'Insufficient stock' using errcode='23514'; end if;
 if v_product.max_stock is not null and v_qty>v_product.max_stock then raise exception 'Maximum stock level exceeded' using errcode='23514'; end if;
 insert into public.stock_movements(company_id,product_id,warehouse_id,movement_type,quantity_delta,reference,notes,performed_by) values(p_company_id,p_product_id,p_warehouse_id,p_movement_type,p_quantity_delta,p_reference,p_notes,v_user) returning * into v_movement;
 return v_movement;
end; $$;
revoke all on function public.apply_stock_movement(uuid,uuid,uuid,numeric,text,text,text) from public,anon;
grant execute on function public.apply_stock_movement(uuid,uuid,uuid,numeric,text,text,text) to authenticated;

create or replace function public.transfer_stock(p_company_id uuid,p_product_id uuid,p_from_warehouse_id uuid,p_to_warehouse_id uuid,p_quantity numeric,p_notes text default null)
returns uuid language plpgsql security definer set search_path=''
as $$ declare v_transfer_id uuid := gen_random_uuid(); v_from_qty numeric(14,3); v_to_qty numeric(14,3); v_company public.companies; v_product public.products; v_user uuid := (select auth.uid()); begin
 if v_user is null or not private.has_company_role(p_company_id,array['admin']) then raise exception 'Admin access required' using errcode='42501'; end if;
 if p_from_warehouse_id=p_to_warehouse_id or p_quantity<=0 then raise exception 'Different warehouses and positive quantity required'; end if;
 select * into v_company from public.companies where id=p_company_id for update;
 if not found or (select count(*) from public.warehouses where company_id=p_company_id and id in (p_from_warehouse_id,p_to_warehouse_id))<>2 then raise exception 'Company or warehouse mismatch'; end if;
 select * into v_product from public.products where id=p_product_id and company_id=p_company_id and is_active for update;
 if not found then raise exception 'Active product not found'; end if;
 insert into public.warehouse_stock(company_id,product_id,warehouse_id,quantity) values
  (p_company_id,p_product_id,p_from_warehouse_id,0),(p_company_id,p_product_id,p_to_warehouse_id,0) on conflict(product_id,warehouse_id) do nothing;
 update public.warehouse_stock set quantity=quantity-p_quantity,updated_at=now() where company_id=p_company_id and product_id=p_product_id and warehouse_id=p_from_warehouse_id returning quantity into v_from_qty;
 if v_from_qty<0 and not v_company.allow_negative_stock then raise exception 'Insufficient source stock' using errcode='23514'; end if;
 update public.warehouse_stock set quantity=quantity+p_quantity,updated_at=now() where company_id=p_company_id and product_id=p_product_id and warehouse_id=p_to_warehouse_id returning quantity into v_to_qty;
 if v_to_qty<0 and not v_company.allow_negative_stock then raise exception 'Invalid destination stock' using errcode='23514'; end if;
 if v_product.max_stock is not null and v_to_qty>v_product.max_stock then raise exception 'Maximum destination stock level exceeded' using errcode='23514'; end if;
 insert into public.stock_movements(company_id,product_id,warehouse_id,movement_type,quantity_delta,reference,notes,performed_by) values
 (p_company_id,p_product_id,p_from_warehouse_id,'transfer',-p_quantity,v_transfer_id::text,p_notes,v_user),
 (p_company_id,p_product_id,p_to_warehouse_id,'transfer',p_quantity,v_transfer_id::text,p_notes,v_user);
 return v_transfer_id;
end; $$;
revoke all on function public.transfer_stock(uuid,uuid,uuid,uuid,numeric,text) from public,anon;
grant execute on function public.transfer_stock(uuid,uuid,uuid,uuid,numeric,text) to authenticated;

-- Employees may only view barcode aliases for products whose stock they can see.
drop policy if exists tenant_read_member on public.product_barcodes;
create policy product_barcodes_read_member on public.product_barcodes for select to authenticated using(
 private.has_company_role(company_id,array['admin']) or exists(select 1 from public.warehouse_stock ws
 where ws.company_id=product_barcodes.company_id and ws.product_id=product_barcodes.product_id and private.can_access_warehouse(ws.company_id,ws.warehouse_id))
);

-- Enable Postgres change broadcasts where Supabase's standard publication exists.
do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(
  select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='warehouse_stock') then
  alter publication supabase_realtime add table public.warehouse_stock;
 end if;
end $$;
