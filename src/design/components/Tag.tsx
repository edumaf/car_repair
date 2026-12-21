import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Severity } from '@/core/types';

import { radius, severityColor, space, useTheme, type SignalColor } from '../tokens';
import { fonts } from '../typography';
import { AppText } from './AppText';
import { tr } from '@/core/i18n/i18n';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** A small pill: colored dot/icon + words (color is never the only signal). */
export function Tag({ label, color, icon }: { label: string; color: SignalColor; icon?: IconName }) {
  const t = useTheme();
  const fg = color === 'caution' && t.scheme === 'light' ? '#B45309' : t[color];
  return (
    <View style={[styles.tag, { backgroundColor: t.tint[color] }]} accessible accessibilityLabel={tr(label)}>
      {icon ? <Ionicons name={icon} size={13} color={fg} /> : <View style={[styles.dot, { backgroundColor: t[color] }]} />}
      {/* Sentence case, not shouted in capitals: quieter next to the content it labels. */}
      <AppText variant="caption" style={[styles.label, { color: fg }]}>
        {label}
      </AppText>
    </View>
  );
}

const SEVERITY_LABEL: Record<Severity, string> = { info: 'Info', minor: 'Minor', major: 'Major', critical: 'Critical' };
const SEVERITY_ICON: Record<Severity, IconName> = {
  info: 'information-circle',
  minor: 'remove-circle',
  major: 'alert-circle',
  critical: 'warning',
};

export function SeverityTag({ severity }: { severity: Severity }) {
  return <Tag label={SEVERITY_LABEL[severity]} color={severityColor[severity]} icon={SEVERITY_ICON[severity]} />;
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    alignSelf: 'flex-start',
    // Long labels wrap inside the pill instead of running out of their card.
    maxWidth: '100%',
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontFamily: fonts.sansBold, fontSize: 12, lineHeight: 16, flexShrink: 1 },
});
