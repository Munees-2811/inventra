import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StockChartCard } from '@/components/dashboard/stock-chart-card';
import { TopBar } from '@/components/navigation/top-bar';
import {
  AppCard,
  AppText,
  Badge,
  ListSkeleton,
  Skeleton,
} from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import {
  MOCK_PRODUCTS,
  MOCK_TRANSACTIONS,
  MOCK_WAREHOUSES,
} from '@/data/mock-inventory';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utilities/formatters';

interface KpiItem {
  label: string;
  value: string;
  delta: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'primary' | 'success' | 'warning' | 'neutral';
}

export function DashboardScreen() {
  const { palette } = useTheme();
  const { activeCompany } = useTenant();
  const { width } = useWindowDimensions();
  const [refreshing, setRefreshing] = useState(false);

  const isTablet = width >= 768;
  const currency = activeCompany?.currency ?? 'USD';

  const totalValue = MOCK_PRODUCTS.reduce(
    (sum, p) => sum + p.quantity * p.sellingPrice,
    0
  );
  const lowStockCount = MOCK_PRODUCTS.filter(
    (p) => p.status !== 'in_stock'
  ).length;
  const totalSkus = MOCK_WAREHOUSES.reduce((sum, w) => sum + w.skuCount, 0);

  const kpis: KpiItem[] = [
    {
      label: 'Inventory Value',
      value: formatCurrency(totalValue, currency),
      delta: '+6.4% vs last mo',
      icon: 'wallet-outline',
      tone: 'primary',
    },
    {
      label: 'Active SKUs',
      value: totalSkus.toLocaleString(),
      delta: `${MOCK_WAREHOUSES.length} warehouses`,
      icon: 'cube-outline',
      tone: 'success',
    },
    {
      label: 'Stock Alerts',
      value: String(lowStockCount),
      delta: 'Needs reorder',
      icon: 'alert-circle-outline',
      tone: 'warning',
    },
    {
      label: 'Turnover Rate',
      value: '4.2x',
      delta: '+0.3x this quarter',
      icon: 'trending-up-outline',
      tone: 'neutral',
    },
  ];

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 650);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={palette.primary}
          />
        }
      >
        <TopBar title="Dashboard" />

        {refreshing ? (
          <View style={styles.skeletonWrap}>
            <Skeleton height={110} borderRadius={Radii.lg} />
            <Skeleton height={200} borderRadius={Radii.lg} />
            <ListSkeleton rows={3} />
          </View>
        ) : (
          <>
            <View style={styles.kpiGrid}>
              {kpis.map((item) => (
                <AppCard
                  key={item.label}
                  style={
                    isTablet ? styles.kpiCardTablet : styles.kpiCardPhone
                  }
                >
                  <View style={styles.kpiTop}>
                    <AppText variant="caption" tone="secondary">
                      {item.label}
                    </AppText>
                    <View
                      style={[
                        styles.kpiIcon,
                        { backgroundColor: palette.surfaceElevated },
                      ]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={16}
                        color={palette.primary}
                      />
                    </View>
                  </View>
                  <AppText variant="heading" numberOfLines={1}>
                    {item.value}
                  </AppText>
                  <Badge label={item.delta} tone={item.tone} />
                </AppCard>
              ))}
            </View>

            <StockChartCard />

            <AppCard style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <View>
                  <AppText variant="subtitle">Warehouse Capacity</AppText>
                  <AppText variant="caption" tone="secondary">
                    Real-time space utilization across hubs
                  </AppText>
                </View>
                <Pressable onPress={() => router.push('/modules/warehouses')}>
                  <AppText variant="label" tone="primary">
                    Manage
                  </AppText>
                </Pressable>
              </View>

              <View style={styles.warehouseList}>
                {MOCK_WAREHOUSES.map((wh) => {
                  const pct = Math.round(
                    (wh.occupiedUnits / wh.capacityUnits) * 100
                  );
                  const barColor =
                    pct >= 80 ? palette.warning : palette.primary;

                  return (
                    <View key={wh.id} style={styles.warehouseItem}>
                      <View style={styles.warehouseRow}>
                        <AppText variant="label">{wh.name}</AppText>
                        <AppText variant="caption" tone="secondary">
                          {pct}% ({wh.occupiedUnits.toLocaleString()} /{' '}
                          {wh.capacityUnits.toLocaleString()})
                        </AppText>
                      </View>
                      <View
                        style={[
                          styles.progressTrack,
                          { backgroundColor: palette.surfaceElevated },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${pct}%`, backgroundColor: barColor },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            </AppCard>

            <AppCard style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <AppText variant="subtitle">Recent Activity</AppText>
                <Pressable onPress={() => router.push('/(tabs)/transactions')}>
                  <AppText variant="label" tone="primary">
                    View All
                  </AppText>
                </Pressable>
              </View>

              <View style={styles.txList}>
                {MOCK_TRANSACTIONS.slice(0, 3).map((tx) => {
                  const isPositive = tx.quantityDelta > 0;
                  return (
                    <View
                      key={tx.id}
                      style={[
                        styles.txRow,
                        { borderBottomColor: palette.borderSubtle },
                      ]}
                    >
                      <View
                        style={[
                          styles.txIcon,
                          {
                            backgroundColor: isPositive
                              ? palette.successMuted
                              : palette.primaryMuted,
                          },
                        ]}
                      >
                        <Ionicons
                          name={
                            isPositive
                              ? 'arrow-down-outline'
                              : 'arrow-up-outline'
                          }
                          size={16}
                          color={
                            isPositive ? palette.success : palette.primary
                          }
                        />
                      </View>
                      <View style={styles.txInfo}>
                        <AppText variant="label" numberOfLines={1}>
                          {tx.productName}
                        </AppText>
                        <AppText variant="caption" tone="secondary">
                          {tx.reference} • {tx.timestamp}
                        </AppText>
                      </View>
                      <AppText
                        variant="label"
                        tone={isPositive ? 'success' : 'default'}
                      >
                        {isPositive
                          ? `+${tx.quantityDelta}`
                          : String(tx.quantityDelta)}
                      </AppText>
                    </View>
                  );
                })}
              </View>
            </AppCard>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  skeletonWrap: {
    gap: Spacing.md,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  kpiCardPhone: {
    width: '47.5%',
    flexGrow: 1,
    gap: Spacing.xs,
    padding: Spacing.md,
  },
  kpiCardTablet: {
    width: '23%',
    flexGrow: 1,
    gap: Spacing.xs,
    padding: Spacing.md,
  },
  kpiTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCard: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  warehouseList: {
    gap: Spacing.md,
  },
  warehouseItem: {
    gap: 6,
  },
  warehouseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTrack: {
    height: 8,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  txList: {
    gap: Spacing.sm,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  txIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txInfo: {
    flex: 1,
    gap: 1,
  },
});
