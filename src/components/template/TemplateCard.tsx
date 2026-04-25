import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Template } from '../../types';
import { colors, spacing, typography } from '../../theme';
import Card from '../common/Card';

interface TemplateCardProps {
  template: Template;
  onPress: () => void;
}

const TemplateCard = ({ template, onPress }: TemplateCardProps) => {
  const getCategoryLabel = (category: string) => {
    return category.split('_').map(word =>
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  };

  return (
    <Card onPress={onPress} style={styles.card}>
      {/* Template image preview */}
      <View
        style={[
          styles.colorPreview,
          { backgroundColor: template.colorScheme.background },
        ]}
      >
        {template.image && (
          <Image
            source={template.image}
            style={styles.templateImage}
            resizeMode="cover"
          />
        )}
        <View
          style={[
            styles.colorAccent,
            { backgroundColor: template.colorScheme.primary },
          ]}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {template.name}
          </Text>
          {template.isPremium && (
            <View style={styles.premiumBadge}>
              <Text style={styles.premiumText}>PREMIUM</Text>
            </View>
          )}
        </View>

        <View style={styles.categoryContainer}>
          <Text style={styles.category}>{getCategoryLabel(template.category)}</Text>
        </View>

        <Text style={styles.description} numberOfLines={2}>
          {template.description}
        </Text>

        <View style={styles.footer}>
          <View style={styles.metadataItem}>
            <Text style={styles.metadataText}>
              {template.sections.length} {template.sections.length === 1 ? 'section' : 'sections'}
            </Text>
          </View>
          <View style={styles.metadataItem}>
            <Text style={styles.metadataText}>•</Text>
          </View>
          <View style={styles.metadataItem}>
            <Text style={styles.metadataText}>~{template.estimatedTime} min</Text>
          </View>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  colorPreview: {
    height: 120,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  templateImage: {
    width: '100%',
    height: '100%',
  },
  colorAccent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  content: {
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  premiumBadge: {
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 8,
  },
  premiumText: {
    fontSize: typography.fontSize.xs - 2,
    fontWeight: typography.fontWeight.bold,
    color: colors.surface,
    letterSpacing: 0.5,
  },
  categoryContainer: {
    marginBottom: spacing.sm,
  },
  category: {
    fontSize: typography.fontSize.sm,
    color: colors.primary,
    fontWeight: typography.fontWeight.medium,
  },
  description: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.sm,
    marginBottom: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metadataItem: {
    marginRight: spacing.xs,
  },
  metadataText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
});

export default TemplateCard;
