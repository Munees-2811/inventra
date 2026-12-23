import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import {
  AppButton,
  AppCard,
  AppText,
  Badge,
  ConfirmDialog,
  EmptyState,
  ScreenContainer,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { MOCK_PRODUCTS } from '@/data/mock-inventory';
import { useTheme } from '@/hooks/use-theme';
import type { MockProduct } from '@/types';

export function AlertsScreen() {
  const { palette } = useTheme();
  const [alertItems, setAlertItems] = useState<MockProduct[]>(() =>
    MOCK_PRODUCTS.filter((p) => p.status !== 'in_stock')
  );
  const [restockTarget, setRestockTarget] = useState<MockProduct | null>(null);

  const handleConfirmRestock = () => {
    if (!restockTarget) return;
    setAlertItems((prev) => prev.filter((p) => p.id !== restockTarget.id));
    setRestockTarget(null);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={22} color={palette.text} />
        </Pressable>
        <View style={styles.titleBlock}>
          <AppText variant="heading">Low Stock Alerts</AppText>
          <AppText variant="caption" tone="secondary">
            {alertItems.length} items below reorder threshold
          </AppText>
        </View>
      </View>

      {alertItems.length === 0 ? (
        <AppCard>
          <EmptyState
            icon="checkmark-circle-outline"
            title="All stock levels healthy"
            description="Every SKU across your warehouses is above its configured reorder point."
            actionLabel="Back to Dashboard"
            onAction={() => router.back()}
          />
        </AppCard>
      ) : (
        alertItems.map((item) => (
          <AppCard key={item.id} style={styles.card}>
            <View style={styles.topRow}>
              <View style={styles.meta}>
                <AppText variant="caption" tone="primary" weight="600">
                  {item.sku} • {item.warehouseName}
                </AppText>
                <AppText variant="subtitle">{item.name}</AppText>
              </View>
              <Badge
                label={
                  item.status === 'out_of_stock' ? 'Out of Stock' : 'Low Stock'
                }
                tone={item.status === 'out_of_stock' ? 'danger' : 'warning'}
              />
            </View>

            <View style={styles.bottomRow}>
              <AppText variant="body" tone="secondary">
                On hand: {item.quantity} / Min: {item.reorderPoint} {item.unit}
              </AppText>
              <AppButton
                label="Reorder"
                variant="outline"
                onPress={() => setRestockTarget(item)}
                style={styles.reorderButton}
              />
            </View>
          </AppCard>
        ))
      )}

      <ConfirmDialog
        visible={Boolean(restockTarget)}
        title="Create Purchase Order"
        message={`Trigger restock order for ${restockTarget?.name ?? ''} (${restockTarget?.sku ?? ''})?`}
        confirmLabel="Place Order"
        onConfirm={handleConfirmRestock}
        onCancel={() => setRestockTarget(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  titleBlock: {
    flex: 1,
    gap: 1,
  },
  card: {
    gap: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  reorderButton: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
  },
});
