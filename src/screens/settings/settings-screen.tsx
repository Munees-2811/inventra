import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppButton,
  AppCard,
  AppText,
  Badge,
  ScreenContainer,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme, type ThemePreference } from '@/hooks/use-theme';

const THEME_OPTIONS: { label: string; value: ThemePreference }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

export function SettingsScreen() {
  const { user, signOut } = useAuth();
  const { activeCompany, memberships, switchCompany } = useTenant();
  const { preference, setPreference, scheme } = useTheme();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <AppText variant="title">Settings</AppText>
        <AppText variant="body" tone="secondary">
          Account, theme, and workspace preferences
        </AppText>
      </View>

      <AppCard style={styles.section}>
        <AppText variant="subtitle">Appearance</AppText>
        <AppText variant="caption" tone="secondary">
          Active theme: {scheme}
        </AppText>
        <View style={styles.themeRow}>
          {THEME_OPTIONS.map((option) => (
            <AppButton
              key={option.value}
              label={option.label}
              variant={preference === option.value ? 'primary' : 'outline'}
              onPress={() => setPreference(option.value)}
              style={styles.themeButton}
            />
          ))}
        </View>
      </AppCard>

      <AppCard style={styles.section}>
        <AppText variant="subtitle">Workspaces</AppText>
        {memberships.length > 0 ? (
          <View style={styles.workspaceList}>
            {memberships.map((membership) => {
              const isSelected =
                activeCompany?.id === membership.company_id;
              return (
                <AppButton
                  key={membership.id}
                  label={`${membership.company.name} (${membership.role})`}
                  variant={isSelected ? 'secondary' : 'outline'}
                  onPress={() => void switchCompany(membership.company_id)}
                />
              );
            })}
          </View>
        ) : (
          <AppText variant="caption" tone="secondary">
            No active company memberships loaded.
          </AppText>
        )}
      </AppCard>

      <AppCard style={styles.section}>
        <View style={styles.accountRow}>
          <View style={styles.accountInfo}>
            <AppText variant="subtitle">Account</AppText>
            <AppText variant="caption" tone="secondary">
              {user?.email ?? 'Signed in'}
            </AppText>
          </View>
          <Badge label="Authenticated" tone="success" />
        </View>
        <AppButton
          label="Sign Out"
          variant="danger"
          onPress={() => void signOut()}
        />
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4,
  },
  section: {
    gap: Spacing.md,
  },
  themeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  themeButton: {
    flex: 1,
    minHeight: 40,
    paddingHorizontal: Spacing.sm,
  },
  workspaceList: {
    gap: Spacing.sm,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accountInfo: {
    gap: 2,
  },
});
