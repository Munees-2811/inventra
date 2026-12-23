import type { Product } from '@/types';
import { supabase } from './supabase';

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

export type InventoryProduct = Product & { quantity: number; barcodes: string[]; brand: string | null; image_uri: string | null; warehouseStock: { warehouse_id: string; name: string; quantity: number }[] };

async function ensureCatalogValue(companyId: string, table: 'product_categories' | 'brands' | 'units', value: string): Promise<string | null> {
  const clean = value.trim();
  if (!clean) return null;
  if (table === 'units') {
    const { data, error } = await supabase.from('units').upsert({ company_id: companyId, name: clean, abbreviation: clean }, { onConflict: 'company_id,abbreviation' }).select('id').single();
    if (error) throw error;
    return data.id;
  }
  const { data, error } = await supabase.from(table).upsert({ company_id: companyId, name: clean }, { onConflict: 'company_id,name' }).select('id').single();
  if (error) throw error;
  return data.id;
}

export const productService = {
  generateSku(companySlug: string) {
    const prefix = companySlug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'ITEM';
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
  },

  async list(companyId: string, isAdmin: boolean): Promise<InventoryProduct[]> {
    const [{ data: products, error }, { data: stock, error: stockError }, { data: barcodes, error: barcodeError }, { data: brands, error: brandError }, { data: warehouses, error: warehouseError }] = await Promise.all([
      supabase.from('products').select('*').eq('company_id', companyId).eq('is_active', true).order('name'),
      supabase.from('warehouse_stock').select('product_id,warehouse_id,quantity').eq('company_id', companyId),
      supabase.from('product_barcodes').select('product_id,barcode').eq('company_id', companyId),
      supabase.from('brands').select('id,name').eq('company_id', companyId),
      supabase.from('warehouses').select('id,name').eq('company_id', companyId),
    ]);
    if (error) throw error;
    if (stockError) throw stockError;
    if (barcodeError) throw barcodeError;
    if (brandError) throw brandError;
    if (warehouseError) throw warehouseError;
    const totals = new Map<string, number>();
    for (const row of stock ?? []) totals.set(row.product_id, (totals.get(row.product_id) ?? 0) + Number(row.quantity));
    const codes = new Map<string, string[]>();
    for (const row of barcodes ?? []) codes.set(row.product_id, [...(codes.get(row.product_id) ?? []), row.barcode]);
    return Promise.all((products ?? []).filter((product) => isAdmin || totals.has(product.id)).map(async (product) => {
      let image_uri: string | null = null;
      if (product.image_url) {
        const { data: signed, error: imageError } = await supabase.storage.from('inventory-product-images').createSignedUrl(product.image_url, 3600);
        if (imageError) throw imageError;
        image_uri = signed.signedUrl;
      }
      const productStock = (stock ?? []).filter((row) => row.product_id === product.id).map((row) => ({ warehouse_id: row.warehouse_id, name: warehouses?.find((warehouse) => warehouse.id === row.warehouse_id)?.name ?? 'Warehouse', quantity: Number(row.quantity) }));
      return { ...product, quantity: totals.get(product.id) ?? 0, barcodes: codes.get(product.id) ?? [], brand: brands?.find((brand) => brand.id === product.brand_id)?.name ?? null, image_uri, warehouseStock: productStock };
    }));
  },

  async save(draft: ProductDraft): Promise<Product & { image_upload_warning?: string }> {
    const [categoryId, brandId, unitId] = await Promise.all([
      ensureCatalogValue(draft.company_id, 'product_categories', draft.category ?? ''),
      ensureCatalogValue(draft.company_id, 'brands', draft.brand ?? ''),
      ensureCatalogValue(draft.company_id, 'units', draft.unit ?? ''),
    ]);
    const payload = {
      company_id: draft.company_id,
      sku: draft.sku.trim().toUpperCase(),
      name: draft.name.trim(),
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
      image_url: draft.image_url?.trim() || null,
    };
    if (draft.id) {
      const { data, error } = await supabase.from('products').update(payload).eq('id', draft.id).eq('company_id', draft.company_id).select('*').single();
      if (error) throw error;
      if (!draft.image_file_base64) return data;
      try {
        const imagePath = await this.uploadImage(draft.company_id, data.id, draft.image_file_base64);
        const { data: updated, error: updateError } = await supabase.from('products').update({ image_url: imagePath }).eq('id', data.id).eq('company_id', draft.company_id).select('*').single();
        if (updateError) throw updateError;
        return updated;
      } catch (error) { return { ...data, image_upload_warning: error instanceof Error ? error.message : 'Image upload failed.' }; }
    }
    const { data, error } = await supabase.from('products').insert(payload).select('*').single();
    if (error) throw error;
    if (!draft.image_file_base64) return data;
    try {
      const imagePath = await this.uploadImage(draft.company_id, data.id, draft.image_file_base64);
      const { data: updated, error: updateError } = await supabase.from('products').update({ image_url: imagePath }).eq('id', data.id).eq('company_id', draft.company_id).select('*').single();
      if (updateError) throw updateError;
      return updated;
    } catch (error) { return { ...data, image_upload_warning: error instanceof Error ? error.message : 'Image upload failed.' }; }
  },

  async uploadImage(companyId: string, productId: string, base64: string) {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const encoded = base64.replace(/[^A-Za-z0-9+/]/g, '');
    const bytes = new Uint8Array(Math.ceil(encoded.length * 3 / 4));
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
    const extension = 'jpg';
    const contentType = 'image/jpeg';
    const path = `${companyId}/${productId}/${Date.now()}.${extension}`;
    const { error } = await supabase.storage.from('inventory-product-images').upload(path, bytes.subarray(0, offset), { contentType, upsert: false });
    if (error) throw error;
    return path;
  },

  async archive(companyId: string, productId: string) {
    const { error } = await supabase.from('products').update({ is_active: false, archived_at: new Date().toISOString() }).eq('company_id', companyId).eq('id', productId);
    if (error) throw error;
  },

  async generateBarcode(companyId: string, productId: string) {
    const { data, error } = await supabase.rpc('generate_product_barcode', { p_company_id: companyId, p_product_id: productId });
    if (error) throw error;
    return data;
  },

  async findByCode(companyId: string, code: string, isAdmin: boolean) {
    const normalized = code.trim().toLowerCase();
    if (!normalized) return null;
    const products = await this.list(companyId, isAdmin);
    return products.find((product) => product.sku.toLowerCase() === normalized || product.barcodes.some((barcode) => barcode.toLowerCase() === normalized)) ?? null;
  },
};
