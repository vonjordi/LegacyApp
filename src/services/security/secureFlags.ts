import { Platform } from 'react-native';
import * as Keychain from 'react-native-keychain';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Boolean flags that gate sensitive UX (e.g. "biometric login enabled") live
// in the keychain on native instead of AsyncStorage. The value itself is not
// a credential, but bringing it under the same hardware-backed protection as
// the Supabase session avoids a class of "flip the flag in plaintext to
// bypass biometric" attacks on a jailbroken/rooted device.

const KEYCHAIN_PREFIX = 'com.legacyapp.flag.';

const native = {
  async get(key: string): Promise<boolean> {
    const result = await Keychain.getGenericPassword({ service: KEYCHAIN_PREFIX + key });
    return result ? result.password === 'true' : false;
  },
  async set(key: string, value: boolean): Promise<void> {
    await Keychain.setGenericPassword('flag', value ? 'true' : 'false', {
      service: KEYCHAIN_PREFIX + key,
      accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK,
    });
  },
  async clear(key: string): Promise<void> {
    await Keychain.resetGenericPassword({ service: KEYCHAIN_PREFIX + key });
  },
};

const web = {
  async get(key: string): Promise<boolean> {
    const v = await AsyncStorage.getItem(`@legacy_flag/${key}`);
    return v === 'true';
  },
  async set(key: string, value: boolean): Promise<void> {
    await AsyncStorage.setItem(`@legacy_flag/${key}`, value ? 'true' : 'false');
  },
  async clear(key: string): Promise<void> {
    await AsyncStorage.removeItem(`@legacy_flag/${key}`);
  },
};

const impl = Platform.OS === 'web' ? web : native;

export const secureFlags = {
  /** Read a stored boolean flag. Returns false if unset or on read error. */
  get: (key: string) => impl.get(key).catch(() => false),
  set: (key: string, value: boolean) => impl.set(key, value),
  clear: (key: string) => impl.clear(key),
};

export const FLAGS = {
  BIOMETRIC_ENABLED: 'biometric_enabled',
} as const;
