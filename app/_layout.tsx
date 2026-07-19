import { Stack } from 'expo-router';
import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DatabaseProvider } from '../src/db/DatabaseProvider';
import { AuthProvider } from '../src/lib/AuthProvider';
import { FamilyProvider } from '../src/lib/FamilyProvider';
import { colors } from '../src/theme/theme';

function LoadingScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Suspense fallback={<LoadingScreen />}>
        <DatabaseProvider>
          <AuthProvider>
            <FamilyProvider>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="symbol-editor" options={{ presentation: 'modal' }} />
                <Stack.Screen name="category-editor" options={{ presentation: 'modal' }} />
                <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
              </Stack>
            </FamilyProvider>
          </AuthProvider>
        </DatabaseProvider>
      </Suspense>
    </SafeAreaProvider>
  );
}
