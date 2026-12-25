// Signature component: a vertical traffic light with the active lamp glowing, plus the headline (CLAUDE.md §12).
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useReduceMotion } from '@/hooks/useReduceMotion';

import type { Verdict } from '@/core/types';
import { POSSIBLE_SCAM_HEADLINE, PPI_REMINDER, VERDICT_HEADLINE } from '@/core/verdict/strings';

import { radius, space, useTheme, verdictColor, type SignalColor, type Theme } from '../tokens';
import { AppText } from './AppText';
import { tr } from '@/core/i18n/i18n';

const LAMPS: SignalColor[] = ['stop', 'warn', 'caution', 'go'];

/** On the dark night panel, signal colors need a little more light to read as lit (same idea as the report lamps). */
const NIGHT_SIGNAL: Record<SignalColor, string> = {
  stop: '#FF6B6B',
  warn: '#FB923C',
  caution: '#FBBF24',
  go: '#4ADE80',
  slate: '#A3B1C6',
  brand: '#7FB0FF',
};

/**
 * `theme` forces a palette (the share card is always light), otherwise it follows the phone.
 * `night`: drawn for the dark night panel (verdict screen), with no card of its own.
 * `fixed`: for a picture (the share card): no card around it, and the texts don't follow the phone's text size.
 * `reveal`: the lamps light one after another, top to bottom, then the verdict's lamp stays on and the headline
 * appears (a second at most; skipped with Reduce Motion).
 */
export function VerdictSignal({
  verdict,
  possibleScam = false,
  theme,
  reveal = false,
  night = false,
  fixed = false,
}: {
  verdict: Verdict;
  possibleScam?: boolean;
  theme?: Theme;
  reveal?: boolean;
  night?: boolean;
  fixed?: boolean;
}) {
  const current = useTheme();
  const t = theme ?? current;
  const active = verdictColor[verdict];
  const reduce = useReduceMotion();
  const animate = reveal && !reduce;
  // While revealing: index of the lamp that's lit (0..3); null when done. (Remount with a new key to replay.)
  const [step, setStep] = useState<number | null>(0);
  useEffect(() => {
    if (!animate) return;
    const timers = [1, 2, 3, 4].map((i) => setTimeout(() => setStep(i < 4 ? i : null), i * 140));
    return () => timers.forEach(clearTimeout);
  }, [animate]);
  const maxScale = fixed ? 1 : undefined;
  const revealing = animate && step !== null;
  const lit = (c: SignalColor) => (night ? NIGHT_SIGNAL[c] : t[c]);
  const headline = verdict === 'WALK_AWAY' && possibleScam ? POSSIBLE_SCAM_HEADLINE : VERDICT_HEADLINE[verdict];
  return (
    <View
      style={night || fixed ? styles.bare : [styles.card, { backgroundColor: t.surface, borderColor: t.border }]}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={
        tr('Verdict: {headline}.', { headline: tr(headline) }) + (verdict === 'LOOKS_GOOD_SO_FAR' ? ' ' + tr(PPI_REMINDER) : '')
      }>
      <View style={[styles.housing, { backgroundColor: night ? '#050A12' : t.scheme === 'light' ? '#1D2024' : '#0B0C0E' }]}>
        {LAMPS.map((c, i) => {
          const on = revealing ? i === step : c === active;
          return (
            <View
              key={c}
              style={[
                styles.lamp,
                { backgroundColor: on ? lit(c) : night ? '#1A2333' : t.scheme === 'light' ? '#33373D' : '#22262B' },
                on && { shadowColor: lit(c), shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
              ]}
            />
          );
        })}
      </View>
      <View style={[styles.text, { opacity: revealing ? 0 : 1 }]}>
        <AppText variant="overline" maxFontSizeMultiplier={maxScale} style={{ color: night ? t.lane : t.muted }}>
          Verdict
        </AppText>
        <AppText variant="display" maxFontSizeMultiplier={maxScale} style={{ color: night ? lit(active) : t.text[active] }}>
          {headline}
        </AppText>
        {verdict === 'LOOKS_GOOD_SO_FAR' ? (
          <AppText variant="label" maxFontSizeMultiplier={maxScale} style={{ color: night ? t.onNightMuted : t.muted }}>
            {PPI_REMINDER}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: space.lg, padding: space.lg, borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  bare: { flexDirection: 'row', gap: space.lg, alignItems: 'center' },
  housing: { paddingVertical: space.sm, paddingHorizontal: space.sm, borderRadius: radius.md, gap: space.sm },
  lamp: { width: 22, height: 22, borderRadius: 11 },
  text: { flex: 1, gap: space.xs },
});
