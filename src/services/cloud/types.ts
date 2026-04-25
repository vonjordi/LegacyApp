// Common surface that the backup pipeline calls into. Path semantics are
// provider-specific (iCloud uses absolute container paths; Google Drive
// resolves a virtual path to a file ID internally), but every provider
// behaves as if it has a hierarchical filesystem rooted at the LegacyApp
// backup folder.

export type CloudPath = string;

export interface CloudFileEntry {
  name: string;
  isFile: boolean;
}

export interface CloudStorageProvider {
  /** Provider id used for telemetry and conditional UI. */
  readonly id: 'icloud' | 'gdrive';

  /** Whether the provider can be reached (iCloud signed in, network ok). */
  isAvailable(): Promise<boolean>;

  /**
   * One-time interactive authentication. iCloud uses the system identity and
   * is a no-op; Google Drive opens an OAuth consent screen the first time and
   * silently refreshes thereafter.
   */
  authenticate(): Promise<void>;

  /** Sign out (Google Drive). No-op on iCloud. */
  signOut(): Promise<void>;

  /** Create the directory and any missing ancestors. */
  ensureDir(path: CloudPath): Promise<void>;

  writeText(path: CloudPath, content: string): Promise<void>;
  readText(path: CloudPath): Promise<string>;

  /** Upload a local file at `localPath` to `remotePath`. */
  uploadFile(localPath: string, remotePath: CloudPath): Promise<void>;

  /** Download a remote file into `localPath` (which is created/overwritten). */
  downloadFile(remotePath: CloudPath, localPath: string): Promise<void>;

  list(path: CloudPath): Promise<CloudFileEntry[]>;
  exists(path: CloudPath): Promise<boolean>;
  delete(path: CloudPath): Promise<void>;
}

export class CloudUnavailableError extends Error {
  constructor(provider: string, reason?: string) {
    super(`Cloud provider '${provider}' is not available${reason ? `: ${reason}` : ''}`);
    this.name = 'CloudUnavailableError';
  }
}

export class CloudAuthError extends Error {
  constructor(provider: string, message: string) {
    super(`[${provider}] ${message}`);
    this.name = 'CloudAuthError';
  }
}
