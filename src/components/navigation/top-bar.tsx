import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, Menu } from 'lucide-react-native';

import { AppText } from '@/components/ui';
import { Radii, Spacing } from '@/constants/theme';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';

import { SideMenuModal } from './side-menu-modal';

interface TopBarProps {
  title: string;
  subtitle?: string;
  notificationCount?: number;
}

export function TopBar({
  title,
  subtitle,
  notificationCount = 0,
}: TopBarProps) {
  const { palette } = useTheme();
  const { activeCompany } = useTenant();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <View style={styles.container}>
        <Pressable
          onPress={() => setMenuOpen(true)}
          accessibilityLabel="Open navigation sidebar"
          style={[
            styles.iconButton,
            {
              backgroundColor: palette.surface,
              borderColor: palette.borderSubtle,
            },
          ]}
        >
          <Menu size={20} color={palette.text} />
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
          accessibilityLabel="View notifications"
          style={[
            styles.iconButton,
            {
              backgroundColor: palette.surface,
              borderColor: palette.borderSubtle,
            },
          ]}
        >
          <Bell size={20} color={palette.text} />
          {notificationCount > 0 ? (
            <View
              style={[
                styles.alertDot,
                { backgroundColor: palette.warning },
              ]}
            />
          ) : null}
        </Pressable>
      </View>

      <SideMenuModal
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        notificationCount={notificationCount}
      />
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
