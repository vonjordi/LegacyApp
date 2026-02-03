import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Story, StoryStatus } from '../types';
import { defaultColorScheme } from '../theme/colors';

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

const STORAGE_KEY = '@legacyapp_stories';

export const StoryProvider = ({ children }: { children: ReactNode }) => {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  // Load stories from AsyncStorage on mount
  useEffect(() => {
    loadStoriesFromStorage();
  }, []);

  // Save stories to AsyncStorage whenever they change
  useEffect(() => {
    if (!loading) {
      saveStoriesToStorage();
    }
  }, [stories, loading]);

  const loadStoriesFromStorage = async () => {
    try {
      const storiesJson = await AsyncStorage.getItem(STORAGE_KEY);
      if (storiesJson) {
        const parsedStories = JSON.parse(storiesJson);
        // Convert date strings back to Date objects
        const storiesWithDates = parsedStories.map((story: any) => ({
          ...story,
          createdAt: new Date(story.createdAt),
          updatedAt: new Date(story.updatedAt),
          lastEditedAt: new Date(story.lastEditedAt),
        }));
        setStories(storiesWithDates);
      }
    } catch (error) {
      console.error('Error loading stories:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveStoriesToStorage = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stories));
    } catch (error) {
      console.error('Error saving stories:', error);
    }
  };

  const refreshStories = async () => {
    setLoading(true);
    await loadStoriesFromStorage();
  };

  const createStory = async (templateId?: string, title?: string): Promise<Story> => {
    const newStory: Story = {
      id: `story_${Date.now()}`,
      userId: '1', // Mock user ID
      title: title || 'Untitled Story',
      content: '',
      templateId: templateId,
      photos: [],
      status: StoryStatus.DRAFT,
      customizations: {
        colorScheme: defaultColorScheme,
        fontSize: 'medium',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      lastEditedAt: new Date(),
      wordCount: 0,
    };

    setStories(prev => [newStory, ...prev]);
    return newStory;
  };

  const updateStory = async (id: string, updates: Partial<Story>): Promise<void> => {
    setStories(prev =>
      prev.map(story =>
        story.id === id
          ? {
              ...story,
              ...updates,
              updatedAt: new Date(),
              lastEditedAt: new Date(),
              // Recalculate word count if content changed
              wordCount: updates.content
                ? updates.content.trim().split(/\s+/).length
                : story.wordCount,
            }
          : story
      )
    );
  };

  const deleteStory = async (id: string): Promise<void> => {
    setStories(prev => prev.filter(story => story.id !== id));
  };

  const getStory = (id: string): Story | undefined => {
    return stories.find(story => story.id === id);
  };

  return (
    <StoryContext.Provider
      value={{
        stories,
        loading,
        createStory,
        updateStory,
        deleteStory,
        getStory,
        refreshStories,
      }}
    >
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
