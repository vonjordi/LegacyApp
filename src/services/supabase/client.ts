import 'react-native-url-polyfill/auto';
import { Platform, AppState } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import { ENV } from '../../config';
import { authStorage } from './storage';

// We intentionally do NOT throw on missing credentials at import time — that
// would crash the whole app at launch. Auth calls fail with a clear error
// (see assertEnvConfigured) when first exercised.

export const supabase = createClient(
  ENV.SUPABASE_URL || 'https://invalid.supabase.co',
  ENV.SUPABASE_ANON_KEY || 'placeholder',
  {
    auth: {
      storage: authStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web',
    },
  },
);

// Pause/resume the auto-refresh loop with app foreground state on native, so
// tokens refresh as soon as the user returns instead of waiting for the next
// scheduled tick. (Supabase's recommended pattern for React Native.)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', state => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
