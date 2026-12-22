// The papers and steps of a sale for the user's region (data/selling_guide.json), ticked off as they're done.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { SELLING_GUIDE, sellingSteps, type SellingStep } from '@/core/data/sellingGuide';
import { tr } from '@/core/i18n/i18n';
import type { Region } from '@/core/region';
import { AppText } from '@/design/components/AppText';
import { Card } from '@/design/components/Card';
import { Divider } from '@/design/components/Row';
import { minTouch, space, useTheme } from '@/design/tokens';

const WHEN_LABEL: Record<SellingStep['when'], string> = {
  before: 'Before you put the ad up',
  sale: 'On the day of the sale',
  after: 'After the sale',
};

function Step({ step, done, onToggle }: { step: SellingStep; done: boolean; onToggle: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={tr(step.title)}
      accessibilityHint={tr(step.detail)}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onToggle();
      }}
      style={({ pressed }) => [styles.step, pressed && { opacity: 0.7 }]}>
      <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={done ? t.go : t.faint} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong" tone={done ? 'muted' : 'ink'}>
          {step.title}
        </AppText>
        {done ? null : (
          <AppText variant="label" tone="muted">
            {step.detail}
          </AppText>
        )}
      </View>
    </Pressable>
  );
}

export function SellSteps({
  region,
  ready,
  only,
  onToggle,
}: {
  region: Region;
  ready: readonly string[];
  /** Once the car is sold: only what's left to do after the sale. */
  only?: SellingStep['when'];
  onToggle: (id: string) => void;
}) {
  const t = useTheme();
  const steps = sellingSteps(region);
  const link = SELLING_GUIDE.links[region];
  return (
    <View style={{ gap: space.md }}>
      {(['before', 'sale', 'after'] as const)
        .filter((w) => !only || w === only)
        .map((w) => (
          <Card key={w}>
            <AppText variant="overline" tone="muted" accessibilityRole="header">
              {WHEN_LABEL[w]}
            </AppText>
            {steps
              .filter((s) => s.when === w)
              .map((s, i) => (
                <View key={s.id}>
                  {i > 0 ? <Divider /> : null}
                  <Step step={s} done={ready.includes(s.id)} onToggle={() => onToggle(s.id)} />
                </View>
              ))}
          </Card>
        ))}
      {link ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={tr(link.label)}
          onPress={() => Linking.openURL(link.url)}
          style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}>
          <Ionicons name="open-outline" size={18} color={t.brand} />
          <AppText variant="label" tone="brand" style={{ flex: 1 }}>
            {link.label}
          </AppText>
        </Pressable>
      ) : null}
      <AppText variant="caption" tone="muted">
        General guidance, not legal advice. Rules change: check with your local office.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: space.md, minHeight: minTouch, paddingVertical: space.xs, alignItems: 'flex-start' },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: minTouch },
});
