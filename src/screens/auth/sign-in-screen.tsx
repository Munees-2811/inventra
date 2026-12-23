import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';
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
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { validateEmail, validatePassword } from '@/utilities/validators';

export function SignInScreen() {
  const { palette } = useTheme();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      await signIn({ email, password });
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
        <AppText variant="body" tone="secondary">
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

      <AppCard style={styles.formCard}>
        <AppText variant="heading">Sign in</AppText>

        <AppInput
          label="Work Email"
          placeholder="you@company.com"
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
          label="Sign In"
          onPress={() => void handleSignIn()}
          isLoading={isSubmitting}
        />

        <View style={styles.linksRow}>
          <Link href="/(auth)/forgot-password" asChild>
            <AppText variant="label" tone="primary">
              Forgot password?
            </AppText>
          </Link>
          <Link href="/(auth)/sign-up" asChild>
            <AppText variant="label" tone="primary">
              Create account
            </AppText>
          </Link>
        </View>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    gap: Spacing.xl,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.xs,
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
  formCard: {
    gap: Spacing.md,
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
});
