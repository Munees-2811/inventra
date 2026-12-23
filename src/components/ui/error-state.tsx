import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { AppButton } from './app-button';
import { AppCard } from './app-card';
import { AppText } from './app-text';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  retryLabel = 'Try Again',
}: ErrorStateProps) {
  const { palette } = useTheme();

  return (
    <AppCard style={styles.card}>
      <View style={styles.content}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: palette.dangerMuted },
          ]}
        >
          <Ionicons
            name="alert-circle-outline"
            size={28}
            color={palette.danger}
          />
        </View>
        <AppText variant="subtitle" style={styles.centered}>
          {title}
        </AppText>
        <AppText variant="body" tone="secondary" style={styles.centered}>
          {message}
        </AppText>
        {onRetry ? (
          <AppButton
            label={retryLabel}
            variant="outline"
            onPress={onRetry}
            leftIcon={
              <Ionicons
                name="refresh-outline"
                size={16}
                color={palette.text}
              />
            }
            style={styles.button}
          />
        ) : null}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: Spacing.xl,
  },
  content: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  centered: {
    textAlign: 'center',
  },
  button: {
    marginTop: Spacing.xs,
  },
});
