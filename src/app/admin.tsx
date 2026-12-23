import React from 'react';
import { Redirect } from 'expo-router';
import { AdminDashboardScreen } from '@/screens/dashboard/admin-dashboard-screen';
import { useTenant } from '@/hooks/use-tenant';
import { DashboardScreen } from '@/screens/dashboard/dashboard-screen';
export default function AdminRoute() {
  const { activeRole, isLoading } = useTenant();
  if (isLoading) return null;
  if (activeRole === 'admin') return <AdminDashboardScreen />;
  if (activeRole === 'employee') return <Redirect href="/employee" />;
  return <DashboardScreen />;
}
