import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  Badge,
  ScreenContainer,
} from '@/components/ui';
import { ENV } from '@/constants/env';
import { Radii, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import type { CompanyRole } from '@/types';
import { validateEmail, validatePassword } from '@/utilities/validators';

export function SignInScreen() {
  const { palette } = useTheme();
  const { signIn } = useAuth();
  const params = useLocalSearchParams<{ role?: string }>();

  const [portal, setPortal] = useState<CompanyRole>(
    params.role === 'employee' ? 'employee' : 'admin'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAdminPortal = portal === 'admin';

  const switchPortal = (next: CompanyRole) => {
    setPortal(next);
    setErrorMessage(null);
  };

  const handleSignIn = async () => {
    const emailError = validateEmail(email);
    if (emailError) {
      setErrorMessage(emailError);
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setErrorMessage(passwordError);
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await signIn({ email, password, expectedRole: portal });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to sign in.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer keyboardAvoiding contentStyle={styles.container}>
      <View style={styles.header}>
        <View
          style={[styles.logoBox, { backgroundColor: palette.primaryMuted }]}
        >
          <Ionicons name="layers-outline" size={28} color={palette.primary} />
        </View>
        <AppText variant="title">InventoryPro</AppText>
        <AppText variant="body" tone="secondary" style={styles.centered}>
          Multi-company inventory & warehouse operations
        </AppText>
      </View>

      {!ENV.isSupabaseConfigured ? (
        <AppCard elevated style={styles.noticeCard}>
          <Badge label="Setup Required" tone="warning" />
          <AppText variant="caption" tone="secondary">
            Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
            in your .env file to enable authentication.
          </AppText>
        </AppCard>
      ) : null}

      {/* Separate Admin & Employee Login Selector */}
      <View
        style={[
          styles.portalSwitcher,
          {
            backgroundColor: palette.surfaceElevated,
            borderColor: palette.borderSubtle,
          },
        ]}
      >
        <Pressable
          onPress={() => switchPortal('admin')}
          accessibilityRole="tab"
          accessibilityState={{ selected: isAdminPortal }}
          style={[
            styles.portalTab,
            isAdminPortal && {
              backgroundColor: palette.surface,
              borderColor: palette.primary,
            },
          ]}
        >
          <Ionicons
            name="shield-checkmark-outline"
            size={18}
            color={isAdminPortal ? palette.primary : palette.textSecondary}
          />
          <AppText
            variant="label"
            tone={isAdminPortal ? 'primary' : 'secondary'}
          >
            Admin Login
          </AppText>
        </Pressable>

        <Pressable
          onPress={() => switchPortal('employee')}
          accessibilityRole="tab"
          accessibilityState={{ selected: !isAdminPortal }}
          style={[
            styles.portalTab,
            !isAdminPortal && {
              backgroundColor: palette.surface,
              borderColor: palette.primary,
            },
          ]}
        >
          <Ionicons
            name="person-outline"
            size={18}
            color={!isAdminPortal ? palette.primary : palette.textSecondary}
          />
          <AppText
            variant="label"
            tone={!isAdminPortal ? 'primary' : 'secondary'}
          >
            Employee Login
          </AppText>
        </Pressable>
      </View>

      <AppCard style={styles.formCard}>
        <View style={styles.cardHeader}>
          <AppText variant="heading">
            {isAdminPortal ? 'Admin Sign In' : 'Employee Sign In'}
          </AppText>
          <Badge
            label={isAdminPortal ? 'Company Admin' : 'Invite Only'}
            tone={isAdminPortal ? 'primary' : 'neutral'}
          />
        </View>

        <AppText variant="caption" tone="secondary">
          {isAdminPortal
            ? 'Manage products, warehouses, inventory, and invite employees.'
            : 'Sign in with the email invited by your company Admin.'}
        </AppText>

        <AppInput
          label={isAdminPortal ? 'Admin Email' : 'Work Email'}
          placeholder={
            isAdminPortal ? 'admin@company.com' : 'employee@company.com'
          }
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          leftIcon={
            <Ionicons
              name="mail-outline"
              size={18}
              color={palette.textSecondary}
            />
          }
        />

        <AppInput
          label="Password"
          placeholder="Enter your password"
          isPassword
          autoComplete="password"
          value={password}
          onChangeText={setPassword}
          leftIcon={
            <Ionicons
              name="lock-closed-outline"
              size={18}
              color={palette.textSecondary}
            />
          }
        />

        {errorMessage ? (
          <AppText variant="caption" tone="danger">
            {errorMessage}
          </AppText>
        ) : null}

        <AppButton
          label={
            isAdminPortal ? 'Sign In as Admin' : 'Sign In as Employee'
          }
          onPress={() => void handleSignIn()}
          isLoading={isSubmitting}
        />

        <View style={styles.linksRow}>
          <Link href="/(auth)/forgot-password" asChild>
            <AppText variant="label" tone="primary">
              Forgot password?
            </AppText>
          </Link>

          {isAdminPortal ? (
            <Link href="/(auth)/sign-up" asChild>
              <AppText variant="label" tone="primary">
                Create admin account
              </AppText>
            </Link>
          ) : null}
        </View>

        {!isAdminPortal ? (
          <AppCard elevated style={styles.inviteNotice}>
            <View style={styles.inviteRow}>
              <Ionicons
                name="mail-open-outline"
                size={18}
                color={palette.primary}
              />
              <AppText variant="caption" tone="secondary" style={styles.flex}>
                Employees cannot create accounts directly. Ask your company
                Admin to invite your email from the Employees module.
              </AppText>
            </View>
          </AppCard>
        ) : null}
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  centered: {
    textAlign: 'center',
  },
  logoBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  noticeCard: {
    gap: Spacing.xs,
  },
  portalSwitcher: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 4,
  },
  portalTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  formCard: {
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.xs,
  },
  inviteNotice: {
    padding: Spacing.md,
  },
  inviteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
