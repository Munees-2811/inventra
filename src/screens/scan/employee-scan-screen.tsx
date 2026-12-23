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

type EmployeeAction = 'in' | 'out';

export function EmployeeScanScreen() {
  const { palette } = useTheme();
  const { activeCompany } = useTenant();
  const companyId = activeCompany?.id ?? null;

  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [product, setProduct] = useState<InventoryProduct | null>(null);
  const [action, setAction] = useState<EmployeeAction>('in');
  const [quantity, setQuantity] = useState('1');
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
      })
      .catch((cause: unknown) => {
        if (alive) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Unable to load assigned warehouses.'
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
      const match = await productService.findByCode(companyId, value, false);
      if (!match) {
        throw new Error(
          'No active product with that SKU or barcode is available in your assigned warehouses.'
        );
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
      setError('Select an assigned warehouse.');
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
      await inventoryService.record(
        companyId,
        product.id,
        warehouseId,
        amount,
        action,
        notes
      );
      setSuccess(
        `${action === 'in' ? 'Stock-in' : 'Stock-out'} of ${amount} ${product.unit} recorded for ${product.sku}.`
      );
      setProduct(null);
      setCode('');
      setQuantity('1');
      setNotes('');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Stock movement failed.'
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
        <AppText variant="title">Scan & Stock</AppText>
        <AppText variant="caption" tone="secondary">
          Employee · Assigned warehouse stock-in & stock-out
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
              label={`Available: ${product.quantity} ${product.unit}`}
              tone={product.quantity <= 0 ? 'danger' : 'success'}
            />
          </View>

          <AppDropdown
            label="Assigned Warehouse"
            value={warehouseId}
            options={warehouseOptions}
            onSelect={setWarehouseId}
            placeholder="Select assigned warehouse"
          />

          {typeof currentWarehouseStock === 'number' ? (
            <AppText variant="caption" tone="secondary">
              On hand here: {currentWarehouseStock} {product.unit}
            </AppText>
          ) : null}

          <View style={styles.rowActions}>
            <AppButton
              label="Stock In (+)"
              variant={action === 'in' ? 'primary' : 'outline'}
              onPress={() => setAction('in')}
              style={styles.flexBtn}
            />
            <AppButton
              label="Stock Out (-)"
              variant={action === 'out' ? 'primary' : 'outline'}
              onPress={() => setAction('out')}
              style={styles.flexBtn}
            />
          </View>

          <AppInput
            label="Quantity"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
          />

          <AppInput
            label="Notes (Optional)"
            placeholder="Delivery or dispatch note"
            value={notes}
            onChangeText={setNotes}
          />

          <AppButton
            label={
              action === 'in'
                ? 'Confirm Stock In'
                : 'Confirm Stock Out'
            }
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
        title="Confirm Stock Movement"
        message={`Record ${action === 'in' ? 'stock-in' : 'stock-out'} of ${quantity} ${product?.unit ?? 'units'} for ${product?.sku ?? ''}?`}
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
