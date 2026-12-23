import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { TopBar } from '@/components/navigation/top-bar';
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
import { MOCK_PRODUCTS, MOCK_WAREHOUSES } from '@/data/mock-inventory';
import { useTheme } from '@/hooks/use-theme';
import type { MockProduct } from '@/types';

type MovementAction = 'stock_in' | 'stock_out';

export function ScanScreen() {
  const { palette } = useTheme();
  const [skuQuery, setSkuQuery] = useState('ELC-4092');
  const [matchedProduct, setMatchedProduct] = useState<MockProduct | null>(
    MOCK_PRODUCTS[0] ?? null
  );
  const [action, setAction] = useState<MovementAction>('stock_in');
  const [quantity, setQuantity] = useState(10);
  const [warehouse, setWarehouse] = useState(
    MOCK_WAREHOUSES[0]?.name ?? 'East Hub (EWR)'
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastConfirmation, setLastConfirmation] = useState<string | null>(null);

  const lookupSku = (code: string) => {
    setSkuQuery(code);
    const normalized = code.trim().toUpperCase();
    const found =
      MOCK_PRODUCTS.find(
        (p) =>
          p.sku.toUpperCase() === normalized || p.barcode === code.trim()
      ) ?? null;
    setMatchedProduct(found);
    setLastConfirmation(null);
  };

  const handleConfirmMovement = () => {
    if (!matchedProduct) return;
    const delta = action === 'stock_in' ? quantity : -quantity;
    const nextQty = Math.max(0, matchedProduct.quantity + delta);

    setMatchedProduct({
      ...matchedProduct,
      quantity: nextQty,
      status:
        nextQty === 0
          ? 'out_of_stock'
          : nextQty <= matchedProduct.reorderPoint
            ? 'low_stock'
            : 'in_stock',
    });
    setLastConfirmation(
      `${action === 'stock_in' ? 'Added' : 'Dispatched'} ${quantity} ${matchedProduct.unit} at ${warehouse}.`
    );
    setConfirmOpen(false);
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <TopBar title="Scan & Count" subtitle="Barcode & SKU quick-adjust" />

      <AppCard style={styles.scannerCard}>
        <View
          style={[
            styles.viewfinder,
            {
              backgroundColor: palette.surfaceElevated,
              borderColor: palette.primary,
            },
          ]}
        >
          <Ionicons
            name="scan-outline"
            size={44}
            color={palette.primary}
          />
          <AppText variant="subtitle">Ready to Scan Barcode</AppText>
          <AppText variant="caption" tone="secondary" style={styles.centered}>
            Camera scanner integrates in native builds. Tap a sample SKU below
            or enter a code manually.
          </AppText>
        </View>

        <View style={styles.quickPicks}>
          {MOCK_PRODUCTS.slice(0, 3).map((item) => (
            <Pressable
              key={item.id}
              onPress={() => lookupSku(item.sku)}
              style={[
                styles.quickChip,
                {
                  backgroundColor:
                    matchedProduct?.id === item.id
                      ? palette.primaryMuted
                      : palette.surfaceElevated,
                },
              ]}
            >
              <AppText
                variant="caption"
                weight="600"
                tone={matchedProduct?.id === item.id ? 'primary' : 'secondary'}
              >
                {item.sku}
              </AppText>
            </Pressable>
          ))}
        </View>

        <AppInput
          label="Manual SKU / Barcode Lookup"
          placeholder="Enter SKU or 13-digit barcode"
          autoCapitalize="characters"
          value={skuQuery}
          onChangeText={lookupSku}
          leftIcon={
            <Ionicons
              name="barcode-outline"
              size={18}
              color={palette.textSecondary}
            />
          }
        />
      </AppCard>

      {matchedProduct ? (
        <AppCard style={styles.resultCard}>
          <View style={styles.resultHeader}>
            <View style={styles.resultMeta}>
              <AppText variant="caption" tone="primary" weight="600">
                {matchedProduct.sku}
              </AppText>
              <AppText variant="subtitle">{matchedProduct.name}</AppText>
            </View>
            <Badge
              label={`${matchedProduct.quantity} ${matchedProduct.unit}`}
              tone={
                matchedProduct.status === 'in_stock'
                  ? 'success'
                  : matchedProduct.status === 'low_stock'
                    ? 'warning'
                    : 'danger'
              }
            />
          </View>

          <View style={styles.modeRow}>
            {(
              [
                { label: 'Stock In (+)', value: 'stock_in' },
                { label: 'Stock Out (-)', value: 'stock_out' },
              ] as const
            ).map((opt) => (
              <AppButton
                key={opt.value}
                label={opt.label}
                variant={action === opt.value ? 'primary' : 'outline'}
                onPress={() => setAction(opt.value)}
                style={styles.modeButton}
              />
            ))}
          </View>

          <AppDropdown
            label="Target Warehouse"
            value={warehouse}
            options={MOCK_WAREHOUSES.map((w) => ({
              label: w.name,
              value: w.name,
            }))}
            onSelect={setWarehouse}
          />

          <View style={styles.stepperRow}>
            <AppText variant="label" tone="secondary">
              Adjustment Quantity
            </AppText>
            <View style={styles.stepperControls}>
              <Pressable
                onPress={() => setQuantity((q) => Math.max(1, q - 5))}
                style={[
                  styles.stepBtn,
                  { backgroundColor: palette.surfaceElevated },
                ]}
              >
                <Ionicons name="remove" size={18} color={palette.text} />
              </Pressable>
              <AppText variant="heading" style={styles.qtyText}>
                {quantity}
              </AppText>
              <Pressable
                onPress={() => setQuantity((q) => q + 5)}
                style={[
                  styles.stepBtn,
                  { backgroundColor: palette.surfaceElevated },
                ]}
              >
                <Ionicons name="add" size={18} color={palette.text} />
              </Pressable>
            </View>
          </View>

          {lastConfirmation ? (
            <AppText variant="caption" tone="success">
              {lastConfirmation}
            </AppText>
          ) : null}

          <AppButton
            label={
              action === 'stock_in'
                ? `Record Stock In (+${quantity})`
                : `Record Stock Out (-${quantity})`
            }
            onPress={() => setConfirmOpen(true)}
          />
        </AppCard>
      ) : (
        <AppCard>
          <AppText variant="body" tone="secondary" style={styles.centered}>
            No product found for &quot;{skuQuery}&quot;. Tap one of the sample
            SKUs above to preview.
          </AppText>
        </AppCard>
      )}

      <ConfirmDialog
        visible={confirmOpen}
        title="Confirm Stock Movement"
        message={`${action === 'stock_in' ? 'Add' : 'Remove'} ${quantity} ${matchedProduct?.unit ?? 'units'} for ${matchedProduct?.sku ?? ''} at ${warehouse}?`}
        confirmLabel="Confirm"
        onConfirm={handleConfirmMovement}
        onCancel={() => setConfirmOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scannerCard: {
    gap: Spacing.md,
  },
  viewfinder: {
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  centered: {
    textAlign: 'center',
  },
  quickPicks: {
    flexDirection: 'row',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },
  quickChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  resultCard: {
    gap: Spacing.md,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  resultMeta: {
    flex: 1,
    gap: 2,
  },
  modeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  modeButton: {
    flex: 1,
    minHeight: 42,
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    minWidth: 36,
    textAlign: 'center',
  },
});
