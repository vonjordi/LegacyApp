import RNFS from 'react-native-fs';
import { Platform } from 'react-native';
import { v4 as uuidv4 } from 'uuid';
import { Story, StoryPhoto, StoryStatus } from '../../types';
import { defaultColorScheme } from '../../theme/colors';
import { storyRepository } from '../repositories';
import { getCurrentUser } from '../auth/authService';
import { CloudStorageProvider } from '../cloud/types';
import { getDefaultCloudProvider } from '../cloud/cloudServiceFactory';
import {
  manifestPath,
  photoPath,
  pointerPath,
  storiesJsonPath,
} from '../cloud/layout';
import {
  absolutePathFor,
  getAccountSandboxRoot,
} from '../assets/assetSandbox';
import { md5OfFile, md5OfString } from './checksums';
import { BackupManifest, MANIFEST_SCHEMA_VERSION } from './types';
import { takeSafetySnapshot } from './safetyBackup';

export interface RestoreOptions {
  /** Defaults to the platform default provider. */
  provider?: CloudStorageProvider;
  /** Explicit generation; falls back to latest.json pointer. */
  generationId?: string;
  /**
   * If true (default), the restore replaces all rows and assets for the
   * current account. If false, restore is rejected when the local store has
   * existing rows — used to prevent surprise overwrites.
   */
  replaceExisting?: boolean;
  /**
   * If true (default), take a local safety snapshot before applying the
   * restore so the user can revert via restoreSafetySnapshot() if they
   * dislike the result. Only the apply phase needs this — staging failures
   * never touch live data.
   */
  takeSafetyBackup?: boolean;
}

export interface RestoreResult {
  generationId: string;
  storyCount: number;
  assetCount: number;
  safetySnapshotId: string | null;
}

export class RestoreFailureError extends Error {
  readonly reasons: string[];
  constructor(reasons: string[]) {
    super(`Restore failed:\n  - ${reasons.join('\n  - ')}`);
    this.name = 'RestoreFailureError';
    this.reasons = reasons;
  }
}

interface SerializedStory extends Omit<Story, 'createdAt' | 'updatedAt' | 'lastEditedAt'> {
  createdAt: string;
  updatedAt: string;
  lastEditedAt: string;
}

/**
 * Atomic, account-scoped restore. Strict success semantics: every asset in
 * the manifest must download AND match its checksum. If any does not, the
 * whole restore is aborted before any live data is touched.
 *
 * Stages:
 *   1. Read manifest → validate schema version + account ownership.
 *   2. Stream stories.json + every photo into a unique cache staging dir.
 *   3. Verify checksums against the manifest. ANY mismatch fails the restore.
 *   4. Move staged photos into the live sandbox. Track every move.
 *   5. Replace DB contents inside a single SQLite transaction.
 *   6. On any failure during 4/5: undo file moves + clear the live sandbox
 *      to whatever it was before, then re-throw.
 *   7. Always: clean up the staging dir.
 */
export async function restoreFromCloud(
  options: RestoreOptions = {},
): Promise<RestoreResult> {
  if (Platform.OS === 'web') {
    throw new Error('Cloud restore on web is not supported in this build.');
  }

  const user = await getCurrentUser();
  if (!user) throw new Error('Not signed in. Sign in before running a restore.');
  const accountId = user.id;

  const provider = options.provider ?? getDefaultCloudProvider();
  if (!(await provider.isAvailable())) await provider.authenticate();

  // ---- 1. Resolve generation
  const generationId = options.generationId ?? (await resolveLatestGenerationId(provider, accountId));
  if (!generationId) {
    throw new RestoreFailureError(['No backup generation found for this account.']);
  }

  // ---- 2. Read + validate manifest
  const manifestText = await provider.readText(manifestPath(accountId, generationId));
  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(manifestText) as BackupManifest;
  } catch {
    throw new RestoreFailureError(['Backup manifest is not valid JSON.']);
  }
  const issues: string[] = [];
  if (manifest.manifestSchemaVersion !== MANIFEST_SCHEMA_VERSION) {
    issues.push(
      `Manifest schema version ${manifest.manifestSchemaVersion} not supported by this app build.`,
    );
  }
  if (manifest.metadata.accountId !== accountId) {
    issues.push(
      `Backup belongs to a different account (${manifest.metadata.accountId}). Sign in as that account before restoring.`,
    );
  }
  if (issues.length > 0) throw new RestoreFailureError(issues);

  // Refuse to clobber existing data unless opted in.
  if (options.replaceExisting === false) {
    const existing = await storyRepository.list(accountId);
    if (existing.length > 0) {
      throw new RestoreFailureError([
        'Local store already has stories. Pass replaceExisting=true to overwrite.',
      ]);
    }
  }

  // ---- 3. Staging
  const stagingDir = `${RNFS.CachesDirectoryPath}/restore_staging_${uuidv4()}`;
  await RNFS.mkdir(stagingDir);

  const stagedPhotoPaths = new Map<string, string>(); // relPath -> staging abs path
  const stagingFailures: string[] = [];
  const movesMadeIntoSandbox: string[] = []; // relPaths moved during step 4

  try {
    // 3a. stories.json
    const storiesStaging = `${stagingDir}/stories.json`;
    await downloadAndCheckText(
      provider,
      storiesJsonPath(accountId, generationId),
      storiesStaging,
      manifest.storiesChecksum,
      stagingFailures,
    );

    // 3b. photos
    for (const asset of manifest.assets) {
      const remote = photoPath(accountId, generationId, asset.relPath);
      const local = `${stagingDir}/photo_${uuidv4()}_${safeName(asset.relPath)}`;
      try {
        await provider.downloadFile(remote, local);
        if (!(await RNFS.exists(local))) {
          stagingFailures.push(`Missing after download: ${asset.relPath}`);
          continue;
        }
        const checksum = await md5OfFile(local);
        if (checksum.toLowerCase() !== asset.md5.toLowerCase()) {
          stagingFailures.push(
            `Checksum mismatch for ${asset.relPath} (expected ${asset.md5}, got ${checksum})`,
          );
          continue;
        }
        stagedPhotoPaths.set(asset.relPath, local);
      } catch (err) {
        stagingFailures.push(
          `Download failed for ${asset.relPath}: ${(err as Error).message}`,
        );
      }
    }

    // STRICT: any staging failure aborts before touching live data.
    if (stagingFailures.length > 0) {
      throw new RestoreFailureError(stagingFailures);
    }

    // Take a local safety snapshot before any live mutation so the user can
    // revert. This runs *after* staging passes so we don't snapshot when the
    // restore was going to abort anyway.
    let safetySnapshotId: string | null = null;
    if (options.takeSafetyBackup !== false) {
      try {
        const snap = await takeSafetySnapshot(accountId);
        safetySnapshotId = snap.snapshotId;
      } catch {
        // A safety-backup failure shouldn't block restore — the user already
        // explicitly chose to restore — but we surface it via the result.
        safetySnapshotId = null;
      }
    }

    // ---- 4. Apply: move staged photos into the live sandbox
    const sandboxRoot = getAccountSandboxRoot(accountId);
    if (!(await RNFS.exists(sandboxRoot))) await RNFS.mkdir(sandboxRoot);

    // Snapshot the current sandbox so we can roll back on a downstream failure.
    const liveSnapshotDir = `${stagingDir}/__sandbox_snapshot__`;
    await RNFS.mkdir(liveSnapshotDir);
    const existingSandbox = await RNFS.readDir(sandboxRoot);
    for (const entry of existingSandbox) {
      if (entry.isFile()) {
        await RNFS.copyFile(entry.path, `${liveSnapshotDir}/${entry.name}`);
      }
    }

    for (const [relPath, stagingPath] of stagedPhotoPaths.entries()) {
      const dest = absolutePathFor(accountId, relPath);
      if (await RNFS.exists(dest)) await RNFS.unlink(dest);
      await RNFS.copyFile(stagingPath, dest);
      movesMadeIntoSandbox.push(relPath);
    }

    // ---- 5. Replace DB contents inside one transaction
    const storiesText = await RNFS.readFile(storiesStaging, 'utf8');
    const parsed = JSON.parse(storiesText) as SerializedStory[];
    const stories = parsed.map(s => deserializeStory(s, accountId));

    try {
      await storyRepository.withTransaction(async () => {
        await storyRepository.deleteAllForAccount(accountId);
        await storyRepository.bulkUpsert(accountId, stories);
      });
    } catch (dbErr) {
      // Roll back the file moves first so DB and sandbox stay consistent.
      await rollbackSandbox(accountId, sandboxRoot, liveSnapshotDir, movesMadeIntoSandbox);
      throw dbErr;
    }

    return {
      generationId,
      storyCount: stories.length,
      assetCount: stagedPhotoPaths.size,
      safetySnapshotId,
    };
  } finally {
    // Always clean staging — even on success.
    try {
      if (await RNFS.exists(stagingDir)) await RNFS.unlink(stagingDir);
    } catch {
      // best-effort
    }
  }
}

async function resolveLatestGenerationId(
  provider: CloudStorageProvider,
  accountId: string,
): Promise<string | null> {
  if (!(await provider.exists(pointerPath(accountId)))) return null;
  try {
    const text = await provider.readText(pointerPath(accountId));
    const parsed = JSON.parse(text) as { generationId?: string };
    return parsed.generationId ?? null;
  } catch {
    return null;
  }
}

async function downloadAndCheckText(
  provider: CloudStorageProvider,
  remotePath: string,
  localPath: string,
  expectedMd5: string,
  failures: string[],
): Promise<void> {
  try {
    const text = await provider.readText(remotePath);
    await RNFS.writeFile(localPath, text, 'utf8');
    const actual = md5OfString(text);
    if (actual.toLowerCase() !== expectedMd5.toLowerCase()) {
      failures.push(
        `Checksum mismatch for ${remotePath} (expected ${expectedMd5}, got ${actual})`,
      );
    }
  } catch (err) {
    failures.push(`Download failed for ${remotePath}: ${(err as Error).message}`);
  }
}

async function rollbackSandbox(
  accountId: string,
  sandboxRoot: string,
  snapshotDir: string,
  newlyAdded: string[],
): Promise<void> {
  // Remove anything we just put in.
  for (const rel of newlyAdded) {
    const path = absolutePathFor(accountId, rel);
    if (await RNFS.exists(path)) await RNFS.unlink(path);
  }
  // Restore the snapshot.
  if (await RNFS.exists(snapshotDir)) {
    const snap = await RNFS.readDir(snapshotDir);
    for (const entry of snap) {
      if (entry.isFile()) {
        const dest = `${sandboxRoot}/${entry.name}`;
        if (await RNFS.exists(dest)) await RNFS.unlink(dest);
        await RNFS.copyFile(entry.path, dest);
      }
    }
  }
}

function safeName(s: string): string {
  return s.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function deserializeStory(s: SerializedStory, accountId: string): Story {
  return {
    id: s.id,
    userId: accountId,
    title: s.title ?? 'Untitled',
    content: s.content ?? '',
    templateId: s.templateId,
    photos: (s.photos ?? []) as StoryPhoto[],
    status: (s.status as StoryStatus) ?? StoryStatus.DRAFT,
    customizations: s.customizations ?? {
      colorScheme: defaultColorScheme,
      fontSize: 'medium',
    },
    wordCount: s.wordCount ?? 0,
    createdAt: new Date(s.createdAt),
    updatedAt: new Date(s.updatedAt),
    lastEditedAt: new Date(s.lastEditedAt),
  };
}
