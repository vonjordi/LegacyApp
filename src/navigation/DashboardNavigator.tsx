import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DashboardStackParamList } from '../types/navigation';
import { colors } from '../theme';

// Screens
import DashboardHomeScreen from '../screens/Dashboard/DashboardHomeScreen';
import StoryDetailScreen from '../screens/Dashboard/StoryDetailScreen';

const Stack = createNativeStackNavigator<DashboardStackParamList>();

const DashboardNavigator = () => {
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
        name="DashboardHome"
        component={DashboardHomeScreen}
        options={{
          title: 'My Stories',
        }}
      />
      <Stack.Screen
        name="StoryDetail"
        component={StoryDetailScreen}
        options={{
          title: 'Story',
        }}
      />
    </Stack.Navigator>
  );
};

export default DashboardNavigator;
