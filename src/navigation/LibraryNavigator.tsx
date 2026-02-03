import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LibraryStackParamList } from '../types/navigation';
import { colors } from '../theme';

// Screens
import LibraryHomeScreen from '../screens/Library/LibraryHomeScreen';
import ShareStoryScreen from '../screens/Library/ShareStoryScreen';

const Stack = createNativeStackNavigator<LibraryStackParamList>();

const LibraryNavigator = () => {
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
        name="LibraryHome"
        component={LibraryHomeScreen}
        options={{
          title: 'Library',
        }}
      />
      <Stack.Screen
        name="ShareStory"
        component={ShareStoryScreen}
        options={{
          title: 'Share',
        }}
      />
    </Stack.Navigator>
  );
};

export default LibraryNavigator;
