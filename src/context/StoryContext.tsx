import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Story, StoryStatus } from '../types';
import { defaultColorScheme } from '../theme/colors';
import { useAuth } from './AuthContext';
import { storyRepository } from '../services/repositories';
import { migrateLegacyStoriesIfNeeded } from '../services/repositories/legacyMigration';

interface StoryContextType {
  stories: Story[];
  loading: boolean;
  createStory: (templateId?: string, title?: string) => Promise<Story>;
  updateStory: (id: string, updates: Partial<Story>) => Promise<void>;
  deleteStory: (id: string) => Promise<void>;
  getStory: (id: string) => Story | undefined;
  refreshStories: () => Promise<void>;
}

const StoryContext = createContext<StoryContextType | undefined>(undefined);

export const StoryProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const accountId = user?.id ?? null;
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!accountId) {
      setStories([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      await migrateLegacyStoriesIfNeeded(accountId);
      const next = await storyRepository.list(accountId);
      setStories(next);
    } catch {
      setStories([]);
    } finally {
      setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createStory = useCallback(
    async (templateId?: string, title?: string): Promise<Story> => {
      if (!accountId) {
        throw new Error('Not signed in. Cannot create a story.');
      }
      const now = new Date();
      const newStory: Story = {
        id: uuidv4(),
        userId: accountId,
        title: title || 'Untitled Story',
        content: '',
        templateId,
        photos: [],
        status: StoryStatus.DRAFT,
        customizations: {
          colorScheme: defaultColorScheme,
          fontSize: 'medium',
        },
        createdAt: now,
        updatedAt: now,
        lastEditedAt: now,
        wordCount: 0,
      };
      await storyRepository.upsert(accountId, newStory);
      setStories(prev => [newStory, ...prev]);
      return newStory;
    },
    [accountId],
  );

  const updateStory = useCallback(
    async (id: string, updates: Partial<Story>): Promise<void> => {
      if (!accountId) return;
      const next = await storyRepository.update(accountId, id, updates);
      setStories(prev => prev.map(s => (s.id === id ? next : s)));
    },
    [accountId],
  );

  const deleteStory = useCallback(
    async (id: string): Promise<void> => {
      if (!accountId) return;
      await storyRepository.delete(accountId, id);
      setStories(prev => prev.filter(s => s.id !== id));
    },
    [accountId],
  );

  const getStory = useCallback(
    (id: string): Story | undefined => stories.find(s => s.id === id),
    [stories],
  );

  return (
    <StoryContext.Provider
      value={{
        stories,
        loading,
        createStory,
        updateStory,
        deleteStory,
        getStory,
        refreshStories: refresh,
      }}>
      {children}
    </StoryContext.Provider>
  );
};

export const useStories = () => {
  const context = useContext(StoryContext);
  if (context === undefined) {
    throw new Error('useStories must be used within a StoryProvider');
  }
  return context;
};
