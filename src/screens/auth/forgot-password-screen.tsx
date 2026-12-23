import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  ScreenContainer,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { authService } from '@/services/auth.service';
import { validateEmail } from '@/utilities/validators';

export function ForgotPasswordScreen() {
  const { palette } = useTheme();
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleReset = async () => {
    const emailError = validateEmail(email);
    if (emailError) {
      setErrorMessage(emailError);
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await authService.resetPassword(email);
      setSent(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to send reset instructions.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer keyboardAvoiding contentStyle={styles.container}>
      <View style={styles.header}>
        <AppText variant="title">Reset password</AppText>
        <AppText variant="body" tone="secondary">
          Enter your work email and we will send a recovery link.
        </AppText>
      </View>

      <AppCard style={styles.formCard}>
        <AppInput
          label="Work Email"
          placeholder="you@company.com"
          autoCapitalize="none"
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

        {errorMessage ? (
          <AppText variant="caption" tone="danger">
            {errorMessage}
          </AppText>
        ) : null}

        {sent ? (
          <AppText variant="caption" tone="success">
            Password reset link sent. Check your inbox.
          </AppText>
        ) : null}

        <AppButton
          label="Send Reset Link"
          onPress={() => void handleReset()}
          isLoading={isSubmitting}
        />

        <Link href="/(auth)/sign-in" asChild>
          <AppText variant="label" tone="primary" style={styles.backLink}>
            Back to Sign In
          </AppText>
        </Link>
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
  backLink: {
    textAlign: 'center',
    paddingTop: Spacing.xs,
  },
});
