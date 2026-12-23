import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';

import { AppButton, AppCard, AppText, ScreenContainer } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import type { CompanyRole } from '@/types';

interface RoleGuardProps {
  allowedRoles: CompanyRole[];
  children: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { palette } = useTheme();
  const { activeRole, isLoading } = useTenant();

  if (isLoading) {
    return null;
  }

  if (!activeRole || !allowedRoles.includes(activeRole)) {
    return (
      <ScreenContainer scroll={false} contentStyle={styles.container}>
        <AppCard style={styles.card}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: palette.dangerMuted },
            ]}
          >
            <ShieldAlert size={28} color={palette.danger} />
          </View>
          <AppText variant="heading" style={styles.center}>
            Access Restricted
          </AppText>
          <AppText variant="body" tone="secondary" style={styles.center}>
            You do not have permission to open this section. This route is
            protected by role-based access control and Supabase security
            policies.
          </AppText>
          <AppButton
            label="Back to Dashboard"
            onPress={() => router.replace('/(tabs)')}
            style={styles.button}
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  button: {
    alignSelf: 'stretch',
    marginTop: Spacing.xs,
  },
});
