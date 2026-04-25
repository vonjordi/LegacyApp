// Template for src/config/env.ts.
//
// SETUP:
//   1. Copy this file to env.ts (same directory).
//   2. Fill in the Supabase URL and anon key from your project's API settings:
//      https://app.supabase.com/project/_/settings/api
//   3. env.ts is gitignored — never commit real credentials.
//
// The anon key is a public token; access control comes from RLS policies in the
// database, not from hiding the key. The service_role key, by contrast, must
// NEVER appear in client code.

export const ENV = {
  SUPABASE_URL: 'https://YOUR_PROJECT_REF.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR_ANON_KEY',
} as const;
