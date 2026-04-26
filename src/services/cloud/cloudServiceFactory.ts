import { Platform } from 'react-native';
import { ENV } from '../../config';
import { CloudStorageProvider } from './types';

// Cloud-provider catalog. Each platform has a "default" but most can host
// more than one option — on iOS the user can choose iCloud (zero-config) or
// Google Drive (OAuth, useful when their primary cloud is Google).
//
// Availability rules:
//   - iCloud is iOS-only (the native module is iOS-only).
//   - Google Drive needs GOOGLE_WEB_CLIENT_ID configured. If env.ts is empty
//     it shows up in the catalog as "unavailable" so the UI can disable it.

export type ProviderId = 'icloud' | 'gdrive';

export interface ProviderInfo {
  id: ProviderId;
  displayName: string;
  isAvailable: boolean;
  isDefault: boolean;
  /** Why it's unavailable, if it is — for surfacing in UI tooltips. */
  unavailableReason?: string;
}

const cache = new Map<ProviderId, CloudStorageProvider>();

function load(id: ProviderId): CloudStorageProvider {
  const cached = cache.get(id);
  if (cached) return cached;
  const impl =
    id === 'icloud'
      ? require('./iCloudProvider').iCloudProvider
      : require('./googleDriveProvider').googleDriveProvider;
  cache.set(id, impl);
  return impl;
}

export function getProviderById(id: ProviderId): CloudStorageProvider {
  return load(id);
}

export function getDefaultProviderId(): ProviderId {
  return Platform.OS === 'ios' ? 'icloud' : 'gdrive';
}

export function getDefaultCloudProvider(): CloudStorageProvider {
  return load(getDefaultProviderId());
}

/**
 * Returns the catalog of providers usable on this device. The UI uses this
 * to render a picker; entries with `isAvailable: false` are still listed so
 * the user can see what's possible after they finish configuration.
 */
export function listAvailableProviders(): ProviderInfo[] {
  const out: ProviderInfo[] = [];
  if (Platform.OS === 'ios') {
    out.push({
      id: 'icloud',
      displayName: 'iCloud',
      isAvailable: true, // hard availability is checked at use-time via provider.isAvailable()
      isDefault: getDefaultProviderId() === 'icloud',
    });
  }
  const gdriveAvailable = Boolean(ENV.GOOGLE_WEB_CLIENT_ID);
  out.push({
    id: 'gdrive',
    displayName: 'Google Drive',
    isAvailable: gdriveAvailable,
    isDefault: getDefaultProviderId() === 'gdrive',
    unavailableReason: gdriveAvailable
      ? undefined
      : 'Set GOOGLE_WEB_CLIENT_ID in src/config/env.ts to enable.',
  });
  return out;
}
