import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppText } from './app-text';

export type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const { palette } = useTheme();

  const backgroundMap: Record<BadgeTone, string> = {
    primary: palette.primaryMuted,
    success: palette.successMuted,
    warning: palette.warningMuted,
    danger: palette.dangerMuted,
    neutral: palette.surfaceElevated,
  };

  const textMap: Record<BadgeTone, string> = {
    primary: palette.primary,
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
    neutral: palette.textSecondary,
  };

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: backgroundMap[tone] },
      ]}
    >
      <AppText
        variant="caption"
        weight="600"
        style={{ color: textMap[tone] }}
      >
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
});
