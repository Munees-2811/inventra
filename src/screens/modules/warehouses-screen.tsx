import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppCard, AppText, Badge, ScreenContainer } from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { MOCK_WAREHOUSES } from '@/data/mock-inventory';
import { useTheme } from '@/hooks/use-theme';

export function WarehousesScreen() {
  const { palette } = useTheme();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={22} color={palette.text} />
        </Pressable>
        <View style={styles.titleBlock}>
          <AppText variant="heading">Warehouses</AppText>
          <AppText variant="caption" tone="secondary">
            {MOCK_WAREHOUSES.length} active fulfillment hubs
          </AppText>
        </View>
      </View>

      {MOCK_WAREHOUSES.map((wh) => {
        const pct = Math.round((wh.occupiedUnits / wh.capacityUnits) * 100);
        return (
          <AppCard key={wh.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.whMeta}>
                <AppText variant="subtitle">{wh.name}</AppText>
                <AppText variant="caption" tone="secondary">
                  {wh.code} • {wh.city}
                </AppText>
              </View>
              {wh.isDefault ? <Badge label="Primary" tone="primary" /> : null}
            </View>

            <View
              style={[
                styles.track,
                { backgroundColor: palette.surfaceElevated },
              ]}
            >
              <View
                style={[
                  styles.fill,
                  {
                    width: `${pct}%`,
                    backgroundColor:
                      pct >= 80 ? palette.warning : palette.primary,
                  },
                ]}
              />
            </View>

            <View style={styles.cardBottom}>
              <AppText variant="caption" tone="secondary">
                {wh.skuCount} SKUs stored
              </AppText>
              <AppText variant="label">
                {pct}% utilized ({wh.occupiedUnits.toLocaleString()} units)
              </AppText>
            </View>
          </AppCard>
        );
      })}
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
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  whMeta: {
    gap: 2,
  },
  track: {
    height: 8,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
