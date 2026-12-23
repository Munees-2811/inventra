import type { Product } from '@/types';

import { supabase } from './supabase';

export type CatalogItem = {
  id: string;
  company_id: string;
  name: string;
};

export type UnitItem = {
  id: string;
  company_id: string;
  name: string;
  abbreviation: string;
};

export type ProductDraft = {
  id?: string;
  company_id: string;
  sku: string;
  name: string;
  description?: string | null;
  category?: string | null;
  brand?: string | null;
  unit?: string | null;
  cost_price: number;
  selling_price: number;
  tax_percentage: number;
  min_stock: number;
  max_stock: number | null;
  image_url?: string | null;
  image_file_base64?: string | null;
};

export type WarehouseStockEntry = {
  warehouse_id: string;
  name: string;
  code: string;
  quantity: number;
};

export type InventoryProduct = Product & {
  quantity: number;
  barcodes: string[];
  brand: string | null;
  image_uri: string | null;
  warehouseStock: WarehouseStockEntry[];
};

function formatProductError(error: unknown, fallback: string): Error {
  if (error && typeof error === 'object') {
    const record = error as { code?: string; message?: string };
    if (record.code === '23505') {
      return new Error('A product with this SKU already exists in your company.');
    }
    if (record.message) {
      return new Error(record.message);
    }
  }
  return new Error(fallback);
}

async function ensureCatalogValue(
  companyId: string,
  table: 'product_categories' | 'brands' | 'units',
  value: string
): Promise<string | null> {
  const clean = value.trim();
  if (!clean) return null;
  if (table === 'units') {
    const { data, error } = await supabase
      .from('units')
      .upsert(
        { company_id: companyId, name: clean, abbreviation: clean },
        { onConflict: 'company_id,abbreviation' }
      )
      .select('id')
      .single();
    if (error) throw error;
    return data.id;
  }
  const { data, error } = await supabase
    .from(table)
    .upsert({ company_id: companyId, name: clean }, { onConflict: 'company_id,name' })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

export const productService = {
  generateSku(companySlug: string): string {
    const prefix =
      companySlug
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 4) || 'ITEM';
    const stamp = Date.now().toString(36).toUpperCase().slice(-5);
    const rand = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0');
    return `${prefix}-${stamp}-${rand}`;
  },

  async list(companyId: string, isAdmin: boolean): Promise<InventoryProduct[]> {
    const [
      { data: products, error },
      { data: stock, error: stockError },
      { data: barcodes, error: barcodeError },
      { data: brands, error: brandError },
      { data: warehouses, error: warehouseError },
    ] = await Promise.all([
      supabase
        .from('products')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_active', true)
        .order('name'),
      supabase
        .from('warehouse_stock')
        .select('product_id,warehouse_id,quantity')
        .eq('company_id', companyId),
      supabase
        .from('product_barcodes')
        .select('product_id,barcode')
        .eq('company_id', companyId),
      supabase.from('brands').select('id,name').eq('company_id', companyId),
      supabase
        .from('warehouses')
        .select('id,name,code')
        .eq('company_id', companyId),
    ]);

    if (error) throw error;
    if (stockError) throw stockError;
    if (barcodeError) throw barcodeError;
    if (brandError) throw brandError;
    if (warehouseError) throw warehouseError;

    const totals = new Map<string, number>();
    const stockByProduct = new Map<string, WarehouseStockEntry[]>();
    const warehouseMap = new Map(
      (warehouses ?? []).map((w) => [w.id, w])
    );

    for (const row of stock ?? []) {
      const qty = Number(row.quantity);
      totals.set(row.product_id, (totals.get(row.product_id) ?? 0) + qty);
      const warehouse = warehouseMap.get(row.warehouse_id);
      const entry: WarehouseStockEntry = {
        warehouse_id: row.warehouse_id,
        name: warehouse?.name ?? 'Warehouse',
        code: warehouse?.code ?? '',
        quantity: qty,
      };
      const existing = stockByProduct.get(row.product_id) ?? [];
      existing.push(entry);
      stockByProduct.set(row.product_id, existing);
    }

    const codes = new Map<string, string[]>();
    for (const row of barcodes ?? []) {
      const list = codes.get(row.product_id) ?? [];
      list.push(row.barcode);
      codes.set(row.product_id, list);
    }

    const brandMap = new Map((brands ?? []).map((b) => [b.id, b.name]));

    const visibleProducts = (products ?? []).filter(
      (product) => isAdmin || totals.has(product.id)
    );

    return Promise.all(
      visibleProducts.map(async (product) => {
        let image_uri: string | null = null;
        if (product.image_url) {
          try {
            const { data: signed, error: imageError } = await supabase.storage
              .from('inventory-product-images')
              .createSignedUrl(product.image_url, 3600);
            if (!imageError && signed?.signedUrl) {
              image_uri = signed.signedUrl;
            }
          } catch {
            image_uri = null;
          }
        }

        return {
          ...product,
          quantity: totals.get(product.id) ?? 0,
          barcodes: codes.get(product.id) ?? [],
          brand: product.brand_id ? (brandMap.get(product.brand_id) ?? null) : null,
          image_uri,
          warehouseStock: stockByProduct.get(product.id) ?? [],
        };
      })
    );
  },

  async save(
    draft: ProductDraft
  ): Promise<Product & { image_upload_warning?: string }> {
    const cleanSku = draft.sku.trim().toUpperCase();
    const cleanName = draft.name.trim();
    if (!cleanSku || !cleanName) {
      throw new Error('SKU and product name are required.');
    }

    const [categoryId, brandId, unitId] = await Promise.all([
      ensureCatalogValue(draft.company_id, 'product_categories', draft.category ?? ''),
      ensureCatalogValue(draft.company_id, 'brands', draft.brand ?? ''),
      ensureCatalogValue(draft.company_id, 'units', draft.unit ?? 'pcs'),
    ]);

    const basePayload = {
      company_id: draft.company_id,
      sku: cleanSku,
      name: cleanName,
      description: draft.description?.trim() || null,
      category: draft.category?.trim() || null,
      category_id: categoryId,
      brand_id: brandId,
      unit_id: unitId,
      unit: draft.unit?.trim() || 'pcs',
      cost_price: draft.cost_price,
      selling_price: draft.selling_price,
      tax_percentage: draft.tax_percentage,
      min_stock: draft.min_stock,
      reorder_point: Math.ceil(draft.min_stock),
      max_stock: draft.max_stock,
    };

    const payload =
      draft.image_url !== undefined
        ? { ...basePayload, image_url: draft.image_url?.trim() || null }
        : basePayload;

    let savedRecord: Product;
    if (draft.id) {
      const { data, error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', draft.id)
        .eq('company_id', draft.company_id)
        .select('*')
        .single();
      if (error) throw formatProductError(error, 'Could not update product.');
      savedRecord = data;
    } else {
      const { data, error } = await supabase
        .from('products')
        .insert(payload)
        .select('*')
        .single();
      if (error) throw formatProductError(error, 'Could not create product.');
      savedRecord = data;
    }

    if (!draft.image_file_base64) {
      return savedRecord;
    }

    try {
      const imagePath = await this.uploadImage(
        draft.company_id,
        savedRecord.id,
        draft.image_file_base64
      );
      const { data: updated, error: updateError } = await supabase
        .from('products')
        .update({ image_url: imagePath })
        .eq('id', savedRecord.id)
        .eq('company_id', draft.company_id)
        .select('*')
        .single();
      if (updateError) throw updateError;
      return updated;
    } catch (error) {
      return {
        ...savedRecord,
        image_upload_warning:
          error instanceof Error ? error.message : 'Image upload failed.',
      };
    }
  },

  async uploadImage(
    companyId: string,
    productId: string,
    base64: string
  ): Promise<string> {
    const alphabet =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const encoded = base64.replace(/[^A-Za-z0-9+/]/g, '');
    const bytes = new Uint8Array(Math.ceil((encoded.length * 3) / 4));
    let buffer = 0;
    let bitCount = 0;
    let offset = 0;
    for (const character of encoded) {
      const digit = alphabet.indexOf(character);
      if (digit < 0) continue;
      buffer = (buffer << 6) | digit;
      bitCount += 6;
      if (bitCount >= 8) {
        bitCount -= 8;
        bytes[offset++] = (buffer >> bitCount) & 255;
      }
    }
    const path = `${companyId}/${productId}/${Date.now()}.jpg`;
    const { error } = await supabase.storage
      .from('inventory-product-images')
      .upload(path, bytes.subarray(0, offset), {
        contentType: 'image/jpeg',
        upsert: false,
      });
    if (error) throw error;
    return path;
  },

  async archive(companyId: string, productId: string): Promise<void> {
    const { error } = await supabase
      .from('products')
      .update({ is_active: false, archived_at: new Date().toISOString() })
      .eq('company_id', companyId)
      .eq('id', productId);
    if (error) throw error;
  },

  async deleteSafely(companyId: string, productId: string): Promise<boolean> {
    const { data, error } = await supabase.rpc('delete_product_safely', {
      p_company_id: companyId,
      p_product_id: productId,
    });
    if (error) throw error;
    return Boolean(data);
  },

  async generateBarcode(companyId: string, productId: string): Promise<string> {
    const { data, error } = await supabase.rpc('generate_product_barcode', {
      p_company_id: companyId,
      p_product_id: productId,
    });
    if (error) throw error;
    return data;
  },

  async findByCode(
    companyId: string,
    code: string,
    isAdmin: boolean
  ): Promise<InventoryProduct | null> {
    const normalized = code.trim().toLowerCase();
    if (!normalized) return null;
    const products = await this.list(companyId, isAdmin);
    return (
      products.find(
        (product) =>
          product.sku.toLowerCase() === normalized ||
          product.barcodes.some((barcode) => barcode.toLowerCase() === normalized)
      ) ?? null
    );
  },

  // Catalog CRUD: Categories
  async listCategories(companyId: string): Promise<CatalogItem[]> {
    const { data, error } = await supabase
      .from('product_categories')
      .select('id,company_id,name')
      .eq('company_id', companyId)
      .order('name');
    if (error) throw error;
    return data ?? [];
  },

  async saveCategory(
    companyId: string,
    name: string,
    id?: string
  ): Promise<CatalogItem> {
    const clean = name.trim();
    if (!clean) throw new Error('Category name is required.');
    if (id) {
      const { data, error } = await supabase
        .from('product_categories')
        .update({ name: clean })
        .eq('id', id)
        .eq('company_id', companyId)
        .select('id,company_id,name')
        .single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await supabase
      .from('product_categories')
      .insert({ company_id: companyId, name: clean })
      .select('id,company_id,name')
      .single();
    if (error) throw error;
    return data;
  },

  async deleteCategory(companyId: string, id: string): Promise<void> {
    const { error } = await supabase
      .from('product_categories')
      .delete()
      .eq('id', id)
      .eq('company_id', companyId);
    if (error) throw error;
  },

  // Catalog CRUD: Brands
  async listBrands(companyId: string): Promise<CatalogItem[]> {
    const { data, error } = await supabase
      .from('brands')
      .select('id,company_id,name')
      .eq('company_id', companyId)
      .order('name');
    if (error) throw error;
    return data ?? [];
  },

  async saveBrand(
    companyId: string,
    name: string,
    id?: string
  ): Promise<CatalogItem> {
    const clean = name.trim();
    if (!clean) throw new Error('Brand name is required.');
    if (id) {
      const { data, error } = await supabase
        .from('brands')
        .update({ name: clean })
        .eq('id', id)
        .eq('company_id', companyId)
        .select('id,company_id,name')
        .single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await supabase
      .from('brands')
      .insert({ company_id: companyId, name: clean })
      .select('id,company_id,name')
      .single();
    if (error) throw error;
    return data;
  },

  async deleteBrand(companyId: string, id: string): Promise<void> {
    const { error } = await supabase
      .from('brands')
      .delete()
      .eq('id', id)
      .eq('company_id', companyId);
    if (error) throw error;
  },

  // Catalog CRUD: Units
  async listUnits(companyId: string): Promise<UnitItem[]> {
    const { data, error } = await supabase
      .from('units')
      .select('id,company_id,name,abbreviation')
      .eq('company_id', companyId)
      .order('name');
    if (error) throw error;
    return data ?? [];
  },

  async saveUnit(
    companyId: string,
    name: string,
    abbreviation: string,
    id?: string
  ): Promise<UnitItem> {
    const cleanName = name.trim();
    const cleanAbbr = abbreviation.trim();
    if (!cleanName || !cleanAbbr) {
      throw new Error('Unit name and abbreviation are required.');
    }
    if (id) {
      const { data, error } = await supabase
        .from('units')
        .update({ name: cleanName, abbreviation: cleanAbbr })
        .eq('id', id)
        .eq('company_id', companyId)
        .select('id,company_id,name,abbreviation')
        .single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await supabase
      .from('units')
      .insert({
        company_id: companyId,
        name: cleanName,
        abbreviation: cleanAbbr,
      })
      .select('id,company_id,name,abbreviation')
      .single();
    if (error) throw error;
    return data;
  },

  async deleteUnit(companyId: string, id: string): Promise<void> {
    const { error } = await supabase
      .from('units')
      .delete()
      .eq('id', id)
      .eq('company_id', companyId);
    if (error) throw error;
  },

  subscribeCatalog(companyId: string, onChange: () => void) {
    return supabase
      .channel(`catalog:${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'products',
          filter: `company_id=eq.${companyId}`,
        },
        onChange
      )
      .subscribe();
  },
};
