import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { minTouch, space, useTheme } from '../tokens';
import { AppText } from './AppText';
import { tr } from '@/core/i18n/i18n';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface RowProps {
  icon?: IconName;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  /** What `right` shows, for VoiceOver ("+$1,200"): inside a button only the label is read. */
  value?: string;
  onPress?: () => void;
  disabled?: boolean;
}

/** A list row inside a Card: icon tile, title, subtitle, optional trailing element or chevron. */
export function Row({ icon, title, subtitle, right, value, onPress, disabled }: RowProps) {
  const t = useTheme();
  const content = (
    <View style={[styles.row, disabled && { opacity: 0.55 }]}>
      {icon ? (
        // A small lit lamp, the app's dashboard language (same as the part lamps and the car report).
        <View style={[styles.iconTile, { backgroundColor: t.night, borderColor: t.nightRaised }]}>
          <Ionicons name={icon} size={19} color={t.lane} />
        </View>
      ) : null}
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ?? (onPress && !disabled ? <Ionicons name="chevron-forward" size={18} color={t.faint} /> : null)}
    </View>
  );
  // A switch must stay reachable: a group would hide it from VoiceOver. It carries the row's name itself.
  if (!onPress && right) return content;
  if (!onPress || disabled)
    return (
      <View
        accessible
        accessibilityLabel={[title, subtitle]
          .filter((x): x is string => typeof x === 'string' && !!x)
          .map((x) => tr(x))
          .join('. ')}>
        {content}
      </View>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[tr(title), value].filter(Boolean).join(', ')}
      accessibilityHint={subtitle ? tr(subtitle) : undefined}
      onPress={onPress}
      style={({ pressed }) => pressed && { opacity: 0.7 }}>
      {content}
    </Pressable>
  );
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.border, marginVertical: space.xs }} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: minTouch, paddingVertical: space.xs },
  iconTile: { width: 38, height: 38, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
});
