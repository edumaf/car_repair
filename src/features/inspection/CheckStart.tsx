// The way into the inspection: the quick check (10 points) next to the full one, or one "Continue" button once the
// quick check is behind.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { plural, tr } from '@/core/i18n/i18n';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { minTouch, radius, space, useTheme } from '@/design/tokens';

import type { CheckMode, CheckProgress } from './useStartInspection';

function Tile({
  icon,
  title,
  text,
  primary,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  text: string;
  primary: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const fg = primary ? t.onBrand : t.text.brand;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr(title)}
      accessibilityHint={text}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: primary ? t.fill.brand : t.surface, borderColor: primary ? t.fill.brand : t.borderStrong },
        pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
      ]}>
      <Ionicons name={icon} size={20} color={fg} />
      <View style={{ flexShrink: 1 }}>
        <AppText variant="bodyStrong" style={{ color: fg }} maxFontSizeMultiplier={1.4}>
          {title}
        </AppText>
        <AppText variant="caption" raw style={{ color: primary ? t.onBrand : t.muted }} maxFontSizeMultiplier={1.4}>
          {text}
        </AppText>
      </View>
    </Pressable>
  );
}

const countText = (p: { checked: number; total: number }) =>
  p.checked ? tr('{checked} of {total} checked', p) : plural(p.total, '{n} check', '{n} checks', '{n} de verificări');

export function CheckStart({
  progress,
  first,
  onStart,
}: {
  progress: CheckProgress;
  /** The one that stands out: quick for people who see many cars, full for someone buying one. */
  first: CheckMode;
  onStart: (mode: CheckMode, checked: number) => void;
}) {
  const { full, quick } = progress;
  if (!progress.offerQuick)
    return (
      <Button
        label={
          full.checked === full.total
            ? 'Open the inspection'
            : full.checked
              ? tr('Continue the inspection · {checked}/{total}', full)
              : 'Start the inspection'
        }
        icon="clipboard-outline"
        onPress={() => onStart('full', full.checked)}
      />
    );
  return (
    <View style={styles.row}>
      <Tile
        icon="flash-outline"
        title="Quick check"
        text={countText(quick)}
        primary={first === 'quick'}
        onPress={() => onStart('quick', quick.checked)}
      />
      <Tile
        icon="clipboard-outline"
        title="Full check"
        // What is answered so far counts for both; only the quick one says it, so it isn't there twice.
        text={countText({ checked: 0, total: full.total })}
        primary={first === 'full'}
        onPress={() => onStart('full', full.checked)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  tile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: minTouch + 14,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.sm,
    paddingVertical: space.sm,
  },
});
