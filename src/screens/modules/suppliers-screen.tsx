import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppCard, AppText, Badge, ScreenContainer } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { MOCK_SUPPLIERS } from '@/data/mock-inventory';
import { useTheme } from '@/hooks/use-theme';

export function SuppliersScreen() {
  const { palette } = useTheme();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={22} color={palette.text} />
        </Pressable>
        <View style={styles.titleBlock}>
          <AppText variant="heading">Suppliers</AppText>
          <AppText variant="caption" tone="secondary">
            Approved vendors & lead times
          </AppText>
        </View>
      </View>

      {MOCK_SUPPLIERS.map((sup) => (
        <AppCard key={sup.id} style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.meta}>
              <AppText variant="subtitle">{sup.name}</AppText>
              <AppText variant="caption" tone="secondary">
                {sup.category}
              </AppText>
            </View>
            <Badge label={`${sup.rating.toFixed(1)} ★`} tone="success" />
          </View>

          <View style={styles.bottomRow}>
            <AppText variant="caption" tone="secondary">
              {sup.contactEmail}
            </AppText>
            <AppText variant="label">
              {sup.leadTimeDays}d lead • {sup.activeOrders} POs
            </AppText>
          </View>
        </AppCard>
      ))}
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
    gap: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
