import { ENV } from './env';

export { ENV };

export function assertEnvConfigured(): void {
  if (!ENV.SUPABASE_URL || !ENV.SUPABASE_ANON_KEY) {
    throw new Error(
      'Supabase credentials missing. Copy src/config/env.example.ts to env.ts and fill in SUPABASE_URL + SUPABASE_ANON_KEY.',
    );
  }
}
