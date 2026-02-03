import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Story, StoryStatus } from '../../types';
import { colors, spacing, typography } from '../../theme';
import { format } from 'date-fns';
import Card from '../common/Card';

interface StoryCardProps {
  story: Story;
  onPress: () => void;
}

const StoryCard = ({ story, onPress }: StoryCardProps) => {
  const getStatusBadgeColor = (status: StoryStatus) => {
    switch (status) {
      case StoryStatus.COMPLETED:
        return colors.success;
      case StoryStatus.IN_PROGRESS:
        return colors.info;
      case StoryStatus.DRAFT:
        return colors.warning;
      case StoryStatus.ARCHIVED:
        return colors.textSecondary;
      default:
        return colors.textSecondary;
    }
  };

  const getStatusLabel = (status: StoryStatus) => {
    switch (status) {
      case StoryStatus.COMPLETED:
        return 'Completed';
      case StoryStatus.IN_PROGRESS:
        return 'In Progress';
      case StoryStatus.DRAFT:
        return 'Draft';
      case StoryStatus.ARCHIVED:
        return 'Archived';
      default:
        return status;
    }
  };

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title} numberOfLines={2}>
            {story.title || 'Untitled Story'}
          </Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusBadgeColor(story.status) },
            ]}
          >
            <Text style={styles.statusText}>{getStatusLabel(story.status)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.metadata}>
        <Text style={styles.metadataText}>
          Last edited {format(story.lastEditedAt, 'MMM d, yyyy')}
        </Text>
        <Text style={styles.metadataText}>•</Text>
        <Text style={styles.metadataText}>{story.wordCount} words</Text>
        {story.photos.length > 0 && (
          <>
            <Text style={styles.metadataText}>•</Text>
            <Text style={styles.metadataText}>{story.photos.length} photos</Text>
          </>
        )}
      </View>

      {story.content && (
        <Text style={styles.preview} numberOfLines={3}>
          {story.content}
        </Text>
      )}

      {/* Color scheme indicator */}
      {story.customizations?.colorScheme && (
        <View style={styles.colorSchemeIndicator}>
          <View
            style={[
              styles.colorDot,
              { backgroundColor: story.customizations.colorScheme.primary },
            ]}
          />
          <Text style={styles.colorSchemeName}>
            {story.customizations.colorScheme.name}
          </Text>
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  header: {
    marginBottom: spacing.md,
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.surface,
  },
  metadata: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  metadataText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginRight: spacing.xs,
  },
  preview: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.sm,
    marginBottom: spacing.sm,
  },
  colorSchemeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.xs,
  },
  colorSchemeName: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
});

export default StoryCard;
