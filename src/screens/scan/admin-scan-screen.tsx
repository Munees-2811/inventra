import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';

import {
  AppButton,
  AppCard,
  AppDropdown,
  AppInput,
  AppText,
  Badge,
  ConfirmDialog,
  ScreenContainer,
} from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import {
  inventoryService,
  type WarehouseOption,
} from '@/services/inventory.service';
import {
  productService,
  type InventoryProduct,
} from '@/services/product.service';

type AdminAction = 'in' | 'out' | 'adjustment' | 'transfer';

export function AdminScanScreen() {
  const { palette } = useTheme();
  const { activeCompany } = useTenant();
  const companyId = activeCompany?.id ?? null;

  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [toWarehouseId, setToWarehouseId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [product, setProduct] = useState<InventoryProduct | null>(null);
  const [action, setAction] = useState<AdminAction>('in');
  const [adjustmentDirection, setAdjustmentDirection] = useState<
    'increase' | 'decrease'
  >('decrease');
  const [quantity, setQuantity] = useState('1');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    if (!companyId) return;
    let alive = true;
    inventoryService
      .warehouses(companyId)
      .then((rows) => {
        if (!alive) return;
        setWarehouses(rows);
        setWarehouseId((current) => current ?? rows[0]?.id ?? null);
        setToWarehouseId((current) => current ?? rows[1]?.id ?? null);
      })
      .catch((cause: unknown) => {
        if (alive) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Unable to load warehouses.'
          );
        }
      });
    return () => {
      alive = false;
    };
  }, [companyId]);

  const lookup = async (value = code) => {
    if (!companyId) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const match = await productService.findByCode(companyId, value, true);
      if (!match) {
        throw new Error('No active product found for that SKU or barcode.');
      }
      setProduct(match);
    } catch (cause) {
      setProduct(null);
      setError(
        cause instanceof Error ? cause.message : 'Product lookup failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  const startCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setError('Camera permission is required to scan barcodes.');
        return;
      }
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

  const requestCommit = () => {
    setError(null);
    const amount = Number(quantity);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a quantity greater than zero.');
      return;
    }
    if (!warehouseId) {
      setError('Select a warehouse.');
      return;
    }
    if (action === 'transfer' && (!toWarehouseId || toWarehouseId === warehouseId)) {
      setError('Select a different destination warehouse.');
      return;
    }
    setConfirmOpen(true);
  };

  const commit = async () => {
    if (!companyId || !product || !warehouseId) return;
    const amount = Number(quantity);
    setConfirmOpen(false);
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      if (action === 'transfer') {
        if (!toWarehouseId) return;
        await inventoryService.transfer(
          companyId,
          product.id,
          warehouseId,
          toWarehouseId,
          amount,
          notes
        );
        setSuccess(
          `Transferred ${amount} ${product.unit} of ${product.sku} between warehouses.`
        );
      } else {
        await inventoryService.record(
          companyId,
          product.id,
          warehouseId,
          amount,
          action,
          notes,
          adjustmentDirection === 'decrease',
          reference
        );
        const label =
          action === 'in'
            ? 'Stock-in'
            : action === 'out'
              ? 'Stock-out'
              : 'Stock adjustment';
        setSuccess(`${label} recorded for ${product.sku}.`);
      }
      setProduct(null);
      setCode('');
      setQuantity('1');
      setReference('');
      setNotes('');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Inventory operation failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  const warehouseOptions = warehouses.map((w) => ({
    label: `${w.name} (${w.code})`,
    value: w.id,
  }));

  const currentWarehouseStock = product?.warehouseStock.find(
    (row) => row.warehouse_id === warehouseId
  )?.quantity;

  return (
    <ScreenContainer keyboardAvoiding>
      <View style={styles.header}>
        <AppText variant="title">Inventory Control</AppText>
        <AppText variant="caption" tone="secondary">
          Admin · Stock-in, stock-out, adjustments & transfers
        </AppText>
      </View>

      <AppCard style={styles.card}>
        <AppInput
          label="SKU or Barcode"
          placeholder="Enter SKU or scan barcode"
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          returnKeyType="search"
          onSubmitEditing={() => void lookup()}
          leftIcon={
            <Ionicons
              name="barcode-outline"
              size={20}
              color={palette.textSecondary}
            />
          }
        />
        <View style={styles.rowActions}>
          <AppButton
            label="Find Product"
            variant="secondary"
            onPress={() => void lookup()}
            isLoading={busy}
            style={styles.flexBtn}
          />
          <AppButton
            label="Scan Camera"
            variant="outline"
            onPress={() => void startCamera()}
            leftIcon={
              <Ionicons name="camera-outline" size={18} color={palette.text} />
            }
            style={styles.flexBtn}
          />
        </View>
      </AppCard>

      {cameraOpen ? (
        <AppCard style={styles.card}>
          <CameraView
            active={cameraOpen}
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: [
                'ean13',
                'ean8',
                'upc_a',
                'upc_e',
                'code128',
                'code39',
                'qr',
              ],
            }}
            onBarcodeScanned={scanned ? undefined : onBarcodeScanned}
          />
          <AppButton
            label="Cancel Scan"
            variant="outline"
            onPress={() => setCameraOpen(false)}
          />
        </AppCard>
      ) : null}

      {product ? (
        <AppCard style={styles.card}>
          <View style={styles.productTop}>
            <View style={styles.productMeta}>
              <AppText variant="caption" tone="primary" weight="600">
                {product.sku}
              </AppText>
              <AppText variant="heading">{product.name}</AppText>
            </View>
            <Badge
              label={`Total: ${product.quantity} ${product.unit}`}
              tone={product.quantity <= 0 ? 'danger' : 'primary'}
            />
          </View>

          <AppDropdown
            label={action === 'transfer' ? 'Source Warehouse' : 'Warehouse'}
            value={warehouseId}
            options={warehouseOptions}
            onSelect={setWarehouseId}
            placeholder="Select warehouse"
          />

          {typeof currentWarehouseStock === 'number' ? (
            <AppText variant="caption" tone="secondary">
              Available in selected warehouse: {currentWarehouseStock}{' '}
              {product.unit}
            </AppText>
          ) : null}

          <AppDropdown
            label="Operation Type"
            value={action}
            options={[
              { label: 'Stock In (+)', value: 'in' },
              { label: 'Stock Out (-)', value: 'out' },
              { label: 'Adjust Quantity (+/-)', value: 'adjustment' },
              { label: 'Transfer Between Warehouses', value: 'transfer' },
            ]}
            onSelect={setAction}
          />

          {action === 'adjustment' ? (
            <AppDropdown
              label="Adjustment Direction"
              value={adjustmentDirection}
              options={[
                { label: 'Decrease Stock (-)', value: 'decrease' },
                { label: 'Increase Stock (+)', value: 'increase' },
              ]}
              onSelect={setAdjustmentDirection}
            />
          ) : null}

          {action === 'transfer' ? (
            <AppDropdown
              label="Destination Warehouse"
              value={toWarehouseId}
              options={warehouseOptions.filter((w) => w.value !== warehouseId)}
              onSelect={setToWarehouseId}
              placeholder="Select destination"
            />
          ) : null}

          <AppInput
            label="Quantity"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
          />

          {action !== 'transfer' ? (
            <AppInput
              label="Reference (Optional)"
              placeholder="e.g. PO-2026-001"
              value={reference}
              onChangeText={setReference}
            />
          ) : null}

          <AppInput
            label="Notes (Optional)"
            placeholder="Reason or batch note"
            value={notes}
            onChangeText={setNotes}
          />

          <AppButton
            label="Submit Operation"
            onPress={requestCommit}
            isLoading={busy}
          />
        </AppCard>
      ) : null}

      {error ? (
        <AppCard>
          <AppText variant="body" tone="danger">
            {error}
          </AppText>
        </AppCard>
      ) : null}

      {success ? (
        <AppCard>
          <AppText variant="body" tone="success">
            {success}
          </AppText>
        </AppCard>
      ) : null}

      <ConfirmDialog
        visible={confirmOpen}
        title="Confirm Inventory Operation"
        message={`Apply ${action} of ${quantity} ${product?.unit ?? 'units'} for ${product?.sku ?? ''}?`}
        confirmLabel="Confirm"
        onConfirm={() => void commit()}
        onCancel={() => setConfirmOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 2,
  },
  card: {
    gap: Spacing.md,
  },
  rowActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  camera: {
    height: 260,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  productTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  productMeta: {
    flex: 1,
    gap: 2,
  },
});
