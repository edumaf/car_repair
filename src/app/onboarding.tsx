// The welcome: one screen, no questions (owner, 2026-12-22). Buying or selling is a switch on top of the garage, and the
// camera is asked for where it's first needed (scan, photo).
import { useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { track } from '@/analytics/analytics';
import { APP_NAME } from '@/core/appName';
import { tr } from '@/core/i18n/i18n';
import { saveFlag } from '@/db/db';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { RoadScene } from '@/design/components/RoadScene';
import { space, useTheme } from '@/design/tokens';
import { router } from '@/navigation';

export default function Welcome() {
  const t = useTheme();
  const finished = useRef(false);
  // A small phone, a zoomed display or large text: a smaller headline and road, or the headline runs off the top.
  const { height, fontScale } = useWindowDimensions();
  const room = height / Math.min(fontScale, 1.4);
  const size = room < 480 ? 34 : room < 560 ? 44 : room < 640 ? 52 : 68;
  const big = { fontSize: size, lineHeight: size - 2 };
  const start = async () => {
    if (finished.current) return; // a double tap
    finished.current = true;
    track('onboarding_completed', {});
    try {
      await saveFlag('onboardingDone', true);
    } catch {
      // Not saved: at worst the welcome comes back next time. Never stuck on this screen.
    }
    router.replace('/');
  };

  // Highlight the last word of the headline ("lemon." / "rablă.") in road-paint yellow, in any language.
  const headline = tr('Don’t buy a lemon.');
  const cut = headline.lastIndexOf(' ');
  return (
    <View style={[styles.root, { backgroundColor: t.night }]}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.root}>
        <View style={styles.brandRow}>
          <View style={[styles.brandDot, { backgroundColor: t.lane }]} />
          <AppText variant="overline" tone="onNightMuted" raw>
            {APP_NAME}
          </AppText>
        </View>
        <View style={styles.welcomeText}>
          <AppText variant="hero" tone="onNight" accessibilityRole="header" style={[styles.bigHero, big]}>
            {headline.slice(0, cut + 1)}
            <AppText variant="hero" tone="lane" style={[styles.bigHero, big]}>
              {headline.slice(cut + 1)}
            </AppText>
          </AppText>
          <AppText variant="heading" tone="onNightMuted" maxFontSizeMultiplier={1.4}>
            Buying or selling? Check any used car, step by step.
          </AppText>
        </View>
        {size < 68 ? <RoadScene hero="sedan" heroWidth={170} height={120} /> : <RoadScene hero="sedan" heroWidth={230} height={170} />}
        <View style={styles.bottom}>
          <Button label="Get started" kind="road" icon="arrow-forward" onPress={start} />
          <AppText variant="caption" tone="onNightMuted" align="center" maxFontSizeMultiplier={1.4}>
            A guided self-check, not a professional inspection or vehicle history report. Not affiliated with NHTSA or any manufacturer.
          </AppText>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bottom: { padding: space.xl, gap: space.md },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xl, paddingTop: space.lg },
  brandDot: { width: 10, height: 10, borderRadius: 5 },
  welcomeText: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.md },
  bigHero: { textTransform: 'uppercase' },
});
