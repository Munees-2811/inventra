import React from 'react';

import { AppCard, EmptyState, ScreenContainer } from '@/components/ui';
import { ENV } from '@/constants/env';
import { useTenant } from '@/hooks/use-tenant';

import { AdminScanScreen } from './admin-scan-screen';
import { EmployeeScanScreen } from './employee-scan-screen';

export function ScanScreen() {
  const { activeCompany, activeRole, isLoading } = useTenant();

  if (!ENV.isSupabaseConfigured) {
    return (
      <ScreenContainer>
        <AppCard>
          <EmptyState
            icon="cloud-offline-outline"
            title="Supabase not configured"
            description="Connect your Supabase project in .env to scan barcodes and record stock movements."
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
            icon="scan-outline"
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
            description="Select or create a company workspace in your Profile to run stock operations."
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  if (activeRole === 'admin') {
    return <AdminScanScreen />;
  }

  return <EmployeeScanScreen />;
}
