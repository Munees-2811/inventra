import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppButton, AppCard, AppInput, AppText, ScreenContainer } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { ENV } from '@/constants/env';
import { useAuth } from '@/hooks/use-auth';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import { companyService } from '@/services/company.service';
import { authService } from '@/services/auth.service';

type TeamMember = { user_id: string; role: 'admin' | 'employee'; status: 'active' | 'invited' | 'suspended'; profile: { full_name: string | null; email: string } | null };
type Warehouse = { id: string; name: string; code: string };

export function TeamScreen() {
  const { palette } = useTheme();
  const { activeCompany, activeRole } = useTenant();
  const { user } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouses, setSelectedWarehouses] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!activeCompany || !ENV.isSupabaseConfigured) return;
    const [team, sites] = await Promise.all([companyService.getMembers(activeCompany.id), companyService.getWarehouses(activeCompany.id)]);
    setMembers(team as TeamMember[]);
    setWarehouses(sites as Warehouse[]);
  }, [activeCompany]);

  useEffect(() => { void Promise.resolve().then(refresh).catch(() => setMessage('Unable to load company employees.')); }, [refresh]);

  const invite = async () => {
    if (!activeCompany || !name.trim() || !email.trim()) { setMessage('Enter the employee name and email.'); return; }
    setBusy(true); setMessage(null);
    try {
      await companyService.inviteEmployee({ companyId: activeCompany.id, fullName: name.trim(), email: email.trim(), warehouseIds: selectedWarehouses });
      setName(''); setEmail(''); setSelectedWarehouses([]);
      setMessage('Invitation sent. The employee will get an email to set their password.');
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not invite employee.');
    } finally { setBusy(false); }
  };

  const toggleStatus = async (member: TeamMember) => {
    if (!activeCompany || member.user_id === user?.id) return;
    setBusy(true);
    try { await companyService.setMemberStatus(activeCompany.id, member.user_id, member.status === 'active' ? 'suspended' : 'active'); await refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not update employee.'); }
    finally { setBusy(false); }
  };

  if (activeRole !== 'admin') return <ScreenContainer><AppText variant="heading">Admin access required</AppText></ScreenContainer>;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}><Ionicons name="arrow-back" size={22} color={palette.text} /></Pressable>
        <AppText variant="heading">Employees</AppText>
      </View>
      <AppCard style={styles.form}>
        <AppText variant="subtitle">Invite employee</AppText>
        <AppInput label="Full name" value={name} onChangeText={setName} autoComplete="name" />
        <AppInput label="Work email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        {warehouses.map((warehouse) => {
          const selected = selectedWarehouses.includes(warehouse.id);
          return <Pressable key={warehouse.id} onPress={() => setSelectedWarehouses((prev) => selected ? prev.filter((id) => id !== warehouse.id) : [...prev, warehouse.id])} style={styles.warehouseRow}>
            <Ionicons name={selected ? 'checkbox' : 'square-outline'} size={20} color={palette.primary} />
            <AppText variant="body">Assign {warehouse.name}</AppText>
          </Pressable>;
        })}
        {message ? <AppText variant="caption" tone={message.startsWith('Invitation sent') ? 'success' : 'danger'}>{message}</AppText> : null}
        <AppButton label="Send invitation" onPress={() => void invite()} isLoading={busy} />
      </AppCard>
      <AppText variant="heading">Company accounts</AppText>
      {members.map((member) => (
        <AppCard key={member.user_id} style={styles.member}>
          <View style={styles.memberText}>
            <AppText variant="subtitle">{member.profile?.full_name || member.profile?.email || 'Employee'}</AppText>
            <AppText variant="caption" tone="secondary">{member.role === 'admin' ? 'Admin' : 'Employee'} · {member.status}</AppText>
          </View>
          {member.role === 'employee' ? <AppButton label={member.status === 'active' ? 'Deactivate' : 'Activate'} variant="secondary" onPress={() => void toggleStatus(member)} disabled={busy} /> : null}
          {member.role === 'employee' && member.profile?.email ? <AppButton label="Reset password" variant="ghost" onPress={() => void authService.resetPassword(member.profile!.email).then(() => setMessage('Password reset email sent.')).catch((error: unknown) => setMessage(error instanceof Error ? error.message : 'Unable to send reset email.'))} disabled={busy} /> : null}
        </AppCard>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md }, form: { gap: Spacing.md }, warehouseRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xs }, member: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.md }, memberText: { flex: 1, gap: 2 } });
