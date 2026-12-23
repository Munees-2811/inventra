import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppCard, AppText } from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { MOCK_CHART_30D, MOCK_CHART_7D } from '@/data/mock-inventory';
import { useTheme } from '@/hooks/use-theme';

type TimeRange = '7D' | '30D';

export function StockChartCard() {
  const { palette } = useTheme();
  const [range, setRange] = useState<TimeRange>('7D');
  const [selectedIndex, setSelectedIndex] = useState<number>(3);

  const series = range === '7D' ? MOCK_CHART_7D : MOCK_CHART_30D;
  const safeIndex = Math.min(selectedIndex, series.length - 1);
  const selectedPoint = series[safeIndex];

  const maxValue = Math.max(
    ...series.flatMap((d) => [d.stockIn, d.stockOut]),
    1
  );

  return (
    <AppCard style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <AppText variant="subtitle">Stock Movement</AppText>
          <AppText variant="caption" tone="secondary">
            Inbound vs. outbound unit volume
          </AppText>
        </View>

        <View
          style={[
            styles.segment,
            { backgroundColor: palette.surfaceElevated },
          ]}
        >
          {(['7D', '30D'] as const).map((item) => {
            const active = range === item;
            return (
              <Pressable
                key={item}
                onPress={() => {
                  setRange(item);
                  setSelectedIndex(0);
                }}
                style={[
                  styles.segmentButton,
                  active && { backgroundColor: palette.surface },
                ]}
              >
                <AppText
                  variant="caption"
                  weight="600"
                  tone={active ? 'primary' : 'secondary'}
                >
                  {item}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {selectedPoint ? (
        <View
          style={[
            styles.callout,
            { backgroundColor: palette.surfaceElevated },
          ]}
        >
          <AppText variant="caption" weight="600">
            {selectedPoint.label}:
          </AppText>
          <View style={styles.legendItem}>
            <View
              style={[styles.dot, { backgroundColor: palette.primary }]}
            />
            <AppText variant="caption" tone="secondary">
              In {selectedPoint.stockIn.toLocaleString()}
            </AppText>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[styles.dot, { backgroundColor: palette.info }]}
            />
            <AppText variant="caption" tone="secondary">
              Out {selectedPoint.stockOut.toLocaleString()}
            </AppText>
          </View>
        </View>
      ) : null}

      <View style={styles.chartArea}>
        {series.map((point, index) => {
          const inHeight = Math.max(8, Math.round((point.stockIn / maxValue) * 112));
          const outHeight = Math.max(8, Math.round((point.stockOut / maxValue) * 112));
          const isSelected = index === safeIndex;

          return (
            <Pressable
              key={point.label}
              onPress={() => setSelectedIndex(index)}
              style={styles.barGroup}
            >
              <View style={styles.barsRow}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: inHeight,
                      backgroundColor: palette.primary,
                      opacity: isSelected ? 1 : 0.72,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.bar,
                    {
                      height: outHeight,
                      backgroundColor: palette.info,
                      opacity: isSelected ? 1 : 0.72,
                    },
                  ]}
                />
              </View>
              <AppText
                variant="caption"
                weight={isSelected ? '700' : '400'}
                tone={isSelected ? 'primary' : 'muted'}
              >
                {point.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  segment: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radii.md,
    gap: 2,
  },
  segmentButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  callout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 142,
    paddingTop: Spacing.sm,
  },
  barGroup: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 116,
  },
  bar: {
    width: 10,
    borderRadius: Radii.sm,
  },
});
