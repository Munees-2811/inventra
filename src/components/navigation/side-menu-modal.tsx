import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Badge } from '@/components/ui';
import { ROLE_LABELS } from '@/constants/roles';
import { Radii, Spacing } from '@/constants/theme';
import { MOCK_PRODUCTS } from '@/data/mock-inventory';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';

interface SideMenuModalProps {
  visible: boolean;
  onClose: () => void;
}

interface ModuleItem {
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route:
    | '/modules/warehouses'
    | '/modules/suppliers'
    | '/modules/team'
    | '/modules/alerts';
  badgeCount?: number;
}

export function SideMenuModal({ visible, onClose }: SideMenuModalProps) {
  const { palette, isDark, setPreference } = useTheme();
  const { activeCompany, memberships, switchCompany } = useTenant();
  const { width } = useWindowDimensions();

  const drawerWidth = Math.min(width * 0.82, 340);
  const lowStockCount = MOCK_PRODUCTS.filter(
    (p) => p.status !== 'in_stock'
  ).length;

  const moduleItems: ModuleItem[] = [
    {
      label: 'Warehouses',
      subtitle: 'Hubs, capacity & utilization',
      icon: 'business-outline',
      route: '/modules/warehouses',
    },
    {
      label: 'Suppliers',
      subtitle: 'Vendors & lead times',
      icon: 'boat-outline',
      route: '/modules/suppliers',
    },
    {
      label: 'Team & Roles',
      subtitle: 'Access control & invites',
      icon: 'people-outline',
      route: '/modules/team',
    },
    {
      label: 'Low Stock Alerts',
      subtitle: 'Items below reorder point',
      icon: 'notifications-outline',
      route: '/modules/alerts',
      badgeCount: lowStockCount,
    },
  ];

  const navigateTo = (route: ModuleItem['route']) => {
    onClose();
    router.push(route);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.drawer,
            {
              width: drawerWidth,
              backgroundColor: palette.surface,
              borderRightColor: palette.borderSubtle,
            },
          ]}
        >
          <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
            <View
              style={[
                styles.brandHeader,
                { borderBottomColor: palette.borderSubtle },
              ]}
            >
              <View style={styles.brandRow}>
                <View
                  style={[
                    styles.brandIcon,
                    { backgroundColor: palette.primaryMuted },
                  ]}
                >
                  <Ionicons
                    name="layers-outline"
                    size={22}
                    color={palette.primary}
                  />
                </View>
                <View style={styles.brandText}>
                  <AppText variant="heading">InventoryPro</AppText>
                  <AppText variant="caption" tone="secondary">
                    Enterprise SaaS Suite
                  </AppText>
                </View>
              </View>
              <Pressable onPress={onClose} hitSlop={8}>
                <Ionicons
                  name="close"
                  size={22}
                  color={palette.textSecondary}
                />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.section}>
                <AppText variant="caption" tone="muted" weight="600">
                  ACTIVE WORKSPACE
                </AppText>
                <View style={styles.workspaceList}>
                  {memberships.map((membership) => {
                    const isSelected =
                      activeCompany?.id === membership.company_id;
                    return (
                      <Pressable
                        key={membership.id}
                        onPress={() => {
                          void switchCompany(membership.company_id);
                        }}
                        style={[
                          styles.workspaceItem,
                          {
                            backgroundColor: isSelected
                              ? palette.primaryMuted
                              : palette.surfaceElevated,
                            borderColor: isSelected
                              ? palette.primary
                              : 'transparent',
                          },
                        ]}
                      >
                        <View style={styles.workspaceMeta}>
                          <AppText
                            variant="label"
                            tone={isSelected ? 'primary' : 'default'}
                            numberOfLines={1}
                          >
                            {membership.company.name}
                          </AppText>
                          <AppText variant="caption" tone="secondary">
                            {ROLE_LABELS[membership.role]} •{' '}
                            {membership.company.currency}
                          </AppText>
                        </View>
                        {isSelected ? (
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color={palette.primary}
                          />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.section}>
                <AppText variant="caption" tone="muted" weight="600">
                  OPERATIONS MODULES
                </AppText>
                <View style={styles.moduleList}>
                  {moduleItems.map((item) => (
                    <Pressable
                      key={item.route}
                      onPress={() => navigateTo(item.route)}
                      style={({ pressed }) => [
                        styles.moduleRow,
                        {
                          backgroundColor: pressed
                            ? palette.surfaceElevated
                            : 'transparent',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.moduleIcon,
                          { backgroundColor: palette.surfaceElevated },
                        ]}
                      >
                        <Ionicons
                          name={item.icon}
                          size={19}
                          color={palette.primary}
                        />
                      </View>
                      <View style={styles.moduleText}>
                        <AppText variant="label">{item.label}</AppText>
                        <AppText variant="caption" tone="secondary">
                          {item.subtitle}
                        </AppText>
                      </View>
                      {item.badgeCount ? (
                        <Badge
                          label={String(item.badgeCount)}
                          tone="warning"
                        />
                      ) : (
                        <Ionicons
                          name="chevron-forward"
                          size={16}
                          color={palette.textMuted}
                        />
                      )}
                    </Pressable>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View
              style={[
                styles.footer,
                { borderTopColor: palette.borderSubtle },
              ]}
            >
              <Pressable
                onPress={() => setPreference(isDark ? 'light' : 'dark')}
                style={[
                  styles.themeToggle,
                  { backgroundColor: palette.surfaceElevated },
                ]}
              >
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={18}
                  color={palette.text}
                />
                <AppText variant="label">
                  {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                </AppText>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
        <Pressable style={styles.dismissArea} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(2, 6, 23, 0.5)',
  },
  dismissArea: {
    flex: 1,
  },
  drawer: {
    height: '100%',
    borderRightWidth: 1,
  },
  safeArea: {
    flex: 1,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    gap: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.xl,
  },
  section: {
    gap: Spacing.sm,
  },
  workspaceList: {
    gap: Spacing.xs,
  },
  workspaceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  workspaceMeta: {
    flex: 1,
    gap: 1,
  },
  moduleList: {
    gap: Spacing.xs,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    borderRadius: Radii.md,
    gap: Spacing.md,
  },
  moduleIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleText: {
    flex: 1,
    gap: 1,
  },
  footer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
  },
  themeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
  },
});
