import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';
import { User } from '../types';
import {
  signupWithEmail,
  loginWithEmail,
  logout as authLogout,
  getCurrentUser,
  patchCurrentUser,
  onAuthChange,
} from '../services/auth/authService';
import { supabase } from '../services/supabase/client';
import { FLAGS, secureFlags } from '../services/security/secureFlags';

const rnBiometrics = new ReactNativeBiometrics();

// Legacy AsyncStorage key — read-only, used to migrate the flag into the
// keychain on first run after upgrading. Once migrated, never written again.
const LEGACY_BIOMETRIC_KEY = '@legacy_biometric_enabled';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isBiometricAvailable: boolean;
  isBiometricEnabled: boolean;
  biometryType: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  biometricLogin: () => Promise<void>;
  enableBiometrics: () => Promise<void>;
  disableBiometrics: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [biometryType, setBiometryType] = useState<string | null>(null);

  // When biometric login is enabled and we boot with an existing session,
  // we keep `user` null until biometric prompt succeeds. The session itself
  // remains live in Supabase (keychain-backed), so once the prompt passes
  // we populate `user` from getCurrentUser() — no re-auth round trip.
  const sessionGatedByBiometric = useRef(false);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    const init = async () => {
      try {
        const { available, biometryType: type } =
          await rnBiometrics.isSensorAvailable();
        setIsBiometricAvailable(available);
        if (type === BiometryTypes.FaceID) setBiometryType('Face ID');
        else if (type === BiometryTypes.TouchID) setBiometryType('Touch ID');
        else if (type === BiometryTypes.Biometrics) setBiometryType('Biometrics');

        // One-time migration: legacy AsyncStorage flag → keychain
        const legacyFlag = await AsyncStorage.getItem(LEGACY_BIOMETRIC_KEY);
        if (legacyFlag !== null) {
          await secureFlags.set(FLAGS.BIOMETRIC_ENABLED, legacyFlag === 'true');
          await AsyncStorage.removeItem(LEGACY_BIOMETRIC_KEY);
        }

        const biometricOn = await secureFlags.get(FLAGS.BIOMETRIC_ENABLED);
        setIsBiometricEnabled(biometricOn);

        const restored = await getCurrentUser();
        if (restored && biometricOn) {
          sessionGatedByBiometric.current = true;
        } else if (restored) {
          setUser(restored);
        }

        unsubscribe = onAuthChange(nextUser => {
          if (sessionGatedByBiometric.current && nextUser) {
            // Don't populate user until biometric unlocks; leave the gate.
            return;
          }
          setUser(nextUser);
        });
      } catch {
        // Network/keychain errors during init shouldn't block app launch.
      } finally {
        setIsLoading(false);
      }
    };

    init();
    return () => {
      unsubscribe?.();
    };
  }, []);

  const enableBiometrics = useCallback(async () => {
    try {
      const { keysExist } = await rnBiometrics.biometricKeysExist();
      if (!keysExist) await rnBiometrics.createKeys();
      await secureFlags.set(FLAGS.BIOMETRIC_ENABLED, true);
      setIsBiometricEnabled(true);
    } catch {
      Alert.alert('Error', 'Could not enable biometric login.');
    }
  }, []);

  const disableBiometrics = useCallback(async () => {
    try {
      await secureFlags.set(FLAGS.BIOMETRIC_ENABLED, false);
      setIsBiometricEnabled(false);
    } catch {
      Alert.alert('Error', 'Could not disable biometric login.');
    }
  }, []);

  const promptBiometricEnrollment = useCallback(() => {
    if (isBiometricAvailable && !isBiometricEnabled) {
      setTimeout(() => {
        Alert.alert(
          `Enable ${biometryType || 'Biometric Login'}?`,
          `Sign in faster next time with ${biometryType || 'biometrics'}.`,
          [
            { text: 'Not Now', style: 'cancel' },
            { text: 'Enable', onPress: () => enableBiometrics() },
          ],
        );
      }, 500);
    }
  }, [isBiometricAvailable, isBiometricEnabled, biometryType, enableBiometrics]);

  const login = useCallback(
    async (email: string, password: string) => {
      const next = await loginWithEmail(email, password);
      sessionGatedByBiometric.current = false;
      setUser(next);
      promptBiometricEnrollment();
    },
    [promptBiometricEnrollment],
  );

  const signup = useCallback(
    async (name: string, email: string, password: string) => {
      const next = await signupWithEmail(name, email, password);
      sessionGatedByBiometric.current = false;
      setUser(next);
      promptBiometricEnrollment();
    },
    [promptBiometricEnrollment],
  );

  const biometricLogin = useCallback(async () => {
    try {
      const { success } = await rnBiometrics.simplePrompt({
        promptMessage: 'Sign in to LetterLegacy',
        cancelButtonText: 'Cancel',
      });
      if (!success) return;
      const restored = await getCurrentUser();
      if (restored) {
        sessionGatedByBiometric.current = false;
        setUser(restored);
      } else {
        Alert.alert(
          'No Saved Session',
          'Please sign in with your email and password first.',
        );
      }
    } catch {
      // User cancelled or biometric failed.
    }
  }, []);

  const updateUser = useCallback(async (updates: Partial<User>) => {
    const next = await patchCurrentUser({
      name: updates.name,
      avatar: updates.avatar,
      bio: updates.bio,
      dateOfBirth: updates.dateOfBirth,
      isPremium: updates.isPremium,
    });
    setUser(next);
  }, []);

  const logout = useCallback(async () => {
    await authLogout();
    sessionGatedByBiometric.current = false;
    setUser(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    // Removing the auth.users row requires admin privileges (service_role key)
    // and so must run server-side via a Supabase Edge Function. Until that
    // function is deployed we delete the profile row + sign out + clear local
    // biometric flag, which removes all client-visible state.
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await supabase.from('profiles').delete().eq('id', data.user.id);
    }
    await authLogout();
    await secureFlags.clear(FLAGS.BIOMETRIC_ENABLED);
    await AsyncStorage.multiRemove([LEGACY_BIOMETRIC_KEY, '@legacyapp_stories']);
    setIsBiometricEnabled(false);
    sessionGatedByBiometric.current = false;
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isBiometricAvailable,
        isBiometricEnabled,
        biometryType,
        login,
        signup,
        logout,
        biometricLogin,
        enableBiometrics,
        disableBiometrics,
        updateUser,
        deleteAccount,
      }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
