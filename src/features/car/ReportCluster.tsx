// Car report, design B "instrument cluster" (owner chose it 2026-12-20): the car on a night panel with four warning
// lamps (known problems, recalls, owner complaints, crash test) that light up when there is something to look at, and
// the inspection shown as a fuel gauge. Lamps do a short "bulb check" when the page opens, like a real dashboard at
// ignition (skipped with Reduce Motion). Lamp states come from core/report/lamps.ts.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { tr } from '@/core/i18n/i18n';
import { gaugeSegments, type Lamp, type LampId, type LampState } from '@/core/report/lamps';
import type { BodyKind } from '@/core/vehicle/bodyKind';
import { AppText } from '@/design/components/AppText';
import { CarArt } from '@/design/components/CarArt';
import { NightPanel } from '@/design/components/NightPanel';
import { VinText } from '@/design/components/VinText';
import { minTouch, space, useTheme, withAlpha } from '@/design/tokens';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type IconName = ComponentProps<typeof Ionicons>['name'];

const LAMP: Record<LampId, { icon: IconName; label: string }> = {
  problems: { icon: 'construct-outline', label: 'Problems' },
  recalls: { icon: 'alert-circle-outline', label: 'Recalls' },
  complaints: { icon: 'chatbubbles-outline', label: 'Complaints' },
  crash: { icon: 'star-outline', label: 'Crash test' },
};

/** Spoken summary of a lamp for screen readers ("Recalls: 12. Ask the seller for proof each one was fixed."). */
const A11Y: Record<LampId, Partial<Record<LampState, string>>> = {
  problems: { lit: 'Commonly reported problems for this engine', dim: 'None listed for this engine' },
  recalls: { lit: 'Ask the seller for proof each one was fixed', alert: 'NHTSA says some must be fixed before driving' },
  complaints: { lit: 'Owner complaints filed with NHTSA' },
  crash: { good: 'NHTSA overall crash rating', lit: 'NHTSA overall crash rating', alert: 'NHTSA overall crash rating' },
};

// On the night panel, signal colors need a little more light than on white to read as lit.
const NIGHT_STOP = '#FF6B6B';
const NIGHT_GO = '#4ADE80';
const OFF = 'rgba(244,247,251,0.26)';
const DIM = 'rgba(244,247,251,0.5)';

function lampColor(state: LampState, lane: string): string {
  return { lit: lane, alert: NIGHT_STOP, good: NIGHT_GO, dim: DIM, off: OFF }[state];
}

const glow = (color: string) => (Platform.OS === 'web' ? {} : { textShadowColor: color, textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } });

function ClusterLamp({ lamp, testing, onPress }: { lamp: Lamp; testing: boolean; onPress: () => void }) {
  const t = useTheme();
  // During the bulb check every lamp shows lit, like a dashboard at ignition.
  const state: LampState = testing ? 'lit' : lamp.state;
  const on = state === 'lit' || state === 'alert' || state === 'good';
  const color = lampColor(state, t.lane);
  const meta = LAMP[lamp.id];
  const spoken = [tr(meta.label), lamp.badge, lamp.note ? tr(lamp.note) : null, A11Y[lamp.id][lamp.state] ? tr(A11Y[lamp.id][lamp.state]!) : null]
    .filter(Boolean)
    .join('. ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityHint={tr('Shows the details')}
      onPress={onPress}
      style={({ pressed }) => [styles.lampCell, pressed && { opacity: 0.7 }]}>
      <View
        style={[
          styles.lamp,
          {
            backgroundColor: on ? t.night : t.nightRaised,
            borderColor: on ? withAlpha(color, 0.45) : t.nightRaised,
          },
        ]}>
        <Ionicons name={meta.icon} size={27} color={color} style={on ? glow(color) : undefined} />
        {lamp.badge && !testing ? (
          <View style={[styles.badge, { backgroundColor: on ? color : t.nightRaised, borderColor: t.night }]}>
            <AppText variant="mono" style={[styles.badgeText, { color: on ? t.night : t.onNightMuted }]} raw>
              {lamp.badge}
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText
        variant="overline"
        style={[styles.lampLabel, { color: on ? t.onNight : t.onNightMuted }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        align="center">
        {meta.label}
      </AppText>
      <AppText variant="caption" style={[styles.note, { color: t.onNightMuted }]} numberOfLines={1} align="center">
        {lamp.note && !testing ? lamp.note : ' '}
      </AppText>
    </Pressable>
  );
}

const SEGMENTS = 18;

/** The inspection as a fuel gauge: segments light up as checks are answered. */
function FuelGauge({ checked, total, onPress }: { checked: number; total: number; onPress: () => void }) {
  const t = useTheme();
  const lit = gaugeSegments(checked, total, SEGMENTS);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('Inspection: {checked} of {total} checks done', { checked, total })}
      onPress={onPress}
      style={({ pressed }) => [styles.gauge, { borderTopColor: t.nightRaised }, pressed && { opacity: 0.8 }]}>
      <View style={styles.gaugeHead}>
        <AppText variant="overline" tone="lane">
          Inspection
        </AppText>
        <AppText variant="mono" style={{ color: t.onNightMuted, fontSize: 13 }}>
          {checked
            ? tr('{checked} / {total} checks', { checked, total })
            : tr('Not started · {total} checks', { total })}
        </AppText>
      </View>
      <View style={styles.segments}>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <View
            key={i}
            style={[
              styles.segment,
              i < lit
                ? [{ backgroundColor: t.lane }, Platform.OS === 'ios' && { shadowColor: t.lane, shadowOpacity: 0.6, shadowRadius: 3, shadowOffset: { width: 0, height: 0 } }]
                : { backgroundColor: 'rgba(244,247,251,0.13)' },
            ]}
          />
        ))}
      </View>
    </Pressable>
  );
}

export function ReportCluster({
  title,
  spec,
  vin,
  kind,
  lamps,
  checked,
  total,
  onLamp,
  onInspect,
}: {
  title: string;
  spec: string;
  vin: string | null;
  kind: BodyKind;
  lamps: Lamp[];
  checked: number;
  total: number;
  onLamp: (id: LampId) => void;
  onInspect: () => void;
}) {
  const t = useTheme();
  const reduce = useReduceMotion();
  const [bulbCheck, setBulbCheck] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setBulbCheck(false), 750);
    return () => clearTimeout(timer);
  }, []);
  const testing = bulbCheck && !reduce;

  return (
    <NightPanel style={styles.panel}>
      <View style={styles.top}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="display" tone="onNight" accessibilityRole="header">
            {title}
          </AppText>
          {spec ? (
            <AppText variant="label" tone="onNightMuted">
              {spec}
            </AppText>
          ) : null}
          {vin ? <VinText vin={vin} onNight /> : null}
        </View>
        <CarArt kind={kind} width={104} color={t.onNight} style={{ marginTop: space.xs }} />
      </View>
      <View style={styles.lamps}>
        {lamps.map((l) => (
          <ClusterLamp key={l.id} lamp={l} testing={testing} onPress={() => onLamp(l.id)} />
        ))}
      </View>
      <FuelGauge checked={checked} total={total} onPress={onInspect} />
    </NightPanel>
  );
}

/** A section title with a small lamp square, used down the report. */
export function SectionHead({ icon, color, title, sub, right }: { icon: IconName; color: string; title: string; sub?: string; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.sectionHead}>
      <View style={[styles.sectionLamp, { backgroundColor: t.night, borderColor: t.nightRaised }]}>
        <Ionicons name={icon} size={17} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="heading" accessibilityRole="header">
          {title}
        </AppText>
        {sub ? (
          <AppText variant="caption" tone="muted">
            {sub}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

/** A big round-cornered lamp button with a label under it (the report's tools: price, parts, listing, verdict). */
export function ToolLamp({
  label,
  icon,
  art,
  onPress,
  locked,
  disabled,
  hint,
}: {
  label: string;
  icon?: IconName;
  art?: ReactNode;
  onPress: () => void;
  locked?: boolean;
  disabled?: boolean;
  hint?: string;
}) {
  const t = useTheme();
  const color = disabled ? OFF : t.lane;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[tr(label), locked ? tr('Premium') : null].filter(Boolean).join(', ')}
      accessibilityHint={hint ? tr(hint) : undefined}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.tool, pressed && { opacity: 0.7, transform: [{ scale: 0.97 }] }]}>
      <View style={[styles.toolLamp, { backgroundColor: t.night, borderColor: t.nightRaised }]}>
        {art ?? (icon ? <Ionicons name={icon} size={26} color={color} style={disabled ? undefined : glow(color)} /> : null)}
        {locked ? (
          <View style={[styles.lock, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Ionicons name="lock-closed" size={11} color={t.scheme === 'light' ? '#B45309' : t.lane} />
          </View>
        ) : null}
      </View>
      <AppText variant="label" tone={disabled ? 'faint' : 'ink'} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 0, gap: 0 },
  top: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.xl, paddingTop: space.xl },
  lamps: { flexDirection: 'row', paddingHorizontal: space.sm, paddingTop: space.lg, paddingBottom: space.sm },
  lampCell: { flex: 1, alignItems: 'center', gap: 6, minHeight: minTouch },
  lamp: { width: 56, height: 56, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -8,
    right: -9,
    minWidth: 24,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 11, lineHeight: 14 },
  lampLabel: { letterSpacing: 0.4, alignSelf: 'stretch', paddingHorizontal: 2 },
  note: { fontSize: 11, lineHeight: 14, marginTop: -4 },
  gauge: { marginHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.lg, borderTopWidth: 1, gap: space.sm },
  gaugeHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  segments: { flexDirection: 'row', gap: 3 },
  segment: { flex: 1, height: 10, borderRadius: 2 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  sectionLamp: { width: 32, height: 32, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tool: { flex: 1, alignItems: 'center', gap: 7 },
  toolLamp: { width: 64, height: 64, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  lock: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
