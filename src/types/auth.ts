import type { Session, User } from '@supabase/supabase-js';

import type { CompanyRole, Profile } from './database';

export interface SignInPayload {
  email: string;
  password: string;
  expectedRole?: CompanyRole;
}

export interface SignUpPayload {
  email: string;
  password: string;
  fullName: string;
}

export interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}
