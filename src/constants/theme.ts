import { Platform } from 'react-native';

export interface ThemePalette {
  mode: 'light' | 'dark';
  primary: string;
  primaryForeground: string;
  primaryMuted: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  successMuted: string;
  warning: string;
  warningMuted: string;
  danger: string;
  dangerMuted: string;
  info: string;
  infoMuted: string;
  tabBar: string;
  tabBarBorder: string;
}

export const Colors: Record<'light' | 'dark', ThemePalette> = {
  light: {
    mode: 'light',
    primary: '#2563EB',
    primaryForeground: '#FFFFFF',
    primaryMuted: '#DBEAFE',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceElevated: '#F1F5F9',
    border: '#CBD5E1',
    borderSubtle: '#E2E8F0',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    success: '#16A34A',
    successMuted: '#DCFCE7',
    warning: '#D97706',
    warningMuted: '#FEF3C7',
    danger: '#DC2626',
    dangerMuted: '#FEE2E2',
    info: '#0284C7',
    infoMuted: '#E0F2FE',
    tabBar: '#FFFFFF',
    tabBarBorder: '#E2E8F0',
  },
  dark: {
    mode: 'dark',
    primary: '#3B82F6',
    primaryForeground: '#FFFFFF',
    primaryMuted: '#1E3A8A',
    background: '#0B1120',
    surface: '#111827',
    surfaceElevated: '#1E293B',
    border: '#334155',
    borderSubtle: '#1E293B',
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    success: '#22C55E',
    successMuted: '#14532D',
    warning: '#F59E0B',
    warningMuted: '#78350F',
    danger: '#EF4444',
    dangerMuted: '#7F1D1D',
    info: '#38BDF8',
    infoMuted: '#0C4A6E',
    tabBar: '#111827',
    tabBarBorder: '#1E293B',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
});
