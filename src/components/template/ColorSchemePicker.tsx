import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ColorScheme } from '../../types';
import { colors, spacing, typography } from '../../theme';

interface ColorSchemePickerProps {
  colorSchemes: ColorScheme[];
  selectedColorScheme: ColorScheme;
  onSelect: (colorScheme: ColorScheme) => void;
}

const ColorSchemePicker = ({
  colorSchemes,
  selectedColorScheme,
  onSelect,
}: ColorSchemePickerProps) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Color Scheme</Text>
      <View style={styles.schemesContainer}>
        {colorSchemes.map((scheme) => {
          const isSelected = scheme.name === selectedColorScheme.name;
          return (
            <TouchableOpacity
              key={scheme.name}
              style={[
                styles.schemeCard,
                isSelected && styles.schemeCard_selected,
              ]}
              onPress={() => onSelect(scheme)}
              activeOpacity={0.7}
            >
              {/* Color preview */}
              <View
                style={[
                  styles.colorPreview,
                  { backgroundColor: scheme.background },
                ]}
              >
                <View style={styles.colorRow}>
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: scheme.primary },
                    ]}
                  />
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: scheme.secondary },
                    ]}
                  />
                </View>
              </View>

              {/* Scheme name */}
              <Text
                style={[
                  styles.schemeName,
                  isSelected && styles.schemeName_selected,
                ]}
              >
                {scheme.name}
              </Text>

              {/* Selection indicator */}
              {isSelected && (
                <View style={styles.selectedIndicator}>
                  <View style={styles.checkmark}>
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  schemesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  schemeCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  schemeCard_selected: {
    borderColor: colors.primary,
    borderWidth: 3,
  },
  colorPreview: {
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  colorRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  schemeName: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
  schemeName_selected: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  selectedIndicator: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    color: colors.surface,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
});

export default ColorSchemePicker;
