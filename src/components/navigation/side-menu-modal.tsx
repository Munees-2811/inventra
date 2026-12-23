import React, { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { router, usePathname } from 'expo-router';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Layers,
  LogOut,
  Moon,
  Sun,
  X,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Badge, ConfirmDialog } from '@/components/ui';
import {
  getSidebarItemsForRole,
  type NavItem,
} from '@/constants/navigation';
import { ROLE_LABELS } from '@/constants/roles';
import { Radii, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTenant } from '@/hooks/use-tenant';
import { useTheme } from '@/hooks/use-theme';
import { getInitials } from '@/utilities/formatters';

interface SideMenuModalProps {
  visible: boolean;
  onClose: () => void;
  notificationCount?: number;
}

function normalizePath(route: string): string {
  return route.replace('/(tabs)', '').replace(/\/+$/, '') || '/';
}

export function SideMenuModal({
  visible,
  onClose,
  notificationCount = 0,
}: SideMenuModalProps) {
  const { palette, isDark, setPreference } = useTheme();
  const { user, profile, signOut } = useAuth();
  const { activeCompany, activeRole, memberships, switchCompany } = useTenant();
  const pathname = usePathname();
  const { width } = useWindowDimensions();

  const drawerWidth = Math.min(width * 0.84, 340);
  const [translateX] = useState(() => new Animated.Value(-drawerWidth));
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const items = getSidebarItemsForRole(activeRole);
  const displayName =
    profile?.full_name || user?.email?.split('@')[0] || 'User';
  const roleLabel = activeRole ? ROLE_LABELS[activeRole] : 'Member';

  useEffect(() => {
    if (visible) {
      translateX.setValue(-drawerWidth);
      fadeAnim.setValue(0);
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [drawerWidth, fadeAnim, translateX, visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -drawerWidth,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleNavigate = (item: NavItem) => {
    if (item.action === 'logout') {
      setLogoutConfirmOpen(true);
      return;
    }
    if (item.children && item.children.length > 0) {
      toggleExpand(item.id);
      return;
    }
    if (item.route) {
      const target = item.route;
      handleClose();
      setTimeout(() => {
        router.push(target);
      }, 60);
    }
  };

  const currentPath = normalizePath(pathname);

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={handleClose}
      >
        <View style={styles.root}>
          <Animated.View
            style={[
              styles.backdrop,
              { opacity: fadeAnim },
            ]}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
          </Animated.View>

          <Animated.View
            style={[
              styles.drawer,
              {
                width: drawerWidth,
                backgroundColor: palette.surface,
                borderRightColor: palette.borderSubtle,
                transform: [{ translateX }],
              },
            ]}
          >
            <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
              {/* Company Logo & Name Header */}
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
                    <Layers size={22} color={palette.primary} />
                  </View>
                  <View style={styles.brandText}>
                    <AppText variant="heading" numberOfLines={1}>
                      {activeCompany?.name ?? 'InventoryPro'}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      InventoryPro ·{' '}
                      {activeRole === 'admin'
                        ? 'Admin Portal'
                        : activeRole === 'employee'
                          ? 'Employee Portal'
                          : 'Workspace Setup'}
                    </AppText>
                  </View>
                </View>
                <Pressable
                  onPress={handleClose}
                  hitSlop={10}
                  accessibilityLabel="Close navigation drawer"
                >
                  <X size={20} color={palette.textSecondary} />
                </Pressable>
              </View>

              {/* Current User Profile Banner */}
              <View
                style={[
                  styles.userBanner,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderBottomColor: palette.borderSubtle,
                  },
                ]}
              >
                <View
                  style={[
                    styles.userAvatar,
                    { backgroundColor: palette.primaryMuted },
                  ]}
                >
                  <AppText variant="label" tone="primary">
                    {getInitials(displayName)}
                  </AppText>
                </View>
                <View style={styles.userMeta}>
                  <AppText variant="label" numberOfLines={1}>
                    {displayName}
                  </AppText>
                  <AppText variant="caption" tone="secondary" numberOfLines={1}>
                    {user?.email ?? ''}
                  </AppText>
                </View>
                <Badge
                  label={roleLabel}
                  tone={activeRole === 'admin' ? 'primary' : 'success'}
                />
              </View>

              <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                {/* Workspace Switcher when user belongs to multiple companies */}
                {memberships.length > 1 ? (
                  <View style={styles.section}>
                    <AppText variant="caption" tone="muted" weight="600">
                      SWITCH WORKSPACE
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
                                variant="caption"
                                weight="600"
                                tone={isSelected ? 'primary' : 'default'}
                                numberOfLines={1}
                              >
                                {membership.company.name}
                              </AppText>
                              <AppText variant="caption" tone="secondary">
                                {ROLE_LABELS[membership.role]}
                              </AppText>
                            </View>
                            {isSelected ? (
                              <CheckCircle2 size={16} color={palette.primary} />
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                {/* Role-Specific Navigation Items */}
                {!activeRole ? (
                  <View
                    style={[
                      styles.setupNotice,
                      {
                        backgroundColor: palette.surfaceElevated,
                        borderColor: palette.borderSubtle,
                      },
                    ]}
                  >
                    <AppText variant="label">Workspace not linked yet</AppText>
                    <AppText variant="caption" tone="secondary">
                      Open Set Up Company Workspace below to create your company
                      (Admin), or ask your Admin to invite this email (Employee).
                    </AppText>
                  </View>
                ) : null}

                <View style={styles.navList}>
                  {items.map((item) => {
                    const isLogout = item.action === 'logout';
                    const hasChildren = Boolean(item.children?.length);
                    const isExpanded = Boolean(expandedIds[item.id]);
                    const itemPath =
                      typeof item.route === 'string'
                        ? normalizePath(item.route)
                        : null;
                    const isActive =
                      !hasChildren &&
                      !isLogout &&
                      itemPath !== null &&
                      currentPath === itemPath;

                    const IconComponent = isLogout ? LogOut : item.icon;
                    const iconColor = isLogout
                      ? palette.danger
                      : isActive
                        ? palette.primary
                        : palette.textSecondary;

                    return (
                      <View key={item.id} style={styles.navGroup}>
                        <Pressable
                          onPress={() => handleNavigate(item)}
                          style={({ pressed }) => [
                            styles.navItem,
                            {
                              backgroundColor: isActive
                                ? palette.primaryMuted
                                : pressed
                                  ? palette.surfaceElevated
                                  : 'transparent',
                            },
                          ]}
                        >
                          <IconComponent size={19} color={iconColor} />
                          <AppText
                            variant="label"
                            tone={
                              isLogout
                                ? 'danger'
                                : isActive
                                  ? 'primary'
                                  : 'default'
                            }
                            style={styles.navLabel}
                            numberOfLines={1}
                          >
                            {item.label}
                          </AppText>

                          {item.badgeKey === 'notifications' &&
                          notificationCount > 0 ? (
                            <Badge
                              label={String(notificationCount)}
                              tone="warning"
                            />
                          ) : hasChildren ? (
                            isExpanded ? (
                              <ChevronDown
                                size={16}
                                color={palette.textMuted}
                              />
                            ) : (
                              <ChevronRight
                                size={16}
                                color={palette.textMuted}
                              />
                            )
                          ) : null}
                        </Pressable>

                        {hasChildren && isExpanded ? (
                          <View
                            style={[
                              styles.subList,
                              { borderLeftColor: palette.borderSubtle },
                            ]}
                          >
                            {item.children?.map((sub) => {
                              const SubIcon = sub.icon;
                              const subPath =
                                typeof sub.route === 'string'
                                  ? normalizePath(sub.route)
                                  : null;
                              const subActive =
                                subPath !== null && currentPath === subPath;
                              return (
                                <Pressable
                                  key={sub.id}
                                  onPress={() => {
                                    handleClose();
                                    setTimeout(() => {
                                      router.push(sub.route);
                                    }, 60);
                                  }}
                                  style={({ pressed }) => [
                                    styles.subItem,
                                    {
                                      backgroundColor: pressed
                                        ? palette.surfaceElevated
                                        : 'transparent',
                                    },
                                  ]}
                                >
                                  <SubIcon
                                    size={15}
                                    color={
                                      subActive
                                        ? palette.primary
                                        : palette.textMuted
                                    }
                                  />
                                  <AppText
                                    variant="caption"
                                    weight={subActive ? '600' : '500'}
                                    tone={subActive ? 'primary' : 'secondary'}
                                    numberOfLines={1}
                                  >
                                    {sub.label}
                                  </AppText>
                                </Pressable>
                              );
                            })}
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Theme Toggle Footer */}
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
                  {isDark ? (
                    <Sun size={17} color={palette.text} />
                  ) : (
                    <Moon size={17} color={palette.text} />
                  )}
                  <AppText variant="label">
                    {isDark ? 'Light Mode' : 'Dark Mode'}
                  </AppText>
                </Pressable>
              </View>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={logoutConfirmOpen}
        title="Sign Out"
        message="Are you sure you want to log out of InventoryPro?"
        confirmLabel="Logout"
        destructive
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          onClose();
          void signOut();
        }}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(2, 6, 23, 0.52)',
  },
  drawer: {
    height: '100%',
    borderRightWidth: 1,
    zIndex: 2,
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
    gap: Spacing.sm,
  },
  brandRow: {
    flex: 1,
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
    flex: 1,
    gap: 1,
  },
  userBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  userAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userMeta: {
    flex: 1,
    gap: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  section: {
    gap: Spacing.xs,
    paddingHorizontal: Spacing.xs,
  },
  workspaceList: {
    gap: Spacing.xs,
  },
  workspaceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  workspaceMeta: {
    flex: 1,
    gap: 1,
  },
  navList: {
    gap: 2,
  },
  setupNotice: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 4,
    marginBottom: Spacing.xs,
  },
  navGroup: {
    gap: 2,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radii.md,
    gap: Spacing.sm,
  },
  navLabel: {
    flex: 1,
  },
  subList: {
    marginLeft: 24,
    paddingLeft: Spacing.md,
    borderLeftWidth: 1,
    gap: 2,
  },
  subItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.sm,
  },
  footer: {
    padding: Spacing.md,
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
