import React from 'react';

import { AppCard, EmptyState, ScreenContainer } from '@/components/ui';
import { ENV } from '@/constants/env';
import { useTenant } from '@/hooks/use-tenant';

import { AdminProductsScreen } from './admin-products-screen';
import { EmployeeProductsScreen } from './employee-products-screen';

export function ProductsScreen() {
  const { activeCompany, activeRole, isLoading } = useTenant();

  if (!ENV.isSupabaseConfigured) {
    return (
      <ScreenContainer>
        <AppCard>
          <EmptyState
            icon="cloud-offline-outline"
            title="Supabase not configured"
            description="Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env file to manage real products and inventory."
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
            icon="cube-outline"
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
            description="Select or create a company workspace in your Profile to access products."
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  if (activeRole === 'admin') {
    return <AdminProductsScreen />;
  }

  return <EmployeeProductsScreen />;
}
