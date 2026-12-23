import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppCard, AppText, EmptyState, ScreenContainer } from '@/components/ui';
import { ENV } from '@/constants/env';
import { Spacing } from '@/constants/theme';
import { useTenant } from '@/hooks/use-tenant';
import { companyService } from '@/services/company.service';

type AuditEntry = { id: string; actor_id: string | null; action: string; table_name: string; record_id: string | null; created_at: string };

export function ActivityScreen() {
  const { activeCompany, activeRole } = useTenant();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!activeCompany || !ENV.isSupabaseConfigured) return;
    try { setEntries(await companyService.getAuditLogs(activeCompany.id) as AuditEntry[]); setError(null); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to load activity.'); }
  }, [activeCompany]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  if (activeRole !== 'admin') return <ScreenContainer><AppText variant="heading">Admin access required</AppText></ScreenContainer>;
  return (
    <ScreenContainer>
      <View style={styles.header}><AppText variant="title">Employee activity</AppText><AppText variant="body" tone="secondary">Company-scoped audit history</AppText></View>
      {error ? <AppText variant="caption" tone="danger">{error}</AppText> : null}
      {!entries.length && !error ? <AppCard><EmptyState icon="list-outline" title="No activity yet" description="Product and stock changes will appear here." /></AppCard> : null}
      {entries.map((entry) => <AppCard key={entry.id} style={styles.card}>
        <AppText variant="subtitle">{entry.action} · {entry.table_name}</AppText>
        <AppText variant="caption" tone="secondary">{entry.actor_id ?? 'System'} · {new Date(entry.created_at).toLocaleString()}</AppText>
      </AppCard>)}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ header: { gap: Spacing.xs }, card: { gap: Spacing.xs } });
