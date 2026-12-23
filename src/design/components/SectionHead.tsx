// A section title with a small lamp square (the app's dashboard language): car report, verdict, Diagnose, model data.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { space, useTheme } from '../tokens';
import { AppText } from './AppText';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function SectionHead({
  icon,
  color,
  title,
  sub,
  right,
  style,
}: {
  icon: IconName;
  color: string;
  title: string;
  sub?: string;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  // The lamp square is night-dark in both themes: colors made for the light page (faint grey, dark amber) would
  // disappear on it, so they're lit for the night instead (a dim lamp stays visible, amber stays amber).
  const lamp = color === t.faint ? 'rgba(244,247,251,0.45)' : color === t.text.caution ? t.lane : color;
  return (
    // With a line of text under the title, the lamp stays next to the title instead of floating in the middle.
    <View style={[styles.sectionHead, sub ? styles.withSub : null, style]}>
      <View style={[styles.sectionLamp, { backgroundColor: t.night, borderColor: t.nightRaised }]}>
        <Ionicons name={icon} size={17} color={lamp} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="heading" accessibilityRole="header">
          {title}
        </AppText>
        {sub ? (
          <AppText variant="caption" tone="muted">
            {sub}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  withSub: { alignItems: 'flex-start' },
  sectionLamp: { width: 32, height: 32, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
