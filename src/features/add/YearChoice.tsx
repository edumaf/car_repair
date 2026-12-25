// Pick the year by tapping (newest first, like the model-page flow). With the model's years known, only those are
// shown; otherwise 1990 to now, and "Older…" opens a field to type an earlier year.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { tr } from '@/core/i18n/i18n';
import { AppText } from '@/design/components/AppText';
import { TextField } from '@/design/components/TextField';
import { minTouch, radius, space, useTheme } from '@/design/tokens';

const FIRST_LISTED = 1990;

export function YearChoice({
  value,
  onChange,
  range,
}: {
  value: string;
  onChange: (year: string) => void;
  /** The model's first and last year (last = null: still sold). */
  range?: [number, number | null];
}) {
  const t = useTheme();
  const thisYear = new Date().getFullYear();
  const last = Math.min(range?.[1] ?? thisYear, thisYear + 1);
  const first = range ? range[0] : FIRST_LISTED;
  const years = Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => last - i);
  const [typing, setTyping] = useState(() => value !== '' && Number(value) < first);
  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="label">Year</AppText>
      <View style={styles.grid}>
        {years.map((y) => {
          const on = value === String(y);
          return (
            <Pressable
              key={y}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={String(y)}
              onPress={() => {
                setTyping(false);
                onChange(on ? '' : String(y));
              }}
              style={({ pressed }) => [
                styles.cell,
                { borderColor: on ? t.fill.brand : t.border, backgroundColor: on ? t.fill.brand : pressed ? t.sunken : t.surface },
              ]}>
              <AppText variant="bodyStrong" style={{ color: on ? t.onBrand : t.ink, fontVariant: ['tabular-nums'] }}>
                {y}
              </AppText>
            </Pressable>
          );
        })}
        {range ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setTyping(true)}
            style={({ pressed }) => [styles.cell, { borderColor: t.border, backgroundColor: pressed ? t.sunken : t.surface }]}>
            <AppText variant="label" tone="brand">
              {tr('Older…')}
            </AppText>
          </Pressable>
        )}
      </View>
      {typing ? (
        <TextField
          label="Older year"
          keyboardType="number-pad"
          value={value}
          onChangeText={onChange}
          placeholder={tr('e.g. 1987')}
          autoFocus
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cell: { width: '22.6%', minHeight: minTouch, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1 },
});
