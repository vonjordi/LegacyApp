import * as iCloud from 'react-native-cloud-store';
import RNFS from 'react-native-fs';
import {
  CloudFileEntry,
  CloudPath,
  CloudStorageProvider,
  CloudUnavailableError,
} from './types';

// iCloud paths are absolute paths inside the app's iCloud container, so we
// keep an in-memory cache of the container root. Layout helpers receive the
// root and produce full paths from there.

class ICloudProvider implements CloudStorageProvider {
  readonly id = 'icloud' as const;
  private rootPath: string | null = null;

  /**
   * Resolves a relative virtual path (e.g. `LegacyApp_Backup/{accountId}/...`)
   * to an absolute iCloud container path. Cloud callers always pass relative
   * paths; only this provider knows about the container root.
   */
  private async absolute(virtualPath: string): Promise<string> {
    const root = await this.getRoot();
    const trimmed = virtualPath.replace(/^\/+/, '');
    return trimmed ? `${root}/${trimmed}` : root;
  }

  private async getRoot(): Promise<string> {
    if (this.rootPath) return this.rootPath;
    const path = await iCloud.getDefaultICloudContainerPath();
    if (!path) {
      throw new CloudUnavailableError(
        'icloud',
        'No iCloud container configured. Add the iCloud capability + a Documents container in Xcode.',
      );
    }
    this.rootPath = `${path}/Documents`;
    return this.rootPath;
  }

  async isAvailable(): Promise<boolean> {
    try {
      const ok = await iCloud.isICloudAvailable();
      if (!ok) return false;
      const path = await iCloud.getDefaultICloudContainerPath();
      return Boolean(path);
    } catch {
      return false;
    }
  }

  // iCloud uses the system identity — no separate auth handshake.
  async authenticate(): Promise<void> {
    if (!(await this.isAvailable())) {
      throw new CloudUnavailableError(
        'icloud',
        'Sign in to iCloud in System Settings and grant LegacyApp permission.',
      );
    }
  }

  async signOut(): Promise<void> {
    // System-managed; nothing to do.
  }

  async ensureDir(path: CloudPath): Promise<void> {
    const abs = await this.absolute(path);
    if (await iCloud.exist(abs)) return;
    // createDir on react-native-cloud-store is non-recursive; build the chain
    // from the container root downward.
    const root = await this.getRoot();
    const trimmed = path.replace(/^\/+|\/+$/g, '');
    const segments = trimmed.split('/').filter(Boolean);
    let cur = root;
    for (const seg of segments) {
      cur = `${cur}/${seg}`;
      if (!(await iCloud.exist(cur))) {
        await iCloud.createDir(cur);
      }
    }
  }

  async writeText(path: CloudPath, content: string): Promise<void> {
    const abs = await this.absolute(path);
    await this.ensureDir(parentVirtual(path));
    await iCloud.writeFile(abs, content, { override: true });
  }

  async readText(path: CloudPath): Promise<string> {
    const abs = await this.absolute(path);
    await this.ensureLocalCopy(abs);
    return iCloud.readFile(abs);
  }

  async uploadFile(localPath: string, remotePath: CloudPath): Promise<void> {
    const abs = await this.absolute(remotePath);
    await this.ensureDir(parentVirtual(remotePath));
    const cleaned = localPath.startsWith('file://')
      ? localPath.replace('file://', '')
      : localPath;
    await iCloud.upload(cleaned, abs);
  }

  async downloadFile(remotePath: CloudPath, localPath: string): Promise<void> {
    const abs = await this.absolute(remotePath);
    await this.ensureLocalCopy(abs);
    const dest = localPath.startsWith('file://')
      ? localPath.replace('file://', '')
      : localPath;
    if (await RNFS.exists(dest)) await RNFS.unlink(dest);
    await RNFS.copyFile(abs, dest);
  }

  async list(path: CloudPath): Promise<CloudFileEntry[]> {
    const abs = await this.absolute(path);
    if (!(await iCloud.exist(abs))) return [];
    const entries = await iCloud.readDir(abs);
    const out: CloudFileEntry[] = [];
    for (const full of entries) {
      const name = full.split('/').pop() ?? full;
      let isFile = true;
      try {
        const s = await iCloud.stat(full);
        const anyStat = s as unknown as { isDirectory?: boolean };
        if (typeof anyStat.isDirectory === 'boolean') {
          isFile = !anyStat.isDirectory;
        }
      } catch {
        // ignore — leave isFile as the default
      }
      out.push({ name, isFile });
    }
    return out;
  }

  async exists(path: CloudPath): Promise<boolean> {
    const abs = await this.absolute(path);
    return iCloud.exist(abs);
  }

  async delete(path: CloudPath): Promise<void> {
    const abs = await this.absolute(path);
    if (await iCloud.exist(abs)) await iCloud.unlink(abs);
  }

  // iCloud files may be evicted from the local cache. download() pulls them
  // back so subsequent reads succeed.
  private async ensureLocalCopy(absPath: string): Promise<void> {
    try {
      await iCloud.download(absPath);
    } catch {
      // download throws if already local; safe to ignore here.
    }
  }
}

function parentVirtual(path: string): string {
  const trimmed = path.replace(/^\/+|\/+$/g, '');
  const idx = trimmed.lastIndexOf('/');
  return idx > 0 ? trimmed.slice(0, idx) : '';
}

export const iCloudProvider: CloudStorageProvider = new ICloudProvider();
