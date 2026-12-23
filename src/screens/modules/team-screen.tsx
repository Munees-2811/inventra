import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppCard, AppText, Badge, ScreenContainer } from '@/components/ui';
import { ROLE_LABELS } from '@/constants/roles';
import { Spacing } from '@/constants/theme';
import { MOCK_TEAM } from '@/data/mock-inventory';
import { useTheme } from '@/hooks/use-theme';
import { getInitials } from '@/utilities/formatters';

export function TeamScreen() {
  const { palette } = useTheme();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={22} color={palette.text} />
        </Pressable>
        <View style={styles.titleBlock}>
          <AppText variant="heading">Team & Roles</AppText>
          <AppText variant="caption" tone="secondary">
            Role-based access across warehouses
          </AppText>
        </View>
      </View>

      {MOCK_TEAM.map((member) => (
        <AppCard key={member.id} style={styles.card}>
          <View style={styles.row}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: palette.primaryMuted },
              ]}
            >
              <AppText variant="label" tone="primary">
                {getInitials(member.name)}
              </AppText>
            </View>
            <View style={styles.meta}>
              <AppText variant="subtitle">{member.name}</AppText>
              <AppText variant="caption" tone="secondary">
                {member.email}
              </AppText>
              <AppText variant="caption" tone="muted">
                {member.warehouse}
              </AppText>
            </View>
            <View style={styles.badges}>
              <Badge label={ROLE_LABELS[member.role]} tone="primary" />
              <Badge
                label={member.status === 'active' ? 'Active' : 'Invited'}
                tone={member.status === 'active' ? 'success' : 'warning'}
              />
            </View>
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
    padding: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  badges: {
    alignItems: 'flex-end',
    gap: 4,
  },
});
