import '../global.css';
import React, { useCallback, useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useColorScheme } from 'nativewind';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle } from 'lucide-react-native';
import { initializeDatabase } from '@/database/migrations/init';
import { settingsRepository } from '@/database/repositories/settings.repository';
import { useAppStore } from '@/stores/appStore';
import { useNotificationReconciler } from '@/hooks/useNotificationReconciler';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { Button } from '@/components/ui/Button';
import { THEME_COLORS } from '@/constants/theme';
import type { ThemePreference } from '@/types/domain';

const queryClient = new QueryClient();

export default function RootLayout() {
  const { setColorScheme, colorScheme } = useColorScheme();
  const dbError = useAppStore((s) => s.dbError);
  const setColorSchemeRef = useRef(setColorScheme);
  useEffect(() => {
    setColorSchemeRef.current = setColorScheme;
  }, [setColorScheme]);
  useNotificationReconciler();

  const bootstrap = useCallback(async (isMounted: () => boolean) => {
    const { setUserId, setDbReady, setDbError, setThemePreference } = useAppStore.getState();
    setDbError(null);
    try {
      const userId = await initializeDatabase();
      if (!isMounted()) return;
      setUserId(userId);
      const savedSettings = await settingsRepository.get();
      if (savedSettings && isMounted()) {
        const pref = savedSettings.themePreference as ThemePreference;
        setThemePreference(pref);
        setColorSchemeRef.current(pref);
      } else {
        setColorSchemeRef.current('dark');
      }
      setDbReady(true);
    } catch (err) {
      if (!isMounted()) return;
      setDbError(err instanceof Error ? err.message : 'Database initialization failed');
    }
  }, []);

  // Runs once: re-running would re-apply the stored theme and revert user changes.
  useEffect(() => {
    let mounted = true;
    bootstrap(() => mounted);
    return () => {
      mounted = false;
    };
  }, [bootstrap]);

  const palette = colorScheme === 'light' ? THEME_COLORS.light : THEME_COLORS.dark;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: palette.background }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <StatusBar style={colorScheme === 'light' ? 'dark' : 'light'} />
            {dbError ? (
              <SafeAreaView
                className="flex-1 items-center justify-center px-6"
                style={{ backgroundColor: palette.background }}
              >
                <View
                  className="w-full max-w-sm items-center rounded-2xl p-6"
                  style={{
                    backgroundColor: palette.surface,
                    borderWidth: 1,
                    borderColor: palette.border,
                  }}
                >
                  <View
                    className="mb-3 h-12 w-12 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: palette.dangerTint }}
                  >
                    <AlertTriangle size={22} color={palette.danger} />
                  </View>
                  <Text
                    className="text-center text-lg font-bold"
                    style={{ color: palette.text }}
                  >
                    Local storage failed to initialize
                  </Text>
                  <Text
                    className="mt-1.5 text-center text-sm leading-5"
                    style={{ color: palette.textSecondary }}
                  >
                    {dbError}
                  </Text>
                  <Button
                    label="Retry"
                    variant="primary"
                    className="mt-5 w-full"
                    onPress={() => bootstrap(() => true)}
                  />
                </View>
              </SafeAreaView>
            ) : (
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: {
                    backgroundColor: palette.background,
                  },
                }}
              >
                <Stack.Screen name="(tabs)" />
                <Stack.Screen
                  name="events/create"
                  options={{ presentation: 'modal', title: 'New Event' }}
                />
                <Stack.Screen name="events/[id]" options={{ title: 'Event Details' }} />
                <Stack.Screen name="categories/index" options={{ title: 'Categories' }} />
                <Stack.Screen name="medications/index" options={{ title: 'Medications' }} />
                <Stack.Screen name="meetings/index" options={{ title: 'Meetings' }} />
                <Stack.Screen name="birthdays/index" options={{ title: 'Birthdays' }} />
              </Stack>
            )}
          </ToastProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
