// The engine of a car picked by name: its engines as sold (from the car list) when we have them, else fuel + engine
// size. "Not sure" is always possible. The fuel decides which checks apply (hybrid/EV battery, diesel smoke…).
import { Pressable, StyleSheet, View } from 'react-native';

import type { Fuel } from '@/core/data/catalog';
import { tr, trGen } from '@/core/i18n/i18n';
import { AppText } from '@/design/components/AppText';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { Tag } from '@/design/components/Tag';
import { minTouch, radius, space, useTheme } from '@/design/tokens';

export const FUEL_LABEL: Record<Fuel, string> = { gas: 'Petrol / gas', diesel: 'Diesel', hybrid: 'Hybrid', ev: 'Electric' };
const FUEL_CHOICES = (Object.keys(FUEL_LABEL) as Fuel[]).map((value) => ({ value, label: FUEL_LABEL[value] }));
const SIZES = ['1.0', '1.2', '1.3', '1.4', '1.5', '1.6', '1.8', '1.9', '2.0', '2.2', '2.5', '3.0'];

export interface EngineValue {
  /** Engine picked from the list (name), or null. */
  engine: string | null;
  fuel: Fuel;
  /** Engine size in litres when picked by size, e.g. "1.6". */
  size: string | null;
  /** The user tapped "Not sure" in the engine list: ask fuel (+ size) instead. */
  unsure?: boolean;
}

/** Text for the report header: the engine's name, or "1.6 diesel", or nothing. */
export function engineDescription(v: EngineValue): string | null {
  if (v.engine) return v.engine;
  if (v.size && v.fuel !== 'ev') return `${v.size} ${tr(FUEL_LABEL[v.fuel]).toLowerCase()}`;
  return null;
}

export function EngineChoice({
  engines,
  value,
  onChange,
}: {
  engines: readonly { name: string; fuel: Fuel }[];
  value: EngineValue;
  onChange: (v: EngineValue) => void;
}) {
  const t = useTheme();
  const listed = engines.length > 0;
  const notSure = listed && !!value.unsure;
  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="label">Engine</AppText>
      {listed ? (
        <View style={{ gap: space.sm }} accessibilityRole="radiogroup" accessibilityLabel={tr('Engine')}>
          {engines.map((e) => {
            const on = value.engine === e.name;
            return (
              <Pressable
                key={e.name}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${trGen(e.name)}, ${tr(FUEL_LABEL[e.fuel])}`}
                onPress={() => onChange({ engine: on ? null : e.name, fuel: e.fuel, size: null, unsure: false })}
                style={({ pressed }) => [
                  styles.row,
                  { borderColor: on ? t.brand : t.border, backgroundColor: on ? t.tint.brand : pressed ? t.sunken : t.surface },
                ]}>
                <AppText variant="bodyStrong" style={{ flex: 1, color: on ? t.text.brand : t.ink }}>
                  {trGen(e.name)}
                </AppText>
                <Tag label={FUEL_LABEL[e.fuel]} color={e.fuel === 'ev' ? 'go' : e.fuel === 'hybrid' ? 'brand' : 'slate'} />
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: notSure }}
            onPress={() => onChange({ engine: null, fuel: value.fuel, size: null, unsure: !notSure })}
            style={({ pressed }) => [
              styles.row,
              { borderColor: notSure ? t.brand : t.border, backgroundColor: notSure ? t.tint.brand : pressed ? t.sunken : t.surface },
            ]}>
            <AppText variant="bodyStrong" style={{ flex: 1, color: notSure ? t.text.brand : t.ink }}>
              Not sure
            </AppText>
          </Pressable>
        </View>
      ) : null}
      {!listed || notSure ? (
        <>
          <ChoiceChips
            label="Fuel"
            choices={FUEL_CHOICES}
            value={value.fuel}
            onChange={(fuel) => onChange({ ...value, engine: null, fuel })}
          />
          {value.fuel !== 'ev' ? (
            <ChoiceChips
              label="Engine size (litres, optional)"
              choices={SIZES.map((s) => ({ value: s, label: s }))}
              value={value.size ?? ''}
              onChange={(size) => onChange({ ...value, engine: null, size: value.size === size ? null : size })}
            />
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: minTouch + 6,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
});
