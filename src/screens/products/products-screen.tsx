import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TopBar } from '@/components/navigation/top-bar';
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
} from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { MOCK_PRODUCTS, MOCK_WAREHOUSES } from '@/data/mock-inventory';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import type { MockProduct, ProductStatus } from '@/types';
import { formatCurrency } from '@/utilities/formatters';

type StatusFilter = 'all' | ProductStatus;

const STATUS_META: Record<
  ProductStatus,
  { label: string; tone: 'success' | 'warning' | 'danger' }
> = {
  in_stock: { label: 'In Stock', tone: 'success' },
  low_stock: { label: 'Low Stock', tone: 'warning' },
  out_of_stock: { label: 'Out of Stock', tone: 'danger' },
};

const CATEGORY_OPTIONS = [
  { label: 'All Categories', value: 'all' },
  { label: 'Hardware', value: 'Hardware' },
  { label: 'Packaging', value: 'Packaging' },
  { label: 'Sensors', value: 'Sensors' },
  { label: 'Safety Gear', value: 'Safety Gear' },
  { label: 'Consumables', value: 'Consumables' },
  { label: 'Equipment', value: 'Equipment' },
];

export function ProductsScreen() {
  const { palette } = useTheme();
  const { activeCompany } = useTenant();
  const currency = activeCompany?.currency ?? 'USD';

  const [products, setProducts] = useState<MockProduct[]>(MOCK_PRODUCTS);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [selectedProduct, setSelectedProduct] = useState<MockProduct | null>(
    null
  );
  const [archiveTarget, setArchiveTarget] = useState<MockProduct | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Hardware');
  const [newWarehouse, setNewWarehouse] = useState(
    MOCK_WAREHOUSES[0]?.name ?? 'East Hub (EWR)'
  );
  const [newQty, setNewQty] = useState('25');
  const [newPrice, setNewPrice] = useState('99');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((item) => {
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query);
      const matchesCategory =
        categoryFilter === 'all' || item.category === categoryFilter;
      const matchesStatus =
        statusFilter === 'all' || item.status === statusFilter;
      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [categoryFilter, products, search, statusFilter]);

  const handleCreateProduct = () => {
    if (!newSku.trim() || !newName.trim()) {
      setFormError('SKU and product name are required.');
      return;
    }

    const quantity = Math.max(0, Number.parseInt(newQty, 10) || 0);
    const sellingPrice = Math.max(0, Number.parseFloat(newPrice) || 0);
    const status: ProductStatus =
      quantity === 0 ? 'out_of_stock' : quantity <= 25 ? 'low_stock' : 'in_stock';

    const created: MockProduct = {
      id: `prod-${Date.now()}`,
      sku: newSku.trim().toUpperCase(),
      barcode: String(8901234560000 + Math.floor(Math.random() * 9999)),
      name: newName.trim(),
      category: newCategory,
      warehouseName: newWarehouse,
      quantity,
      reorderPoint: 25,
      unit: 'units',
      costPrice: Math.round(sellingPrice * 0.6),
      sellingPrice,
      status,
      updatedAt: 'Just now',
    };

    setProducts((prev) => [created, ...prev]);
    setCreateOpen(false);
    setNewSku('');
    setNewName('');
    setFormError(null);
  };

  const handleArchiveProduct = () => {
    if (!archiveTarget) return;
    setProducts((prev) => prev.filter((p) => p.id !== archiveTarget.id));
    setArchiveTarget(null);
    setSelectedProduct(null);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.headerWrap}>
        <TopBar
          title="Products"
          subtitle={`${filteredProducts.length} of ${products.length} SKUs`}
        />

        <View style={styles.searchRow}>
          <View style={styles.searchInput}>
            <AppInput
              placeholder="Search SKU or product name..."
              value={search}
              onChangeText={setSearch}
              leftIcon={
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={palette.textSecondary}
                />
              }
            />
          </View>
          <Pressable
            onPress={() => setCreateOpen(true)}
            accessibilityLabel="Add product"
            style={[styles.addButton, { backgroundColor: palette.primary }]}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        <AppDropdown
          value={categoryFilter}
          options={CATEGORY_OPTIONS}
          onSelect={setCategoryFilter}
        />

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
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const meta = STATUS_META[item.status];
          return (
            <AppCard
              onPress={() => setSelectedProduct(item)}
              style={styles.productCard}
            >
              <View style={styles.productTop}>
                <View style={styles.productInfo}>
                  <AppText variant="caption" tone="primary" weight="600">
                    {item.sku} • {item.category}
                  </AppText>
                  <AppText variant="subtitle" numberOfLines={1}>
                    {item.name}
                  </AppText>
                </View>
                <Badge label={meta.label} tone={meta.tone} />
              </View>

              <View style={styles.productBottom}>
                <View style={styles.metaItem}>
                  <Ionicons
                    name="business-outline"
                    size={14}
                    color={palette.textMuted}
                  />
                  <AppText variant="caption" tone="secondary">
                    {item.warehouseName}
                  </AppText>
                </View>
                <AppText variant="label">
                  {item.quantity} {item.unit} •{' '}
                  {formatCurrency(item.sellingPrice, currency)}
                </AppText>
              </View>
            </AppCard>
          );
        }}
        ListEmptyComponent={
          <AppCard>
            <EmptyState
              icon="cube-outline"
              title="No matching products"
              description="Try clearing your search query or adjusting the category and stock filters."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearch('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
            />
          </AppCard>
        }
      />

      <AppModal
        visible={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct?.name ?? 'Product Details'}
        subtitle={selectedProduct?.sku}
      >
        {selectedProduct ? (
          <View style={styles.modalBody}>
            <View style={styles.detailRow}>
              <AppText variant="body" tone="secondary">
                Warehouse
              </AppText>
              <AppText variant="label">{selectedProduct.warehouseName}</AppText>
            </View>
            <View style={styles.detailRow}>
              <AppText variant="body" tone="secondary">
                On Hand
              </AppText>
              <AppText variant="label">
                {selectedProduct.quantity} {selectedProduct.unit}
              </AppText>
            </View>
            <View style={styles.detailRow}>
              <AppText variant="body" tone="secondary">
                Reorder Point
              </AppText>
              <AppText variant="label">
                {selectedProduct.reorderPoint} {selectedProduct.unit}
              </AppText>
            </View>
            <View style={styles.detailRow}>
              <AppText variant="body" tone="secondary">
                Unit Price
              </AppText>
              <AppText variant="label">
                {formatCurrency(selectedProduct.sellingPrice, currency)}
              </AppText>
            </View>

            <AppButton
              label="Archive Product"
              variant="danger"
              onPress={() => setArchiveTarget(selectedProduct)}
              style={styles.archiveButton}
            />
          </View>
        ) : null}
      </AppModal>

      <AppModal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add New Product"
        subtitle="Create an SKU in your active workspace"
      >
        <AppInput
          label="SKU Code"
          placeholder="e.g. ELC-4100"
          autoCapitalize="characters"
          value={newSku}
          onChangeText={setNewSku}
        />
        <AppInput
          label="Product Name"
          placeholder="e.g. Thermal Label Printer"
          value={newName}
          onChangeText={setNewName}
        />
        <AppDropdown
          label="Category"
          value={newCategory}
          options={CATEGORY_OPTIONS.filter((c) => c.value !== 'all')}
          onSelect={setNewCategory}
        />
        <AppDropdown
          label="Warehouse"
          value={newWarehouse}
          options={MOCK_WAREHOUSES.map((w) => ({
            label: w.name,
            value: w.name,
          }))}
          onSelect={setNewWarehouse}
        />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <AppInput
              label="Initial Qty"
              keyboardType="number-pad"
              value={newQty}
              onChangeText={setNewQty}
            />
          </View>
          <View style={styles.col}>
            <AppInput
              label="Selling Price"
              keyboardType="decimal-pad"
              value={newPrice}
              onChangeText={setNewPrice}
            />
          </View>
        </View>
        {formError ? (
          <AppText variant="caption" tone="danger">
            {formError}
          </AppText>
        ) : null}
        <AppButton label="Save Product" onPress={handleCreateProduct} />
      </AppModal>

      <ConfirmDialog
        visible={Boolean(archiveTarget)}
        title="Archive Product"
        message={`Remove "${archiveTarget?.name ?? ''}" from the active catalog?`}
        confirmLabel="Archive"
        destructive
        onConfirm={handleArchiveProduct}
        onCancel={() => setArchiveTarget(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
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
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  productTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  productInfo: {
    flex: 1,
    gap: 2,
  },
  productBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  modalBody: {
    gap: Spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  archiveButton: {
    marginTop: Spacing.md,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  col: {
    flex: 1,
  },
});
