import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastHost } from '@/components/toast';
import { useEngineTick } from '@/hooks/use-engine-tick';

export default function RootLayout() {
  useEngineTick();
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#f2f6fa' },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="notices" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="records" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
      <ToastHost />
    </SafeAreaProvider>
  );
}
