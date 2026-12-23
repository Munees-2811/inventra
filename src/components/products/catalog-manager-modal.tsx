import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  AppButton,
  AppInput,
  AppModal,
  AppText,
  ConfirmDialog,
} from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  productService,
  type CatalogItem,
  type UnitItem,
} from '@/services/product.service';

type CatalogTab = 'categories' | 'brands' | 'units';

interface CatalogManagerModalProps {
  visible: boolean;
  companyId: string;
  onClose: () => void;
  onChanged: () => void;
}

export function CatalogManagerModal({
  visible,
  companyId,
  onClose,
  onChanged,
}: CatalogManagerModalProps) {
  const { palette } = useTheme();
  const [tab, setTab] = useState<CatalogTab>('categories');
  const [categories, setCategories] = useState<CatalogItem[]>([]);
  const [brands, setBrands] = useState<CatalogItem[]>([]);
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [nameInput, setNameInput] = useState('');
  const [abbrInput, setAbbrInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    label: string;
    type: CatalogTab;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const [cats, brs, uns] = await Promise.all([
        productService.listCategories(companyId),
        productService.listBrands(companyId),
        productService.listUnits(companyId),
      ]);
      setCategories(cats);
      setBrands(brs);
      setUnits(uns);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to load catalog.'
      );
    } finally {
      setBusy(false);
    }
  }, [companyId]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        return loadAll();
      }
      return undefined;
    });
    return () => {
      active = false;
    };
  }, [loadAll, visible]);

  const resetForm = () => {
    setEditingId(null);
    setNameInput('');
    setAbbrInput('');
    setError(null);
  };

  const handleSave = async () => {
    setError(null);
    setBusy(true);
    try {
      if (tab === 'categories') {
        await productService.saveCategory(
          companyId,
          nameInput,
          editingId ?? undefined
        );
      } else if (tab === 'brands') {
        await productService.saveBrand(
          companyId,
          nameInput,
          editingId ?? undefined
        );
      } else {
        await productService.saveUnit(
          companyId,
          nameInput,
          abbrInput || nameInput,
          editingId ?? undefined
        );
      }
      resetForm();
      await loadAll();
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError(null);
    try {
      if (deleteTarget.type === 'categories') {
        await productService.deleteCategory(companyId, deleteTarget.id);
      } else if (deleteTarget.type === 'brands') {
        await productService.deleteBrand(companyId, deleteTarget.id);
      } else {
        await productService.deleteUnit(companyId, deleteTarget.id);
      }
      setDeleteTarget(null);
      await loadAll();
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Delete failed.');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const switchTab = (next: CatalogTab) => {
    setTab(next);
    resetForm();
  };

  const items =
    tab === 'categories'
      ? categories.map((c) => ({ id: c.id, name: c.name, abbr: '' }))
      : tab === 'brands'
        ? brands.map((b) => ({ id: b.id, name: b.name, abbr: '' }))
        : units.map((u) => ({ id: u.id, name: u.name, abbr: u.abbreviation }));

  return (
    <AppModal
      visible={visible}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title="Manage Catalog"
      subtitle="Categories, brands, and units for your company"
    >
      <View
        style={[styles.tabs, { backgroundColor: palette.surfaceElevated }]}
      >
        {(
          [
            { key: 'categories', label: 'Categories' },
            { key: 'brands', label: 'Brands' },
            { key: 'units', label: 'Units' },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => switchTab(item.key)}
              style={[
                styles.tabBtn,
                active && { backgroundColor: palette.surface },
              ]}
            >
              <AppText
                variant="caption"
                weight="600"
                tone={active ? 'primary' : 'secondary'}
              >
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.form}>
        <AppInput
          label={
            editingId
              ? `Rename ${tab === 'units' ? 'unit' : tab === 'brands' ? 'brand' : 'category'}`
              : `New ${tab === 'units' ? 'unit name' : tab === 'brands' ? 'brand' : 'category'}`
          }
          placeholder={
            tab === 'units'
              ? 'e.g. Kilograms'
              : tab === 'brands'
                ? 'e.g. Honeywell'
                : 'e.g. Electronics'
          }
          value={nameInput}
          onChangeText={setNameInput}
        />
        {tab === 'units' ? (
          <AppInput
            label="Abbreviation"
            placeholder="e.g. kg"
            value={abbrInput}
            onChangeText={setAbbrInput}
            autoCapitalize="none"
          />
        ) : null}
        <View style={styles.formActions}>
          {editingId ? (
            <AppButton
              label="Cancel"
              variant="outline"
              onPress={resetForm}
              style={styles.flexBtn}
            />
          ) : null}
          <AppButton
            label={editingId ? 'Update' : 'Add'}
            onPress={() => void handleSave()}
            isLoading={busy}
            style={styles.flexBtn}
          />
        </View>
      </View>

      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : null}

      <View style={styles.list}>
        {items.length === 0 ? (
          <AppText variant="caption" tone="muted" style={styles.empty}>
            No {tab} yet. Add one above.
          </AppText>
        ) : (
          items.map((item) => (
            <View
              key={item.id}
              style={[
                styles.row,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <View style={styles.rowText}>
                <AppText variant="label">{item.name}</AppText>
                {item.abbr ? (
                  <AppText variant="caption" tone="secondary">
                    {item.abbr}
                  </AppText>
                ) : null}
              </View>
              <View style={styles.rowActions}>
                <Pressable
                  onPress={() => {
                    setEditingId(item.id);
                    setNameInput(item.name);
                    setAbbrInput(item.abbr);
                  }}
                  hitSlop={8}
                  accessibilityLabel={`Edit ${item.name}`}
                >
                  <Ionicons
                    name="create-outline"
                    size={18}
                    color={palette.primary}
                  />
                </Pressable>
                <Pressable
                  onPress={() =>
                    setDeleteTarget({ id: item.id, label: item.name, type: tab })
                  }
                  hitSlop={8}
                  accessibilityLabel={`Delete ${item.name}`}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={palette.danger}
                  />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.type === 'units' ? 'Unit' : deleteTarget?.type === 'brands' ? 'Brand' : 'Category'}`}
        message={`Remove "${deleteTarget?.label ?? ''}"? Existing products using it will keep their text label.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppModal>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radii.md,
    gap: 2,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: Radii.sm,
  },
  form: {
    gap: Spacing.sm,
  },
  formActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  list: {
    gap: Spacing.xs,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
