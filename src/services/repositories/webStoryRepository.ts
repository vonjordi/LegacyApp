import AsyncStorage from '@react-native-async-storage/async-storage';
import { Story } from '../../types';
import { defaultColorScheme } from '../../theme/colors';
import { StoryRepository } from './types';

// Web (and any non-SQLite host) keeps stories as a JSON blob in AsyncStorage,
// scoped per account. Atomicity for backup/restore is implemented by
// snapshotting the blob on `withTransaction` entry and restoring it on throw.

const KEY_PREFIX = '@legacyapp_stories_v2/';

const keyFor = (accountId: string) => `${KEY_PREFIX}${accountId}`;

interface SerializedStory extends Omit<Story, 'createdAt' | 'updatedAt' | 'lastEditedAt'> {
  createdAt: string;
  updatedAt: string;
  lastEditedAt: string;
}

function serialize(story: Story): SerializedStory {
  return {
    ...story,
    createdAt: story.createdAt.toISOString(),
    updatedAt: story.updatedAt.toISOString(),
    lastEditedAt: story.lastEditedAt.toISOString(),
  };
}

function deserialize(s: SerializedStory): Story {
  return {
    ...s,
    customizations: s.customizations ?? {
      colorScheme: defaultColorScheme,
      fontSize: 'medium',
    },
    photos: s.photos ?? [],
    createdAt: new Date(s.createdAt),
    updatedAt: new Date(s.updatedAt),
    lastEditedAt: new Date(s.lastEditedAt),
  };
}

async function load(accountId: string): Promise<Story[]> {
  const json = await AsyncStorage.getItem(keyFor(accountId));
  if (!json) return [];
  try {
    const parsed = JSON.parse(json) as SerializedStory[];
    return parsed.map(deserialize);
  } catch {
    return [];
  }
}

async function save(accountId: string, stories: Story[]): Promise<void> {
  await AsyncStorage.setItem(keyFor(accountId), JSON.stringify(stories.map(serialize)));
}

class WebStoryRepository implements StoryRepository {
  async list(accountId: string): Promise<Story[]> {
    const all = await load(accountId);
    return [...all].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async get(accountId: string, id: string): Promise<Story | null> {
    const all = await load(accountId);
    return all.find(s => s.id === id) ?? null;
  }

  async upsert(accountId: string, story: Story): Promise<void> {
    const all = await load(accountId);
    const idx = all.findIndex(s => s.id === story.id);
    if (idx >= 0) all[idx] = story;
    else all.unshift(story);
    await save(accountId, all);
  }

  async update(accountId: string, id: string, patch: Partial<Story>): Promise<Story> {
    const all = await load(accountId);
    const idx = all.findIndex(s => s.id === id);
    if (idx < 0) throw new Error(`Story ${id} not found for account ${accountId}.`);
    const merged: Story = {
      ...all[idx],
      ...patch,
      id: all[idx].id,
      userId: accountId,
      updatedAt: new Date(),
      lastEditedAt: new Date(),
      wordCount:
        patch.content !== undefined
          ? patch.content.trim() === ''
            ? 0
            : patch.content.trim().split(/\s+/).length
          : all[idx].wordCount,
    };
    all[idx] = merged;
    await save(accountId, all);
    return merged;
  }

  async delete(accountId: string, id: string): Promise<void> {
    const all = await load(accountId);
    const next = all.filter(s => s.id !== id);
    await save(accountId, next);
  }

  async bulkUpsert(accountId: string, stories: Story[]): Promise<void> {
    if (stories.length === 0) return;
    const all = await load(accountId);
    const byId = new Map(all.map(s => [s.id, s]));
    for (const story of stories) byId.set(story.id, story);
    await save(accountId, Array.from(byId.values()));
  }

  async deleteAllForAccount(accountId: string): Promise<void> {
    await AsyncStorage.removeItem(keyFor(accountId));
  }

  async withTransaction<T>(fn: () => Promise<T>): Promise<T> {
    // Snapshot every account-scoped key. On throw, restore the snapshot so
    // partially applied writes can't leave the store inconsistent.
    const allKeys = await AsyncStorage.getAllKeys();
    const ours = allKeys.filter(k => k.startsWith(KEY_PREFIX));
    const snapshot = await AsyncStorage.multiGet(ours);
    try {
      return await fn();
    } catch (err) {
      const currentKeys = (await AsyncStorage.getAllKeys()).filter(k =>
        k.startsWith(KEY_PREFIX),
      );
      const snapshotKeys = new Set(snapshot.map(([k]) => k));
      const toRemove = currentKeys.filter(k => !snapshotKeys.has(k));
      if (toRemove.length > 0) await AsyncStorage.multiRemove(toRemove);
      const restorePairs: [string, string][] = snapshot
        .filter(([, v]) => v !== null)
        .map(([k, v]) => [k, v as string]);
      if (restorePairs.length > 0) await AsyncStorage.multiSet(restorePairs);
      throw err;
    }
  }
}

export const webStoryRepository: StoryRepository = new WebStoryRepository();
