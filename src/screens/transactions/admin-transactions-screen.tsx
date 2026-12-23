import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppCard,
  AppInput,
  AppText,
  Badge,
  EmptyState,
  ErrorState,
  ListSkeleton,
} from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import {
  inventoryService,
  type MovementHistoryItem,
} from '@/services/inventory.service';

type TypeFilter = 'all' | 'in' | 'out' | 'transfer' | 'adjustment';

export function AdminTransactionsScreen() {
  const { palette } = useTheme();
  const { activeCompany } = useTenant();
  const { user } = useAuth();
  const companyId = activeCompany?.id ?? null;
  const userId = user?.id ?? null;

  const [movements, setMovements] = useState<MovementHistoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!companyId || !userId) return;
    const rows = await inventoryService.history(companyId, userId, true);
    setMovements(rows);
  }, [companyId, userId]);

  useEffect(() => {
    if (!companyId || !userId) return;
    let alive = true;
    void Promise.resolve()
      .then(() => {
        if (alive) {
          setLoading(true);
          setError(null);
        }
        return loadHistory();
      })
      .catch((cause: unknown) => {
        if (alive) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Unable to load movement history.'
          );
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    const channel = inventoryService.subscribeMovements(companyId, () => {
      void loadHistory();
    });
    return () => {
      alive = false;
      void channel.unsubscribe();
    };
  }, [companyId, loadHistory, userId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      await loadHistory();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to refresh history.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return movements.filter((row) => {
      const matchesType =
        typeFilter === 'all' || row.movement_type === typeFilter;
      const matchesTerm =
        !term ||
        row.product?.name.toLowerCase().includes(term) ||
        row.product?.sku.toLowerCase().includes(term) ||
        row.warehouse?.name.toLowerCase().includes(term) ||
        row.reference?.toLowerCase().includes(term);
      return matchesType && matchesTerm;
    });
  }, [movements, search, typeFilter]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.header}>
        <AppText variant="title">Stock Movements</AppText>
        <AppText variant="caption" tone="secondary">
          Admin · Complete company ledger ({filtered.length})
        </AppText>

        <AppInput
          placeholder="Search product, SKU, warehouse, or ref..."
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

        <View style={styles.filterRow}>
          {(
            [
              { label: 'All', value: 'all' },
              { label: 'In', value: 'in' },
              { label: 'Out', value: 'out' },
              { label: 'Transfer', value: 'transfer' },
              { label: 'Adjust', value: 'adjustment' },
            ] as const
          ).map((chip) => {
            const active = typeFilter === chip.value;
            return (
              <Pressable
                key={chip.value}
                onPress={() => setTypeFilter(chip.value)}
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
              void loadHistory().finally(() => setLoading(false));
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
            const isPositive = item.quantity_delta >= 0;
            const label =
              item.movement_type === 'in'
                ? 'Stock In'
                : item.movement_type === 'out'
                  ? 'Stock Out'
                  : item.movement_type === 'transfer'
                    ? 'Transfer'
                    : 'Adjustment';
            return (
              <AppCard style={styles.card}>
                <View style={styles.row}>
                  <View
                    style={[
                      styles.icon,
                      {
                        backgroundColor: isPositive
                          ? palette.successMuted
                          : palette.dangerMuted,
                      },
                    ]}
                  >
                    <Ionicons
                      name={
                        isPositive
                          ? 'arrow-down-outline'
                          : 'arrow-up-outline'
                      }
                      size={18}
                      color={isPositive ? palette.success : palette.danger}
                    />
                  </View>
                  <View style={styles.detail}>
                    <AppText variant="subtitle" numberOfLines={1}>
                      {item.product?.name ?? 'Product'}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      {item.product?.sku ?? ''} ·{' '}
                      {item.warehouse?.name ?? 'Warehouse'}
                    </AppText>
                  </View>
                  <AppText
                    variant="heading"
                    tone={isPositive ? 'success' : 'danger'}
                  >
                    {isPositive ? '+' : ''}
                    {item.quantity_delta}
                  </AppText>
                </View>

                <View style={styles.footer}>
                  <Badge
                    label={label}
                    tone={
                      item.movement_type === 'adjustment'
                        ? 'warning'
                        : item.movement_type === 'in'
                          ? 'success'
                          : 'primary'
                    }
                  />
                  <AppText variant="caption" tone="muted">
                    {new Date(item.created_at).toLocaleString()}
                  </AppText>
                </View>

                {item.reference ? (
                  <AppText variant="caption" tone="muted">
                    Ref: {item.reference}
                  </AppText>
                ) : null}
                {item.notes ? (
                  <AppText variant="caption" tone="secondary">
                    {item.notes}
                  </AppText>
                ) : null}
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <AppCard>
              <EmptyState
                icon="swap-horizontal-outline"
                title="No stock movements"
                description="Completed stock-in, stock-out, adjustment, and transfer operations appear here."
              />
            </AppCard>
          }
        />
      )}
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
    flexWrap: 'wrap',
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
  card: {
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detail: {
    flex: 1,
    gap: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
