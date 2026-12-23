import type { CompanyRole, RolePermissions } from '@/types';

const DEFAULT_PERMISSIONS: RolePermissions = {
  canManageCompany: false,
  canManageMembers: false,
  canManageWarehouses: false,
  canManageProducts: false,
  canRecordMovements: false,
  canViewReports: false,
};

const ROLE_PERMISSION_MAP: Record<CompanyRole, RolePermissions> = {
  owner: {
    canManageCompany: true,
    canManageMembers: true,
    canManageWarehouses: true,
    canManageProducts: true,
    canRecordMovements: true,
    canViewReports: true,
  },
  admin: {
    canManageCompany: true,
    canManageMembers: true,
    canManageWarehouses: true,
    canManageProducts: true,
    canRecordMovements: true,
    canViewReports: true,
  },
  manager: {
    canManageCompany: false,
    canManageMembers: false,
    canManageWarehouses: true,
    canManageProducts: true,
    canRecordMovements: true,
    canViewReports: true,
  },
  staff: {
    canManageCompany: false,
    canManageMembers: false,
    canManageWarehouses: false,
    canManageProducts: false,
    canRecordMovements: true,
    canViewReports: false,
  },
};

export function getPermissionsForRole(role: CompanyRole | null): RolePermissions {
  if (!role) {
    return DEFAULT_PERMISSIONS;
  }
  return ROLE_PERMISSION_MAP[role];
}

export const ROLE_LABELS: Record<CompanyRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
};
