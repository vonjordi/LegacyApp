import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CreateStackParamList } from '../../types/navigation';
import { useStories } from '../../context/StoryContext';
import { Template, StoryStatus } from '../../types';
import { colors, spacing, typography } from '../../theme';
import Button from '../../components/common/Button';
import DictationButton from '../../components/common/DictationButton';
import { getTemplateById } from '../../services/templateService';

type RouteType = RouteProp<CreateStackParamList, 'StoryEditor'>;
type NavigationProp = NativeStackNavigationProp<CreateStackParamList, 'StoryEditor'>;

const StoryEditorScreen = () => {
  const route = useRoute<RouteType>();
  const navigation = useNavigation<NavigationProp>();
  const { storyId, templateId } = route.params;
  const { getStory, updateStory } = useStories();

  const [story, setStory] = useState(getStory(storyId));
  const [template, setTemplate] = useState<Template | null>(null);
  const [content, setContent] = useState(story?.content || '');
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  // Dictation: snapshot of content before the current dictation session started
  const baseContentRef = useRef('');
  const contentRef = useRef(content);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  const handleDictationStart = useCallback(() => {
    // Capture what's in the editor right now as the base
    baseContentRef.current = contentRef.current;
  }, []);

  const handleDictationUpdate = useCallback((fullSessionText: string) => {
    // Replace (not append) the dictated portion each time
    const base = baseContentRef.current;
    const separator = base && !base.endsWith(' ') && !base.endsWith('\n') ? ' ' : '';
    setContent(base + separator + fullSessionText);
  }, []);

  useEffect(() => {
    if (templateId) {
      loadTemplate();
    }
  }, [templateId]);

  // Auto-save every 10 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      if (content !== story?.content) {
        handleSave();
      }
    }, 10000);

    return () => clearInterval(timer);
  }, [content, story?.content]);

  const loadTemplate = async () => {
    const data = await getTemplateById(templateId);
    setTemplate(data || null);
  };

  const handleSave = async () => {
    if (!story) return;

    setSaving(true);
    await updateStory(story.id, {
      content,
      status: StoryStatus.IN_PROGRESS,
    });
    setSaving(false);

    // Refresh story from context
    const updatedStory = getStory(story.id);
    if (updatedStory) {
      setStory(updatedStory);
    }
  };

  const handleComplete = async () => {
    if (!story) return;

    Alert.alert(
      'Mark as Complete?',
      'Are you ready to mark this story as complete?',
      [
        { text: 'Not Yet', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            await updateStory(story.id, {
              content,
              status: StoryStatus.COMPLETED,
            });
            navigation.navigate('DashboardTab' as any, {
              screen: 'DashboardHome',
            });
          },
        },
      ]
    );
  };

  const currentSection = template?.sections[currentSectionIndex];
  const totalSections = template?.sections.length || 0;
  const canGoNext = currentSectionIndex < totalSections - 1;
  const canGoPrevious = currentSectionIndex > 0;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header with progress */}
      {template && (
        <View style={styles.header}>
          <Text style={styles.templateName}>{template.name}</Text>
          <Text style={styles.progress}>
            Section {currentSectionIndex + 1} of {totalSections}
          </Text>
        </View>
      )}

      {/* Progress bar */}
      {template && (
        <View style={styles.progressBarContainer}>
          <View
            style={[
              styles.progressBar,
              {
                width: `${((currentSectionIndex + 1) / totalSections) * 100}%`,
              },
            ]}
          />
        </View>
      )}

      <ScrollView
        style={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {/* Current section and prompts */}
        {currentSection && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{currentSection.title}</Text>
            {currentSection.description && (
              <Text style={styles.sectionDescription}>
                {currentSection.description}
              </Text>
            )}

            {/* Prompts */}
            <View style={styles.prompts}>
              {currentSection.prompts.map((prompt, index) => (
                <View key={prompt.id} style={styles.promptContainer}>
                  <Text style={styles.promptQuestion}>{prompt.question}</Text>
                  <Text style={styles.promptSubtext}>Tap below to write your answer</Text>

                  {/* Suggestions */}
                  {prompt.suggestions.length > 0 && (
                    <View style={styles.suggestions}>
                      <Text style={styles.suggestionsLabel}>Ideas to get started:</Text>
                      {prompt.suggestions.map((suggestion, idx) => (
                        <Text key={idx} style={styles.suggestion}>
                          • {suggestion}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Main text input */}
        <TextInput
          style={styles.textInput}
          multiline
          placeholder={
            currentSection?.prompts[0]?.placeholder || 'Start writing your story here...'
          }
          placeholderTextColor={colors.textSecondary}
          value={content}
          onChangeText={setContent}
          textAlignVertical="top"
        />

        {/* Word count */}
        <Text style={styles.wordCount}>
          {content.trim().split(/\s+/).filter(w => w).length} words
        </Text>
      </ScrollView>

      {/* Dictation toolbar — always visible, outside scroll */}
      <DictationButton
        onDictationStart={handleDictationStart}
        onDictationUpdate={handleDictationUpdate}
      />

      {/* Bottom actions */}
      <View style={styles.actions}>
        <View style={styles.navigationButtons}>
          {canGoPrevious && (
            <Button
              title="Previous"
              onPress={() => setCurrentSectionIndex(prev => prev - 1)}
              variant="outline"
              size="small"
              style={styles.navButton}
            />
          )}
          {canGoNext && (
            <Button
              title="Next Section"
              onPress={() => setCurrentSectionIndex(prev => prev + 1)}
              variant="outline"
              size="small"
              style={styles.navButton}
            />
          )}
        </View>

        <View style={styles.mainActions}>
          <Button
            title={saving ? 'Saving...' : 'Save Draft'}
            onPress={handleSave}
            variant="secondary"
            disabled={saving}
            style={styles.actionButton}
          />
          <Button
            title="Mark Complete"
            onPress={handleComplete}
            variant="primary"
            style={styles.actionButton}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  templateName: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text,
  },
  progress: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: colors.border,
  },
  progressBar: {
    height: 4,
    backgroundColor: colors.primary,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.fontSize.xxl,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  sectionDescription: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.base,
  },
  prompts: {
    marginTop: spacing.md,
  },
  promptContainer: {
    marginBottom: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.primaryLight + '20',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  promptQuestion: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  promptSubtext: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  suggestions: {
    marginTop: spacing.sm,
  },
  suggestionsLabel: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  suggestion: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.sm,
  },
  textInput: {
    minHeight: 300,
    fontSize: typography.fontSize.lg,
    color: colors.text,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.lg,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  wordCount: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'right',
    marginTop: spacing.sm,
  },
  actions: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  navigationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  navButton: {
    flex: 1,
    marginHorizontal: spacing.xs,
  },
  mainActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
});

export default StoryEditorScreen;
