import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';

import { AppButton, AppCard, AppDropdown, AppInput, AppText, ScreenContainer } from '@/components/ui';
import { ENV } from '@/constants/env';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTenant } from '@/hooks/use-tenant';
import { inventoryService } from '@/services/inventory.service';
import { productService, type InventoryProduct } from '@/services/product.service';

type Warehouse = { id: string; name: string; code: string };
type Action = 'in' | 'out' | 'adjustment' | 'transfer';

export function ScanScreen() {
  const { activeCompany, activeRole } = useTenant();
  const { user } = useAuth();
  const isAdmin = activeRole === 'admin';
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [toWarehouseId, setToWarehouseId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [product, setProduct] = useState<InventoryProduct | null>(null);
  const [action, setAction] = useState<Action>('in');
  const [adjustmentDirection, setAdjustmentDirection] = useState<'increase' | 'decrease'>('decrease');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    if (!activeCompany || !ENV.isSupabaseConfigured) return;
    let alive = true;
    void Promise.resolve().then(() => inventoryService.warehouses(activeCompany.id))
      .then((rows) => { if (alive) { setWarehouses(rows); setWarehouseId((current) => current ?? rows[0]?.id ?? null); setToWarehouseId((current) => current ?? rows[1]?.id ?? null); } })
      .catch((cause: unknown) => { if (alive) setError(cause instanceof Error ? cause.message : 'Unable to load warehouses.'); });
    return () => { alive = false; };
  }, [activeCompany]);

  const lookup = async (value = code) => {
    if (!activeCompany) return;
    setBusy(true); setError(null); setSuccess(null);
    try {
      const match = await productService.findByCode(activeCompany.id, value, isAdmin);
      if (!match) throw new Error('No active product with that SKU or barcode is available in your warehouses.');
      setProduct(match);
    } catch (cause) { setProduct(null); setError(cause instanceof Error ? cause.message : 'Product lookup failed.'); }
    finally { setBusy(false); }
  };

  const startCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) { setError('Camera access is needed to scan product barcodes.'); return; }
    }
    setScanned(false);
    setCameraOpen(true);
  };

  const onBarcodeScanned = (result: BarcodeScanningResult) => {
    if (scanned) return;
    setScanned(true);
    setCameraOpen(false);
    setCode(result.data);
    void lookup(result.data);
  };

  const commit = async () => {
    if (!activeCompany || !product || !warehouseId || !user) return;
    const amount = Number(quantity);
    if (!Number.isFinite(amount) || amount <= 0) { setError('Enter a quantity greater than zero.'); return; }
    setBusy(true); setError(null); setSuccess(null);
    try {
      if (action === 'transfer') {
        if (!toWarehouseId || toWarehouseId === warehouseId) throw new Error('Choose a different destination warehouse.');
        await inventoryService.transfer(activeCompany.id, product.id, warehouseId, toWarehouseId, amount, notes);
      } else {
        await inventoryService.record(activeCompany.id, product.id, warehouseId, amount, action, notes, adjustmentDirection === 'decrease');
      }
      setSuccess(action === 'transfer' ? 'Stock transfer recorded.' : `${action === 'in' ? 'Stock-in' : action === 'out' ? 'Stock-out' : 'Adjustment'} recorded.`);
      setProduct(null); setCode(''); setQuantity('1'); setNotes('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Inventory update failed.'); }
    finally { setBusy(false); }
  };

  const warehouseOptions = warehouses.map((warehouse) => ({ label: `${warehouse.name} (${warehouse.code})`, value: warehouse.id }));
  const actionOptions = (isAdmin ? [
    { label: 'Stock in', value: 'in' }, { label: 'Stock out', value: 'out' },
    { label: 'Adjust', value: 'adjustment' }, { label: 'Transfer', value: 'transfer' },
  ] : [{ label: 'Stock in', value: 'in' }, { label: 'Stock out', value: 'out' }]) as { label: string; value: Action }[];

  return (
    <ScreenContainer>
      <AppText variant="title">Product lookup</AppText>
      <AppText variant="body" tone="secondary">Scan with a connected barcode reader or enter the SKU/barcode below.</AppText>
      <AppCard style={styles.card}>
        <AppInput label="SKU or barcode" value={code} onChangeText={setCode} autoCapitalize="characters" returnKeyType="search" onSubmitEditing={() => void lookup()} leftIcon={<Ionicons name="barcode-outline" size={20} />} />
        <AppButton label="Find product" onPress={() => void lookup()} isLoading={busy} variant="secondary" />
        <AppButton label="Scan barcode with camera" variant="outline" onPress={() => void startCamera()} leftIcon={<Ionicons name="camera-outline" size={18} />} />
      </AppCard>
      {cameraOpen ? <AppCard style={styles.cameraCard}>
        <CameraView active={cameraOpen} style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'] }} onBarcodeScanned={scanned ? undefined : onBarcodeScanned} />
        <AppButton label="Cancel scan" variant="secondary" onPress={() => setCameraOpen(false)} />
      </AppCard> : null}
      {product ? <AppCard style={styles.card}>
        <AppText variant="heading">{product.name}</AppText>
        <AppText variant="caption" tone="secondary">{product.sku} · Available {product.quantity} {product.unit}</AppText>
        <AppDropdown label="Warehouse" value={warehouseId} options={warehouseOptions} onSelect={setWarehouseId} placeholder="Select warehouse" />
        <AppDropdown label="Operation" value={action} options={actionOptions} onSelect={setAction} />
        {action === 'adjustment' ? <AppDropdown label="Adjustment" value={adjustmentDirection} options={[{ label: 'Decrease stock', value: 'decrease' }, { label: 'Increase stock', value: 'increase' }]} onSelect={setAdjustmentDirection} /> : null}
        {action === 'transfer' ? <AppDropdown label="Destination" value={toWarehouseId} options={warehouseOptions.filter((item) => item.value !== warehouseId)} onSelect={setToWarehouseId} placeholder="Select destination" /> : null}
        <AppInput label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
        <AppInput label="Notes (optional)" value={notes} onChangeText={setNotes} />
        {action === 'adjustment' ? <AppText variant="caption" tone="warning">Adjustments are admin-only and will be recorded in the movement ledger.</AppText> : null}
        <AppButton label="Confirm inventory operation" onPress={() => void commit()} isLoading={busy} />
      </AppCard> : null}
      {error ? <AppCard><AppText variant="body" tone="danger">{error}</AppText></AppCard> : null}
      {success ? <AppCard><AppText variant="body" tone="success">{success}</AppText></AppCard> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ card: { gap: Spacing.md }, cameraCard: { gap: Spacing.md }, camera: { height: 260, borderRadius: 14, overflow: 'hidden' }, });
