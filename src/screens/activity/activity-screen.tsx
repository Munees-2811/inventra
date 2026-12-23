import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppCard,
  AppText,
  EmptyState,
  ScreenContainer,
} from '@/components/ui';

export function ActivityScreen() {
  return (
    <ScreenContainer>
      <View style={styles.header}>
        <AppText variant="title">Activity</AppText>
        <AppText variant="body" tone="secondary">
          Real-time stock movements and audit trail
        </AppText>
      </View>

      <AppCard>
        <EmptyState
          icon="swap-horizontal-outline"
          title="Stock movement ledger ready"
          description="Stock-in, stock-out, transfers, and adjustments will appear here with full company-scoped audit history."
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
