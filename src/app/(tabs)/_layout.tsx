import React, { useState } from 'react';
import { Tabs } from 'expo-router';
import {
  History,
  LayoutDashboard,
  Menu,
  Package,
  ScanBarcode,
} from 'lucide-react-native';

import { SideMenuModal } from '@/components/navigation/side-menu-modal';
import { useTheme } from '@/hooks/use-theme';

export default function TabsLayout() {
  const { palette } = useTheme();
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: palette.primary,
          tabBarInactiveTintColor: palette.textMuted,
          tabBarStyle: {
            backgroundColor: palette.tabBar,
            borderTopColor: palette.tabBarBorder,
            height: 62,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ color, size }) => (
              <LayoutDashboard size={size} color={color as string} />
            ),
          }}
        />
        <Tabs.Screen
          name="products"
          options={{
            title: 'Products',
            tabBarIcon: ({ color, size }) => (
              <Package size={size} color={color as string} />
            ),
          }}
        />
        <Tabs.Screen
          name="scan"
          options={{
            title: 'Scan',
            tabBarIcon: ({ color, size }) => (
              <ScanBarcode size={size} color={color as string} />
            ),
          }}
        />
        <Tabs.Screen
          name="transactions"
          options={{
            title: 'Transactions',
            tabBarIcon: ({ color, size }) => (
              <History size={size} color={color as string} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'More',
            tabBarIcon: ({ color, size }) => (
              <Menu size={size} color={color as string} />
            ),
          }}
          listeners={{
            tabPress: (event) => {
              event.preventDefault();
              setMoreOpen(true);
            },
          }}
        />
      </Tabs>

      <SideMenuModal visible={moreOpen} onClose={() => setMoreOpen(false)} />
    </>
  );
}
