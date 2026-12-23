import type { Company, CompanyMembership, CompanyRole } from './database';

export interface RolePermissions {
  canManageCompany: boolean;
  canManageMembers: boolean;
  canManageWarehouses: boolean;
  canManageProducts: boolean;
  canRecordMovements: boolean;
  canViewReports: boolean;
}

export interface CreateCompanyInput {
  name: string;
  slug: string;
  currency?: string;
  timezone?: string;
}

export interface TenantState {
  memberships: CompanyMembership[];
  activeCompany: Company | null;
  activeRole: CompanyRole | null;
  permissions: RolePermissions;
  isLoading: boolean;
}
