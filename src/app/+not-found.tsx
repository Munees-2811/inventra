import React from 'react';
import { StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { AppButton, AppText, ScreenContainer } from '@/components/ui';
import { Spacing } from '@/constants/theme';

export default function NotFoundScreen() {
  return (
    <ScreenContainer scroll={false} contentStyle={styles.container}>
      <AppText variant="title">Page not found</AppText>
      <AppText variant="body" tone="secondary" style={styles.description}>
        The screen you requested does not exist in InventoryPro.
      </AppText>
      <AppButton
        label="Go to Home"
        onPress={() => router.replace('/')}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  description: {
    textAlign: 'center',
  },
});
