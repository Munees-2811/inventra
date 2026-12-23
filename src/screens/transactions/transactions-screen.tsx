import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppCard, AppInput, AppText, Badge, EmptyState, ScreenContainer } from '@/components/ui';
import { ENV } from '@/constants/env';
import { Radii, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTenant } from '@/hooks/use-tenant';
import { inventoryService } from '@/services/inventory.service';

type Movement = Awaited<ReturnType<typeof inventoryService.history>>[number];

export function TransactionsScreen() {
  const { activeCompany, activeRole } = useTenant();
  const { user } = useAuth();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isAdmin = activeRole === 'admin';

  const refresh = useCallback(async () => {
    if (!activeCompany || !user || !ENV.isSupabaseConfigured) { setMovements([]); return; }
    setMovements(await inventoryService.history(activeCompany.id, user.id, isAdmin));
  }, [activeCompany, isAdmin, user]);

  useEffect(() => {
    if (!activeCompany) return;
    let alive = true;
    void Promise.resolve().then(() => { if (alive) setLoading(true); return refresh(); })
      .catch((cause: unknown) => { if (alive) setError(cause instanceof Error ? cause.message : 'Unable to load inventory history.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [activeCompany, refresh]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return movements.filter((row) => !term || row.product?.name.toLowerCase().includes(term) || row.product?.sku.toLowerCase().includes(term) || row.warehouse?.name.toLowerCase().includes(term) || row.reference?.toLowerCase().includes(term));
  }, [movements, search]);

  return (
    <ScreenContainer>
      <View style={styles.header}><AppText variant="title">Stock movements</AppText><AppText variant="body" tone="secondary">{isAdmin ? 'Company movement history' : 'Your stock transactions'}</AppText></View>
      <AppInput placeholder="Search product, SKU or warehouse" value={search} onChangeText={setSearch} leftIcon={<Ionicons name="search-outline" size={18} />} />
      {loading ? <AppCard><AppText variant="body">Loading movement history…</AppText></AppCard> : null}
      {error ? <AppCard><AppText variant="body" tone="danger">{error}</AppText></AppCard> : null}
      {!loading && !error && !filtered.length ? <AppCard><EmptyState icon="swap-horizontal-outline" title="No stock movements" description="Completed stock operations will appear here." /></AppCard> : null}
      {filtered.map((row) => {
        const label = row.movement_type === 'in' ? 'Stock in' : row.movement_type === 'out' ? 'Stock out' : row.movement_type === 'transfer' ? 'Transfer' : 'Adjustment';
        return <AppCard key={row.id} style={styles.card}>
          <View style={styles.row}><View style={[styles.icon, { backgroundColor: row.quantity_delta >= 0 ? '#DCFCE7' : '#FEE2E2' }]}><Ionicons name={row.quantity_delta >= 0 ? 'arrow-down-outline' : 'arrow-up-outline'} size={18} color={row.quantity_delta >= 0 ? '#15803D' : '#B91C1C'} /></View>
            <View style={styles.detail}><AppText variant="subtitle">{row.product?.name ?? 'Product'}</AppText><AppText variant="caption" tone="secondary">{row.product?.sku ?? ''} · {row.warehouse?.name ?? 'Warehouse'}</AppText></View>
            <AppText variant="heading" tone={row.quantity_delta >= 0 ? 'success' : 'danger'}>{row.quantity_delta > 0 ? '+' : ''}{row.quantity_delta}</AppText>
          </View>
          <View style={styles.footer}><Badge label={label} tone={row.movement_type === 'adjustment' ? 'warning' : 'primary'} /><AppText variant="caption" tone="muted">{new Date(row.created_at).toLocaleString()}</AppText></View>
          {row.notes ? <AppText variant="caption" tone="secondary">{row.notes}</AppText> : null}
        </AppCard>;
      })}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ header: { gap: Spacing.xs }, card: { gap: Spacing.sm, padding: Spacing.md }, row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md }, icon: { width: 38, height: 38, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' }, detail: { flex: 1, gap: 2 }, footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' } });
