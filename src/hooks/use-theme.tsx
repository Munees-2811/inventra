import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';

import { Colors, type ThemePalette } from '@/constants/theme';

export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemeContextValue {
  palette: ThemePalette;
  scheme: 'light' | 'dark';
  preference: ThemePreference;
  isDark: boolean;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');

  const value = useMemo<ThemeContextValue>(() => {
    const resolvedScheme: 'light' | 'dark' =
      preference === 'system'
        ? systemScheme === 'dark'
          ? 'dark'
          : 'light'
        : preference;

    return {
      palette: Colors[resolvedScheme],
      scheme: resolvedScheme,
      preference,
      isDark: resolvedScheme === 'dark',
      setPreference,
    };
  }, [preference, systemScheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within AppThemeProvider');
  }
  return context;
}
