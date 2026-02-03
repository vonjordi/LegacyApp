import React, { useState, useEffect } from 'react';
import {  View, Text, StyleSheet, FlatList, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CreateStackParamList } from '../../types/navigation';
import { useStories } from '../../context/StoryContext';
import { Template } from '../../types';
import { colors, spacing, typography } from '../../theme';
import TemplateCard from '../../components/template/TemplateCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getTemplates } from '../../services/templateService';

type NavigationProp = NativeStackNavigationProp<CreateStackParamList, 'TemplateSelection'>;

const TemplateSelectionScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const { createStory } = useStories();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const data = await getTemplates();
      setTemplates(data);
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateSelect = async (template: Template) => {
    const newStory = await createStory(template.id, template.name);
    navigation.navigate('StoryEditor', {
      templateId: template.id,
      storyId: newStory.id,
    });
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Choose Your Template</Text>
        <Text style={styles.subtitle}>
          Select a template to guide your storytelling journey
        </Text>

        <View style={styles.templateGrid}>
          {templates.map(template => (
            <TemplateCard
              key={template.id}
              template={template}
              onPress={() => handleTemplateSelect(template)}
            />
          ))}
        </View>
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
  title: {
    fontSize: typography.fontSize.xxxl,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.base,
  },
  templateGrid: {
    marginBottom: spacing.lg,
  },
});

export default TemplateSelectionScreen;
