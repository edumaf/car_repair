// A date: shows the day, and a small month calendar under it when tapped. No future days (these are things that
// happened: bought on, sold on).
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { dateOf, formatDay, monthGrid, MONTH_LABELS, today as todayOf, WEEKDAY_LABELS } from '@/core/deal/day';
import { tr } from '@/core/i18n/i18n';
import { useRegion } from '@/hooks/useRegion';

import { minTouch, radius, space, useTheme } from '../tokens';
import { AppText } from './AppText';

export function DayField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: string | null;
  /** First and last day that make sense (a car isn't sold before it was bought). The last one is never after today. */
  min?: string | null;
  max?: string | null;
  onChange: (day: string) => void;
}) {
  const t = useTheme();
  const region = useRegion();
  const [open, setOpen] = useState(false);
  const shown = value ? formatDay(value, region) : tr('Pick the day');
  return (
    <View style={{ gap: space.xs }}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${tr(label)}: ${shown}`}
        onPress={() => setOpen((x) => !x)}
        style={({ pressed }) => [
          styles.box,
          { backgroundColor: t.surface, borderColor: open ? t.brand : t.border },
          pressed && { opacity: 0.7 },
        ]}>
        <AppText raw style={{ flex: 1 }} tone={value ? 'ink' : 'faint'}>
          {shown}
        </AppText>
        <Ionicons name="calendar-outline" size={20} color={t.brand} />
      </Pressable>
      {open ? (
        <Calendar
          value={value}
          min={min ?? null}
          max={max ?? null}
          sundayFirst={region === 'us'}
          onPick={(day) => {
            onChange(day);
            setOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

function Calendar({
  value,
  min,
  max,
  sundayFirst,
  onPick,
}: {
  value: string | null;
  min: string | null;
  max: string | null;
  sundayFirst: boolean;
  onPick: (day: string) => void;
}) {
  const t = useTheme();
  const today = todayOf();
  const last = max && max < today ? max : today;
  const start = dateOf(value ?? today);
  const [month, setMonth] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const move = (by: number) => {
    const d = new Date(month.y, month.m + by, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  };
  const weekdays = sundayFirst ? [WEEKDAY_LABELS[6], ...WEEKDAY_LABELS.slice(0, 6)] : WEEKDAY_LABELS;
  const name = `${tr(MONTH_LABELS[month.m])} ${month.y}`;
  const thisMonth = `${month.y}-${String(month.m + 1).padStart(2, '0')}`;
  const arrow = (icon: 'chevron-back' | 'chevron-forward', label: string, by: number, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr(label)}
      disabled={disabled}
      onPress={() => move(by)}
      style={[styles.arrow, disabled && { opacity: 0.3 }]}>
      <Ionicons name={icon} size={20} color={t.brand} />
    </Pressable>
  );
  return (
    <View style={[styles.calendar, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={styles.head}>
        {arrow('chevron-back', 'Month before', -1, !!min && thisMonth <= min.slice(0, 7))}
        <AppText variant="bodyStrong" raw>
          {name.charAt(0).toUpperCase() + name.slice(1)}
        </AppText>
        {arrow('chevron-forward', 'Month after', 1, thisMonth >= last.slice(0, 7))}
      </View>
      <View style={styles.week}>
        {weekdays.map((d) => (
          <AppText key={d} variant="caption" tone="muted" align="center" style={styles.weekday} maxFontSizeMultiplier={1.2}>
            {d}
          </AppText>
        ))}
      </View>
      {monthGrid(month.y, month.m, sundayFirst).map((week, i) => (
        <View key={i} style={styles.week}>
          {week.map((day, k) => {
            if (!day) return <View key={k} style={styles.day} />;
            const on = day === value;
            const off = day > last || (!!min && day < min);
            return (
              <Pressable
                key={k}
                accessibilityRole="button"
                accessibilityLabel={formatDay(day)}
                accessibilityState={{ selected: on, disabled: off }}
                disabled={off}
                onPress={() => onPick(day)}
                style={({ pressed }) => [
                  styles.day,
                  on && { backgroundColor: t.fill.brand },
                  !on && day === today && { borderWidth: 1, borderColor: t.brand },
                  pressed && { opacity: 0.6 },
                ]}>
                <AppText
                  variant="label"
                  raw
                  maxFontSizeMultiplier={1.2}
                  style={{ color: on ? t.onBrand : off ? t.faint : t.ink, fontVariant: ['tabular-nums'] }}>
                  {Number(day.slice(8))}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: minTouch + 4,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
  calendar: { borderWidth: 1, borderRadius: radius.md, padding: space.sm, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { minWidth: minTouch, minHeight: minTouch, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1 },
  day: { flex: 1, minHeight: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
