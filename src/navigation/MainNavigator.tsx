import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../types/navigation';
import { colors } from '../theme';

// Navigators
import DashboardNavigator from './DashboardNavigator';
import CreateNavigator from './CreateNavigator';
import LibraryNavigator from './LibraryNavigator';
import ProfileNavigator from './ProfileNavigator';

// Placeholder for Legacy tab (Phase 3)
import { View, Text, StyleSheet } from 'react-native';

const LegacyPlaceholder = () => (
  <View style={styles.placeholder}>
    <Text style={styles.placeholderText}>Legacy Access</Text>
    <Text style={styles.placeholderSubtext}>Coming in Phase 3</Text>
  </View>
);

const Tab = createBottomTabNavigator<MainTabParamList>();

const MainNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardNavigator}
        options={{
          title: 'Dashboard',
          tabBarLabel: 'Home',
        }}
      />
      <Tab.Screen
        name="CreateTab"
        component={CreateNavigator}
        options={{
          title: 'Create',
          tabBarLabel: 'Create',
        }}
      />
      <Tab.Screen
        name="LibraryTab"
        component={LibraryNavigator}
        options={{
          title: 'Library',
          tabBarLabel: 'Library',
        }}
      />
      <Tab.Screen
        name="LegacyTab"
        component={LegacyPlaceholder}
        options={{
          title: 'Legacy',
          tabBarLabel: 'Legacy',
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileNavigator}
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  placeholder: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  placeholderText: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  placeholderSubtext: {
    fontSize: 16,
    color: colors.textSecondary,
  },
});

export default MainNavigator;
