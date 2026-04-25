import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography } from '../../theme';

const APP_VERSION = '1.0';
const BUILD_NUMBER = '2';

type FontSize = 'small' | 'medium' | 'large';

const SettingsScreen = () => {
  const {
    isBiometricAvailable,
    isBiometricEnabled,
    biometryType,
    enableBiometrics,
    disableBiometrics,
    deleteAccount,
  } = useAuth();

  const [darkMode, setDarkMode] = useState(false);
  const [fontSize, setFontSize] = useState<FontSize>('medium');
  const [notifications, setNotifications] = useState(true);

  const handleBiometricToggle = async (value: boolean) => {
    if (value) {
      await enableBiometrics();
    } else {
      await disableBiometrics();
    }
  };

  const handleDarkModeToggle = async (value: boolean) => {
    setDarkMode(value);
    await AsyncStorage.setItem('@letterlegacy_dark_mode', JSON.stringify(value));
  };

  const handleNotificationsToggle = async (value: boolean) => {
    setNotifications(value);
    await AsyncStorage.setItem('@letterlegacy_notifications', JSON.stringify(value));
  };

  const handleFontSizeChange = async (size: FontSize) => {
    setFontSize(size);
    await AsyncStorage.setItem('@letterlegacy_font_size', size);
  };

  const handleExportData = () => {
    Alert.alert(
      'Export My Data',
      'This will prepare a copy of all your stories and profile data. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Export',
          onPress: () => {
            Alert.alert('Coming Soon', 'Data export will be available in a future update.');
          },
        },
      ],
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete all your data including stories, profile, and settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Are you sure?',
              'This action is irreversible.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, Delete Everything',
                  style: 'destructive',
                  onPress: deleteAccount,
                },
              ],
            );
          },
        },
      ],
    );
  };

  const handleContactSupport = () => {
    Linking.openURL('mailto:support@inspiracube.com?subject=LetterLegacy%20Support');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Account */}
      <Text style={styles.sectionHeader}>ACCOUNT</Text>
      <View style={styles.section}>
        {isBiometricAvailable && (
          <View style={styles.row}>
            <Icon name="finger-print-outline" size={22} color={colors.primary} />
            <Text style={styles.rowLabel}>{biometryType || 'Biometric Login'}</Text>
            <Switch
              value={isBiometricEnabled}
              onValueChange={handleBiometricToggle}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={isBiometricEnabled ? colors.primary : colors.textSecondary}
            />
          </View>
        )}
        <View style={[styles.row, styles.rowLast]}>
          <Icon name="notifications-outline" size={22} color={colors.primary} />
          <Text style={styles.rowLabel}>Notifications</Text>
          <Switch
            value={notifications}
            onValueChange={handleNotificationsToggle}
            trackColor={{ false: colors.border, true: colors.primaryLight }}
            thumbColor={notifications ? colors.primary : colors.textSecondary}
          />
        </View>
      </View>

      {/* Appearance */}
      <Text style={styles.sectionHeader}>APPEARANCE</Text>
      <View style={styles.section}>
        <View style={styles.row}>
          <Icon name="moon-outline" size={22} color={colors.primary} />
          <Text style={styles.rowLabel}>Dark Mode</Text>
          <Switch
            value={darkMode}
            onValueChange={handleDarkModeToggle}
            trackColor={{ false: colors.border, true: colors.primaryLight }}
            thumbColor={darkMode ? colors.primary : colors.textSecondary}
          />
        </View>
        <View style={[styles.row, styles.rowLast]}>
          <Icon name="text-outline" size={22} color={colors.primary} />
          <Text style={styles.rowLabel}>Font Size</Text>
          <View style={styles.fontSizeSelector}>
            {(['small', 'medium', 'large'] as FontSize[]).map(size => (
              <TouchableOpacity
                key={size}
                style={[
                  styles.fontSizeOption,
                  fontSize === size && styles.fontSizeOptionActive,
                ]}
                onPress={() => handleFontSizeChange(size)}
              >
                <Text
                  style={[
                    styles.fontSizeText,
                    fontSize === size && styles.fontSizeTextActive,
                  ]}
                >
                  {size === 'small' ? 'S' : size === 'medium' ? 'M' : 'L'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Privacy & Data */}
      <Text style={styles.sectionHeader}>PRIVACY & DATA</Text>
      <View style={styles.section}>
        <TouchableOpacity style={styles.row} onPress={handleExportData}>
          <Icon name="download-outline" size={22} color={colors.primary} />
          <Text style={styles.rowLabel}>Export My Data</Text>
          <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.row, styles.rowLast]} onPress={handleDeleteAccount}>
          <Icon name="trash-outline" size={22} color={colors.error} />
          <Text style={[styles.rowLabel, { color: colors.error }]}>Delete Account</Text>
          <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Support */}
      <Text style={styles.sectionHeader}>SUPPORT</Text>
      <View style={styles.section}>
        <TouchableOpacity style={styles.row} onPress={handleContactSupport}>
          <Icon name="mail-outline" size={22} color={colors.primary} />
          <Text style={styles.rowLabel}>Contact Support</Text>
          <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => Alert.alert('Terms of Service', 'Coming soon.')}>
          <Icon name="document-text-outline" size={22} color={colors.primary} />
          <Text style={styles.rowLabel}>Terms of Service</Text>
          <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.row, styles.rowLast]} onPress={() => Alert.alert('Privacy Policy', 'Coming soon.')}>
          <Icon name="shield-checkmark-outline" size={22} color={colors.primary} />
          <Text style={styles.rowLabel}>Privacy Policy</Text>
          <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* About */}
      <Text style={styles.sectionHeader}>ABOUT</Text>
      <View style={styles.section}>
        <View style={[styles.row, styles.rowLast]}>
          <Icon name="information-circle-outline" size={22} color={colors.primary} />
          <Text style={styles.rowLabel}>Version</Text>
          <Text style={styles.rowValue}>{APP_VERSION} ({BUILD_NUMBER})</Text>
        </View>
      </View>

      <Text style={styles.footer}>Powered by Inspiracube</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: 40,
  },
  sectionHeader: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textSecondary,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    letterSpacing: 0.8,
  },
  section: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowLabel: {
    flex: 1,
    fontSize: typography.fontSize.base,
    color: colors.text,
    marginLeft: spacing.md,
    fontWeight: typography.fontWeight.medium,
  },
  rowValue: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  fontSizeSelector: {
    flexDirection: 'row',
    gap: 6,
  },
  fontSizeOption: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  fontSizeOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  fontSizeText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textSecondary,
  },
  fontSizeTextActive: {
    color: colors.surface,
  },
  footer: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: typography.fontSize.xs,
    marginTop: spacing.xl,
    letterSpacing: 0.5,
  },
});

export default SettingsScreen;
