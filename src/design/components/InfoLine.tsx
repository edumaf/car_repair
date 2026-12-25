import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { infoLine } from '@/core/i18n/i18n';

import { AppText, type AppTextProps } from './AppText';

/** Room for the dot between two facts. */
const DOT = 13;

/**
 * Facts with a dot between them ("Mk7 · 2.0 TDI · Diesel") that break onto a new line between facts, and never leave a
 * dot hanging at the end or the start of a line: every fact brings its own dot, and the ones at the left edge are cut off.
 */
export function InfoLine({
  parts,
  variant,
  tone,
  style,
}: {
  parts: readonly (string | null | undefined | false)[];
  variant?: AppTextProps['variant'];
  tone?: AppTextProps['tone'];
  style?: StyleProp<ViewStyle>;
}) {
  const facts = parts.filter((x): x is string => !!x);
  if (!facts.length) return null;
  return (
    <View style={[styles.clip, style]} accessible accessibilityLabel={infoLine(...facts)}>
      <View style={styles.line}>
        {facts.map((fact, i) => (
          <View key={i} style={styles.fact}>
            <AppText variant={variant} tone={tone} raw align="center" style={styles.dot}>
              ·
            </AppText>
            <AppText variant={variant} tone={tone} raw style={styles.text}>
              {i === 0 ? infoLine(fact) : fact}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  line: { flexDirection: 'row', flexWrap: 'wrap', marginLeft: -DOT },
  fact: { flexDirection: 'row', maxWidth: '100%' },
  dot: { width: DOT },
  text: { flexShrink: 1 },
});
