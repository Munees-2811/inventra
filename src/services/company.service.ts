import { ENV } from '@/constants/env';
import type { Company, CompanyMembership, CreateCompanyInput } from '@/types';

import { supabase } from './supabase';

export const companyService = {
  async getWarehouses(companyId: string) {
    const { data, error } = await supabase.from('warehouses').select('id,name,code').eq('company_id', companyId).order('name');
    if (error) throw error;
    return data ?? [];
  },

  async getMembers(companyId: string) {
    const { data, error } = await supabase.from('company_members').select('*').eq('company_id', companyId).order('created_at');
    if (error) throw error;
    const members = data ?? [];
    const ids = members.map((member) => member.user_id);
    if (!ids.length) return [];
    const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id,email,full_name').in('id', ids);
    if (profilesError) throw profilesError;
    return members.map((member) => ({ ...member, profile: profiles?.find((profile) => profile.id === member.user_id) ?? null }));
  },

  async getAuditLogs(companyId: string) {
    const { data, error } = await supabase.from('audit_logs').select('id,actor_id,action,table_name,record_id,created_at')
      .eq('company_id', companyId).order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    return data ?? [];
  },

  async setMemberStatus(companyId: string, userId: string, status: 'active' | 'suspended') {
    const { error } = await supabase.from('company_members').update({ status }).eq('company_id', companyId).eq('user_id', userId).eq('role', 'employee');
    if (error) throw error;
  },

  async inviteEmployee(input: { companyId: string; email: string; fullName: string; warehouseIds: string[] }) {
    const { data, error } = await supabase.functions.invoke('invite-employee', { body: input });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
  },

  async getAssignedWarehouses(companyId: string, userId: string) {
    const { data: assignments, error } = await supabase.from('employee_warehouse_assignments')
      .select('warehouse_id').eq('company_id', companyId).eq('user_id', userId);
    if (error) throw error;
    const ids = (assignments ?? []).map((row) => row.warehouse_id);
    if (!ids.length) return [];
    const { data: warehouses, error: warehouseError } = await supabase.from('warehouses')
      .select('id,name,code').eq('company_id', companyId).in('id', ids);
    if (warehouseError) throw warehouseError;
    return warehouses ?? [];
  },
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
      if (error.code === '23505') {
        throw new Error(
          `A company workspace with the slug "${input.slug}" already exists. Try a different name.`
        );
      }
      throw new Error(error.message || 'Unable to create company workspace.');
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
