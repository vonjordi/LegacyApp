/**
 * LegacyApp - Social Community App
 * @format
 */

import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { StoryProvider } from './src/context/StoryContext';
import AppNavigator from './src/navigation/AppNavigator';

function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StoryProvider>
          <AppNavigator />
        </StoryProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default App;
