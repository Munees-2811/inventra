import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CatalogManagerModal } from '@/components/products/catalog-manager-modal';
import {
  AppButton,
  AppCard,
  AppDropdown,
  AppInput,
  AppModal,
  AppText,
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  ListSkeleton,
} from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import {
  productService,
  type CatalogItem,
  type InventoryProduct,
  type UnitItem,
} from '@/services/product.service';
import { formatCurrency } from '@/utilities/formatters';

type StatusFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

export function AdminProductsScreen() {
  const { palette } = useTheme();
  const { activeCompany } = useTenant();
  const companyId = activeCompany?.id ?? null;
  const currency = activeCompany?.currency ?? 'USD';

  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [categories, setCategories] = useState<CatalogItem[]>([]);
  const [brands, setBrands] = useState<CatalogItem[]>([]);
  const [units, setUnits] = useState<UnitItem[]>([]);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selected, setSelected] = useState<InventoryProduct | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<InventoryProduct | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryProduct | null>(null);

  // Editor state
  const [editingProduct, setEditingProduct] = useState<InventoryProduct | null>(null);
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
  const [existingImagePath, setExistingImagePath] = useState<string | null>(null);
  const [imageFileUri, setImageFileUri] = useState<string | null>(null);
  const [imageFileBase64, setImageFileBase64] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!companyId) return;
    const [rows, cats, brs, uns] = await Promise.all([
      productService.list(companyId, true),
      productService.listCategories(companyId),
      productService.listBrands(companyId),
      productService.listUnits(companyId),
    ]);
    setProducts(rows);
    setCategories(cats);
    setBrands(brs);
    setUnits(uns);
    setSelected((current) =>
      current ? (rows.find((p) => p.id === current.id) ?? null) : null
    );
  }, [companyId]);

  useEffect(() => {
    if (!companyId) return;
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(null);
        }
        return loadData();
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : 'Unable to load products.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const channel = productService.subscribeCatalog(companyId, () => {
      void loadData();
    });
    return () => {
      active = false;
      void channel.unsubscribe();
    };
  }, [companyId, loadData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      await loadData();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to refresh products.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesTerm =
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term) ||
        product.barcodes.some((barcode) => barcode.toLowerCase().includes(term));

      const matchesCategory =
        categoryFilter === 'all' || product.category === categoryFilter;

      const status: Exclude<StatusFilter, 'all'> =
        product.quantity <= 0
          ? 'out_of_stock'
          : product.quantity <= product.min_stock
            ? 'low_stock'
            : 'in_stock';
      const matchesStatus = statusFilter === 'all' || status === statusFilter;

      return matchesTerm && matchesCategory && matchesStatus;
    });
  }, [categoryFilter, products, search, statusFilter]);

  const categoryFilterOptions = useMemo(
    () => [
      { label: 'All Categories', value: 'all' },
      ...categories.map((c) => ({ label: c.name, value: c.name })),
    ],
    [categories]
  );

  const openCreate = () => {
    setEditingProduct(null);
    setSku(productService.generateSku(activeCompany?.slug ?? 'ITEM'));
    setName('');
    setDescription('');
    setCategory('');
    setBrand('');
    setUnit('pcs');
    setCost('0');
    setPrice('0');
    setTax('0');
    setMinimum('0');
    setMaximum('');
    setExistingImagePath(null);
    setImageFileUri(null);
    setImageFileBase64(null);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (product: InventoryProduct) => {
    setEditingProduct(product);
    setSku(product.sku);
    setName(product.name);
    setDescription(product.description ?? '');
    setCategory(product.category ?? '');
    setBrand(product.brand ?? '');
    setUnit(product.unit);
    setCost(String(product.cost_price));
    setPrice(String(product.selling_price));
    setTax(String(product.tax_percentage));
    setMinimum(String(product.min_stock));
    setMaximum(product.max_stock === null ? '' : String(product.max_stock));
    setExistingImagePath(product.image_url);
    setImageFileUri(null);
    setImageFileBase64(null);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async () => {
    if (!companyId) return;
    const costNum = Number(cost);
    const priceNum = Number(price);
    const taxNum = Number(tax);
    const minNum = Number(minimum);
    const maxNum = maximum.trim() === '' ? null : Number(maximum);

    if (!sku.trim() || !name.trim()) {
      setFormError('SKU and product name are required.');
      return;
    }
    if (
      !Number.isFinite(costNum) ||
      costNum < 0 ||
      !Number.isFinite(priceNum) ||
      priceNum < 0
    ) {
      setFormError('Purchase cost and selling price must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(taxNum) || taxNum < 0 || taxNum > 100) {
      setFormError('Tax percentage must be between 0 and 100.');
      return;
    }
    if (!Number.isFinite(minNum) || minNum < 0) {
      setFormError('Minimum stock must be 0 or greater.');
      return;
    }
    if (maxNum !== null && (!Number.isFinite(maxNum) || maxNum < minNum)) {
      setFormError('Maximum stock must be greater than or equal to minimum stock.');
      return;
    }

    setSaving(true);
    setFormError(null);
    setNotice(null);
    try {
      const saved = await productService.save({
        id: editingProduct?.id,
        company_id: companyId,
        sku,
        name,
        description,
        category,
        brand,
        unit,
        cost_price: costNum,
        selling_price: priceNum,
        tax_percentage: taxNum,
        min_stock: minNum,
        max_stock: maxNum,
        image_url: imageFileBase64 ? undefined : existingImagePath,
        image_file_base64: imageFileBase64,
      });
      setEditorOpen(false);
      setNotice(
        saved.image_upload_warning
          ? `Product saved, but image upload failed: ${saved.image_upload_warning}`
          : editingProduct
            ? `Updated "${saved.name}".`
            : `Created "${saved.name}".`
      );
      await loadData();
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : 'Unable to save product.'
      );
    } finally {
      setSaving(false);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setImageFileUri(result.assets[0].uri);
      setImageFileBase64(result.assets[0].base64 ?? null);
    }
  };

  const handleGenerateBarcode = async (product: InventoryProduct) => {
    if (!companyId) return;
    setNotice(null);
    try {
      const barcode = await productService.generateBarcode(companyId, product.id);
      setNotice(`Barcode generated for ${product.sku}: ${barcode}`);
      await loadData();
    } catch (cause) {
      setNotice(
        cause instanceof Error ? cause.message : 'Unable to generate barcode.'
      );
    }
  };

  const handleArchive = async () => {
    if (!companyId || !archiveTarget) return;
    try {
      await productService.archive(companyId, archiveTarget.id);
      setNotice(`Archived "${archiveTarget.name}".`);
      setArchiveTarget(null);
      setSelected(null);
      await loadData();
    } catch (cause) {
      setNotice(
        cause instanceof Error ? cause.message : 'Unable to archive product.'
      );
      setArchiveTarget(null);
    }
  };

  const handleDeleteSafely = async () => {
    if (!companyId || !deleteTarget) return;
    try {
      await productService.deleteSafely(companyId, deleteTarget.id);
      setNotice(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      setSelected(null);
      await loadData();
    } catch (cause) {
      setNotice(
        cause instanceof Error ? cause.message : 'Unable to delete product.'
      );
      setDeleteTarget(null);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitle}>
            <AppText variant="title">Products</AppText>
            <AppText variant="caption" tone="secondary">
              Admin Catalog · {filtered.length} of {products.length} active
            </AppText>
          </View>
          <View style={styles.headerActions}>
            <AppButton
              label="Catalog"
              variant="outline"
              onPress={() => setCatalogOpen(true)}
              style={styles.smallBtn}
            />
            <Pressable
              onPress={openCreate}
              accessibilityLabel="Add product"
              style={[styles.addBtn, { backgroundColor: palette.primary }]}
            >
              <Ionicons name="add" size={22} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        <AppInput
          placeholder="Search name, SKU, or barcode..."
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          leftIcon={
            <Ionicons
              name="search-outline"
              size={18}
              color={palette.textSecondary}
            />
          }
        />

        {categories.length > 0 ? (
          <AppDropdown
            value={categoryFilter}
            options={categoryFilterOptions}
            onSelect={setCategoryFilter}
          />
        ) : null}

        <View style={styles.filterRow}>
          {(
            [
              { label: 'All', value: 'all' },
              { label: 'In Stock', value: 'in_stock' },
              { label: 'Low', value: 'low_stock' },
              { label: 'Out', value: 'out_of_stock' },
            ] as const
          ).map((chip) => {
            const active = statusFilter === chip.value;
            return (
              <Pressable
                key={chip.value}
                onPress={() => setStatusFilter(chip.value)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? palette.primary
                      : palette.surface,
                    borderColor: active
                      ? palette.primary
                      : palette.borderSubtle,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight="600"
                  style={{
                    color: active ? '#FFFFFF' : palette.textSecondary,
                  }}
                >
                  {chip.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {notice ? (
          <AppText variant="caption" tone="primary">
            {notice}
          </AppText>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.listContent}>
          <ListSkeleton rows={5} />
        </View>
      ) : error ? (
        <View style={styles.listContent}>
          <ErrorState
            message={error}
            onRetry={() => {
              setLoading(true);
              setError(null);
              void loadData().finally(() => setLoading(false));
            }}
          />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={palette.primary}
            />
          }
          renderItem={({ item }) => {
            const status =
              item.quantity <= 0
                ? { label: 'Out of Stock', tone: 'danger' as const }
                : item.quantity <= item.min_stock
                  ? { label: 'Low Stock', tone: 'warning' as const }
                  : { label: 'In Stock', tone: 'success' as const };
            return (
              <AppCard
                onPress={() => setSelected(item)}
                style={styles.productCard}
              >
                <View style={styles.productRow}>
                  {item.image_uri ? (
                    <Image
                      source={{ uri: item.image_uri }}
                      style={styles.thumbnail}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.thumbnail,
                        styles.thumbPlaceholder,
                        { backgroundColor: palette.surfaceElevated },
                      ]}
                    >
                      <Ionicons
                        name="cube-outline"
                        size={22}
                        color={palette.textMuted}
                      />
                    </View>
                  )}
                  <View style={styles.productBody}>
                    <AppText variant="caption" tone="primary" weight="600">
                      {item.sku}
                      {item.category ? ` · ${item.category}` : ''}
                    </AppText>
                    <AppText variant="subtitle" numberOfLines={1}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      {item.quantity} {item.unit} · Min {item.min_stock} ·{' '}
                      {formatCurrency(item.selling_price, currency)}
                    </AppText>
                  </View>
                  <Badge label={status.label} tone={status.tone} />
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <AppCard>
              <EmptyState
                icon="cube-outline"
                title="No products found"
                description="Add your first product or clear the active search and filters."
                actionLabel="Add Product"
                onAction={openCreate}
              />
            </AppCard>
          }
        />
      )}

      {/* Product Detail Modal */}
      <AppModal
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? 'Product Details'}
        subtitle={selected?.sku}
      >
        {selected ? (
          <View style={styles.modalBody}>
            {selected.image_uri ? (
              <Image
                source={{ uri: selected.image_uri }}
                style={styles.detailImage}
                resizeMode="cover"
              />
            ) : null}
            {selected.description ? (
              <AppText variant="body" tone="secondary">
                {selected.description}
              </AppText>
            ) : null}

            <View style={styles.kvRow}>
              <AppText variant="body" tone="secondary">
                Category / Brand
              </AppText>
              <AppText variant="label">
                {selected.category ?? '—'} / {selected.brand ?? '—'}
              </AppText>
            </View>
            <View style={styles.kvRow}>
              <AppText variant="body" tone="secondary">
                Total On Hand
              </AppText>
              <AppText variant="label">
                {selected.quantity} {selected.unit}
              </AppText>
            </View>
            <View style={styles.kvRow}>
              <AppText variant="body" tone="secondary">
                Purchase Cost
              </AppText>
              <AppText variant="label">
                {formatCurrency(selected.cost_price, currency)}
              </AppText>
            </View>
            <View style={styles.kvRow}>
              <AppText variant="body" tone="secondary">
                Selling Price
              </AppText>
              <AppText variant="label">
                {formatCurrency(selected.selling_price, currency)}
              </AppText>
            </View>
            <View style={styles.kvRow}>
              <AppText variant="body" tone="secondary">
                Tax Rate
              </AppText>
              <AppText variant="label">{selected.tax_percentage}%</AppText>
            </View>
            <View style={styles.kvRow}>
              <AppText variant="body" tone="secondary">
                Stock Limits
              </AppText>
              <AppText variant="label">
                Min {selected.min_stock} / Max{' '}
                {selected.max_stock ?? 'Unlimited'}
              </AppText>
            </View>

            <View style={styles.subSection}>
              <AppText variant="subtitle">Warehouse Stock</AppText>
              {selected.warehouseStock.length === 0 ? (
                <AppText variant="caption" tone="muted">
                  No warehouse stock records yet.
                </AppText>
              ) : (
                selected.warehouseStock.map((row) => (
                  <View key={row.warehouse_id} style={styles.kvRow}>
                    <AppText variant="body" tone="secondary">
                      {row.name}
                    </AppText>
                    <AppText variant="label">
                      {row.quantity} {selected.unit}
                    </AppText>
                  </View>
                ))
              )}
            </View>

            <View style={styles.subSection}>
              <AppText variant="subtitle">Barcodes</AppText>
              <AppText variant="caption" tone="secondary">
                {selected.barcodes.join(', ') || 'No barcode generated yet.'}
              </AppText>
            </View>

            <View style={styles.actionStack}>
              <AppButton
                label="Edit Product"
                variant="secondary"
                onPress={() => openEdit(selected)}
              />
              <AppButton
                label="Generate Barcode"
                variant="outline"
                onPress={() => void handleGenerateBarcode(selected)}
              />
              <View style={styles.dangerRow}>
                <AppButton
                  label="Archive"
                  variant="outline"
                  onPress={() => setArchiveTarget(selected)}
                  style={styles.flexBtn}
                />
                <AppButton
                  label="Delete"
                  variant="danger"
                  onPress={() => setDeleteTarget(selected)}
                  style={styles.flexBtn}
                />
              </View>
            </View>
          </View>
        ) : null}
      </AppModal>

      {/* Product Editor Modal */}
      <AppModal
        visible={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingProduct ? 'Edit Product' : 'Add Product'}
        subtitle="Saved directly to your Supabase database"
      >
        <AppInput
          label="SKU"
          value={sku}
          onChangeText={setSku}
          autoCapitalize="characters"
        />
        <AppButton
          label="Generate Unique SKU"
          variant="ghost"
          onPress={() =>
            setSku(productService.generateSku(activeCompany?.slug ?? 'ITEM'))
          }
        />
        <AppInput label="Product Name" value={name} onChangeText={setName} />
        <AppInput
          label="Description"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        {categories.length > 0 ? (
          <AppDropdown
            label="Category (Pick Existing)"
            value={category || null}
            options={categories.map((c) => ({ label: c.name, value: c.name }))}
            onSelect={setCategory}
          />
        ) : null}
        <AppInput
          label="Category"
          value={category}
          onChangeText={setCategory}
          placeholder="Type new or selected category"
        />

        {brands.length > 0 ? (
          <AppDropdown
            label="Brand (Pick Existing)"
            value={brand || null}
            options={brands.map((b) => ({ label: b.name, value: b.name }))}
            onSelect={setBrand}
          />
        ) : null}
        <AppInput
          label="Brand"
          value={brand}
          onChangeText={setBrand}
          placeholder="Type new or selected brand"
        />

        {units.length > 0 ? (
          <AppDropdown
            label="Unit (Pick Existing)"
            value={unit || null}
            options={units.map((u) => ({
              label: `${u.name} (${u.abbreviation})`,
              value: u.abbreviation,
            }))}
            onSelect={setUnit}
          />
        ) : null}
        <AppInput
          label="Unit Abbreviation"
          value={unit}
          onChangeText={setUnit}
          placeholder="pcs, box, kg"
          autoCapitalize="none"
        />

        <View style={styles.twoCol}>
          <View style={styles.flexBtn}>
            <AppInput
              label="Purchase Cost"
              keyboardType="decimal-pad"
              value={cost}
              onChangeText={setCost}
            />
          </View>
          <View style={styles.flexBtn}>
            <AppInput
              label="Selling Price"
              keyboardType="decimal-pad"
              value={price}
              onChangeText={setPrice}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.flexBtn}>
            <AppInput
              label="Tax %"
              keyboardType="decimal-pad"
              value={tax}
              onChangeText={setTax}
            />
          </View>
          <View style={styles.flexBtn}>
            <AppInput
              label="Min Stock"
              keyboardType="decimal-pad"
              value={minimum}
              onChangeText={setMinimum}
            />
          </View>
        </View>

        <AppInput
          label="Max Stock (Optional)"
          keyboardType="decimal-pad"
          value={maximum}
          onChangeText={setMaximum}
          placeholder="Leave blank for unlimited"
        />

        <AppButton
          label={
            imageFileUri || existingImagePath
              ? 'Replace Product Image'
              : 'Upload Product Image'
          }
          variant="outline"
          onPress={() => void pickImage()}
          leftIcon={
            <Ionicons name="image-outline" size={18} color={palette.text} />
          }
        />
        {imageFileUri ? (
          <Image
            source={{ uri: imageFileUri }}
            style={styles.detailImage}
            resizeMode="cover"
          />
        ) : null}

        {formError ? (
          <AppText variant="caption" tone="danger">
            {formError}
          </AppText>
        ) : null}

        <AppButton
          label={editingProduct ? 'Save Changes' : 'Create Product'}
          onPress={() => void handleSave()}
          isLoading={saving}
        />
      </AppModal>

      {companyId ? (
        <CatalogManagerModal
          visible={catalogOpen}
          companyId={companyId}
          onClose={() => setCatalogOpen(false)}
          onChanged={() => void loadData()}
        />
      ) : null}

      <ConfirmDialog
        visible={Boolean(archiveTarget)}
        title="Archive Product"
        message={`Archive "${archiveTarget?.name ?? ''}"? Stock levels and movement history will be safely preserved.`}
        confirmLabel="Archive"
        onConfirm={() => void handleArchive()}
        onCancel={() => setArchiveTarget(null)}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Product Safely"
        message={`Delete "${deleteTarget?.name ?? ''}" permanently? Deletion is blocked if stock is non-zero or movements exist.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDeleteSafely()}
        onCancel={() => setDeleteTarget(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  headerTitle: {
    flex: 1,
    gap: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  smallBtn: {
    minHeight: 40,
    paddingHorizontal: Spacing.md,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  productCard: {
    padding: Spacing.md,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  thumbnail: {
    width: 52,
    height: 52,
    borderRadius: Radii.md,
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  productBody: {
    flex: 1,
    gap: 2,
  },
  modalBody: {
    gap: Spacing.sm,
  },
  detailImage: {
    width: '100%',
    height: 170,
    borderRadius: Radii.md,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  subSection: {
    gap: Spacing.xs,
    paddingTop: Spacing.xs,
  },
  actionStack: {
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  dangerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
});
