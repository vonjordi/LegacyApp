import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { DashboardStackParamList } from '../../types/navigation';
import { useStories } from '../../context/StoryContext';
import { StoryStatus } from '../../types';
import { colors, spacing, typography } from '../../theme';
import StoryCard from '../../components/story/StoryCard';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';

type NavigationProp = NativeStackNavigationProp<DashboardStackParamList, 'DashboardHome'>;

const DashboardHomeScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const { stories, loading, refreshStories } = useStories();
  const [refreshing, setRefreshing] = React.useState(false);

  // Filter stories by status
  const inProgressStories = stories.filter(
    story => story.status === StoryStatus.DRAFT || story.status === StoryStatus.IN_PROGRESS
  );
  const completedStories = stories.filter(
    story => story.status === StoryStatus.COMPLETED
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshStories();
    setRefreshing(false);
  };

  const handleStoryPress = (storyId: string) => {
    navigation.navigate('StoryDetail', { storyId });
  };

  const handleCreateNew = () => {
    navigation.navigate('CreateTab', {
      screen: 'TemplateSelection',
    } as any);
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>My Stories</Text>
          <Text style={styles.subtitle}>
            Preserve your letter legacy, one story at a time
          </Text>
        </View>

        {/* Create New Button */}
        <Button
          title="Create New Story"
          onPress={handleCreateNew}
          variant="primary"
          size="large"
          fullWidth
          style={styles.createButton}
        />

        {/* Work in Progress Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Work in Progress</Text>
          {inProgressStories.length > 0 ? (
            inProgressStories.map(story => (
              <StoryCard
                key={story.id}
                story={story}
                onPress={() => handleStoryPress(story.id)}
              />
            ))
          ) : (
            <EmptyState
              title="No stories in progress"
              subtitle="Start a new story to begin preserving your legacy"
            />
          )}
        </View>

        {/* Completed Stories Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Completed Stories</Text>
          {completedStories.length > 0 ? (
            completedStories.map(story => (
              <StoryCard
                key={story.id}
                story={story}
                onPress={() => handleStoryPress(story.id)}
              />
            ))
          ) : (
            <EmptyState
              title="No completed stories yet"
              subtitle="Finish a story to see it here"
            />
          )}
        </View>

        {/* Stats */}
        {stories.length > 0 && (
          <View style={styles.stats}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stories.length}</Text>
              <Text style={styles.statLabel}>
                {stories.length === 1 ? 'Story' : 'Stories'}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>
                {stories.reduce((sum, story) => sum + story.wordCount, 0)}
              </Text>
              <Text style={styles.statLabel}>Words Written</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{completedStories.length}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: typography.fontSize.display,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.base,
  },
  createButton: {
    marginBottom: spacing.xl,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: 12,
    marginTop: spacing.lg,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: typography.fontSize.xxxl,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
});

export default DashboardHomeScreen;
