import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';
import { User } from '../types';

const rnBiometrics = new ReactNativeBiometrics();

const STORAGE_KEYS = {
  USER_SESSION: '@legacy_user_session',
  BIOMETRIC_ENABLED: '@legacy_biometric_enabled',
};

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isBiometricAvailable: boolean;
  isBiometricEnabled: boolean;
  biometryType: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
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

  // Check biometric availability and restore session on mount
  useEffect(() => {
    const init = async () => {
      try {
        // Check biometric sensor
        const { available, biometryType: type } =
          await rnBiometrics.isSensorAvailable();
        setIsBiometricAvailable(available);
        if (type === BiometryTypes.FaceID) {
          setBiometryType('Face ID');
        } else if (type === BiometryTypes.TouchID) {
          setBiometryType('Touch ID');
        } else if (type === BiometryTypes.Biometrics) {
          setBiometryType('Biometrics');
        }

        // Check if biometric login is enabled
        const biometricFlag = await AsyncStorage.getItem(
          STORAGE_KEYS.BIOMETRIC_ENABLED,
        );
        setIsBiometricEnabled(biometricFlag === 'true');

        // Restore saved session
        const savedSession = await AsyncStorage.getItem(
          STORAGE_KEYS.USER_SESSION,
        );
        if (savedSession) {
          const parsed = JSON.parse(savedSession);
          parsed.createdAt = new Date(parsed.createdAt);
          parsed.updatedAt = new Date(parsed.updatedAt);
          if (parsed.dateOfBirth) {
            parsed.dateOfBirth = new Date(parsed.dateOfBirth);
          }
          setUser(parsed);
        }
      } catch {
        // Ignore storage errors on init
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const saveSession = async (userData: User) => {
    await AsyncStorage.setItem(
      STORAGE_KEYS.USER_SESSION,
      JSON.stringify(userData),
    );
  };

  const enableBiometrics = useCallback(async () => {
    try {
      const { keysExist } = await rnBiometrics.biometricKeysExist();
      if (!keysExist) {
        await rnBiometrics.createKeys();
      }
      await AsyncStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, 'true');
      setIsBiometricEnabled(true);
    } catch {
      Alert.alert('Error', 'Could not enable biometric login.');
    }
  }, []);

  const disableBiometrics = useCallback(async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, 'false');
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
            {
              text: 'Enable',
              onPress: () => enableBiometrics(),
            },
          ],
        );
      }, 500);
    }
  }, [isBiometricAvailable, isBiometricEnabled, biometryType, enableBiometrics]);

  const login = async (email: string, _password: string) => {
    // Mock authentication - In production, this would call your API
    await new Promise(resolve => setTimeout(resolve, 1000));

    const mockUser: User = {
      id: '1',
      name: 'John Doe',
      email: email,
      avatar: 'https://via.placeholder.com/150',
      isPremium: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setUser(mockUser);
    await saveSession(mockUser);
    promptBiometricEnrollment();
  };

  const signup = async (name: string, email: string, _password: string) => {
    // Mock signup - In production, this would call your API
    await new Promise(resolve => setTimeout(resolve, 1000));

    const mockUser: User = {
      id: '1',
      name: name,
      email: email,
      avatar: 'https://via.placeholder.com/150',
      isPremium: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setUser(mockUser);
    await saveSession(mockUser);
    promptBiometricEnrollment();
  };

  const biometricLogin = async () => {
    try {
      const { success } = await rnBiometrics.simplePrompt({
        promptMessage: 'Sign in to LetterLegacy',
        cancelButtonText: 'Cancel',
      });

      if (success) {
        const savedSession = await AsyncStorage.getItem(
          STORAGE_KEYS.USER_SESSION,
        );
        if (savedSession) {
          const parsed = JSON.parse(savedSession);
          parsed.createdAt = new Date(parsed.createdAt);
          parsed.updatedAt = new Date(parsed.updatedAt);
          if (parsed.dateOfBirth) {
            parsed.dateOfBirth = new Date(parsed.dateOfBirth);
          }
          setUser(parsed);
        } else {
          Alert.alert(
            'No Saved Session',
            'Please sign in with your email and password first.',
          );
        }
      }
    } catch {
      // User cancelled or biometric failed
    }
  };

  const updateUser = async (updates: Partial<User>) => {
    if (!user) return;
    const updatedUser: User = {
      ...user,
      ...updates,
      updatedAt: new Date(),
    };
    setUser(updatedUser);
    await saveSession(updatedUser);
  };

  const logout = () => {
    setUser(null);
    // Keep session in storage so biometric login can restore it next time
  };

  const deleteAccount = async () => {
    setUser(null);
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.USER_SESSION,
      STORAGE_KEYS.BIOMETRIC_ENABLED,
      '@legacyapp_stories',
    ]);
    setIsBiometricEnabled(false);
  };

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
