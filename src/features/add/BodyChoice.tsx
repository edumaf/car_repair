// Which body the car has, shown with our drawings. Asked only when the model came in several (Passat: sedan or
// estate); a model with one body type gets it automatically (owner, phone test 2026-12-07).
import { Pressable, StyleSheet, View } from 'react-native';

import type { BodyType } from '@/core/data/catalog';
import { tr } from '@/core/i18n/i18n';
import { getRegion } from '@/core/region';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { AppText } from '@/design/components/AppText';
import { CarArt } from '@/design/components/CarArt';
import { minTouch, radius, space, useTheme } from '@/design/tokens';

const BODY_LABEL: Record<BodyType, string> = {
  hatchback: 'Hatchback',
  sedan: 'Sedan',
  estate: 'Estate',
  suv: 'SUV',
  mpv: 'MPV',
  van: 'Van',
  pickup: 'Pickup',
  coupe: 'Coupe',
  convertible: 'Convertible',
};

/** Americans say "wagon", the British "saloon". */
const bodyLabel = (b: BodyType) =>
  b === 'estate' && getRegion() === 'us' ? 'Wagon' : b === 'sedan' && getRegion() === 'uk' ? 'Saloon' : BODY_LABEL[b];

export function BodyChoice({
  bodies,
  value,
  onChange,
}: {
  bodies: readonly BodyType[];
  value: BodyType | null;
  onChange: (b: BodyType) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      <AppText variant="label">Body type</AppText>
      <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={tr('Body type')}>
        {bodies.map((b) => {
          const on = value === b;
          return (
            <Pressable
              key={b}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={tr(bodyLabel(b))}
              onPress={() => onChange(b)}
              style={({ pressed }) => [
                styles.option,
                { borderColor: on ? t.brand : t.border, backgroundColor: on ? t.tint.brand : pressed ? t.sunken : t.surface },
              ]}>
              <CarArt kind={bodyKind(b)} width={84} color={on ? t.brand : t.ink} />
              <AppText variant="label" style={{ color: on ? t.text.brand : t.ink }}>
                {bodyLabel(b)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  option: {
    width: '31%',
    minHeight: minTouch + 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
});
