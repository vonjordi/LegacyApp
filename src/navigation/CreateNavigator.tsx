import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CreateStackParamList } from '../types/navigation';
import { colors } from '../theme';

// Screens
import TemplateSelectionScreen from '../screens/Create/TemplateSelectionScreen';
import StoryEditorScreen from '../screens/Create/StoryEditorScreen';

const Stack = createNativeStackNavigator<CreateStackParamList>();

const CreateNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTintColor: colors.primary,
        headerShadowVisible: false,
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Stack.Screen
        name="TemplateSelection"
        component={TemplateSelectionScreen}
        options={{
          title: 'Choose Template',
        }}
      />
      <Stack.Screen
        name="StoryEditor"
        component={StoryEditorScreen}
        options={{
          title: 'Write Your Story',
        }}
      />
    </Stack.Navigator>
  );
};

export default CreateNavigator;
