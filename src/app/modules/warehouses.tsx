import React from 'react';

import { RoleGuard } from '@/components/navigation/role-guard';
import { WarehousesScreen } from '@/screens/modules/warehouses-screen';

export default function WarehousesRoute() {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <WarehousesScreen />
    </RoleGuard>
  );
}
