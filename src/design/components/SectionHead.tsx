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
  return (
    <View style={[styles.sectionHead, style]}>
      <View style={[styles.sectionLamp, { backgroundColor: t.night, borderColor: t.nightRaised }]}>
        <Ionicons name={icon} size={17} color={color} />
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
  sectionLamp: { width: 32, height: 32, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
