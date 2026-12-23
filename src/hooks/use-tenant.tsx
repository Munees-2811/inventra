import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { ENV } from '@/constants/env';
import { getPermissionsForRole } from '@/constants/roles';
import { MOCK_MEMBERSHIPS } from '@/data/mock-inventory';
import { companyService } from '@/services/company.service';
import type {
  Company,
  CompanyMembership,
  CreateCompanyInput,
  TenantState,
} from '@/types';

import { useAuth } from './use-auth';

interface TenantContextValue extends TenantState {
  switchCompany: (companyId: string) => Promise<void>;
  createCompany: (input: CreateCompanyInput) => Promise<Company>;
  refreshMemberships: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | null>(null);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, isAuthenticated } = useAuth();
  const [memberships, setMemberships] = useState<CompanyMembership[]>(
    ENV.isSupabaseConfigured ? [] : MOCK_MEMBERSHIPS
  );
  const [activeCompanyId, setActiveCompanyId] = useState<string | null>(
    ENV.isSupabaseConfigured ? null : (MOCK_MEMBERSHIPS[0]?.company_id ?? null)
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const userId = user?.id ?? null;
  const defaultCompanyId = profile?.default_company_id ?? null;

  const fetchAndApplyMemberships = useCallback(
    async (targetUserId: string, preferredCompanyId: string | null) => {
      const list = await companyService.getUserMemberships(targetUserId);
      setMemberships(list);
      setActiveCompanyId((current) => {
        if (current && list.some((m) => m.company_id === current)) {
          return current;
        }
        if (
          preferredCompanyId &&
          list.some((m) => m.company_id === preferredCompanyId)
        ) {
          return preferredCompanyId;
        }
        return list[0]?.company_id ?? null;
      });
    },
    []
  );

  const refreshMemberships = useCallback(async () => {
    if (!ENV.isSupabaseConfigured) {
      setMemberships(MOCK_MEMBERSHIPS);
      return;
    }

    if (!userId) {
      setMemberships([]);
      setActiveCompanyId(null);
      return;
    }

    setIsLoading(true);
    try {
      await fetchAndApplyMemberships(userId, defaultCompanyId);
    } catch {
      setMemberships([]);
    } finally {
      setIsLoading(false);
    }
  }, [defaultCompanyId, fetchAndApplyMemberships, userId]);

  useEffect(() => {
    if (!ENV.isSupabaseConfigured || !isAuthenticated || !userId) {
      return;
    }

    let cancelled = false;

    Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setIsLoading(true);
        }
        return fetchAndApplyMemberships(userId, defaultCompanyId);
      })
      .catch(() => {
        if (!cancelled) {
          setMemberships([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [defaultCompanyId, fetchAndApplyMemberships, isAuthenticated, userId]);

  const switchCompany = useCallback(
    async (companyId: string) => {
      setActiveCompanyId(companyId);
      if (ENV.isSupabaseConfigured && userId) {
        await companyService.setDefaultCompany(userId, companyId);
      }
    },
    [userId]
  );

  const createCompany = useCallback(
    async (input: CreateCompanyInput) => {
      if (!ENV.isSupabaseConfigured) {
        const newCompany: Company = {
          id: `comp-${Date.now()}`,
          name: input.name.trim(),
          slug: input.slug.trim(),
          currency: input.currency ?? 'USD',
          timezone: input.timezone ?? 'UTC',
          plan_tier: 'starter',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        const newMembership: CompanyMembership = {
          id: `mem-${Date.now()}`,
          company_id: newCompany.id,
          user_id: userId ?? 'demo-user-001',
          role: 'owner',
          status: 'active',
          created_at: newCompany.created_at,
          updated_at: newCompany.updated_at,
          company: newCompany,
        };
        setMemberships((prev) => [...prev, newMembership]);
        setActiveCompanyId(newCompany.id);
        return newCompany;
      }

      const company = await companyService.createCompany(input);
      await refreshMemberships();
      setActiveCompanyId(company.id);
      return company;
    },
    [refreshMemberships, userId]
  );

  const value = useMemo<TenantContextValue>(() => {
    const scopedMemberships = isAuthenticated && userId ? memberships : [];
    const scopedCompanyId = isAuthenticated && userId ? activeCompanyId : null;
    const activeMembership =
      scopedMemberships.find((m) => m.company_id === scopedCompanyId) ?? null;
    const activeCompany = activeMembership?.company ?? null;
    const activeRole = activeMembership?.role ?? null;

    return {
      memberships: scopedMemberships,
      activeCompany,
      activeRole,
      permissions: getPermissionsForRole(activeRole),
      isLoading: isAuthenticated && userId ? isLoading : false,
      switchCompany,
      createCompany,
      refreshMemberships,
    };
  }, [
    activeCompanyId,
    createCompany,
    isAuthenticated,
    isLoading,
    memberships,
    refreshMemberships,
    switchCompany,
    userId,
  ]);

  return (
    <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
  );
}

export function useTenant(): TenantContextValue {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error('useTenant must be used within TenantProvider');
  }
  return context;
}
