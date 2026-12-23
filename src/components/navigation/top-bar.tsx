import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { MOCK_PRODUCTS } from '@/data/mock-inventory';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';

import { SideMenuModal } from './side-menu-modal';

interface TopBarProps {
  title: string;
  subtitle?: string;
}

export function TopBar({ title, subtitle }: TopBarProps) {
  const { palette } = useTheme();
  const { activeCompany } = useTenant();
  const [menuOpen, setMenuOpen] = useState(false);

  const alertCount = MOCK_PRODUCTS.filter(
    (p) => p.status !== 'in_stock'
  ).length;

  return (
    <>
      <View style={styles.container}>
        <Pressable
          onPress={() => setMenuOpen(true)}
          accessibilityLabel="Open modules menu"
          style={[
            styles.iconButton,
            {
              backgroundColor: palette.surface,
              borderColor: palette.borderSubtle,
            },
          ]}
        >
          <Ionicons name="menu-outline" size={20} color={palette.text} />
        </Pressable>

        <View style={styles.titleBlock}>
          <AppText variant="heading" numberOfLines={1}>
            {title}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {subtitle ?? activeCompany?.name ?? 'InventoryPro'}
          </AppText>
        </View>

        <Pressable
          onPress={() => router.push('/modules/alerts')}
          accessibilityLabel="View low stock alerts"
          style={[
            styles.iconButton,
            {
              backgroundColor: palette.surface,
              borderColor: palette.borderSubtle,
            },
          ]}
        >
          <Ionicons
            name="notifications-outline"
            size={20}
            color={palette.text}
          />
          {alertCount > 0 ? (
            <View
              style={[
                styles.alertDot,
                { backgroundColor: palette.warning },
              ]}
            />
          ) : null}
        </Pressable>
      </View>

      <SideMenuModal visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: 1,
  },
  alertDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
