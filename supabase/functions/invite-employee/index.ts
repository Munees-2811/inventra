// @ts-nocheck Edge Functions run on Deno; the mobile TypeScript compiler does not load Deno URL imports.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return Response.json({ error: 'Authentication required' }, { status: 401, headers: corsHeaders });

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return Response.json({ error: 'Server is not configured' }, { status: 500, headers: corsHeaders });

  const callerClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: userError } = await callerClient.auth.getUser();
  if (userError || !user) return Response.json({ error: 'Invalid session' }, { status: 401, headers: corsHeaders });

  let payload: { companyId?: string; email?: string; fullName?: string; warehouseIds?: string[] };
  try { payload = await request.json(); } catch { return Response.json({ error: 'Invalid request body' }, { status: 400, headers: corsHeaders }); }
  const companyId = payload.companyId?.trim();
  const email = payload.email?.trim().toLowerCase();
  const fullName = payload.fullName?.trim();
  const warehouseIds = Array.isArray(payload.warehouseIds) ? [...new Set(payload.warehouseIds)] : [];
  if (!companyId || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !fullName || fullName.length > 120) {
    return Response.json({ error: 'Company, valid email, and employee name are required' }, { status: 400, headers: corsHeaders });
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: membership, error: membershipError } = await admin.from('company_members').select('role,status')
    .eq('company_id', companyId).eq('user_id', user.id).maybeSingle();
  if (membershipError || membership?.role !== 'admin' || membership.status !== 'active') {
    return Response.json({ error: 'Company admin access required' }, { status: 403, headers: corsHeaders });
  }

  if (warehouseIds.length) {
    const { data: warehouses, error } = await admin.from('warehouses').select('id').eq('company_id', companyId).in('id', warehouseIds);
    if (error || warehouses?.length !== warehouseIds.length) return Response.json({ error: 'One or more warehouses are outside this company' }, { status: 400, headers: corsHeaders });
  }

  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, { data: { full_name: fullName } });
  if (inviteError || !invited.user) return Response.json({ error: inviteError?.message ?? 'Invitation failed' }, { status: 400, headers: corsHeaders });

  const { error: memberError } = await admin.from('company_members').upsert({
    company_id: companyId, user_id: invited.user.id, role: 'employee', status: 'invited',
  }, { onConflict: 'company_id,user_id' });
  if (memberError) return Response.json({ error: 'Invite sent but membership setup failed' }, { status: 500, headers: corsHeaders });

  if (warehouseIds.length) {
    const rows = warehouseIds.map((warehouseId) => ({ company_id: companyId, user_id: invited.user.id, warehouse_id: warehouseId, assigned_by: user.id }));
    const { error } = await admin.from('employee_warehouse_assignments').upsert(rows, { onConflict: 'company_id,user_id,warehouse_id' });
    if (error) return Response.json({ error: 'Invite sent but warehouse assignment failed' }, { status: 500, headers: corsHeaders });
  }

  return Response.json({ invited: true }, { status: 200, headers: corsHeaders });
});
