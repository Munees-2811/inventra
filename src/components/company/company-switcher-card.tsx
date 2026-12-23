import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ROLE_LABELS } from '@/constants/roles';
import { Spacing } from '@/constants/theme';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';

import { AppCard, AppText, Badge } from '../ui';

interface CompanySwitcherCardProps {
  onPress?: () => void;
}

export function CompanySwitcherCard({ onPress }: CompanySwitcherCardProps) {
  const { palette } = useTheme();
  const { activeCompany, activeRole, memberships } = useTenant();

  if (!activeCompany) {
    return null;
  }

  return (
    <AppCard onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: palette.primaryMuted },
          ]}
        >
          <Ionicons name="business-outline" size={20} color={palette.primary} />
        </View>
        <View style={styles.info}>
          <AppText variant="subtitle" numberOfLines={1}>
            {activeCompany.name}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {activeCompany.currency} • {memberships.length}{' '}
            {memberships.length === 1 ? 'workspace' : 'workspaces'}
          </AppText>
        </View>
        {activeRole ? (
          <Badge label={ROLE_LABELS[activeRole]} tone="primary" />
        ) : null}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 2,
  },
});
