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
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppCard,
  AppDropdown,
  AppInput,
  AppModal,
  AppText,
  Badge,
  EmptyState,
  ErrorState,
  ListSkeleton,
} from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import { inventoryService } from '@/services/inventory.service';
import {
  productService,
  type InventoryProduct,
} from '@/services/product.service';

type StatusFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

export function EmployeeProductsScreen() {
  const { palette } = useTheme();
  const { activeCompany } = useTenant();
  const companyId = activeCompany?.id ?? null;

  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<InventoryProduct | null>(null);

  const loadProducts = useCallback(async () => {
    if (!companyId) return;
    const rows = await productService.list(companyId, false);
    setProducts(rows);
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
        return loadProducts();
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Unable to load assigned warehouse products.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const channel = inventoryService.subscribe(companyId, () => {
      void loadProducts();
    });
    return () => {
      active = false;
      void channel.unsubscribe();
    };
  }, [companyId, loadProducts]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      await loadProducts();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to refresh products.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  const categoryOptions = useMemo(() => {
    const names = Array.from(
      new Set(
        products
          .map((p) => p.category?.trim())
          .filter((value): value is string => Boolean(value))
      )
    ).sort();
    return [
      { label: 'All Categories', value: 'all' },
      ...names.map((name) => ({ label: name, value: name })),
    ];
  }, [products]);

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

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.header}>
        <AppText variant="title">Products</AppText>
        <AppText variant="caption" tone="secondary">
          Assigned Warehouse Stock · {filtered.length} products
        </AppText>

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

        {categoryOptions.length > 1 ? (
          <AppDropdown
            value={categoryFilter}
            options={categoryOptions}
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
              void loadProducts().finally(() => setLoading(false));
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
                  : { label: 'Available', tone: 'success' as const };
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
                      Available: {item.quantity} {item.unit}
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
                title="No assigned products"
                description="Products stocked in your assigned warehouses will appear here."
              />
            </AppCard>
          }
        />
      )}

      {/* Read-only Product Details (No pricing or admin controls) */}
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
                Category
              </AppText>
              <AppText variant="label">{selected.category ?? '—'}</AppText>
            </View>
            {selected.brand ? (
              <View style={styles.kvRow}>
                <AppText variant="body" tone="secondary">
                  Brand
                </AppText>
                <AppText variant="label">{selected.brand}</AppText>
              </View>
            ) : null}
            <View style={styles.kvRow}>
              <AppText variant="body" tone="secondary">
                Available Stock
              </AppText>
              <AppText variant="label">
                {selected.quantity} {selected.unit}
              </AppText>
            </View>
            <View style={styles.subSection}>
              <AppText variant="subtitle">Assigned Warehouses</AppText>
              {selected.warehouseStock.map((row) => (
                <View key={row.warehouse_id} style={styles.kvRow}>
                  <AppText variant="body" tone="secondary">
                    {row.name}
                  </AppText>
                  <AppText variant="label">
                    {row.quantity} {selected.unit}
                  </AppText>
                </View>
              ))}
            </View>
            <View style={styles.subSection}>
              <AppText variant="subtitle">Barcodes</AppText>
              <AppText variant="caption" tone="secondary">
                {selected.barcodes.join(', ') || 'No barcode assigned.'}
              </AppText>
            </View>
          </View>
        ) : null}
      </AppModal>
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
});
