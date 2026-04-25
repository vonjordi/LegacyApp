import { Platform } from 'react-native';
import { getCurrentUser } from '../auth/authService';
import { getDefaultCloudProvider } from '../cloud/cloudServiceFactory';
import { CloudStorageProvider } from '../cloud/types';
import {
  manifestPath,
  photoPath,
  pointerPath,
  storiesJsonPath,
} from '../cloud/layout';
import { md5OfString } from './checksums';
import { BackupManifest, MANIFEST_SCHEMA_VERSION } from './types';

export interface BackupHealthIssue {
  /** machine-readable code for UI logic */
  code:
    | 'no_backup'
    | 'pointer_unreadable'
    | 'manifest_missing'
    | 'manifest_unreadable'
    | 'manifest_schema_mismatch'
    | 'account_mismatch'
    | 'stories_missing'
    | 'stories_checksum_mismatch'
    | 'asset_missing';
  message: string;
  /** Optional context (e.g. the asset relPath that failed). */
  detail?: string;
}

export interface BackupHealth {
  ok: boolean;
  generationId: string | null;
  takenAt: Date | null;
  storyCount: number;
  assetCount: number;
  issues: BackupHealthIssue[];
}

/**
 * Verify that the most recent backup for the current account is intact.
 * Reads stories.json (computes checksum) and confirms every asset listed in
 * the manifest exists in cloud storage. Does NOT download asset bytes —
 * full byte-level verification only happens at restore time, where we have
 * to download the file anyway.
 */
export async function checkLatestBackupHealth(
  options: { provider?: CloudStorageProvider } = {},
): Promise<BackupHealth> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      generationId: null,
      takenAt: null,
      storyCount: 0,
      assetCount: 0,
      issues: [
        {
          code: 'no_backup',
          message: 'Cloud backup is not available on this build of the web app.',
        },
      ],
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      generationId: null,
      takenAt: null,
      storyCount: 0,
      assetCount: 0,
      issues: [{ code: 'no_backup', message: 'Sign in to check backup status.' }],
    };
  }

  const accountId = user.id;
  const provider = options.provider ?? getDefaultCloudProvider();
  const issues: BackupHealthIssue[] = [];

  // 1. Pointer
  if (!(await provider.exists(pointerPath(accountId)))) {
    return {
      ok: false,
      generationId: null,
      takenAt: null,
      storyCount: 0,
      assetCount: 0,
      issues: [{ code: 'no_backup', message: 'No backups have been created yet.' }],
    };
  }

  let generationId: string;
  try {
    const text = await provider.readText(pointerPath(accountId));
    const parsed = JSON.parse(text) as { generationId?: string };
    if (!parsed.generationId) {
      issues.push({
        code: 'pointer_unreadable',
        message: 'Latest pointer is missing a generationId.',
      });
      return { ok: false, generationId: null, takenAt: null, storyCount: 0, assetCount: 0, issues };
    }
    generationId = parsed.generationId;
  } catch {
    issues.push({ code: 'pointer_unreadable', message: 'Latest pointer is unreadable.' });
    return { ok: false, generationId: null, takenAt: null, storyCount: 0, assetCount: 0, issues };
  }

  // 2. Manifest
  if (!(await provider.exists(manifestPath(accountId, generationId)))) {
    issues.push({
      code: 'manifest_missing',
      message: `Manifest missing for generation ${generationId}.`,
    });
    return { ok: false, generationId, takenAt: null, storyCount: 0, assetCount: 0, issues };
  }

  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(
      await provider.readText(manifestPath(accountId, generationId)),
    ) as BackupManifest;
  } catch {
    issues.push({ code: 'manifest_unreadable', message: 'Manifest is not valid JSON.' });
    return { ok: false, generationId, takenAt: null, storyCount: 0, assetCount: 0, issues };
  }

  if (manifest.manifestSchemaVersion !== MANIFEST_SCHEMA_VERSION) {
    issues.push({
      code: 'manifest_schema_mismatch',
      message: `Manifest schema v${manifest.manifestSchemaVersion} not supported by this app.`,
    });
  }
  if (manifest.metadata.accountId !== accountId) {
    issues.push({
      code: 'account_mismatch',
      message: `Manifest belongs to a different account (${manifest.metadata.accountId}).`,
    });
  }

  // 3. stories.json checksum
  if (!(await provider.exists(storiesJsonPath(accountId, generationId)))) {
    issues.push({
      code: 'stories_missing',
      message: 'stories.json missing from generation.',
    });
  } else {
    try {
      const text = await provider.readText(storiesJsonPath(accountId, generationId));
      if (md5OfString(text).toLowerCase() !== manifest.storiesChecksum.toLowerCase()) {
        issues.push({
          code: 'stories_checksum_mismatch',
          message: 'stories.json checksum does not match the manifest.',
        });
      }
    } catch {
      issues.push({ code: 'stories_missing', message: 'stories.json is unreadable.' });
    }
  }

  // 4. Asset existence (no byte download — restore will verify checksums)
  for (const asset of manifest.assets) {
    if (!(await provider.exists(photoPath(accountId, generationId, asset.relPath)))) {
      issues.push({
        code: 'asset_missing',
        message: `Asset missing in cloud: ${asset.relPath}`,
        detail: asset.relPath,
      });
    }
  }

  const takenAt = safeDate(manifest.metadata.createdAt);
  return {
    ok: issues.length === 0,
    generationId,
    takenAt,
    storyCount: manifest.metadata.storyCount,
    assetCount: manifest.assets.length,
    issues,
  };
}

function safeDate(s: string): Date | null {
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
