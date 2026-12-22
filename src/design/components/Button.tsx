import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { minTouch, radius, space, useTheme } from '../tokens';
import { AppText } from './AppText';
import { tr } from '@/core/i18n/i18n';

/** `road` (road-paint yellow) and `roadGhost` (white text) are only for dark night panels. */
type Kind = 'primary' | 'secondary' | 'ghost' | 'road' | 'roadGhost';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: Kind;
  icon?: ComponentProps<typeof Ionicons>['name'];
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  /** Less side padding, for two buttons side by side. */
  compact?: boolean;
}

export function Button({ label, onPress, kind = 'primary', icon, loading, disabled, accessibilityHint, compact }: ButtonProps) {
  const t = useTheme();
  const inactive = disabled || loading;
  const bg = { primary: t.brand, secondary: t.surface, ghost: 'transparent', road: t.lane, roadGhost: 'transparent' }[kind];
  const fg = { primary: t.onBrand, secondary: t.brand, ghost: t.brand, road: t.night, roadGhost: t.onNight }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr(label)}
      accessibilityHint={accessibilityHint ? tr(accessibilityHint) : undefined}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        {
          backgroundColor: bg,
          borderColor: kind === 'secondary' ? t.borderStrong : 'transparent',
          opacity: inactive ? 0.5 : pressed ? 0.85 : 1,
        },
        pressed && { transform: [{ scale: 0.985 }] },
      ]}>
      <View style={styles.row}>
        {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
        <AppText variant="bodyStrong" style={{ color: fg, flexShrink: 1 }}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTouch + 8,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
    justifyContent: 'center',
  },
  compact: { paddingHorizontal: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
});
