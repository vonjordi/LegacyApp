import AsyncStorage from '@react-native-async-storage/async-storage';
import { Story, StoryStatus } from '../../types';
import { defaultColorScheme } from '../../theme/colors';
import { storyRepository } from './index';

const LEGACY_STORIES_KEY = '@legacyapp_stories';

interface LegacyStory {
  id: string;
  userId: string;
  title?: string;
  content?: string;
  templateId?: string;
  photos?: Array<{ id: string; url: string; caption?: string; order: number }>;
  status?: string;
  customizations?: { colorScheme?: unknown; fontSize?: 'small' | 'medium' | 'large' };
  createdAt?: string;
  updatedAt?: string;
  lastEditedAt?: string;
  wordCount?: number;
}

function fromLegacy(legacy: LegacyStory, accountId: string): Story {
  const now = new Date();
  return {
    id: legacy.id,
    userId: accountId,
    title: legacy.title ?? 'Untitled',
    content: legacy.content ?? '',
    templateId: legacy.templateId,
    photos: (legacy.photos ?? []).map(p => ({
      id: p.id,
      url: p.url,
      caption: p.caption,
      order: p.order,
    })),
    status: (legacy.status as StoryStatus) ?? StoryStatus.DRAFT,
    customizations: {
      colorScheme:
        (legacy.customizations?.colorScheme as Story['customizations']['colorScheme']) ??
        defaultColorScheme,
      fontSize: legacy.customizations?.fontSize ?? 'medium',
    },
    createdAt: legacy.createdAt ? new Date(legacy.createdAt) : now,
    updatedAt: legacy.updatedAt ? new Date(legacy.updatedAt) : now,
    lastEditedAt: legacy.lastEditedAt ? new Date(legacy.lastEditedAt) : now,
    wordCount: legacy.wordCount ?? 0,
  };
}

/**
 * Migrate the pre-v2 AsyncStorage blob (stories saved under the mock user
 * id '1') into the repository, attributing all rows to the current account.
 * Idempotent: deletes the legacy key only after a successful import, and
 * skips entirely if the account already has stories.
 */
export async function migrateLegacyStoriesIfNeeded(accountId: string): Promise<void> {
  const json = await AsyncStorage.getItem(LEGACY_STORIES_KEY);
  if (!json) return;

  const existing = await storyRepository.list(accountId);
  if (existing.length > 0) {
    // The user already has data in the new store; we can't safely merge with
    // mock-era data after the fact, so leave the legacy key in place for the
    // user to inspect / delete manually.
    return;
  }

  let parsed: LegacyStory[] = [];
  try {
    parsed = JSON.parse(json);
  } catch {
    // Corrupt blob — drop it rather than block forever.
    await AsyncStorage.removeItem(LEGACY_STORIES_KEY);
    return;
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    await AsyncStorage.removeItem(LEGACY_STORIES_KEY);
    return;
  }

  const stories = parsed.map(s => fromLegacy(s, accountId));
  await storyRepository.bulkUpsert(accountId, stories);
  await AsyncStorage.removeItem(LEGACY_STORIES_KEY);
}
