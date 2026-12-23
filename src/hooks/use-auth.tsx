import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';

import { ENV } from '@/constants/env';
import { MOCK_USER } from '@/data/mock-inventory';
import { authService } from '@/services/auth.service';
import {
  registerSupabaseAuthRefresh,
  supabase,
} from '@/services/supabase';
import type {
  AuthState,
  Profile,
  SignInPayload,
  SignUpPayload,
} from '@/types';

interface AuthContextValue extends AuthState {
  signIn: (payload: SignInPayload) => Promise<void>;
  signUp: (payload: SignUpPayload) => Promise<{ needsEmailVerification: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const DEMO_PROFILE: Profile = {
  id: MOCK_USER.id,
  email: MOCK_USER.email,
  full_name: MOCK_USER.fullName,
  avatar_url: null,
  default_company_id: 'comp-apex',
  created_at: '2026-01-10T09:00:00Z',
  updated_at: '2026-01-10T09:00:00Z',
};

const DEMO_USER = {
  id: MOCK_USER.id,
  email: MOCK_USER.email,
  app_metadata: {},
  user_metadata: { full_name: MOCK_USER.fullName },
  aud: 'authenticated',
  created_at: '2026-01-10T09:00:00Z',
} as User;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(
    ENV.isSupabaseConfigured ? null : DEMO_USER
  );
  const [profile, setProfile] = useState<Profile | null>(
    ENV.isSupabaseConfigured ? null : DEMO_PROFILE
  );
  const [demoSignedIn, setDemoSignedIn] = useState<boolean>(
    !ENV.isSupabaseConfigured
  );
  const [isLoading, setIsLoading] = useState<boolean>(ENV.isSupabaseConfigured);

  const loadProfile = useCallback(async (userId: string) => {
    try {
      const nextProfile = await authService.getProfile(userId);
      setProfile(nextProfile);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    const unregisterRefresh = registerSupabaseAuthRefresh();

    if (!ENV.isSupabaseConfigured) {
      return unregisterRefresh;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!isMounted) return;
        const currentSession = data.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        if (currentSession?.user) {
          await loadProfile(currentSession.user.id);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        void loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
      setIsLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      unregisterRefresh();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (payload: SignInPayload) => {
    if (!ENV.isSupabaseConfigured) {
      setUser({ ...DEMO_USER, email: payload.email.trim().toLowerCase() });
      setProfile({ ...DEMO_PROFILE, email: payload.email.trim().toLowerCase() });
      setDemoSignedIn(true);
      return;
    }
    await authService.signIn(payload);
  }, []);

  const signUp = useCallback(async (payload: SignUpPayload) => {
    if (!ENV.isSupabaseConfigured) {
      setUser({ ...DEMO_USER, email: payload.email.trim().toLowerCase() });
      setProfile({
        ...DEMO_PROFILE,
        email: payload.email.trim().toLowerCase(),
        full_name: payload.fullName.trim(),
      });
      setDemoSignedIn(true);
      return { needsEmailVerification: false };
    }
    const data = await authService.signUp(payload);
    return {
      needsEmailVerification: Boolean(data.user && !data.session),
    };
  }, []);

  const signOut = useCallback(async () => {
    if (!ENV.isSupabaseConfigured) {
      setDemoSignedIn(false);
      return;
    }
    await authService.signOut();
  }, []);

  const userId = user?.id ?? null;

  const refreshProfile = useCallback(async () => {
    if (!ENV.isSupabaseConfigured) {
      return;
    }
    if (userId) {
      await loadProfile(userId);
    }
  }, [loadProfile, userId]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: ENV.isSupabaseConfigured ? user : demoSignedIn ? user : null,
      profile: ENV.isSupabaseConfigured ? profile : demoSignedIn ? profile : null,
      isLoading,
      isAuthenticated: ENV.isSupabaseConfigured
        ? Boolean(session?.user)
        : demoSignedIn,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [
      demoSignedIn,
      isLoading,
      profile,
      refreshProfile,
      session,
      signIn,
      signOut,
      signUp,
      user,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
