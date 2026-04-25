import { Platform } from 'react-native';
import * as Keychain from 'react-native-keychain';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage interface that Supabase auth expects.
// Each Supabase session key becomes a separate keychain service entry on
// native, and a localStorage entry on web (via AsyncStorage's web shim).
export interface SupabaseAuthStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const KEYCHAIN_SERVICE_PREFIX = 'com.legacyapp.supabase.';

const keychainStorage: SupabaseAuthStorage = {
  async getItem(key) {
    const result = await Keychain.getGenericPassword({
      service: KEYCHAIN_SERVICE_PREFIX + key,
    });
    return result ? result.password : null;
  },

  async setItem(key, value) {
    await Keychain.setGenericPassword('supabase', value, {
      service: KEYCHAIN_SERVICE_PREFIX + key,
      accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK,
    });
  },

  async removeItem(key) {
    await Keychain.resetGenericPassword({
      service: KEYCHAIN_SERVICE_PREFIX + key,
    });
  },
};

const asyncStorageStorage: SupabaseAuthStorage = {
  getItem: key => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: key => AsyncStorage.removeItem(key),
};

export const authStorage: SupabaseAuthStorage =
  Platform.OS === 'web' ? asyncStorageStorage : keychainStorage;
