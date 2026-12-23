import { supabase } from './supabase';

export type InventoryMovement = {
  id: string;
  product_id: string;
  warehouse_id: string;
  movement_type: 'in' | 'out' | 'adjustment' | 'transfer';
  quantity_delta: number;
  reference: string | null;
  notes: string | null;
  performed_by: string | null;
  created_at: string;
};

export type WarehouseOption = {
  id: string;
  name: string;
  code: string;
};

export type MovementHistoryItem = InventoryMovement & {
  product?: { id: string; name: string; sku: string };
  warehouse?: { id: string; name: string; code: string };
};

export const inventoryService = {
  async warehouses(companyId: string): Promise<WarehouseOption[]> {
    const { data, error } = await supabase
      .from('warehouses')
      .select('id,name,code')
      .eq('company_id', companyId)
      .order('name');
    if (error) throw error;
    return data ?? [];
  },

  async record(
    companyId: string,
    productId: string,
    warehouseId: string,
    quantity: number,
    kind: 'in' | 'out' | 'adjustment',
    notes?: string,
    decreaseAdjustment = false,
    reference?: string
  ) {
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error('Quantity must be greater than zero.');
    }
    const { data, error } = await supabase.rpc('apply_stock_movement', {
      p_company_id: companyId,
      p_product_id: productId,
      p_warehouse_id: warehouseId,
      p_quantity_delta:
        kind === 'out' || (kind === 'adjustment' && decreaseAdjustment)
          ? -quantity
          : quantity,
      p_movement_type: kind,
      p_reference: reference?.trim() || null,
      p_notes: notes?.trim() || null,
    });
    if (error) throw error;
    return data;
  },

  async transfer(
    companyId: string,
    productId: string,
    fromWarehouseId: string,
    toWarehouseId: string,
    quantity: number,
    notes?: string
  ) {
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error('Quantity must be greater than zero.');
    }
    if (fromWarehouseId === toWarehouseId) {
      throw new Error('Source and destination warehouses must be different.');
    }
    const { data, error } = await supabase.rpc('transfer_stock', {
      p_company_id: companyId,
      p_product_id: productId,
      p_from_warehouse_id: fromWarehouseId,
      p_to_warehouse_id: toWarehouseId,
      p_quantity: quantity,
      p_notes: notes?.trim() || null,
    });
    if (error) throw error;
    return data;
  },

  async history(
    companyId: string,
    userId: string,
    isAdmin: boolean
  ): Promise<MovementHistoryItem[]> {
    let query = supabase
      .from('stock_movements')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
      .limit(200);
    if (!isAdmin) {
      query = query.eq('performed_by', userId);
    }
    const { data, error } = await query;
    if (error) throw error;

    const rows = data ?? [];
    const productIds = [...new Set(rows.map((row) => row.product_id))];
    const warehouseIds = [...new Set(rows.map((row) => row.warehouse_id))];

    const [
      { data: products, error: productError },
      { data: warehouses, error: warehouseError },
    ] = await Promise.all([
      productIds.length
        ? supabase.from('products').select('id,name,sku').in('id', productIds)
        : Promise.resolve({ data: [], error: null }),
      warehouseIds.length
        ? supabase.from('warehouses').select('id,name,code').in('id', warehouseIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (productError) throw productError;
    if (warehouseError) throw warehouseError;

    const productMap = new Map((products ?? []).map((p) => [p.id, p]));
    const warehouseMap = new Map((warehouses ?? []).map((w) => [w.id, w]));

    return rows.map((row) => ({
      ...row,
      product: productMap.get(row.product_id),
      warehouse: warehouseMap.get(row.warehouse_id),
    }));
  },

  subscribe(companyId: string, onChange: () => void) {
    return supabase
      .channel(`inventory:${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'warehouse_stock',
          filter: `company_id=eq.${companyId}`,
        },
        onChange
      )
      .subscribe();
  },

  subscribeMovements(companyId: string, onChange: () => void) {
    return supabase
      .channel(`movements:${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'stock_movements',
          filter: `company_id=eq.${companyId}`,
        },
        onChange
      )
      .subscribe();
  },
};
