import { nativeDatabase } from '../db/nativeDatabase';
import { Story, StoryPhoto, StoryStatus } from '../../types';
import { defaultColorScheme } from '../../theme/colors';
import { StoryRepository } from './types';

interface StoryRow {
  id: string;
  account_id: string;
  title: string;
  content: string;
  template_id: string | null;
  status: string;
  customizations: string;
  word_count: number;
  created_at: string;
  updated_at: string;
  last_edited_at: string;
}

interface PhotoRow {
  id: string;
  story_id: string;
  account_id: string;
  rel_path: string;
  caption: string | null;
  ord: number;
}

function rowToStory(row: StoryRow, photos: StoryPhoto[]): Story {
  let customizations: Story['customizations'];
  try {
    customizations = JSON.parse(row.customizations);
  } catch {
    customizations = { colorScheme: defaultColorScheme, fontSize: 'medium' };
  }
  return {
    id: row.id,
    userId: row.account_id,
    title: row.title,
    content: row.content,
    templateId: row.template_id ?? undefined,
    status: row.status as StoryStatus,
    customizations,
    photos,
    wordCount: row.word_count,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    lastEditedAt: new Date(row.last_edited_at),
  };
}

function photoRowToPhoto(row: PhotoRow): StoryPhoto {
  return {
    id: row.id,
    url: row.rel_path,
    caption: row.caption ?? undefined,
    order: row.ord,
  };
}

class NativeStoryRepository implements StoryRepository {
  async list(accountId: string): Promise<Story[]> {
    await nativeDatabase.init();
    const storyRes = await nativeDatabase.execute(
      'select * from stories where account_id = ? order by updated_at desc',
      [accountId],
    );
    const photoRes = await nativeDatabase.execute(
      'select * from story_photos where account_id = ? order by ord asc',
      [accountId],
    );
    const photoByStory = new Map<string, StoryPhoto[]>();
    for (const r of photoRes.rows as unknown as PhotoRow[]) {
      const list = photoByStory.get(r.story_id) ?? [];
      list.push(photoRowToPhoto(r));
      photoByStory.set(r.story_id, list);
    }
    return (storyRes.rows as unknown as StoryRow[]).map(r =>
      rowToStory(r, photoByStory.get(r.id) ?? []),
    );
  }

  async get(accountId: string, id: string): Promise<Story | null> {
    await nativeDatabase.init();
    const storyRes = await nativeDatabase.execute(
      'select * from stories where account_id = ? and id = ? limit 1',
      [accountId, id],
    );
    const row = (storyRes.rows as unknown as StoryRow[])[0];
    if (!row) return null;
    const photoRes = await nativeDatabase.execute(
      'select * from story_photos where account_id = ? and story_id = ? order by ord asc',
      [accountId, id],
    );
    const photos = (photoRes.rows as unknown as PhotoRow[]).map(photoRowToPhoto);
    return rowToStory(row, photos);
  }

  async upsert(accountId: string, story: Story): Promise<void> {
    await nativeDatabase.init();
    await nativeDatabase.transaction(async tx => {
      await tx.execute(
        `insert or replace into stories
          (id, account_id, title, content, template_id, status, customizations,
           word_count, created_at, updated_at, last_edited_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          story.id,
          accountId,
          story.title,
          story.content,
          story.templateId ?? null,
          story.status,
          JSON.stringify(story.customizations),
          story.wordCount,
          story.createdAt.toISOString(),
          story.updatedAt.toISOString(),
          story.lastEditedAt.toISOString(),
        ],
      );
      await tx.execute('delete from story_photos where account_id = ? and story_id = ?', [
        accountId,
        story.id,
      ]);
      for (const photo of story.photos) {
        await tx.execute(
          `insert into story_photos (id, story_id, account_id, rel_path, caption, ord)
           values (?, ?, ?, ?, ?, ?)`,
          [photo.id, story.id, accountId, photo.url, photo.caption ?? null, photo.order],
        );
      }
    });
  }

  async update(accountId: string, id: string, patch: Partial<Story>): Promise<Story> {
    const existing = await this.get(accountId, id);
    if (!existing) throw new Error(`Story ${id} not found for account ${accountId}.`);
    const merged: Story = {
      ...existing,
      ...patch,
      id: existing.id,
      userId: accountId,
      updatedAt: new Date(),
      lastEditedAt: new Date(),
      wordCount:
        patch.content !== undefined
          ? patch.content.trim() === ''
            ? 0
            : patch.content.trim().split(/\s+/).length
          : existing.wordCount,
    };
    await this.upsert(accountId, merged);
    return merged;
  }

  async delete(accountId: string, id: string): Promise<void> {
    await nativeDatabase.init();
    await nativeDatabase.execute(
      'delete from stories where account_id = ? and id = ?',
      [accountId, id],
    );
  }

  async bulkUpsert(accountId: string, stories: Story[]): Promise<void> {
    if (stories.length === 0) return;
    await nativeDatabase.init();
    await nativeDatabase.transaction(async tx => {
      for (const story of stories) {
        await tx.execute(
          `insert or replace into stories
            (id, account_id, title, content, template_id, status, customizations,
             word_count, created_at, updated_at, last_edited_at)
           values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            story.id,
            accountId,
            story.title,
            story.content,
            story.templateId ?? null,
            story.status,
            JSON.stringify(story.customizations),
            story.wordCount,
            story.createdAt.toISOString(),
            story.updatedAt.toISOString(),
            story.lastEditedAt.toISOString(),
          ],
        );
        await tx.execute(
          'delete from story_photos where account_id = ? and story_id = ?',
          [accountId, story.id],
        );
        for (const photo of story.photos) {
          await tx.execute(
            `insert into story_photos (id, story_id, account_id, rel_path, caption, ord)
             values (?, ?, ?, ?, ?, ?)`,
            [photo.id, story.id, accountId, photo.url, photo.caption ?? null, photo.order],
          );
        }
      }
    });
  }

  async deleteAllForAccount(accountId: string): Promise<void> {
    await nativeDatabase.init();
    await nativeDatabase.transaction(async tx => {
      await tx.execute('delete from story_photos where account_id = ?', [accountId]);
      await tx.execute('delete from stories where account_id = ?', [accountId]);
    });
  }

  withTransaction<T>(fn: () => Promise<T>): Promise<T> {
    // SQLite doesn't allow nesting raw transactions through this seam without
    // a savepoint — for our use case (backup/restore wraps multiple repo
    // calls), we expose a single top-level transaction. Repo methods inside
    // `fn` should bypass their own transaction wrappers when sharing the
    // outer context; in practice the restore path uses bulkUpsert which is
    // already a single transaction, so sequential calls each get their own.
    return nativeDatabase.transaction(async () => fn());
  }
}

export const nativeStoryRepository: StoryRepository = new NativeStoryRepository();
