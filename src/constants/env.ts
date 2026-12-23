export type AppEnvironment = 'development' | 'staging' | 'production';

interface EnvConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
  appEnv: AppEnvironment;
  isSupabaseConfigured: boolean;
}

function normalizeEnv(value: string | undefined): string {
  return value?.trim() ?? '';
}

function parseAppEnv(value: string | undefined): AppEnvironment {
  if (value === 'production' || value === 'staging') {
    return value;
  }
  return 'development';
}

const supabaseUrl = normalizeEnv(process.env.EXPO_PUBLIC_SUPABASE_URL);
const supabasePublishableKey = normalizeEnv(
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

const isValidHttpUrl =
  supabaseUrl.startsWith('https://') || supabaseUrl.startsWith('http://');

export const ENV: EnvConfig = {
  supabaseUrl,
  supabasePublishableKey,
  appEnv: parseAppEnv(process.env.EXPO_PUBLIC_APP_ENV),
  isSupabaseConfigured:
    isValidHttpUrl &&
    supabasePublishableKey.length > 0 &&
    !supabaseUrl.includes('your-project-ref'),
};
