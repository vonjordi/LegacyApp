import { Platform } from 'react-native';
import { CloudStorageProvider } from './types';

// Picks the default cloud provider for the current platform:
//   iOS    → iCloud (system-managed identity, no extra OAuth)
//   Android/web → Google Drive (appDataFolder, OAuth)
// The user can later override this per-account in Settings; for the MVP we
// keep it implicit.

let cached: CloudStorageProvider | null = null;

export function getDefaultCloudProvider(): CloudStorageProvider {
  if (cached) return cached;
  if (Platform.OS === 'ios') {
    cached = require('./iCloudProvider').iCloudProvider;
  } else {
    cached = require('./googleDriveProvider').googleDriveProvider;
  }
  return cached!;
}

export function getProviderById(
  id: 'icloud' | 'gdrive',
): CloudStorageProvider {
  if (id === 'icloud') return require('./iCloudProvider').iCloudProvider;
  return require('./googleDriveProvider').googleDriveProvider;
}
