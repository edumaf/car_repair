// The welcome: one screen, no questions (owner, 2026-12-22). Buying or selling is a switch on top of the garage, and the
// camera is asked for where it's first needed (scan, photo).
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { track } from '@/analytics/analytics';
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
          <AppText variant="overline" tone="onNightMuted">
            Used Car Check
          </AppText>
        </View>
        <View style={styles.welcomeText}>
          <AppText variant="hero" tone="onNight" accessibilityRole="header" style={styles.bigHero}>
            {headline.slice(0, cut + 1)}
            <AppText variant="hero" tone="lane" style={styles.bigHero}>
              {headline.slice(cut + 1)}
            </AppText>
          </AppText>
          <AppText variant="heading" tone="onNightMuted">
            Buying or selling, check any used car in 15 minutes.
          </AppText>
        </View>
        <RoadScene hero="sedan" heroWidth={230} height={170} />
        <View style={styles.bottom}>
          <Button label="Get started" kind="road" icon="arrow-forward" onPress={start} />
          <AppText variant="caption" tone="onNightMuted" align="center">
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
  bigHero: { fontSize: 68, lineHeight: 66, textTransform: 'uppercase' },
});
