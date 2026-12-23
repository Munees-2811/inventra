import React from 'react';

import { RoleGuard } from '@/components/navigation/role-guard';
import { SuppliersScreen } from '@/screens/modules/suppliers-screen';

export default function SuppliersRoute() {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <SuppliersScreen />
    </RoleGuard>
  );
}
