import { Platform } from 'react-native';
import { StoryRepository } from './types';

// Defer the platform-specific module import so Metro doesn't try to bundle
// op-sqlite into the web build, which has no native counterpart.
let _impl: StoryRepository | null = null;

function load(): StoryRepository {
  if (_impl) return _impl;
  if (Platform.OS === 'web') {
    _impl = require('./webStoryRepository').webStoryRepository;
  } else {
    _impl = require('./nativeStoryRepository').nativeStoryRepository;
  }
  return _impl!;
}

export const storyRepository: StoryRepository = new Proxy({} as StoryRepository, {
  get(_target, prop) {
    const target = load() as unknown as Record<string | symbol, unknown>;
    return target[prop as string];
  },
});

export type { StoryRepository } from './types';
