import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../context/AuthContext';
import { useStories } from '../../context/StoryContext';
import { colors, spacing, typography } from '../../theme';
import {
  createBackup,
  restoreFromCloud,
  RestoreFailureError,
} from '../../services/backup';
import {
  checkLatestBackupHealth,
  type BackupHealth,
} from '../../services/backup/backupHealthCheck';
import {
  getChosenProviderId,
  setChosenProviderId,
} from '../../services/backup/backupSettings';
import {
  listAvailableProviders,
  type ProviderId,
} from '../../services/cloud/cloudServiceFactory';

const APP_VERSION = '1.0';
const BUILD_NUMBER = '2';

type FontSize = 'small' | 'medium' | 'large';

const SettingsScreen = () => {
  const {
    user,
    isBiometricAvailable,
    isBiometricEnabled,
    biometryType,
    enableBiometrics,
    disableBiometrics,
    deleteAccount,
  } = useAuth();

  const { refreshStories } = useStories();

  const [darkMode, setDarkMode] = useState(false);
  const [fontSize, setFontSize] = useState<FontSize>('medium');
  const [notifications, setNotifications] = useState(true);
  const [backupBusy, setBackupBusy] = useState<'idle' | 'backing-up' | 'restoring'>(
    'idle',
  );
  const [backupHealth, setBackupHealth] = useState<BackupHealth | null>(null);
  const [chosenProvider, setChosenProvider] = useState<ProviderId | null>(null);

  const cloudAvailable = Platform.OS !== 'web';
  const providerCatalog = cloudAvailable ? listAvailableProviders() : [];
  const showsProviderPicker = cloudAvailable && providerCatalog.length > 1;

  const refreshBackupHealth = useCallback(async () => {
    if (!cloudAvailable) return;
    try {
      const h = await checkLatestBackupHealth();
      setBackupHealth(h);
    } catch {
      setBackupHealth(null);
    }
  }, [cloudAvailable]);

  useEffect(() => {
    refreshBackupHealth();
  }, [refreshBackupHealth]);

  useEffect(() => {
    if (!cloudAvailable || !user) {
      setChosenProvider(null);
      return;
    }
    getChosenProviderId(user.id).then(setChosenProvider).catch(() => {});
  }, [cloudAvailable, user]);

  const handleChooseProvider = () => {
    if (!user) return;
    const buttons = providerCatalog.map(p => ({
      text:
        p.displayName +
        (p.id === chosenProvider ? '  ✓' : '') +
        (!p.isAvailable ? ' (not configured)' : ''),
      onPress: async () => {
        if (!p.isAvailable) {
          Alert.alert('Not configured', p.unavailableReason ?? '');
          return;
        }
        await setChosenProviderId(user.id, p.id);
        setChosenProvider(p.id);
        await refreshBackupHealth();
      },
    }));
    Alert.alert('Backup destination', 'Where should backups be stored?', [
      ...buttons,
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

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

  const handleBackupNow = () => {
    if (!cloudAvailable) {
      Alert.alert('Not available', 'Cloud backup is only available on iOS and Android.');
      return;
    }
    Alert.alert(
      'Back up to cloud',
      Platform.OS === 'ios'
        ? 'Save a copy of your stories and photos to iCloud. Continue?'
        : 'Save a copy of your stories and photos to Google Drive. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Back up',
          onPress: async () => {
            setBackupBusy('backing-up');
            try {
              const result = await createBackup();
              await refreshBackupHealth();
              Alert.alert(
                'Backup complete',
                `Saved ${result.storyCount} stor${result.storyCount === 1 ? 'y' : 'ies'} and ${result.assetCount} photo${result.assetCount === 1 ? '' : 's'} (${formatBytes(result.bytesUploaded)}).`,
              );
            } catch (err) {
              Alert.alert(
                'Backup failed',
                err instanceof Error ? err.message : 'Unknown error.',
              );
            } finally {
              setBackupBusy('idle');
            }
          },
        },
      ],
    );
  };

  const handleRestoreFromCloud = () => {
    if (!cloudAvailable) {
      Alert.alert('Not available', 'Cloud restore is only available on iOS and Android.');
      return;
    }
    Alert.alert(
      'Restore from cloud',
      'This will replace ALL of your local stories and photos with the most recent backup. A safety snapshot is taken first so you can revert if needed. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: async () => {
            setBackupBusy('restoring');
            try {
              const result = await restoreFromCloud({ replaceExisting: true });
              await refreshStories();
              await refreshBackupHealth();
              Alert.alert(
                'Restore complete',
                `Restored ${result.storyCount} stor${result.storyCount === 1 ? 'y' : 'ies'} and ${result.assetCount} photo${result.assetCount === 1 ? '' : 's'}. ${
                  result.safetySnapshotId
                    ? 'A safety snapshot of your previous data is kept on this device.'
                    : ''
                }`,
              );
            } catch (err) {
              const msg =
                err instanceof RestoreFailureError
                  ? err.message
                  : err instanceof Error
                    ? err.message
                    : 'Unknown error.';
              Alert.alert('Restore failed', msg);
            } finally {
              setBackupBusy('idle');
            }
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

      {/* Backup & Restore */}
      {cloudAvailable && (
        <>
          <Text style={styles.sectionHeader}>BACKUP & RESTORE</Text>
          <View style={styles.section}>
            {showsProviderPicker && (
              <TouchableOpacity style={styles.row} onPress={handleChooseProvider}>
                <Icon name="cloud-outline" size={22} color={colors.primary} />
                <Text style={styles.rowLabel}>Backup destination</Text>
                <Text style={styles.rowValue}>
                  {providerCatalog.find(p => p.id === chosenProvider)?.displayName ??
                    'Choose…'}
                </Text>
                <Icon
                  name="chevron-forward"
                  size={20}
                  color={colors.textSecondary}
                  style={{ marginLeft: spacing.sm }}
                />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.row}
              onPress={handleBackupNow}
              disabled={backupBusy !== 'idle'}>
              <Icon name="cloud-upload-outline" size={22} color={colors.primary} />
              <Text style={styles.rowLabel}>
                {chosenProvider === 'gdrive'
                  ? 'Back up to Google Drive'
                  : chosenProvider === 'icloud'
                    ? 'Back up to iCloud'
                    : Platform.OS === 'ios'
                      ? 'Back up to iCloud'
                      : 'Back up to Google Drive'}
              </Text>
              {backupBusy === 'backing-up' ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.row}
              onPress={handleRestoreFromCloud}
              disabled={backupBusy !== 'idle'}>
              <Icon name="cloud-download-outline" size={22} color={colors.primary} />
              <Text style={styles.rowLabel}>Restore from cloud</Text>
              {backupBusy === 'restoring' ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
              )}
            </TouchableOpacity>
            <View style={[styles.row, styles.rowLast, styles.rowStatus]}>
              <Icon
                name={backupHealth?.ok ? 'checkmark-circle' : 'help-circle-outline'}
                size={22}
                color={backupHealth?.ok ? colors.primary : colors.textSecondary}
              />
              <View style={styles.statusTextWrap}>
                <Text style={styles.rowLabel}>Last backup</Text>
                <Text style={styles.rowSubtext}>
                  {describeBackupHealth(backupHealth)}
                </Text>
              </View>
            </View>
          </View>
        </>
      )}

      {/* Privacy & Data */}
      <Text style={styles.sectionHeader}>PRIVACY & DATA</Text>
      <View style={styles.section}>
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
  rowStatus: {
    alignItems: 'flex-start',
  },
  statusTextWrap: {
    flex: 1,
    marginLeft: spacing.md,
  },
  rowSubtext: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
});

function describeBackupHealth(h: BackupHealth | null): string {
  if (!h) return 'Checking…';
  if (!h.ok && h.issues[0]?.code === 'no_backup') return 'No backups yet.';
  if (!h.ok) return h.issues[0].message;
  if (!h.takenAt) return `${h.storyCount} stories backed up.`;
  return `${h.storyCount} stor${h.storyCount === 1 ? 'y' : 'ies'} · ${h.assetCount} photo${h.assetCount === 1 ? '' : 's'} · ${formatRelativeTime(h.takenAt)}`;
}

function formatRelativeTime(d: Date): string {
  const diffMs = Date.now() - d.getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
}

function formatBytes(b: number): string {
  if (b < 1024) return `${b}B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)}KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)}MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)}GB`;
}

export default SettingsScreen;
