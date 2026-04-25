// Shared virtual layout for the LegacyApp backup tree, identical across
// providers. Paths are *relative* — each provider is responsible for
// prepending its own root (iCloud container, Drive appDataFolder, etc.).
//
//   LegacyApp_Backup/
//     {accountId}/
//       latest.json                  ← pointer { generationId: "..." }
//       generations/
//         {ISO-timestamp}/
//           backup_manifest.json
//           stories.json
//           photos/
//             {relPath}
//
// The pointer file lets us cheaply find the most-recent backup without
// listing the whole generations folder, and lets us atomically advance
// "latest" only after every file in the new generation has been uploaded.

export const ROOT_FOLDER = 'LegacyApp_Backup';

export function accountRoot(accountId: string): string {
  return joinPath(ROOT_FOLDER, accountId);
}

export function generationsDir(accountId: string): string {
  return joinPath(accountRoot(accountId), 'generations');
}

export function generationDir(accountId: string, generationId: string): string {
  return joinPath(generationsDir(accountId), generationId);
}

export function pointerPath(accountId: string): string {
  return joinPath(accountRoot(accountId), 'latest.json');
}

export function manifestPath(accountId: string, generationId: string): string {
  return joinPath(generationDir(accountId, generationId), 'backup_manifest.json');
}

export function storiesJsonPath(accountId: string, generationId: string): string {
  return joinPath(generationDir(accountId, generationId), 'stories.json');
}

export function photoPath(
  accountId: string,
  generationId: string,
  relPath: string,
): string {
  return joinPath(generationDir(accountId, generationId), 'photos', relPath);
}

export function newGenerationId(now: Date = new Date()): string {
  return now.toISOString().replace(/[:.]/g, '-');
}

function joinPath(...parts: string[]): string {
  return parts
    .filter(Boolean)
    .map(p => p.replace(/^\/+|\/+$/g, ''))
    .filter(Boolean)
    .join('/');
}
