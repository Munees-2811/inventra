import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TopBar } from '@/components/navigation/top-bar';
import { AppCard, AppText, ScreenContainer } from '@/components/ui';
import { ENV } from '@/constants/env';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTenant } from '@/hooks/use-tenant';
import { companyService } from '@/services/company.service';

type AssignedWarehouse = { id: string; name: string; code: string };

export function EmployeeDashboardScreen() {
  const { user } = useAuth();
  const { activeCompany } = useTenant();
  const [warehouses, setWarehouses] = useState<AssignedWarehouse[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!ENV.isSupabaseConfigured || !user?.id || !activeCompany?.id) return;
    let alive = true;
    void Promise.resolve()
      .then(() => {
        if (alive) setLoading(true);
        return companyService.getAssignedWarehouses(activeCompany.id, user.id);
      })
      .then((rows) => {
        if (alive) setWarehouses(rows as AssignedWarehouse[]);
      })
      .catch(() => {
        if (alive) setWarehouses([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeCompany?.id, user?.id]);

  return (
    <ScreenContainer>
      <TopBar
        title="Employee Dashboard"
        subtitle={activeCompany?.name ?? 'Your assigned warehouse access'}
      />
      {loading ? <AppText variant="body">Loading warehouses…</AppText> : null}
      {!loading && warehouses.length === 0 ? (
        <AppCard>
          <AppText variant="body">
            No warehouse has been assigned to your account yet.
          </AppText>
        </AppCard>
      ) : null}
      {warehouses.map((warehouse) => (
        <AppCard key={warehouse.id} style={styles.card}>
          <AppText variant="heading">{warehouse.name}</AppText>
          <AppText variant="caption" tone="secondary">
            Warehouse code: {warehouse.code}
          </AppText>
        </AppCard>
      ))}
      <View>
        <AppText variant="caption" tone="secondary">
          Your company role and assigned warehouses are enforced by Supabase
          access policies.
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ card: { gap: Spacing.xs } });
