import { NavigatorScreenParams } from '@react-navigation/native';

// ============================================
// ROOT NAVIGATOR TYPES
// ============================================

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
};

// ============================================
// AUTH NAVIGATOR TYPES
// ============================================

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Signup: undefined;
};

// ============================================
// MAIN TAB NAVIGATOR TYPES
// ============================================

export type MainTabParamList = {
  DashboardTab: NavigatorScreenParams<DashboardStackParamList>;
  CreateTab: NavigatorScreenParams<CreateStackParamList>;
  LibraryTab: NavigatorScreenParams<LibraryStackParamList>;
  LegacyTab: undefined; // Placeholder for Phase 3
  ProfileTab: NavigatorScreenParams<ProfileStackParamList>;
};

// ============================================
// DASHBOARD STACK TYPES
// ============================================

export type DashboardStackParamList = {
  DashboardHome: undefined;
  StoryDetail: {
    storyId: string;
  };
  StoryPreview: {
    storyId: string;
  };
};

// ============================================
// CREATE STACK TYPES
// ============================================

export type CreateStackParamList = {
  TemplateSelection: undefined;
  StoryEditor: {
    templateId?: string;
    storyId?: string;
  };
  PhotoUpload: {
    storyId: string;
  };
  CustomizeAppearance: {
    storyId: string;
  };
  ReviewComplete: {
    storyId: string;
  };
};

// ============================================
// LIBRARY STACK TYPES
// ============================================

export type LibraryStackParamList = {
  LibraryHome: undefined;
  ShareStory: {
    storyId: string;
  };
};

// ============================================
// PROFILE STACK TYPES
// ============================================

export type ProfileStackParamList = {
  ProfileHome: undefined;
  EditProfile: undefined;
  Settings: undefined;
};
