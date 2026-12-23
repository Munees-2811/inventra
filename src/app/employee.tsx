import React from 'react';
import { Redirect } from 'expo-router';
import { EmployeeDashboardScreen } from '@/screens/dashboard/employee-dashboard-screen';
import { useTenant } from '@/hooks/use-tenant';
import { DashboardScreen } from '@/screens/dashboard/dashboard-screen';
export default function EmployeeRoute() {
  const { activeRole, isLoading } = useTenant();
  if (isLoading) return null;
  if (activeRole === 'employee') return <EmployeeDashboardScreen />;
  if (activeRole === 'admin') return <Redirect href="/admin" />;
  return <DashboardScreen />;
}
