import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { AppButton, AppCard, AppInput, AppModal, AppText, Badge, ConfirmDialog, EmptyState } from '@/components/ui';
import { ENV } from '@/constants/env';
import { Radii, Spacing } from '@/constants/theme';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import { inventoryService } from '@/services/inventory.service';
import { productService, type InventoryProduct } from '@/services/product.service';
import { formatCurrency } from '@/utilities/formatters';

type FormErrors = string | null;

export function ProductsScreen() {
  const { palette } = useTheme();
  const { activeCompany, activeRole } = useTenant();
  const isAdmin = activeRole === 'admin';
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [warehouses, setWarehouses] = useState<{ id: string; name: string; code: string }[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [selected, setSelected] = useState<InventoryProduct | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<InventoryProduct | null>(null);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [cost, setCost] = useState('0');
  const [price, setPrice] = useState('0');
  const [tax, setTax] = useState('0');
  const [minimum, setMinimum] = useState('0');
  const [maximum, setMaximum] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFileUri, setImageFileUri] = useState<string | null>(null);
  const [imageFileBase64, setImageFileBase64] = useState<string | null>(null);
  const [formError, setFormError] = useState<FormErrors>(null);

  const refresh = useCallback(async () => {
    if (!activeCompany || !ENV.isSupabaseConfigured) { setProducts([]); return; }
    const rows = await productService.list(activeCompany.id, isAdmin);
    setProducts(rows);
  }, [activeCompany, isAdmin]);

  useEffect(() => {
    if (!activeCompany || !ENV.isSupabaseConfigured) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) setLoading(true);
      return Promise.all([refresh(), inventoryService.warehouses(activeCompany.id)]);
    }).then(([, sites]) => { if (active) setWarehouses(sites); })
      .catch((error: unknown) => { if (active) setMessage(error instanceof Error ? error.message : 'Unable to load products.'); })
      .finally(() => { if (active) setLoading(false); });
    const channel = inventoryService.subscribe(activeCompany.id, () => { void refresh(); });
    return () => { active = false; void channel.unsubscribe(); };
  }, [activeCompany, refresh]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => !term || product.name.toLowerCase().includes(term) || product.sku.toLowerCase().includes(term) || product.barcodes.some((barcode) => barcode.includes(term)));
  }, [products, search]);

  const startCreate = () => {
    setSelected(null); setSku(productService.generateSku(activeCompany?.slug ?? 'ITEM'));
    setName(''); setDescription(''); setCategory(''); setBrand(''); setUnit('pcs'); setCost('0'); setPrice('0'); setTax('0'); setMinimum('0'); setMaximum(''); setImageUrl(''); setImageFileUri(null); setImageFileBase64(null); setFormError(null); setEditorOpen(true);
  };

  const startEdit = (product: InventoryProduct) => {
    setSelected(product); setSku(product.sku); setName(product.name); setDescription(product.description ?? ''); setCategory(product.category ?? ''); setBrand(product.brand ?? ''); setUnit(product.unit); setCost(String(product.cost_price)); setPrice(String(product.selling_price)); setTax(String(product.tax_percentage)); setMinimum(String(product.min_stock)); setMaximum(product.max_stock === null ? '' : String(product.max_stock)); setImageUrl(product.image_url ?? ''); setImageFileUri(null); setImageFileBase64(null); setFormError(null); setEditorOpen(true);
  };

  const save = async () => {
    if (!activeCompany) return;
    const numbers = [cost, price, tax, minimum, maximum].filter((value) => value !== '').map(Number);
    if (!sku.trim() || !name.trim() || numbers.some((value) => !Number.isFinite(value) || value < 0) || Number(tax) > 100 || (maximum !== '' && Number(maximum) < Number(minimum))) {
      setFormError('Check required fields, prices, tax (0–100%), and stock limits.'); return;
    }
    setLoading(true); setFormError(null);
    try {
      const saved = await productService.save({ id: selected?.id, company_id: activeCompany.id, sku, name, description, category, brand, unit, cost_price: Number(cost), selling_price: Number(price), tax_percentage: Number(tax), min_stock: Number(minimum), max_stock: maximum === '' ? null : Number(maximum), image_url: imageUrl, image_file_base64: imageFileBase64 });
      setEditorOpen(false);
      if (saved.image_upload_warning) setMessage(`Product saved, but photo upload failed: ${saved.image_upload_warning}`);
      await refresh();
    } catch (error) { setFormError(error instanceof Error ? error.message : 'Could not save product.'); }
    finally { setLoading(false); }
  };

  const createBarcode = async (product: InventoryProduct) => {
    if (!activeCompany) return;
    try { const barcode = await productService.generateBarcode(activeCompany.id, product.id); setMessage(`Barcode generated: ${barcode}`); await refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to generate barcode.'); }
  };

  const archive = async () => {
    if (!activeCompany || !archiveTarget) return;
    try { await productService.archive(activeCompany.id, archiveTarget.id); setArchiveTarget(null); setSelected(null); await refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to archive product.'); }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.8, base64: true });
    if (!result.canceled && result.assets[0]) {
      setImageFileUri(result.assets[0].uri);
      setImageFileBase64(result.assets[0].base64 ?? null);
      setImageUrl('');
    }
  };

  const currency = activeCompany?.currency ?? 'USD';
  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={styles.header}>
        <AppText variant="title">Products</AppText>
        <AppText variant="caption" tone="secondary">{filtered.length} active products · {activeRole === 'admin' ? 'Company inventory' : 'Assigned warehouse stock'}</AppText>
        <View style={styles.search}><AppInput placeholder="Search name, SKU or barcode" value={search} onChangeText={setSearch} autoCapitalize="none" leftIcon={<Ionicons name="search-outline" size={18} color={palette.textSecondary} />} /></View>
        {isAdmin ? <AppButton label="Add product" onPress={startCreate} leftIcon={<Ionicons name="add" size={18} color="#fff" />} /> : null}
        {message ? <AppText variant="caption" tone="secondary">{message}</AppText> : null}
      </View>
      <View style={styles.list}>
        {loading && !products.length ? <AppCard><AppText variant="body">Loading products…</AppText></AppCard> : null}
        {!loading && !filtered.length ? <AppCard><EmptyState icon="cube-outline" title="No products found" description="Add a product or change your search." /></AppCard> : null}
        {filtered.map((product) => {
          const status = product.quantity <= 0 ? { label: 'Out of stock', tone: 'danger' as const } : product.quantity <= product.min_stock ? { label: 'Low stock', tone: 'warning' as const } : { label: 'In stock', tone: 'success' as const };
          return <Pressable key={product.id} onPress={() => setSelected(product)}>
            <AppCard style={styles.productCard}>
              <View style={styles.productRow}>
                {product.image_uri ? <Image source={{ uri: product.image_uri }} style={styles.image} resizeMode="cover" /> : <View style={[styles.image, styles.imagePlaceholder, { backgroundColor: palette.surfaceElevated }]}><Ionicons name="cube-outline" size={22} color={palette.textMuted} /></View>}
                <View style={styles.productBody}>
                  <AppText variant="caption" tone="primary">{product.sku}{product.category ? ` · ${product.category}` : ''}</AppText>
                  <AppText variant="subtitle" numberOfLines={1}>{product.name}</AppText>
                  <AppText variant="caption" tone="secondary">Available {product.quantity} {product.unit} · min {product.min_stock}{isAdmin ? ` · ${formatCurrency(product.selling_price, currency)}` : ''}</AppText>
                </View>
                <Badge label={status.label} tone={status.tone} />
              </View>
            </AppCard>
          </Pressable>;
        })}
      </View>

      <AppModal visible={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.name ?? 'Product'} subtitle={selected?.sku}>
        {selected ? <View style={styles.modalContent}>
          {selected.image_uri ? <Image source={{ uri: selected.image_uri }} style={styles.detailImage} resizeMode="cover" /> : null}
          {selected.description ? <AppText variant="body">{selected.description}</AppText> : null}
          <AppText variant="label">Available: {selected.quantity} {selected.unit}</AppText>
          <AppText variant="body" tone="secondary">Category: {selected.category ?? '—'}</AppText>
          {selected.brand ? <AppText variant="body" tone="secondary">Brand: {selected.brand}</AppText> : null}
          <AppText variant="subtitle">Warehouse stock</AppText>
          {selected.warehouseStock.map((row) => <AppText key={row.warehouse_id} variant="body">{row.name}: {row.quantity} {selected.unit}</AppText>)}
          <AppText variant="body" tone="secondary">Barcodes: {selected.barcodes.join(', ') || 'Not generated'}</AppText>
          {isAdmin ? <>
            <AppText variant="body">Cost: {formatCurrency(selected.cost_price, currency)} · Sale: {formatCurrency(selected.selling_price, currency)} · Tax: {selected.tax_percentage}%</AppText>
            <AppText variant="caption" tone="secondary">Stock limits: {selected.min_stock} – {selected.max_stock ?? 'unlimited'}</AppText>
            <AppButton label="Edit product" variant="secondary" onPress={() => startEdit(selected)} />
            <AppButton label="Generate barcode" variant="outline" onPress={() => void createBarcode(selected)} />
            <AppButton label="Archive product" variant="danger" onPress={() => setArchiveTarget(selected)} />
          </> : null}
          <AppText variant="caption" tone="muted">Warehouses: {warehouses.length}</AppText>
        </View> : null}
      </AppModal>

      <AppModal visible={editorOpen} onClose={() => setEditorOpen(false)} title={selected ? 'Edit product' : 'Add product'} subtitle="Catalog values are saved to your company database">
        <AppInput label="SKU" value={sku} onChangeText={setSku} autoCapitalize="characters" />
        <AppButton label="Generate SKU" variant="ghost" onPress={() => setSku(productService.generateSku(activeCompany?.slug ?? 'ITEM'))} />
        <AppInput label="Name" value={name} onChangeText={setName} />
        <AppInput label="Description" value={description} onChangeText={setDescription} multiline />
        <AppInput label="Category" value={category} onChangeText={setCategory} placeholder="New or existing category" />
        <AppInput label="Brand" value={brand} onChangeText={setBrand} placeholder="New or existing brand" />
        <AppInput label="Unit" value={unit} onChangeText={setUnit} placeholder="pcs, box, kg" />
        <View style={styles.twoCol}><AppInput label="Purchase cost" keyboardType="decimal-pad" value={cost} onChangeText={setCost} /><AppInput label="Selling price" keyboardType="decimal-pad" value={price} onChangeText={setPrice} /></View>
        <View style={styles.twoCol}><AppInput label="Tax %" keyboardType="decimal-pad" value={tax} onChangeText={setTax} /><AppInput label="Minimum stock" keyboardType="decimal-pad" value={minimum} onChangeText={setMinimum} /></View>
        <AppInput label="Maximum stock (optional)" keyboardType="decimal-pad" value={maximum} onChangeText={setMaximum} />
        <AppButton label={imageFileUri ? 'Choose a different image' : 'Choose product image'} variant="outline" onPress={() => void pickImage()} />
        {imageFileUri ? <Image source={{ uri: imageFileUri }} style={styles.previewImage} resizeMode="cover" /> : null}
        {imageUrl ? <AppText variant="caption" tone="secondary">A product image is already stored. Choose a new photo to replace it.</AppText> : null}
        {formError ? <AppText variant="caption" tone="danger">{formError}</AppText> : null}
        <AppButton label="Save product" onPress={() => void save()} isLoading={loading} />
      </AppModal>
      <ConfirmDialog visible={Boolean(archiveTarget)} title="Archive product" message={`Archive “${archiveTarget?.name ?? ''}”? Stock and movement history will be retained.`} confirmLabel="Archive" destructive onConfirm={() => void archive()} onCancel={() => setArchiveTarget(null)} />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 }, header: { padding: Spacing.lg, gap: Spacing.sm }, search: { marginTop: Spacing.xs }, list: { flex: 1, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg, gap: Spacing.sm }, productCard: { padding: Spacing.md }, productRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md }, productBody: { flex: 1, gap: 2 }, image: { width: 52, height: 52, borderRadius: Radii.md }, imagePlaceholder: { alignItems: 'center', justifyContent: 'center' }, modalContent: { gap: Spacing.md }, detailImage: { width: '100%', height: 180, borderRadius: Radii.md }, previewImage: { width: '100%', height: 160, borderRadius: Radii.md }, twoCol: { flexDirection: 'row', gap: Spacing.sm }, });
