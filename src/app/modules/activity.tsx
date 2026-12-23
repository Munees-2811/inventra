import React from 'react';

import { RoleGuard } from '@/components/navigation/role-guard';
import { ActivityScreen } from '@/screens/activity/activity-screen';

export default function ActivityRoute() {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <ActivityScreen />
    </RoleGuard>
  );
}
