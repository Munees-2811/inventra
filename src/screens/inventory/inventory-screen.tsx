import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppCard,
  AppText,
  EmptyState,
  ScreenContainer,
} from '@/components/ui';
import { useTenant } from '@/hooks/use-tenant';

export function InventoryScreen() {
  const { activeCompany } = useTenant();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <AppText variant="title">Inventory</AppText>
        <AppText variant="body" tone="secondary">
          {activeCompany
            ? `Catalog and stock levels for ${activeCompany.name}`
            : 'Products, SKUs, and warehouse stock levels'}
        </AppText>
      </View>

      <AppCard>
        <EmptyState
          icon="cube-outline"
          title="Inventory module ready"
          description="Product catalog, SKU tracking, and multi-warehouse stock levels will plug into this screen next."
        />
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4,
  },
});
