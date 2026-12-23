import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TopBar } from '@/components/navigation/top-bar';
import {
  AppCard,
  AppInput,
  AppText,
  Badge,
  EmptyState,
  ListSkeleton,
} from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { MOCK_TRANSACTIONS } from '@/data/mock-inventory';
import { useTheme } from '@/hooks/use-theme';
import type { TransactionKind } from '@/types';

type KindFilter = 'all' | TransactionKind;

const KIND_META: Record<
  TransactionKind,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    tone: 'success' | 'primary' | 'warning' | 'neutral';
  }
> = {
  stock_in: { label: 'Stock In', icon: 'arrow-down-outline', tone: 'success' },
  stock_out: { label: 'Stock Out', icon: 'arrow-up-outline', tone: 'primary' },
  transfer: {
    label: 'Transfer',
    icon: 'swap-horizontal-outline',
    tone: 'neutral',
  },
  adjustment: {
    label: 'Adjustment',
    icon: 'construct-outline',
    tone: 'warning',
  },
};

export function TransactionsScreen() {
  const { palette } = useTheme();
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return MOCK_TRANSACTIONS.filter((tx) => {
      const matchesKind = kindFilter === 'all' || tx.kind === kindFilter;
      const matchesQuery =
        !query ||
        tx.reference.toLowerCase().includes(query) ||
        tx.productName.toLowerCase().includes(query) ||
        tx.sku.toLowerCase().includes(query);
      return matchesKind && matchesQuery;
    });
  }, [kindFilter, search]);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 550);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.headerWrap}>
        <TopBar
          title="Transactions"
          subtitle={`${filtered.length} recorded movements`}
        />

        <AppInput
          placeholder="Search PO, SO, SKU, or product..."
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
              { label: 'In', value: 'stock_in' },
              { label: 'Out', value: 'stock_out' },
              { label: 'Transfer', value: 'transfer' },
              { label: 'Adjust', value: 'adjustment' },
            ] as const
          ).map((chip) => {
            const active = kindFilter === chip.value;
            return (
              <Pressable
                key={chip.value}
                onPress={() => setKindFilter(chip.value)}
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

      {refreshing ? (
        <View style={styles.listContent}>
          <ListSkeleton rows={4} />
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
              onRefresh={handleRefresh}
              tintColor={palette.primary}
            />
          }
          renderItem={({ item }) => {
            const meta = KIND_META[item.kind];
            const isPositive = item.quantityDelta > 0;

            return (
              <AppCard style={styles.txCard}>
                <View style={styles.txTop}>
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: palette.surfaceElevated },
                    ]}
                  >
                    <Ionicons
                      name={meta.icon}
                      size={18}
                      color={palette.primary}
                    />
                  </View>
                  <View style={styles.txMeta}>
                    <AppText variant="subtitle" numberOfLines={1}>
                      {item.productName}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      {item.reference} • {item.warehouseName}
                    </AppText>
                  </View>
                  <AppText
                    variant="heading"
                    tone={isPositive ? 'success' : 'default'}
                  >
                    {isPositive
                      ? `+${item.quantityDelta}`
                      : String(item.quantityDelta)}
                  </AppText>
                </View>

                <View style={styles.txBottom}>
                  <Badge label={meta.label} tone={meta.tone} />
                  <AppText variant="caption" tone="muted">
                    {item.performedBy} • {item.timestamp}
                  </AppText>
                </View>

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
                title="No matching transactions"
                description="Adjust your search or movement type filter to view ledger entries."
                actionLabel="Clear Filters"
                onAction={() => {
                  setSearch('');
                  setKindFilter('all');
                }}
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
  headerWrap: {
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
  txCard: {
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  txTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txMeta: {
    flex: 1,
    gap: 2,
  },
  txBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
