import React from 'react';

import { AppCard, EmptyState, ScreenContainer } from '@/components/ui';
import { ENV } from '@/constants/env';
import { useTenant } from '@/hooks/use-tenant';

import { AdminTransactionsScreen } from './admin-transactions-screen';
import { EmployeeTransactionsScreen } from './employee-transactions-screen';

export function TransactionsScreen() {
  const { activeCompany, activeRole, isLoading } = useTenant();

  if (!ENV.isSupabaseConfigured) {
    return (
      <ScreenContainer>
        <AppCard>
          <EmptyState
            icon="cloud-offline-outline"
            title="Supabase not configured"
            description="Connect your Supabase project in .env to view real stock movement history."
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  if (isLoading) {
    return (
      <ScreenContainer>
        <AppCard>
          <EmptyState
            icon="swap-horizontal-outline"
            title="Loading workspace..."
            description="Checking your company role and warehouse access."
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  if (!activeCompany || !activeRole) {
    return (
      <ScreenContainer>
        <AppCard>
          <EmptyState
            icon="business-outline"
            title="No active company"
            description="Select or create a company workspace in your Profile to view stock movements."
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  if (activeRole === 'admin') {
    return <AdminTransactionsScreen />;
  }

  return <EmployeeTransactionsScreen />;
}
