import { ENV } from '@/constants/env';
import type { Company, CompanyMembership, CreateCompanyInput } from '@/types';

import { supabase } from './supabase';

export const companyService = {
  async getUserMemberships(userId: string): Promise<CompanyMembership[]> {
    if (!ENV.isSupabaseConfigured) {
      return [];
    }

    const { data, error } = await supabase
      .from('company_members')
      .select('*, company:companies(*)')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: true });

    if (error) {
      throw error;
    }

    return (data ?? []) as unknown as CompanyMembership[];
  },

  async createCompany(input: CreateCompanyInput): Promise<Company> {
    if (!ENV.isSupabaseConfigured) {
      throw new Error(
        'Supabase is not configured. Add your project credentials in .env first.'
      );
    }

    const { data, error } = await supabase.rpc('create_company_with_owner', {
      p_name: input.name,
      p_slug: input.slug,
      p_currency: input.currency ?? 'USD',
      p_timezone: input.timezone ?? 'UTC',
    });

    if (error) {
      throw error;
    }

    return data;
  },

  async setDefaultCompany(userId: string, companyId: string): Promise<void> {
    if (!ENV.isSupabaseConfigured) {
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ default_company_id: companyId })
      .eq('id', userId);

    if (error) {
      throw error;
    }
  },
};
