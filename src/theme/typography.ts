// ============================================
// TYPOGRAPHY - Accessible & Readable
// ============================================

export const typography = {
  // Font families
  fontFamily: {
    primary: 'System',  // Use system fonts for best performance & accessibility
    serif: 'Georgia',   // Optional serif for story display
  },

  // Font sizes (scalable, base = 16px for accessibility)
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,    // Base = 16px for accessibility
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 28,
    display: 32,
  },

  // Line heights (generous for readability)
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
    loose: 2.0,
  },

  // Font weights
  fontWeight: {
    normal: '400' as '400',
    medium: '500' as '500',
    semibold: '600' as '600',
    bold: '700' as '700',
  },
};

// Story-specific font size mappings
export const storyFontSizes = {
  small: typography.fontSize.base,   // 16px
  medium: typography.fontSize.lg,    // 18px
  large: typography.fontSize.xl,     // 20px
};
