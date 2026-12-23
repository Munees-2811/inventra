import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { TopBar } from '@/components/navigation/top-bar';
import {
  AppButton,
  AppCard,
  AppInput,
  AppModal,
  AppText,
  Badge,
  ConfirmDialog,
  ScreenContainer,
} from '@/components/ui';
import { ROLE_LABELS } from '@/constants/roles';
import { Radii, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme, type ThemePreference } from '@/hooks/use-theme';
import { getInitials, slugify } from '@/utilities/formatters';
import { authService } from '@/services/auth.service';

const THEME_OPTIONS: { label: string; value: ThemePreference }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

export function ProfileScreen() {
  const { palette } = useTheme();
  const { user, profile, signOut } = useAuth();
  const {
    activeCompany,
    activeRole,
    memberships,
    switchCompany,
    createCompany,
  } = useTenant();
  const { preference, setPreference } = useTheme();

  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [newWorkspaceOpen, setNewWorkspaceOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [profileMessage, setProfileMessage] = useState<string | null>(null);

  const displayName = profile?.full_name || 'Alex Morgan';
  const initials = getInitials(displayName);

  const handleCreateWorkspace = async () => {
    const trimmedName = companyName.trim();
    if (trimmedName.length < 2) {
      setWorkspaceError('Enter a company name (at least 2 characters).');
      return;
    }

    const slug = slugify(trimmedName);
    if (!slug) {
      setWorkspaceError('Use letters or numbers in your company name.');
      return;
    }

    setWorkspaceError(null);
    setCreatingWorkspace(true);
    try {
      await createCompany({
        name: trimmedName,
        slug,
      });
      setCompanyName('');
      setNewWorkspaceOpen(false);
    } catch (error) {
      setWorkspaceError(
        error instanceof Error
          ? error.message
          : 'Unable to create company workspace.'
      );
    } finally {
      setCreatingWorkspace(false);
    }
  };

  return (
    <ScreenContainer>
      <TopBar title="Profile" subtitle="Account, workspaces & settings" />

      <AppCard style={styles.profileCard}>
        <View style={styles.profileRow}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: palette.primaryMuted },
            ]}
          >
            <AppText variant="heading" tone="primary">
              {initials}
            </AppText>
          </View>
          <View style={styles.profileMeta}>
            <AppText variant="heading">{displayName}</AppText>
            <AppText variant="caption" tone="secondary">
              {user?.email ?? 'alex.morgan@apexlogistics.io'}
            </AppText>
          </View>
          {activeRole ? (
            <Badge label={ROLE_LABELS[activeRole]} tone="primary" />
          ) : null}
        </View>
      </AppCard>

      <AppCard style={styles.sectionCard}>
        <AppText variant="subtitle">Basic profile</AppText>
        <AppInput label="Full name" value={fullName} onChangeText={setFullName} autoComplete="name" />
        {profileMessage ? <AppText variant="caption" tone="success">{profileMessage}</AppText> : null}
        <AppButton label="Save profile" onPress={() => void authService.updateOwnProfile(fullName).then(() => setProfileMessage('Profile updated.')).catch((error: unknown) => setProfileMessage(error instanceof Error ? error.message : 'Unable to save profile.'))} />
      </AppCard>

      <AppCard style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <AppText variant="subtitle">Workspaces</AppText>
          <Pressable onPress={() => setNewWorkspaceOpen(true)}>
            <AppText variant="label" tone="primary">
              + New
            </AppText>
          </Pressable>
        </View>

        <View style={styles.list}>
          {memberships.map((m) => {
            const isSelected = activeCompany?.id === m.company_id;
            return (
              <Pressable
                key={m.id}
                onPress={() => void switchCompany(m.company_id)}
                style={[
                  styles.workspaceRow,
                  {
                    backgroundColor: isSelected
                      ? palette.primaryMuted
                      : palette.surfaceElevated,
                    borderColor: isSelected ? palette.primary : 'transparent',
                  },
                ]}
              >
                <View style={styles.workspaceInfo}>
                  <AppText
                    variant="label"
                    tone={isSelected ? 'primary' : 'default'}
                  >
                    {m.company.name}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {ROLE_LABELS[m.role]} • {m.company.plan_tier.toUpperCase()}
                  </AppText>
                </View>
                {isSelected ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={palette.primary}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      <AppCard style={styles.sectionCard}>
        <AppText variant="subtitle">Modules</AppText>
        {(
          [
            {
              label: 'Warehouses',
              icon: 'business-outline',
              route: '/modules/warehouses',
            },
            {
              label: 'Suppliers',
              icon: 'boat-outline',
              route: '/modules/suppliers',
            },
            {
              label: 'Team & Roles',
              icon: 'people-outline',
              route: '/modules/team',
            },
            {
              label: 'Low Stock Alerts',
              icon: 'notifications-outline',
              route: '/modules/alerts',
            },
          ] as const
        ).map((item) => (
          <Pressable
            key={item.route}
            onPress={() => router.push(item.route)}
            style={[
              styles.moduleRow,
              { borderBottomColor: palette.borderSubtle },
            ]}
          >
            <Ionicons name={item.icon} size={18} color={palette.primary} />
            <AppText variant="label" style={styles.moduleLabel}>
              {item.label}
            </AppText>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={palette.textMuted}
            />
          </Pressable>
        ))}
      </AppCard>

      <AppCard style={styles.sectionCard}>
        <AppText variant="subtitle">Appearance</AppText>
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

      <AppButton
        label="Sign Out"
        variant="danger"
        onPress={() => setSignOutConfirmOpen(true)}
      />

      <AppModal
        visible={newWorkspaceOpen}
        onClose={() => setNewWorkspaceOpen(false)}
        title="Create Workspace"
        subtitle="Add a new company tenant"
      >
        <AppInput
          label="Company Name"
          placeholder="e.g. Horizon Freight Inc."
          value={companyName}
          onChangeText={setCompanyName}
          error={workspaceError}
        />
        <AppButton
          label="Create Company"
          onPress={() => void handleCreateWorkspace()}
          isLoading={creatingWorkspace}
        />
      </AppModal>

      <ConfirmDialog
        visible={signOutConfirmOpen}
        title="Sign Out"
        message="Are you sure you want to sign out of InventoryPro?"
        confirmLabel="Sign Out"
        destructive
        onConfirm={() => {
          setSignOutConfirmOpen(false);
          void signOut();
        }}
        onCancel={() => setSignOutConfirmOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    padding: Spacing.md,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileMeta: {
    flex: 1,
    gap: 2,
  },
  sectionCard: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  list: {
    gap: Spacing.xs,
  },
  workspaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  workspaceInfo: {
    flex: 1,
    gap: 2,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  moduleLabel: {
    flex: 1,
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
});
