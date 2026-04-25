// Manifest schema for a single backup generation. Versioned so that older
// app builds can detect a manifest they can't safely restore (and refuse
// rather than silently corrupting state).

export const MANIFEST_SCHEMA_VERSION = 1;

export interface BackupAssetEntry {
  /** Relative path inside the account sandbox (Documents/photos/{accountId}/). */
  relPath: string;
  /** File size in bytes — quick check before opening for read. */
  bytes: number;
  /** MD5 hex digest of the file's contents. */
  md5: string;
}

export interface BackupMetadata {
  /** Owning Supabase auth user id. Restore aborts if it doesn't match the
   *  currently-signed-in user. */
  accountId: string;
  /** Display name and email at backup time, useful for the restore UI. */
  ownerName: string;
  ownerEmail: string;
  /** ISO 8601 generation id, also the directory name in cloud storage. */
  generationId: string;
  /** When the backup was *built* (often equal to the generationId timestamp). */
  createdAt: string;
  /** App + schema versions for forward-compat checks. */
  appVersion: string;
  schemaVersion: number;
  /** Provider that produced this manifest, recorded for diagnostics. */
  providerId: 'icloud' | 'gdrive';
  /** Number of stories included; mismatched length triggers manifest failure. */
  storyCount: number;
}

export interface BackupManifest {
  manifestSchemaVersion: number;
  metadata: BackupMetadata;
  /** MD5 of the stories.json blob, captured before upload. */
  storiesChecksum: string;
  /** Every photo file backed up, with its relPath + checksum. */
  assets: BackupAssetEntry[];
}

export interface LatestPointer {
  generationId: string;
  updatedAt: string;
}

export interface BackupResult {
  generationId: string;
  storyCount: number;
  assetCount: number;
  bytesUploaded: number;
}
