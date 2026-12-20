import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Font from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiError } from '@jumpjob/shared';
import { auth, restoreSession } from '@/api/session';
import { loadPrefs } from '@/store/prefs';
import { useTheme } from '@/theme/theme';
import { Launch, useLoaded } from '@/ui/Loader';
import { LOGO_FONT } from '@/ui/LogoMotion';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { scheme, colors } = useTheme();
  const { status } = auth.use();
  const [drawn, setDrawn] = useState(false);
  const [ready, setReady] = useState(false);
  // the logo plays to its end, however quick the phone is
  const opened = useLoaded(drawn && ready, 1700);
  const [queries] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            // asking again does not change a "no"
            retry: (count, e) => count < 1 && !(e instanceof ApiError && e.status >= 400 && e.status < 500),
          },
        },
      }),
  );

  useEffect(() => {
    // the theme and the logo's shapes first, then the animation takes over from the splash screen
    Promise.allSettled([loadPrefs(), Font.loadAsync(LOGO_FONT)]).then(() => {
      setDrawn(true);
      void SplashScreen.hideAsync();
    });
    restoreSession().finally(() => setReady(true));
  }, []);
  useEffect(() => {
    // nothing of one account is shown to the next
    if (status === 'out') queries.clear();
  }, [status, queries]);
  useEffect(() => void SystemUI.setBackgroundColorAsync(colors.background), [colors.background]);

  if (!drawn) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queries}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          {ready && (
            <Stack screenOptions={{ headerShown: false, animation: 'ios_from_right', contentStyle: { backgroundColor: colors.background } }}>
              {/* without redirectTo the router picks the first file by name, which may not be a screen to land on */}
              <Stack.Protected guard={status === 'in'} redirectTo="sign-in">
                <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                <Stack.Screen name="application/[id]" />
                <Stack.Screen name="resume/[id]" />
                <Stack.Screen name="model" />
                <Stack.Screen name="plans" />
              </Stack.Protected>
              <Stack.Protected guard={status !== 'in'} redirectTo="(tabs)">
                <Stack.Screen name="sign-in" options={{ animation: 'fade' }} />
              </Stack.Protected>
            </Stack>
          )}
          {!opened && <Launch />}
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
