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
import { View, Text, Image, StyleSheet } from 'react-native';

const LegacyPlaceholder = () => (
  <View style={styles.placeholder}>
    <Text style={styles.placeholderText}>LetterLegacy Access</Text>
    <Text style={styles.placeholderSubtext}>Coming in Phase 3</Text>
  </View>
);

const tabIcons = {
  home: require('../assets/images/tab_home.png'),
  create: require('../assets/images/tab_plus.png'),
  library: require('../assets/images/tab_library.png'),
  legacy: require('../assets/images/tab_legacy.png'),
  profile: require('../assets/images/tab_profile.png'),
};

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
          paddingBottom: 8,
          paddingTop: 6,
          height: 70,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardNavigator}
        options={{
          title: 'Dashboard',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }) => (
            <Image source={tabIcons.home} style={{ width: 24, height: 24, tintColor: color }} />
          ),
        }}
      />
      <Tab.Screen
        name="CreateTab"
        component={CreateNavigator}
        options={{
          title: 'Create',
          tabBarLabel: 'Create',
          tabBarIcon: ({ color }) => (
            <Image source={tabIcons.create} style={{ width: 24, height: 24, tintColor: color }} />
          ),
        }}
      />
      <Tab.Screen
        name="LibraryTab"
        component={LibraryNavigator}
        options={{
          title: 'Library',
          tabBarLabel: 'Library',
          tabBarIcon: ({ color }) => (
            <Image source={tabIcons.library} style={{ width: 24, height: 24, tintColor: color }} />
          ),
        }}
      />
      <Tab.Screen
        name="LegacyTab"
        component={LegacyPlaceholder}
        options={{
          title: 'LetterLegacy',
          tabBarLabel: 'LetterLegacy',
          tabBarIcon: ({ color }) => (
            <Image source={tabIcons.legacy} style={{ width: 24, height: 24, tintColor: color }} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileNavigator}
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color }) => (
            <Image source={tabIcons.profile} style={{ width: 24, height: 24, tintColor: color }} />
          ),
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
