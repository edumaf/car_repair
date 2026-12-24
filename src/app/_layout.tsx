import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { isRunningInExpoGo } from 'expo';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { LogBox, ScrollView, StyleSheet } from 'react-native';

import { rawSeed } from '@/core/data/seed';
import { rawParts } from '@/core/data/parts';
import { validateParts } from '@/core/data/partsSchema';
import { validateSeed } from '@/core/data/seedSchema';
import { initDatabase, restoreSettings } from '@/db/db';
import { AppText } from '@/design/components/AppText';
import { space, useTheme } from '@/design/tokens';
import { fontAssets, fonts } from '@/design/typography';
import { tr } from '@/core/i18n/i18n';
import { useLang } from '@/hooks/useLang';
import { tellNotSaved } from '@/hooks/notSaved';

SplashScreen.preventAutoHideAsync();
// Expo Go shows its own splash screen and only warns about ours.
if (!isRunningInExpoGo()) SplashScreen.setOptions({ fade: true, duration: 300 });
// The "Done" bar over number keyboards still needs it; the notice would only cover the screen while testing.
LogBox.ignoreLogs([/^InputAccessoryView is deprecated/]);

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  // Every mutation writes to this phone. One that fails must say so: the form is already closed by then.
  mutationCache: new MutationCache({ onError: (_error, _input, _context, mutation) => tellNotSaved(mutation.meta) }),
});

// CLAUDE.md §3: seed data is validated with zod at startup in dev builds.
const seedProblems = __DEV__ ? [...validateSeed(rawSeed), ...validateParts(rawParts).map((x) => `parts.json: ${x}`)] : [];

export default function RootLayout() {
  // The React Compiler would cache tr('Back'), tr('Inspection')… from the first render forever (it can't see that
  // tr() reads the current language), so screen headers kept the starting language. This component sits above the
  // language-keyed Stack and never remounts, so it opts out. Tested in core/i18n/compilerSafety.test.ts.
  'use no memo';
  const t = useTheme();
  // Changing the language remounts the screens so every string is drawn again in the new language.
  const lang = useLang();
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  useEffect(() => {
    initDatabase()
      .then(restoreSettings)
      .then(() => setDbReady(true))
      .catch((e: unknown) => setDbError(e instanceof Error ? e.message : String(e)));
  }, []);

  const ready = (fontsLoaded || fontError !== null) && (dbReady || dbError !== null);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // The window behind every screen follows light/dark, so no white edge flashes during transitions.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(t.bg).catch(() => {});
  }, [t.bg]);

  if (!ready) return null;

  const problems = [...(dbError ? [`Database: ${dbError}`] : []), ...seedProblems];
  if (problems.length > 0) {
    return (
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.error}>
        <AppText variant="title">Something went wrong</AppText>
        <AppText tone="muted">
          {dbError ? 'We couldn’t open the app’s storage. Please restart the app.' : 'The bundled data files have errors (dev check):'}
        </AppText>
        {problems.map((p) => (
          <AppText key={p} variant="caption" tone="stop">
            {p}
          </AppText>
        ))}
      </ScrollView>
    );
  }

  const navTheme = t.scheme === 'dark' ? DarkTheme : DefaultTheme;
  const pushedHeader = {
    headerShown: true,
    headerBackTitle: tr('Back'),
    headerTintColor: t.text.brand,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: t.bg },
    headerTitleStyle: { fontFamily: fonts.sansBold, color: t.ink },
  } as const;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        value={{
          ...navTheme,
          colors: { ...navTheme.colors, background: t.bg, card: t.surface, primary: t.brand, text: t.ink, border: t.border },
        }}>
        <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
        <Stack key={lang} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          <Stack.Screen name="dev/design" options={{ ...pushedHeader, title: tr('Design preview') }} />
          <Stack.Screen name="add/scan" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="add/vin" options={{ ...pushedHeader, title: tr('Add a car') }} />
          <Stack.Screen name="add/ymm" options={{ ...pushedHeader, title: tr('Add a car') }} />
          <Stack.Screen name="add/confirm" options={{ ...pushedHeader, title: tr('Add a car') }} />
          <Stack.Screen name="add/model" options={{ ...pushedHeader, title: tr('Add a car') }} />
          <Stack.Screen name="diagnose/code/[code]" options={{ ...pushedHeader, title: tr('Error code') }} />
          <Stack.Screen name="diagnose/symptom/[id]" options={{ ...pushedHeader, title: tr('Diagnose') }} />
          <Stack.Screen name="car/[id]/index" options={{ ...pushedHeader, title: '' }} />
          {/* The car report is always underneath the inspection (features/car/openCar), so Back says where it goes. */}
          <Stack.Screen name="car/[id]/inspect" options={{ ...pushedHeader, title: tr('Inspection'), headerBackTitle: tr('Report') }} />
          <Stack.Screen name="car/[id]/verdict" options={{ ...pushedHeader, title: tr('Verdict') }} />
          <Stack.Screen name="car/[id]/price" options={{ ...pushedHeader, title: tr('Price check') }} />
          <Stack.Screen name="car/[id]/money" options={{ ...pushedHeader, title: tr('Money') }} />
          <Stack.Screen name="car/[id]/sell" options={{ ...pushedHeader, title: tr('Selling plan') }} />
          <Stack.Screen name="listing" options={{ ...pushedHeader, title: tr('Check an ad') }} />
          <Stack.Screen name="look" options={{ ...pushedHeader, title: '' }} />
          <Stack.Screen name="compare" options={{ ...pushedHeader, title: tr('Compare') }} />
          <Stack.Screen name="car/[id]/share" options={{ ...pushedHeader, title: tr('Share') }} />
          <Stack.Screen name="learn/[id]" options={{ ...pushedHeader, title: tr('Learn') }} />
          <Stack.Screen name="parts/index" options={{ ...pushedHeader, title: tr('Parts for your car') }} />
          <Stack.Screen name="parts/[category]" options={{ ...pushedHeader, title: tr('Parts') }} />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  error: { flexGrow: 1, justifyContent: 'center', padding: space.xl, gap: space.md },
});
