import { Story, StoryPhoto } from '../../types';

// All story persistence flows through this interface so backup/restore code
// doesn't care whether the underlying store is SQLite (native) or
// AsyncStorage (web). Every method is account-scoped.
//
// A single SQLite `stories` row maps 1:1 to a Story plus its joined photos.
export interface StoryRepository {
  list(accountId: string): Promise<Story[]>;
  get(accountId: string, id: string): Promise<Story | null>;

  /** Insert or replace; used by createStory and by restore. */
  upsert(accountId: string, story: Story): Promise<void>;

  /** Patch a subset of fields and return the post-update story. */
  update(accountId: string, id: string, patch: Partial<Story>): Promise<Story>;

  delete(accountId: string, id: string): Promise<void>;

  /** Bulk insert used during restore, inside a single transaction. */
  bulkUpsert(accountId: string, stories: Story[]): Promise<void>;

  /** Wipe all rows for an account (used during account deletion + restore). */
  deleteAllForAccount(accountId: string): Promise<void>;

  /**
   * Run `fn` inside an atomic transaction. On native this is a real SQLite
   * BEGIN/COMMIT; on web it snapshots and restores the AsyncStorage blob.
   */
  withTransaction<T>(fn: () => Promise<T>): Promise<T>;
}

// Photos are stored alongside their parent story but exposed as a separate
// interface so the asset-sandbox + backup layers can manage paths/checksums
// without going through the story repository.
export interface PhotoRepository {
  listForStory(accountId: string, storyId: string): Promise<StoryPhoto[]>;
  listForAccount(accountId: string): Promise<Array<StoryPhoto & { storyId: string }>>;
  upsert(accountId: string, storyId: string, photo: StoryPhoto): Promise<void>;
  delete(accountId: string, photoId: string): Promise<void>;
  deleteAllForAccount(accountId: string): Promise<void>;
}
