import React from 'react';

import { DashboardScreen } from '@/screens/dashboard/dashboard-screen';
import { AdminDashboardScreen } from '@/screens/dashboard/admin-dashboard-screen';
import { EmployeeDashboardScreen } from '@/screens/dashboard/employee-dashboard-screen';
import { useTenant } from '@/hooks/use-tenant';

export default function DashboardRoute() {
  const { activeRole, isLoading } = useTenant();
  if (isLoading) return null;
  if (activeRole === 'admin') return <AdminDashboardScreen />;
  if (activeRole === 'employee') return <EmployeeDashboardScreen />;
  return <DashboardScreen />;
}
