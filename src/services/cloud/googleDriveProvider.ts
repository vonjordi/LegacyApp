import { GoogleSignin } from '@react-native-google-signin/google-signin';
import RNFS from 'react-native-fs';
import { ENV } from '../../config';
import {
  CloudAuthError,
  CloudFileEntry,
  CloudPath,
  CloudStorageProvider,
  CloudUnavailableError,
} from './types';

// Backups live in Drive's `appDataFolder` — a hidden, app-private space the
// user can see in account settings but cannot interact with directly. This
// keeps backups from polluting their normal Drive view and prevents accidental
// deletion. Folders are real Drive folders, looked up by name + parent ID.

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const APP_DATA_PARENT = 'appDataFolder';
const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const SCOPES = ['https://www.googleapis.com/auth/drive.appdata'];

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
}

interface DriveListResponse {
  files: DriveFile[];
  nextPageToken?: string;
}

class GoogleDriveProvider implements CloudStorageProvider {
  readonly id = 'gdrive' as const;
  private configured = false;
  private pathCache = new Map<string, string>(); // virtual-path -> Drive file ID

  private ensureConfigured(): void {
    if (this.configured) return;
    if (!ENV.GOOGLE_WEB_CLIENT_ID) {
      throw new CloudUnavailableError(
        'gdrive',
        'GOOGLE_WEB_CLIENT_ID missing in src/config/env.ts',
      );
    }
    GoogleSignin.configure({
      webClientId: ENV.GOOGLE_WEB_CLIENT_ID,
      iosClientId: ENV.GOOGLE_IOS_CLIENT_ID || undefined,
      scopes: SCOPES,
      offlineAccess: false,
    });
    this.configured = true;
  }

  async isAvailable(): Promise<boolean> {
    if (!ENV.GOOGLE_WEB_CLIENT_ID) return false;
    try {
      this.ensureConfigured();
      // Either we already have a session, or we can sign in interactively.
      // For "available", silent sign-in tells us if we're already authorized.
      const res = await GoogleSignin.signInSilently();
      return res.type === 'success';
    } catch {
      return false;
    }
  }

  async authenticate(): Promise<void> {
    this.ensureConfigured();
    try {
      const silent = await GoogleSignin.signInSilently();
      if (silent.type === 'success') return;
    } catch {
      // fall through to interactive
    }
    const result = await GoogleSignin.signIn();
    if (result.type !== 'success') {
      throw new CloudAuthError('gdrive', 'Sign-in cancelled or failed.');
    }
  }

  async signOut(): Promise<void> {
    try {
      await GoogleSignin.signOut();
    } catch {
      // ignore
    }
    this.pathCache.clear();
  }

  async ensureDir(path: CloudPath): Promise<void> {
    await this.resolveOrCreateFolder(path);
  }

  async writeText(path: CloudPath, content: string): Promise<void> {
    await this.uploadBytes(path, content, 'application/json');
  }

  async readText(path: CloudPath): Promise<string> {
    const id = await this.resolvePathToId(path, false);
    if (!id) throw new Error(`Cloud path not found: ${path}`);
    const token = await this.token();
    const res = await fetch(`${DRIVE_API}/files/${id}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Drive read failed (${res.status}) for ${path}`);
    return res.text();
  }

  async uploadFile(localPath: string, remotePath: CloudPath): Promise<void> {
    const cleaned = localPath.startsWith('file://')
      ? localPath.replace('file://', '')
      : localPath;
    const base64 = await RNFS.readFile(cleaned, 'base64');
    const bytes = base64ToUint8Array(base64);
    await this.uploadBytes(remotePath, bytes, 'application/octet-stream');
  }

  async downloadFile(remotePath: CloudPath, localPath: string): Promise<void> {
    const id = await this.resolvePathToId(remotePath, false);
    if (!id) throw new Error(`Cloud path not found: ${remotePath}`);
    const token = await this.token();
    const res = await fetch(`${DRIVE_API}/files/${id}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`Drive download failed (${res.status}) for ${remotePath}`);
    }
    const buf = await res.arrayBuffer();
    const base64 = uint8ArrayToBase64(new Uint8Array(buf));
    const dest = localPath.startsWith('file://')
      ? localPath.replace('file://', '')
      : localPath;
    if (await RNFS.exists(dest)) await RNFS.unlink(dest);
    await RNFS.writeFile(dest, base64, 'base64');
  }

  async list(path: CloudPath): Promise<CloudFileEntry[]> {
    const folderId = await this.resolvePathToId(path, false);
    if (!folderId) return [];
    const token = await this.token();
    const qs = buildQueryString({
      q: `'${folderId}' in parents and trashed=false`,
      spaces: 'appDataFolder',
      fields: 'files(id,name,mimeType)',
    });
    const res = await fetch(`${DRIVE_API}/files?${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Drive list failed (${res.status})`);
    const data = (await res.json()) as DriveListResponse;
    return data.files.map(f => ({ name: f.name, isFile: f.mimeType !== FOLDER_MIME }));
  }

  async exists(path: CloudPath): Promise<boolean> {
    const id = await this.resolvePathToId(path, false);
    return id !== null;
  }

  async delete(path: CloudPath): Promise<void> {
    const id = await this.resolvePathToId(path, false);
    if (!id) return;
    const token = await this.token();
    const res = await fetch(`${DRIVE_API}/files/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok && res.status !== 404) {
      throw new Error(`Drive delete failed (${res.status}) for ${path}`);
    }
    this.invalidateSubtree(path);
  }

  // ---------------- internals ----------------

  private async token(): Promise<string> {
    this.ensureConfigured();
    try {
      const tokens = await GoogleSignin.getTokens();
      return tokens.accessToken;
    } catch (err) {
      throw new CloudAuthError(
        'gdrive',
        `Failed to get access token: ${(err as Error).message}`,
      );
    }
  }

  /**
   * Walk a virtual path one segment at a time. Returns the file ID of the
   * leaf, or null if any segment is missing and `create` is false. With
   * `create=true`, missing folder segments are created on the fly (only safe
   * to call for `path` that should refer to a folder).
   */
  private async resolvePathToId(
    path: CloudPath,
    create: boolean,
  ): Promise<string | null> {
    const cached = this.pathCache.get(path);
    if (cached) return cached;

    const segments = path.split('/').filter(Boolean);
    if (segments.length === 0) return APP_DATA_PARENT;

    let parent = APP_DATA_PARENT;
    let walked = '';
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      walked = walked ? `${walked}/${seg}` : seg;
      const cachedSeg = this.pathCache.get(walked);
      if (cachedSeg) {
        parent = cachedSeg;
        continue;
      }
      const child = await this.findChild(parent, seg);
      if (child) {
        parent = child.id;
        this.pathCache.set(walked, parent);
        continue;
      }
      if (!create) return null;
      // Create as a folder (resolveOrCreateFolder is the only `create=true`
      // caller, which only ever wants folder creation).
      parent = await this.createFolder(parent, seg);
      this.pathCache.set(walked, parent);
    }
    return parent;
  }

  private async resolveOrCreateFolder(path: CloudPath): Promise<string> {
    const id = await this.resolvePathToId(path, true);
    if (!id) throw new Error(`Failed to resolve or create folder: ${path}`);
    return id;
  }

  private async findChild(parentId: string, name: string): Promise<DriveFile | null> {
    const token = await this.token();
    const escaped = name.replace(/'/g, "\\'");
    const qs = buildQueryString({
      q: `'${parentId}' in parents and name = '${escaped}' and trashed = false`,
      spaces: 'appDataFolder',
      fields: 'files(id,name,mimeType)',
    });
    const res = await fetch(`${DRIVE_API}/files?${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Drive find failed (${res.status})`);
    const data = (await res.json()) as DriveListResponse;
    return data.files[0] ?? null;
  }

  private async createFolder(parentId: string, name: string): Promise<string> {
    const token = await this.token();
    const res = await fetch(`${DRIVE_API}/files`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, mimeType: FOLDER_MIME, parents: [parentId] }),
    });
    if (!res.ok) throw new Error(`Drive folder create failed (${res.status})`);
    const data = (await res.json()) as DriveFile;
    return data.id;
  }

  private async uploadBytes(
    path: CloudPath,
    body: string | Uint8Array,
    mimeType: string,
  ): Promise<void> {
    const segments = path.split('/').filter(Boolean);
    if (segments.length === 0) throw new Error('Cannot upload to empty path.');
    const parentPath = segments.slice(0, -1).join('/');
    const fileName = segments[segments.length - 1];
    const parentId = parentPath
      ? await this.resolveOrCreateFolder(parentPath)
      : APP_DATA_PARENT;

    const existing = await this.findChild(parentId, fileName);
    const token = await this.token();

    // Multipart upload: metadata part + file part.
    const boundary = `----lap-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const metadata: Record<string, unknown> = { name: fileName, mimeType };
    if (!existing) metadata.parents = [parentId];

    const TE = (globalThis as unknown as { TextEncoder: new () => { encode(s: string): Uint8Array } }).TextEncoder;
    const encoder = new TE();
    const metaBlob = encoder.encode(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    );
    const tail = encoder.encode(`\r\n--${boundary}--`);
    const bodyBytes =
      typeof body === 'string' ? encoder.encode(body) : body;
    const merged = new Uint8Array(metaBlob.length + bodyBytes.length + tail.length);
    merged.set(metaBlob, 0);
    merged.set(bodyBytes, metaBlob.length);
    merged.set(tail, metaBlob.length + bodyBytes.length);

    const url = existing
      ? `${DRIVE_UPLOAD}/files/${existing.id}?uploadType=multipart`
      : `${DRIVE_UPLOAD}/files?uploadType=multipart`;
    const res = await fetch(url, {
      method: existing ? 'PATCH' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: merged,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Drive upload failed (${res.status}) for ${path}: ${text}`);
    }
    const data = (await res.json()) as DriveFile;
    this.pathCache.set(path, data.id);
  }

  private invalidateSubtree(prefix: string): void {
    const norm = prefix.endsWith('/') ? prefix : `${prefix}/`;
    const keysToDelete: string[] = [];
    for (const key of this.pathCache.keys()) {
      if (key === prefix || key.startsWith(norm)) keysToDelete.push(key);
    }
    for (const k of keysToDelete) this.pathCache.delete(k);
  }
}

// Node/RN doesn't ship a built-in atob that handles every byte cleanly;
// these helpers round-trip via base64 strings using only ASCII characters.
const g = globalThis as unknown as {
  atob?: (s: string) => string;
  btoa?: (s: string) => string;
};

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = g.atob ? g.atob(base64) : decodeAtob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return g.btoa ? g.btoa(binary) : encodeBtoa(binary);
}

function buildQueryString(params: Record<string, string>): string {
  return Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/* eslint-disable no-bitwise */
function decodeAtob(input: string): string {
  const cleaned = input.replace(/[^A-Za-z0-9+/=]/g, '');
  let output = '';
  for (let i = 0; i < cleaned.length; ) {
    const e1 = B64_CHARS.indexOf(cleaned.charAt(i++));
    const e2 = B64_CHARS.indexOf(cleaned.charAt(i++));
    const e3 = B64_CHARS.indexOf(cleaned.charAt(i++));
    const e4 = B64_CHARS.indexOf(cleaned.charAt(i++));
    const c1 = (e1 << 2) | (e2 >> 4);
    const c2 = ((e2 & 15) << 4) | (e3 >> 2);
    const c3 = ((e3 & 3) << 6) | e4;
    output += String.fromCharCode(c1);
    if (e3 !== 64) output += String.fromCharCode(c2);
    if (e4 !== 64) output += String.fromCharCode(c3);
  }
  return output;
}

function encodeBtoa(input: string): string {
  let output = '';
  for (let i = 0; i < input.length; ) {
    const c1 = input.charCodeAt(i++);
    const c2 = input.charCodeAt(i++);
    const c3 = input.charCodeAt(i++);
    const e1 = c1 >> 2;
    const e2 = ((c1 & 3) << 4) | (c2 >> 4);
    let e3 = ((c2 & 15) << 2) | (c3 >> 6);
    let e4 = c3 & 63;
    if (isNaN(c2)) e3 = e4 = 64;
    else if (isNaN(c3)) e4 = 64;
    output +=
      B64_CHARS.charAt(e1) +
      B64_CHARS.charAt(e2) +
      B64_CHARS.charAt(e3) +
      B64_CHARS.charAt(e4);
  }
  return output;
}
/* eslint-enable no-bitwise */

export const googleDriveProvider: CloudStorageProvider = new GoogleDriveProvider();
