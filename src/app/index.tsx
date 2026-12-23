import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';

import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';

export default function IndexRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const { palette } = useTheme();

  if (isLoading) {
    return (
      <View
        style={[styles.container, { backgroundColor: palette.background }]}
      >
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/(auth)/sign-in" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
