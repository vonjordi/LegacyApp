// ============================================
// USER & AUTHENTICATION TYPES
// ============================================

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  bio?: string;
  dateOfBirth?: Date;
  isPremium: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// STORY TYPES
// ============================================

export enum StoryStatus {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  ARCHIVED = 'archived'
}

export interface Story {
  id: string;
  userId: string;
  title: string;
  content: string;
  templateId?: string;
  photos: StoryPhoto[];
  status: StoryStatus;
  customizations: StoryCustomization;
  createdAt: Date;
  updatedAt: Date;
  lastEditedAt: Date;
  wordCount: number;
}

export interface StoryPhoto {
  id: string;
  url: string;
  caption?: string;
  order: number;
}

export interface StoryCustomization {
  colorScheme: ColorScheme;
  fontSize: 'small' | 'medium' | 'large';
}

export interface ColorScheme {
  primary: string;
  secondary: string;
  background: string;
  text: string;
  name: string;
}

// ============================================
// TEMPLATE TYPES
// ============================================

export enum TemplateCategory {
  LIFE_STORY = 'life_story',
  LOVE_LETTER = 'love_letter',
  FAMILY_HISTORY = 'family_history',
  CAREER_JOURNEY = 'career_journey',
  GRATITUDE = 'gratitude',
  ADVICE = 'advice',
  CUSTOM = 'custom'
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  colorScheme: ColorScheme;
  sections: TemplateSection[];
  estimatedTime: number; // minutes
  isPremium: boolean;
  image?: any; // Image source from require() or URI
}

export interface TemplateSection {
  id: string;
  title: string;
  description?: string;
  prompts: AIPrompt[];
  order: number;
}

export interface AIPrompt {
  id: string;
  question: string;
  placeholder: string;
  suggestions: string[];
}

// ============================================
// SHARING TYPES
// ============================================

export interface Recipient {
  id: string;
  name: string;
  email: string;
  relationship?: string;
}
