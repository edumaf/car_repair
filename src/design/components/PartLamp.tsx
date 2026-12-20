// A part category shown like a lit dashboard lamp: our own pictogram (assets/source/parts/*.svg → PNG 1x/2x/3x,
// one color, tinted at runtime) glowing road-paint yellow on a small night square. Owner, 2026-12-10: "a small
// picture next to each part that catches the eye, like the symbols on the dashboard".
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Image, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/design/tokens';

/** One pictogram per category id in data/parts.json (a test fails if a category has none). */
export const PART_ART: Record<string, number> = {
  brakes: require('../../../assets/images/parts/brakes.png'),
  suspension: require('../../../assets/images/parts/suspension.png'),
  steering: require('../../../assets/images/parts/steering.png'),
  tires: require('../../../assets/images/parts/tires.png'),
  battery: require('../../../assets/images/parts/battery.png'),
  oil_filters: require('../../../assets/images/parts/oil_filters.png'),
  timing: require('../../../assets/images/parts/timing.png'),
  clutch: require('../../../assets/images/parts/clutch.png'),
  spark_plugs: require('../../../assets/images/parts/spark_plugs.png'),
  glow_plugs: require('../../../assets/images/parts/glow_plugs.png'),
  adblue: require('../../../assets/images/parts/adblue.png'),
  wipers: require('../../../assets/images/parts/wipers.png'),
  bulbs: require('../../../assets/images/parts/bulbs.png'),
};

/** AdBlue filler caps are blue, so its lamp is too; every other part glows road-paint yellow. */
const LAMP_BLUE = '#5AA9FF';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Decorative (the tile or page title names the part), hidden from screen readers. `fallbackIcon` is used only
 *  for a category added to the data without a drawing yet. */
export function PartLamp({
  id,
  size = 48,
  fallbackIcon,
  style,
  bare,
}: {
  id: string;
  size?: number;
  fallbackIcon?: string;
  style?: StyleProp<ViewStyle>;
  /** Only the glowing symbol, `size` wide, for a lamp square drawn by the caller. */
  bare?: boolean;
}) {
  const t = useTheme();
  const color = id === 'adblue' ? LAMP_BLUE : t.lane;
  const art = PART_ART[id];
  const glyph = bare ? size : Math.round(size * 0.66);
  if (bare && art)
    return (
      <Image
        source={art}
        resizeMode="contain"
        accessible={false}
        style={[{ width: glyph, height: glyph, tintColor: color }, Platform.OS === 'ios' && { shadowColor: color, ...styles.glow }]}
      />
    );
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.lamp,
        { width: size, height: size, borderRadius: Math.round(size * 0.27), backgroundColor: t.night, borderColor: t.nightRaised },
        style,
      ]}>
      {art ? (
        <Image
          source={art}
          resizeMode="contain"
          // The glow follows the drawing's shape on iOS; elsewhere a shadow would outline the square, so none.
          style={[{ width: glyph, height: glyph, tintColor: color }, Platform.OS === 'ios' && { shadowColor: color, ...styles.glow }]}
        />
      ) : (
        <Ionicons name={(fallbackIcon ?? 'construct-outline') as IconName} size={Math.round(size * 0.5)} color={color} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  lamp: { alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  glow: { shadowOpacity: 0.55, shadowRadius: 5, shadowOffset: { width: 0, height: 0 } },
});
