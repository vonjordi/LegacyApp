import { ColorScheme } from '../types';

// ============================================
// MAIN APP COLORS - Calm & Accessible Palette
// ============================================

export const colors = {
  // Primary brand colors (soft blue - calm, trustworthy)
  primary: '#6B9AC4',
  primaryDark: '#517998',
  primaryLight: '#A5C4DC',

  // Secondary colors (sage green - natural, soothing)
  secondary: '#8FB8A8',
  secondaryDark: '#6D8F80',
  secondaryLight: '#B8D9CC',

  // Accent (warm sand - inviting)
  accent: '#D4A574',
  accentDark: '#B8895D',
  accentLight: '#E8C9A5',

  // Neutrals
  background: '#F8F9FA',   // Off-white (easy on eyes)
  surface: '#FFFFFF',
  text: '#2C3E50',         // Dark blue-gray (readable)
  textSecondary: '#7F8C8D',
  border: '#DFE6E9',

  // Status colors
  success: '#7DB88E',
  error: '#E57373',
  warning: '#FFB74D',
  info: '#64B5F6',
};

// ============================================
// PREDEFINED COLOR SCHEMES FOR STORIES
// ============================================

export const colorSchemes: ColorScheme[] = [
  {
    name: 'Ocean',
    primary: '#5B9AA9',
    secondary: '#8BBFC9',
    background: '#F0F8FA',
    text: '#2C4A52',
  },
  {
    name: 'Sunset',
    primary: '#E8927C',
    secondary: '#F4C2A0',
    background: '#FFF8F5',
    text: '#4A4A4A',
  },
  {
    name: 'Forest',
    primary: '#6B8E6F',
    secondary: '#9CB89F',
    background: '#F5F8F5',
    text: '#3A4A3C',
  },
];

// Default color scheme for new stories
export const defaultColorScheme = colorSchemes[0]; // Ocean
