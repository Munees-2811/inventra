import React from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { TopBar } from '@/components/navigation/top-bar';
import { AppButton, AppCard, AppText, ScreenContainer } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTenant } from '@/hooks/use-tenant';

export function AdminDashboardScreen() {
  const { activeCompany } = useTenant();
  return (
    <ScreenContainer>
      <TopBar
        title="Admin Dashboard"
        subtitle={activeCompany?.name ?? 'Set up your company to get started'}
      />
      <AppCard style={styles.card}>
        <AppText variant="heading">Company administration</AppText>
        <AppText variant="caption" tone="secondary">
          Invite employees, assign warehouses, manage access, and review activity.
        </AppText>
        <View style={styles.actions}>
          <AppButton
            label="Manage employees"
            onPress={() => router.push('/modules/team')}
          />
          <AppButton
            label="View activity"
            variant="secondary"
            onPress={() => router.push('/modules/activity')}
          />
        </View>
      </AppCard>
      <AppCard style={styles.card}>
        <AppText variant="heading">Inventory overview</AppText>
        <AppText variant="body" tone="secondary">
          Use the menu sidebar or bottom tabs to manage products, warehouses,
          barcode scanning, and stock movements.
        </AppText>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.md },
  actions: { gap: Spacing.sm },
});
