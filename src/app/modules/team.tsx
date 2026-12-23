import React from 'react';

import { RoleGuard } from '@/components/navigation/role-guard';
import { TeamScreen } from '@/screens/modules/team-screen';

export default function TeamRoute() {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <TeamScreen />
    </RoleGuard>
  );
}
