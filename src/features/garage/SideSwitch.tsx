// The two menus on top of the garage and of "Add a car" (owner, 2026-12-22): Buying and Selling. Instead of questions
// at the start: the person picks, and can change any time.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { tr } from '@/core/i18n/i18n';
import { SIDES, type Side } from '@/core/side';
import { AppText } from '@/design/components/AppText';
import { minTouch, radius, space, useTheme, withAlpha } from '@/design/tokens';

const LOOK: Record<Side, { label: string; icon: ComponentProps<typeof Ionicons>['name'] }> = {
  buy: { label: 'Buying', icon: 'search' },
  sell: { label: 'Selling', icon: 'pricetags' },
};

export function SideSwitch({ side, onChange, counts }: { side: Side; onChange: (side: Side) => void; counts?: Record<Side, number> }) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.track, { backgroundColor: t.surface, borderColor: t.border }]}>
      {SIDES.map((x) => {
        const on = x === side;
        const n = counts?.[x] ?? 0;
        return (
          <Pressable
            key={x}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={n ? `${tr(LOOK[x].label)}, ${n}` : tr(LOOK[x].label)}
            onPress={() => {
              if (on) return;
              Haptics.selectionAsync().catch(() => {});
              onChange(x);
            }}
            style={({ pressed }) => [
              styles.half,
              on &&
                (t.scheme === 'light'
                  ? { backgroundColor: t.night }
                  : { backgroundColor: t.nightRaised, borderColor: withAlpha(t.lane, 0.55) }),
              pressed && !on && { opacity: 0.6 },
            ]}>
            <Ionicons name={LOOK[x].icon} size={18} color={on ? t.lane : t.muted} />
            <AppText variant="bodyStrong" tone={on ? 'onNight' : 'muted'} maxFontSizeMultiplier={1.5} style={{ flexShrink: 1 }}>
              {LOOK[x].label}
            </AppText>
            {n ? (
              <AppText variant="label" raw tone={on ? 'onNightMuted' : 'muted'} maxFontSizeMultiplier={1.5}>
                {String(n)}
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: space.xs, gap: space.xs, borderRadius: radius.lg, borderWidth: 1 },
  half: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: minTouch + 4,
    paddingHorizontal: space.sm,
    borderRadius: radius.lg - space.xs,
    borderWidth: 1,
    borderColor: 'transparent',
  },
});
