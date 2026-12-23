import 'react-native-url-polyfill/auto';
import './storage-polyfill';

import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { ENV } from '@/constants/env';
import type { Database } from '@/types/database';

const safeStorage: SupportedStorage = {
  getItem: (key: string) => {
    if (typeof globalThis.localStorage === 'undefined') {
      return null;
    }
    return globalThis.localStorage.getItem(key);
  },
  setItem: (key: string, value: string) => {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(key, value);
    }
  },
  removeItem: (key: string) => {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.removeItem(key);
    }
  },
};

const FALLBACK_URL = 'https://placeholder.supabase.co';
const FALLBACK_KEY = 'placeholder-publishable-key';

export const supabase = createClient<Database>(
  ENV.isSupabaseConfigured ? ENV.supabaseUrl : FALLBACK_URL,
  ENV.isSupabaseConfigured ? ENV.supabasePublishableKey : FALLBACK_KEY,
  {
    auth: {
      storage: safeStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

let appStateListenerRegistered = false;

export function registerSupabaseAuthRefresh(): () => void {
  if (Platform.OS === 'web' || appStateListenerRegistered) {
    return () => {};
  }

  appStateListenerRegistered = true;
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void supabase.auth.startAutoRefresh();
    } else {
      void supabase.auth.stopAutoRefresh();
    }
  });

  return () => {
    appStateListenerRegistered = false;
    subscription.remove();
  };
}
