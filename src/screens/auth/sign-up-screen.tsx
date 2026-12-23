import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  ScreenContainer,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { validateEmail, validatePassword } from '@/utilities/validators';

export function SignUpScreen() {
  const { palette } = useTheme();
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSignUp = async () => {
    if (fullName.trim().length < 2) {
      setErrorMessage('Enter your full name.');
      return;
    }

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
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const result = await signUp({ fullName, email, password });
      if (result.needsEmailVerification) {
        setSuccessMessage(
          'Account created. Check your inbox to verify your email before signing in.'
        );
      } else {
        router.replace('/(tabs)');
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to create account.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer keyboardAvoiding contentStyle={styles.container}>
      <View style={styles.header}>
        <AppText variant="title">Create your account</AppText>
        <AppText variant="body" tone="secondary">
          Start managing inventory across warehouses and teams
        </AppText>
      </View>

      <AppCard style={styles.formCard}>
        <AppInput
          label="Full Name"
          placeholder="Alex Morgan"
          autoComplete="name"
          value={fullName}
          onChangeText={setFullName}
          leftIcon={
            <Ionicons
              name="person-outline"
              size={18}
              color={palette.textSecondary}
            />
          }
        />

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
          placeholder="Minimum 8 characters"
          isPassword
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

        {successMessage ? (
          <AppText variant="caption" tone="success">
            {successMessage}
          </AppText>
        ) : null}

        <AppButton
          label="Create Account"
          onPress={() => void handleSignUp()}
          isLoading={isSubmitting}
        />

        <View style={styles.footerRow}>
          <AppText variant="body" tone="secondary">
            Already have an account?{' '}
          </AppText>
          <Link href="/(auth)/sign-in" asChild>
            <AppText variant="label" tone="primary">
              Sign in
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
    gap: Spacing.xs,
  },
  formCard: {
    gap: Spacing.md,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: Spacing.xs,
  },
});
