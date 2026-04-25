import { Platform } from 'react-native';
import RNFS from 'react-native-fs';
import { v4 as uuidv4 } from 'uuid';

// All app-managed photos live under Documents/photos/{accountId}/. The DB
// stores only the *relative* path inside the account directory so backups can
// move between devices/installs (sandbox path changes on reinstall but the
// relative path is portable).
//
// Web has no filesystem; on web this module's functions throw if called. The
// web build doesn't (yet) expose photo attachment in the UI, so callers must
// guard with Platform.OS before reaching here.

const PHOTOS_ROOT = 'photos';

function assertNative(): void {
  if (Platform.OS === 'web') {
    throw new Error('Asset sandbox is not available on web.');
  }
}

function accountDir(accountId: string): string {
  return `${RNFS.DocumentDirectoryPath}/${PHOTOS_ROOT}/${accountId}`;
}

export function absolutePathFor(accountId: string, relPath: string): string {
  return `${accountDir(accountId)}/${relPath}`;
}

export function getAccountSandboxRoot(accountId: string): string {
  return accountDir(accountId);
}

async function ensureAccountDir(accountId: string): Promise<void> {
  const dir = accountDir(accountId);
  const exists = await RNFS.exists(dir);
  if (!exists) await RNFS.mkdir(dir);
}

function extFromUri(uri: string): string {
  const stripped = uri.split('?')[0].split('#')[0];
  const dot = stripped.lastIndexOf('.');
  if (dot < 0) return 'jpg';
  const ext = stripped.slice(dot + 1).toLowerCase();
  // Whitelist plausible image extensions; fall back to jpg for anything weird.
  if (/^(jpg|jpeg|png|heic|heif|webp|gif)$/.test(ext)) return ext;
  return 'jpg';
}

/**
 * Copy an external URI (file://, content://, ph://, or http(s)://) into the
 * account sandbox and return the relative path inside that sandbox. The DB
 * persists this relative path; consumers reconstruct the absolute path with
 * absolutePathFor() at read time.
 */
export async function copyToSandbox(srcUri: string, accountId: string): Promise<string> {
  assertNative();
  await ensureAccountDir(accountId);

  const ext = extFromUri(srcUri);
  const fileName = `${uuidv4()}.${ext}`;
  const destAbs = absolutePathFor(accountId, fileName);

  if (/^https?:\/\//i.test(srcUri)) {
    const dl = await RNFS.downloadFile({ fromUrl: srcUri, toFile: destAbs }).promise;
    if (dl.statusCode < 200 || dl.statusCode >= 300) {
      throw new Error(`Download failed (${dl.statusCode}) for ${srcUri}`);
    }
  } else {
    const cleaned = srcUri.startsWith('file://') ? srcUri.replace('file://', '') : srcUri;
    await RNFS.copyFile(cleaned, destAbs);
  }

  return fileName;
}

export async function deleteSandboxedFile(
  accountId: string,
  relPath: string,
): Promise<void> {
  assertNative();
  const abs = absolutePathFor(accountId, relPath);
  if (await RNFS.exists(abs)) await RNFS.unlink(abs);
}

export async function existsInSandbox(
  accountId: string,
  relPath: string,
): Promise<boolean> {
  assertNative();
  return RNFS.exists(absolutePathFor(accountId, relPath));
}

export async function md5OfSandboxedFile(
  accountId: string,
  relPath: string,
): Promise<string> {
  assertNative();
  return RNFS.hash(absolutePathFor(accountId, relPath), 'md5');
}

/** List every file currently sitting in the account sandbox (recursively). */
export async function listSandboxedFiles(accountId: string): Promise<string[]> {
  assertNative();
  const dir = accountDir(accountId);
  if (!(await RNFS.exists(dir))) return [];
  const entries = await RNFS.readDir(dir);
  return entries.filter(e => e.isFile()).map(e => e.name);
}

export async function deleteAccountSandbox(accountId: string): Promise<void> {
  assertNative();
  const dir = accountDir(accountId);
  if (await RNFS.exists(dir)) await RNFS.unlink(dir);
}
