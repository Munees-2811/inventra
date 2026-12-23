import { ENV } from '@/constants/env';
import type { Profile, SignInPayload, SignUpPayload } from '@/types';

import { supabase } from './supabase';

function assertConfigured(): void {
  if (!ENV.isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to your .env file.'
    );
  }
}

export const authService = {
  async signIn({ email, password }: SignInPayload) {
    assertConfigured();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      throw error;
    }
    return data;
  },

  async signUp({ email, password, fullName }: SignUpPayload) {
    assertConfigured();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });
    if (error) {
      throw error;
    }
    return data;
  },

  async signOut() {
    if (!ENV.isSupabaseConfigured) {
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }
  },

  async resetPassword(email: string) {
    assertConfigured();
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase()
    );
    if (error) {
      throw error;
    }
  },

  async updatePassword(password: string) {
    assertConfigured();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  },

  async updateOwnProfile(fullName: string, avatarUrl: string | null = null) {
    assertConfigured();
    const { data, error } = await supabase.rpc('update_own_profile', {
      p_full_name: fullName,
      p_avatar_url: avatarUrl,
    });
    if (error) throw error;
    return data;
  },

  async getProfile(userId: string): Promise<Profile | null> {
    if (!ENV.isSupabaseConfigured) {
      return null;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      throw error;
    }
    return data;
  },
};
