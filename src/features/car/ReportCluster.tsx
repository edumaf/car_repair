// Car report, design B "instrument cluster" (owner chose it 2026-12-20): the car on a night panel with four warning
// lamps (known problems, recalls, owner complaints, crash test) that light up when there is something to look at, and
// the inspection shown as a fuel gauge. Lamps do a short "bulb check" when the page opens, like a real dashboard at
// ignition (skipped with Reduce Motion). Lamp states come from core/report/lamps.ts.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { tr } from '@/core/i18n/i18n';
import { gaugeSegments, NEEDS_VIN, NO_US_DATA, type Lamp, type LampId, type LampState } from '@/core/report/lamps';
import type { BodyKind } from '@/core/vehicle/bodyKind';
import { AppText } from '@/design/components/AppText';
import { InfoLine } from '@/design/components/InfoLine';
import { CarArt } from '@/design/components/CarArt';
import { NightPanel } from '@/design/components/NightPanel';
import { VinText } from '@/design/components/VinText';
import { minTouch, space, useTheme, withAlpha } from '@/design/tokens';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { photoFileUri } from '@/media/photos';

type IconName = ComponentProps<typeof Ionicons>['name'];

const LAMP: Record<LampId, { icon: IconName; label: string }> = {
  problems: { icon: 'construct-outline', label: 'Problems' },
  recalls: { icon: 'alert-circle-outline', label: 'Recalls' },
  complaints: { icon: 'chatbubbles-outline', label: 'Complaints' },
  // Outside the US: how the model does at the yearly inspection (Romanian: "La ITP").
  inspection: { icon: 'clipboard-outline', label: 'Yearly test' },
  crash: { icon: 'star-outline', label: 'Crash test' },
};

/** Spoken summary of a lamp for screen readers ("Recalls: 12. Ask the seller for proof each one was fixed."). */
const A11Y: Record<LampId, Partial<Record<LampState, string>>> = {
  problems: { lit: 'Commonly reported problems for this engine', dim: 'None listed for this engine' },
  recalls: { lit: 'Ask the seller for proof each one was fixed', alert: 'NHTSA says some must be fixed before driving' },
  complaints: { lit: 'Owner complaints filed with NHTSA' },
  inspection: {
    lit: 'How often this model fails the yearly inspection the first time',
    info: 'How often this model fails the yearly inspection the first time',
  },
  crash: {
    good: 'NHTSA overall crash rating',
    lit: 'NHTSA overall crash rating',
    alert: 'NHTSA overall crash rating',
    info: 'There is an official test you can open',
  },
};

// On the night panel, signal colors need a little more light than on white to read as lit.
const NIGHT_STOP = '#FF6B6B';
const NIGHT_GO = '#4ADE80';
const NIGHT_INFO = '#7CC4FF';
const OFF = 'rgba(244,247,251,0.26)';
const DIM = 'rgba(244,247,251,0.5)';

function lampColor(state: LampState, lane: string): string {
  return { lit: lane, alert: NIGHT_STOP, good: NIGHT_GO, info: NIGHT_INFO, dim: DIM, off: OFF }[state];
}

const glow = (color: string) =>
  Platform.OS === 'web' ? {} : { textShadowColor: color, textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } };

function ClusterLamp({ lamp, testing, onPress, hideNote }: { lamp: Lamp; testing: boolean; onPress: () => void; hideNote?: boolean }) {
  const t = useTheme();
  // During the bulb check every lamp shows lit, like a dashboard at ignition.
  const state: LampState = testing ? 'lit' : lamp.state;
  const on = state === 'lit' || state === 'alert' || state === 'good' || state === 'info';
  const color = lampColor(state, t.lane);
  const meta = LAMP[lamp.id];
  const spoken = [
    tr(meta.label),
    lamp.badge,
    lamp.note ? tr(lamp.note) : null,
    A11Y[lamp.id][lamp.state] ? tr(A11Y[lamp.id][lamp.state]!) : null,
  ]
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
        variant="label"
        style={[styles.lampLabel, { color: on ? t.onNight : t.onNightMuted }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        maxFontSizeMultiplier={1.15}
        align="center">
        {meta.label}
      </AppText>
      {hideNote ? null : (
        <AppText
          variant="caption"
          style={[styles.note, { color: t.onNightMuted }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          maxFontSizeMultiplier={1.15}
          align="center">
          {lamp.note && !testing ? lamp.note : ' '}
        </AppText>
      )}
    </Pressable>
  );
}

const SEGMENTS = 18;

/** The inspection as a fuel gauge: segments light up as checks are answered. On the night panel only. */
export function FuelGauge({
  checked,
  total,
  onPress,
  label = 'Inspection',
  flush = false,
}: {
  checked: number;
  total: number;
  onPress?: () => void;
  label?: string;
  /** No side margin (inside a padded panel). */
  flush?: boolean;
}) {
  const t = useTheme();
  const lit = gaugeSegments(checked, total, SEGMENTS);
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={tr('Inspection: {checked} of {total} checks done', { checked, total })}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.gauge, flush && styles.gaugeFlush, { borderTopColor: t.nightRaised }, pressed && { opacity: 0.8 }]}>
      <View style={styles.gaugeHead}>
        <AppText variant="overline" tone="lane">
          {label}
        </AppText>
        <AppText variant="mono" align="right" style={{ flexShrink: 1, color: t.onNightMuted, fontSize: 13 }}>
          {checked || label !== 'Inspection'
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
                ? [
                    { backgroundColor: t.lane },
                    Platform.OS === 'ios' && {
                      shadowColor: t.lane,
                      shadowOpacity: 0.6,
                      shadowRadius: 3,
                      shadowOffset: { width: 0, height: 0 },
                    },
                  ]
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
  photo,
  onPhoto,
  lamps,
  checked,
  total,
  onLamp,
  onInspect,
}: {
  title: string;
  spec: readonly (string | null)[];
  vin: string | null;
  kind: BodyKind;
  /** The user's own photo of the car, instead of the drawing. */
  photo?: string | null;
  /** Adds or changes the photo; left out when the car is only being looked at. */
  onPhoto?: () => void;
  lamps: Lamp[];
  /** The inspection's progress; left out when the car is only being looked at. */
  checked?: number;
  total?: number;
  onLamp: (id: LampId) => void;
  onInspect?: () => void;
}) {
  const t = useTheme();
  const reduce = useReduceMotion();
  const [bulbCheck, setBulbCheck] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setBulbCheck(false), 750);
    return () => clearTimeout(timer);
  }, []);
  const testing = bulbCheck && !reduce;
  const { width } = useWindowDimensions();
  const small = width < 400;
  // Three lamps dark for the same reason ("Needs the VIN"): say it once under the row instead.
  const shared = [NEEDS_VIN, NO_US_DATA].find((n) => lamps.filter((l) => l.note === n).length > 1);

  return (
    <NightPanel style={styles.panel}>
      <View style={styles.top}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant={small ? 'title' : 'display'} tone="onNight" accessibilityRole="header">
            {title}
          </AppText>
          <InfoLine parts={spec} variant="label" tone="onNightMuted" />
        </View>
        {onPhoto ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr(photo ? 'Change the photo' : 'Add a photo of the car')}
            onPress={onPhoto}
            hitSlop={8}
            style={({ pressed }) => [styles.photoBox, { width: small ? 88 : 108 }, pressed && { opacity: 0.7 }]}>
            {photo ? (
              <Image source={{ uri: photoFileUri(photo) }} style={styles.photo} contentFit="cover" />
            ) : (
              <CarArt kind={kind} width={small ? 84 : 104} color={t.onNight} />
            )}
            <View style={[styles.photoBadge, { backgroundColor: t.nightRaised, borderColor: t.night }]}>
              <Ionicons name="camera" size={13} color={t.onNight} />
            </View>
          </Pressable>
        ) : (
          <CarArt kind={kind} width={small ? 84 : 104} color={t.onNight} style={{ marginTop: space.xs }} />
        )}
      </View>
      {/* Full width, so the 17 characters stay on one line on small phones. */}
      {vin ? (
        <View style={styles.vin}>
          <VinText vin={vin} onNight />
        </View>
      ) : null}
      <View style={styles.lamps}>
        {lamps.map((l) => (
          <ClusterLamp key={l.id} lamp={l} testing={testing} hideNote={!!shared && l.note === shared} onPress={() => onLamp(l.id)} />
        ))}
      </View>
      {shared ? (
        <AppText variant="caption" tone="onNightMuted" align="center" style={styles.usOnly}>
          {shared === NEEDS_VIN
            ? 'Recalls, complaints and crash test: add the car by VIN'
            : 'Recalls, complaints and crash test: no US data for this car'}
        </AppText>
      ) : null}
      {checked !== undefined && total !== undefined ? (
        <FuelGauge checked={checked} total={total} onPress={onInspect} />
      ) : (
        <View style={{ height: space.md }} />
      )}
    </NightPanel>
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
            <Ionicons name="lock-closed" size={11} color={t.scheme === 'light' ? t.text.caution : t.lane} />
          </View>
        ) : null}
      </View>
      <AppText
        variant="label"
        tone={disabled ? 'faint' : 'ink'}
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 0, gap: 0 },
  photoBox: { alignSelf: 'flex-start', marginTop: space.xs, minHeight: minTouch, justifyContent: 'center' },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 12 },
  photoBadge: {
    position: 'absolute',
    right: -6,
    bottom: -8,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  lampLabel: { alignSelf: 'stretch', paddingHorizontal: 2, fontSize: 13 },
  vin: { paddingHorizontal: space.xl, paddingTop: space.sm },
  usOnly: { paddingHorizontal: space.xl, marginTop: -space.xs, paddingBottom: space.sm },
  note: { fontSize: 11, lineHeight: 14, marginTop: -4 },
  gauge: { marginHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.lg, borderTopWidth: 1, gap: space.sm },
  gaugeFlush: { marginHorizontal: 0, paddingBottom: 0 },
  gaugeHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md },
  segments: { flexDirection: 'row', gap: 3 },
  segment: { flex: 1, height: 10, borderRadius: 2 },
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
