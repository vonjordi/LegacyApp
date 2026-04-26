import RNFS from 'react-native-fs';
import { Platform } from 'react-native';
import { storyRepository } from '../repositories';
import { getCurrentUser } from '../auth/authService';
import { CloudStorageProvider } from '../cloud/types';
import { getChosenProvider } from './backupSettings';
import {
  generationDir,
  generationsDir,
  manifestPath,
  newGenerationId,
  photoPath,
  pointerPath,
  storiesJsonPath,
} from '../cloud/layout';
import {
  absolutePathFor,
  listSandboxedFiles,
  md5OfSandboxedFile,
} from '../assets/assetSandbox';
import { md5OfString } from './checksums';
import {
  BackupAssetEntry,
  BackupManifest,
  BackupResult,
  LatestPointer,
  MANIFEST_SCHEMA_VERSION,
} from './types';
import { CURRENT_SCHEMA_VERSION } from '../db/schema';

// LegacyApp version string. Bump when shipping a backup-incompatible schema.
const APP_VERSION = '0.1.0';

// How many successful generations to retain in cloud storage. Older
// generations are pruned at the end of every successful backup so the cloud
// folder never grows without bound.
const MAX_RETAINED_GENERATIONS = 20;

export interface CreateBackupOptions {
  /** Override the default provider (iCloud on iOS, Google Drive elsewhere). */
  provider?: CloudStorageProvider;
}

/**
 * Capture a backup of the current account's stories + photos to cloud
 * storage. The generation directory is built up first; only after every
 * file (stories.json + every photo + the manifest) has been uploaded do we
 * advance the latest.json pointer. If anything fails earlier the half-built
 * generation is left behind for the next run to prune.
 */
export async function createBackup(
  options: CreateBackupOptions = {},
): Promise<BackupResult> {
  if (Platform.OS === 'web') {
    throw new Error('Cloud backup on web is not supported in this build.');
  }

  const user = await getCurrentUser();
  if (!user) throw new Error('Not signed in. Sign in before running a backup.');
  const accountId = user.id;

  const provider = options.provider ?? (await getChosenProvider(accountId));
  if (!(await provider.isAvailable())) {
    await provider.authenticate();
  }

  const generationId = newGenerationId();
  await provider.ensureDir(generationDir(accountId, generationId));

  // ---- 1. stories.json
  const stories = await storyRepository.list(accountId);
  const storiesBlob = JSON.stringify(
    stories.map(s => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
      lastEditedAt: s.lastEditedAt.toISOString(),
    })),
  );
  const storiesChecksum = md5OfString(storiesBlob);
  await provider.writeText(storiesJsonPath(accountId, generationId), storiesBlob);
  let bytesUploaded = byteLength(storiesBlob);

  // ---- 2. photo assets
  const photoFiles = await listSandboxedFiles(accountId);
  const assets: BackupAssetEntry[] = [];
  for (const fileName of photoFiles) {
    const localAbs = absolutePathFor(accountId, fileName);
    const stat = await RNFS.stat(localAbs);
    const md5 = await md5OfSandboxedFile(accountId, fileName);
    await provider.uploadFile(localAbs, photoPath(accountId, generationId, fileName));
    assets.push({ relPath: fileName, bytes: Number(stat.size), md5 });
    bytesUploaded += Number(stat.size);
  }

  // ---- 3. manifest (last so a half-uploaded generation is detectable)
  const manifest: BackupManifest = {
    manifestSchemaVersion: MANIFEST_SCHEMA_VERSION,
    metadata: {
      accountId,
      ownerName: user.name,
      ownerEmail: user.email,
      generationId,
      createdAt: new Date().toISOString(),
      appVersion: APP_VERSION,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      providerId: provider.id,
      storyCount: stories.length,
    },
    storiesChecksum,
    assets,
  };
  const manifestBlob = JSON.stringify(manifest, null, 2);
  await provider.writeText(manifestPath(accountId, generationId), manifestBlob);
  bytesUploaded += byteLength(manifestBlob);

  // ---- 4. advance the pointer
  const pointer: LatestPointer = {
    generationId,
    updatedAt: new Date().toISOString(),
  };
  await provider.writeText(pointerPath(accountId), JSON.stringify(pointer));

  // ---- 5. prune older generations
  await pruneOldGenerations(provider, accountId, generationId).catch(() => {
    // Pruning is best-effort: a failure here doesn't invalidate the backup.
  });

  return {
    generationId,
    storyCount: stories.length,
    assetCount: assets.length,
    bytesUploaded,
  };
}

export async function readLatestPointer(
  accountId: string,
  options: { provider?: CloudStorageProvider } = {},
): Promise<LatestPointer | null> {
  const provider = options.provider ?? (await getChosenProvider(accountId));
  if (!(await provider.exists(pointerPath(accountId)))) return null;
  const text = await provider.readText(pointerPath(accountId));
  try {
    return JSON.parse(text) as LatestPointer;
  } catch {
    return null;
  }
}

export async function readManifest(
  accountId: string,
  generationId: string,
  options: { provider?: CloudStorageProvider } = {},
): Promise<BackupManifest> {
  const provider = options.provider ?? (await getChosenProvider(accountId));
  const text = await provider.readText(manifestPath(accountId, generationId));
  return JSON.parse(text) as BackupManifest;
}

async function pruneOldGenerations(
  provider: CloudStorageProvider,
  accountId: string,
  protectedGeneration: string,
): Promise<void> {
  const dir = generationsDir(accountId);
  const entries = await provider.list(dir);
  const dirs = entries.filter(e => !e.isFile).map(e => e.name).sort();
  if (dirs.length <= MAX_RETAINED_GENERATIONS) return;
  const toDelete = dirs.slice(0, dirs.length - MAX_RETAINED_GENERATIONS);
  for (const gen of toDelete) {
    if (gen === protectedGeneration) continue;
    await provider.delete(generationDir(accountId, gen));
  }
}

function byteLength(s: string): number {
  // RN's Buffer is not always available; fall back to a UTF-8 estimate.
  let bytes = 0;
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}
