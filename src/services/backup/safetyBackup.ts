import RNFS from 'react-native-fs';
import { Platform } from 'react-native';
import { storyRepository } from '../repositories';
import {
  absolutePathFor,
  getAccountSandboxRoot,
  listSandboxedFiles,
} from '../assets/assetSandbox';
import { md5OfFile } from './checksums';
import { Story } from '../../types';

// A "safety backup" is a synchronous, on-device snapshot taken immediately
// before any operation that could destroy local data — primarily restore.
// It does NOT touch the cloud and is fast enough to run on the main UI flow.
//
// Layout: Documents/safety_backups/{accountId}/{ISO-timestamp}/
//   stories.json
//   photos/
//     {relPath}
//   safety_manifest.json   (asset index + checksums)
//
// On a restore failure the caller can call restoreSafetyBackup() to put the
// device exactly back where it was.

const SAFETY_ROOT = 'safety_backups';
const MAX_KEPT = 3;

interface SafetyAsset {
  relPath: string;
  bytes: number;
  md5: string;
}

interface SafetyManifest {
  takenAt: string;
  accountId: string;
  storyCount: number;
  assets: SafetyAsset[];
}

function safetyDir(accountId: string, snapshotId: string): string {
  return `${RNFS.DocumentDirectoryPath}/${SAFETY_ROOT}/${accountId}/${snapshotId}`;
}

function safetyAccountRoot(accountId: string): string {
  return `${RNFS.DocumentDirectoryPath}/${SAFETY_ROOT}/${accountId}`;
}

export interface SafetySnapshot {
  snapshotId: string;
  accountId: string;
  takenAt: Date;
  storyCount: number;
  assetCount: number;
}

export async function takeSafetySnapshot(accountId: string): Promise<SafetySnapshot> {
  if (Platform.OS === 'web') {
    throw new Error('Safety backup is not available on web.');
  }
  const snapshotId = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = safetyDir(accountId, snapshotId);
  await RNFS.mkdir(`${dir}/photos`);

  // Snapshot stories
  const stories = await storyRepository.list(accountId);
  const storiesBlob = JSON.stringify(stories.map(serialize));
  await RNFS.writeFile(`${dir}/stories.json`, storiesBlob, 'utf8');

  // Snapshot photos
  const photos = await listSandboxedFiles(accountId);
  const assets: SafetyAsset[] = [];
  for (const fileName of photos) {
    const src = absolutePathFor(accountId, fileName);
    const dest = `${dir}/photos/${fileName}`;
    await RNFS.copyFile(src, dest);
    const stat = await RNFS.stat(dest);
    const md5 = await md5OfFile(dest);
    assets.push({ relPath: fileName, bytes: Number(stat.size), md5 });
  }

  const manifest: SafetyManifest = {
    takenAt: new Date().toISOString(),
    accountId,
    storyCount: stories.length,
    assets,
  };
  await RNFS.writeFile(
    `${dir}/safety_manifest.json`,
    JSON.stringify(manifest, null, 2),
    'utf8',
  );

  // Prune older snapshots
  await pruneSafety(accountId).catch(() => {
    // best-effort
  });

  return {
    snapshotId,
    accountId,
    takenAt: new Date(),
    storyCount: stories.length,
    assetCount: assets.length,
  };
}

export async function listSafetySnapshots(accountId: string): Promise<SafetySnapshot[]> {
  if (Platform.OS === 'web') return [];
  const root = safetyAccountRoot(accountId);
  if (!(await RNFS.exists(root))) return [];
  const dirs = (await RNFS.readDir(root)).filter(e => e.isDirectory());
  const out: SafetySnapshot[] = [];
  for (const d of dirs) {
    const manifestPath = `${d.path}/safety_manifest.json`;
    if (!(await RNFS.exists(manifestPath))) continue;
    try {
      const manifest = JSON.parse(await RNFS.readFile(manifestPath, 'utf8')) as SafetyManifest;
      out.push({
        snapshotId: d.name,
        accountId: manifest.accountId,
        takenAt: new Date(manifest.takenAt),
        storyCount: manifest.storyCount,
        assetCount: manifest.assets.length,
      });
    } catch {
      // corrupt snapshot — skip
    }
  }
  return out.sort((a, b) => b.takenAt.getTime() - a.takenAt.getTime());
}

/**
 * Restore a previously-taken safety snapshot back into the live store. This
 * is intentionally simple — no checksum verification, no atomicity beyond the
 * SQLite transaction — because the safety snapshot lives on the same device
 * and we trust its integrity.
 */
export async function restoreSafetySnapshot(
  accountId: string,
  snapshotId: string,
): Promise<void> {
  if (Platform.OS === 'web') {
    throw new Error('Safety backup is not available on web.');
  }
  const dir = safetyDir(accountId, snapshotId);
  const storiesText = await RNFS.readFile(`${dir}/stories.json`, 'utf8');
  const parsed = JSON.parse(storiesText) as ReturnType<typeof serialize>[];

  // Rebuild the photo sandbox from the snapshot.
  const sandboxRoot = getAccountSandboxRoot(accountId);
  if (await RNFS.exists(sandboxRoot)) {
    const live = await RNFS.readDir(sandboxRoot);
    for (const e of live) {
      if (e.isFile()) await RNFS.unlink(e.path);
    }
  } else {
    await RNFS.mkdir(sandboxRoot);
  }
  const snapshotPhotos = `${dir}/photos`;
  if (await RNFS.exists(snapshotPhotos)) {
    const files = await RNFS.readDir(snapshotPhotos);
    for (const f of files) {
      if (f.isFile()) {
        await RNFS.copyFile(f.path, `${sandboxRoot}/${f.name}`);
      }
    }
  }

  await storyRepository.withTransaction(async () => {
    await storyRepository.deleteAllForAccount(accountId);
    await storyRepository.bulkUpsert(
      accountId,
      parsed.map(s => deserialize(s, accountId)),
    );
  });
}

async function pruneSafety(accountId: string): Promise<void> {
  const root = safetyAccountRoot(accountId);
  if (!(await RNFS.exists(root))) return;
  const dirs = (await RNFS.readDir(root))
    .filter(e => e.isDirectory())
    .map(e => ({ name: e.name, path: e.path }))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (dirs.length <= MAX_KEPT) return;
  const toDelete = dirs.slice(0, dirs.length - MAX_KEPT);
  for (const d of toDelete) await RNFS.unlink(d.path);
}

function serialize(s: Story) {
  return {
    ...s,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
    lastEditedAt: s.lastEditedAt.toISOString(),
  };
}

function deserialize(s: ReturnType<typeof serialize>, accountId: string): Story {
  return {
    ...s,
    userId: accountId,
    createdAt: new Date(s.createdAt),
    updatedAt: new Date(s.updatedAt),
    lastEditedAt: new Date(s.lastEditedAt),
  };
}
