-- Catalog management hardening: case-insensitive SKU uniqueness, safe delete RPC, and realtime broadcasts.

create unique index if not exists products_company_sku_ci_idx
  on public.products (company_id, lower(sku));

create or replace function public.delete_product_safely(
  p_company_id uuid,
  p_product_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_has_movements boolean;
  v_total_stock numeric(14, 3);
begin
  if v_user is null or not private.has_company_role(p_company_id, array['admin']) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.products
    where id = p_product_id
      and company_id = p_company_id
  ) then
    raise exception 'Product not found';
  end if;

  select exists (
    select 1
    from public.stock_movements
    where company_id = p_company_id
      and product_id = p_product_id
  ) into v_has_movements;

  if v_has_movements then
    raise exception 'Cannot delete a product with stock movement history. Archive it instead.' using errcode = '23503';
  end if;

  select coalesce(sum(quantity), 0)
  into v_total_stock
  from public.warehouse_stock
  where company_id = p_company_id
    and product_id = p_product_id;

  if v_total_stock <> 0 then
    raise exception 'Cannot delete a product with non-zero stock. Set stock to zero or archive it instead.' using errcode = '23514';
  end if;

  delete from public.products
  where id = p_product_id
    and company_id = p_company_id;

  return true;
end;
$$;

revoke all on function public.delete_product_safely(uuid, uuid) from public, anon;
grant execute on function public.delete_product_safely(uuid, uuid) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'stock_movements'
    ) then
      alter publication supabase_realtime add table public.stock_movements;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'products'
    ) then
      alter publication supabase_realtime add table public.products;
    end if;
  end if;
end $$;
