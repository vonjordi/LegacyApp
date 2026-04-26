import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ProviderId,
  getDefaultProviderId,
  getProviderById,
  listAvailableProviders,
} from '../cloud/cloudServiceFactory';
import { CloudStorageProvider } from '../cloud/types';

// Per-account preference for which cloud provider backups go to. This is a
// UX preference, not a credential — AsyncStorage is fine. Keys are scoped by
// account id so two users on the same device can choose differently.

const KEY_PREFIX = '@legacyapp_backup_provider/';

const keyFor = (accountId: string) => `${KEY_PREFIX}${accountId}`;

function isValidProviderId(value: unknown): value is ProviderId {
  return value === 'icloud' || value === 'gdrive';
}

export async function getChosenProviderId(accountId: string): Promise<ProviderId> {
  const stored = await AsyncStorage.getItem(keyFor(accountId));
  if (isValidProviderId(stored)) {
    // Honour the stored choice only if it's still in the catalog; if we
    // dropped a provider the user previously picked, fall back to default.
    const inCatalog = listAvailableProviders().some(p => p.id === stored);
    if (inCatalog) return stored;
  }
  return getDefaultProviderId();
}

export async function setChosenProviderId(
  accountId: string,
  id: ProviderId,
): Promise<void> {
  await AsyncStorage.setItem(keyFor(accountId), id);
}

export async function getChosenProvider(accountId: string): Promise<CloudStorageProvider> {
  const id = await getChosenProviderId(accountId);
  return getProviderById(id);
}

export async function clearChosenProvider(accountId: string): Promise<void> {
  await AsyncStorage.removeItem(keyFor(accountId));
}
