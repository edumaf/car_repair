// Shared pieces for Diagnose: urgency banner and a list of likely causes (most likely first).
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import type { Cause } from '@/core/data/knowledgeSchema';
import { getRepairCost } from '@/core/data/seed';
import { sortCauses } from '@/core/diagnose/codes';
import { showRepairCosts } from '@/core/region';
import { AppText } from '@/design/components/AppText';
import { Card } from '@/design/components/Card';
import { usd } from '@/design/components/CostRangeBar';
import { Divider } from '@/design/components/Row';
import { radius, space, useTheme, type SignalColor } from '@/design/tokens';
import { fonts } from '@/design/typography';
import { useRegion } from '@/hooks/useRegion';
import { tr } from '@/core/i18n/i18n';
import { SectionHead } from '@/design/components/SectionHead';

type Urgency = 'stop_now' | 'not_starting' | 'soon' | 'monitor' | 'ok' | 'caution' | 'stop';

const URGENCY: Record<
  Urgency,
  {
    color: SignalColor;
    icon: 'warning' | 'key-outline' | 'time-outline' | 'eye-outline' | 'checkmark-circle-outline';
    title: string;
    text: string;
  }
> = {
  stop_now: {
    color: 'stop',
    icon: 'warning',
    title: 'Stop when it’s safe',
    text: 'Don’t keep driving. Switch off, and have the car checked or towed.',
  },
  stop: {
    color: 'stop',
    icon: 'warning',
    title: 'Don’t drive',
    text: 'Driving could cause more damage or be unsafe. Have it checked or towed.',
  },
  not_starting: {
    color: 'warn',
    icon: 'key-outline',
    title: 'Try the checks below first',
    text: 'If it still won’t start, call a mechanic or roadside assistance.',
  },
  soon: {
    color: 'warn',
    icon: 'time-outline',
    title: 'Get it checked soon',
    text: 'Usually OK for short, gentle trips. Book a mechanic in the next days.',
  },
  caution: {
    color: 'warn',
    icon: 'time-outline',
    title: 'Drive gently, get it checked soon',
    text: 'Short, gentle trips only, and watch for warning lights.',
  },
  monitor: {
    color: 'slate',
    icon: 'eye-outline',
    title: 'Keep an eye on it',
    text: 'Not urgent. Check it when you can and watch if it gets worse.',
  },
  ok: {
    color: 'go',
    icon: 'checkmark-circle-outline',
    title: 'Usually OK to drive',
    text: 'Get it checked when convenient; it can get worse or raise fuel use.',
  },
};

/** `advice`: what to do, where the usual line of this urgency doesn't fit (data: `advice`). */
export function UrgencyBanner({ urgency, advice }: { urgency: Urgency; advice?: string }) {
  const t = useTheme();
  const u = { ...URGENCY[urgency], ...(advice ? { text: advice } : {}) };
  const fg = t.text[u.color];
  return (
    <View
      style={[styles.banner, { backgroundColor: t.tint[u.color], borderColor: fg }]}
      accessible
      accessibilityRole="alert"
      accessibilityLabel={`${tr(u.title)}. ${tr(u.text)}`}>
      <Ionicons name={u.icon} size={26} color={fg} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="heading" style={{ color: fg }}>
          {u.title}
        </AppText>
        <AppText variant="label">{u.text}</AppText>
      </View>
    </View>
  );
}

/** What means "stop at once" although the car can still be driven now. */
export function StopIf({ signs }: { signs: readonly string[] }) {
  const t = useTheme();
  return (
    <View style={[styles.banner, { backgroundColor: t.tint.stop, borderColor: t.text.stop }]}>
      <Ionicons name="hand-left-outline" size={24} color={t.text.stop} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong" style={{ color: t.text.stop }}>
          Stop at once if
        </AppText>
        {signs.map((x) => (
          <AppText key={x} variant="label">
            {x}
          </AppText>
        ))}
      </View>
    </View>
  );
}

const LIKELY: Record<Cause['likelihood'], { label: string; level: number }> = {
  common: { label: 'Most likely', level: 3 },
  possible: { label: 'Possible', level: 2 },
  rare: { label: 'Less likely', level: 1 },
};

/** How likely a cause is, as a tiny three-segment gauge plus the word (the gauge is never the only signal). */
function LikelyMeter({ likelihood }: { likelihood: Cause['likelihood'] }) {
  const t = useTheme();
  const l = LIKELY[likelihood];
  return (
    <View style={styles.meter}>
      <View style={styles.segments}>
        {[1, 2, 3].map((n) => (
          <View key={n} style={[styles.segment, { backgroundColor: n <= l.level ? t.brand : t.border }]} />
        ))}
      </View>
      <AppText variant="caption" tone={l.level === 3 ? 'brand' : 'muted'}>
        {l.label}
      </AppText>
    </View>
  );
}

export function CauseList({ causes, title = 'Likely causes' }: { causes: readonly Cause[]; title?: string }) {
  const t = useTheme();
  const region = useRegion();
  const costs = showRepairCosts(region);
  return (
    <View style={styles.section}>
      <SectionHead icon="git-branch-outline" color={t.lane} title={title} sub="Most likely first" />
      <Card>
        {sortCauses(causes).map((c, i) => {
          const cost = c.repair_cost_id ? getRepairCost(c.repair_cost_id) : undefined;
          return (
            <View key={i} style={{ gap: space.xs }}>
              {i > 0 ? <Divider /> : null}
              <LikelyMeter likelihood={c.likelihood} />
              <AppText variant="bodyStrong">{c.text}</AppText>
              {c.diy_check ? (
                // Plain ink with a small tool, not link-blue (it isn't tappable).
                <View style={styles.diy}>
                  <Ionicons name="build-outline" size={15} color={t.muted} style={{ marginTop: 2 }} />
                  <AppText variant="label" style={{ flex: 1 }}>
                    <AppText variant="label" style={{ fontFamily: fonts.sansBold }}>
                      Try yourself:
                    </AppText>{' '}
                    {c.diy_check}
                  </AppText>
                </View>
              ) : null}
              {costs && cost ? (
                <AppText variant="caption" tone="muted">
                  If it needs fixing: typically {usd(cost.low)}–{usd(cost.high)} in the US.
                </AppText>
              ) : null}
            </View>
          );
        })}
      </Card>
    </View>
  );
}

export const DIAGNOSE_DISCLAIMER =
  'Likely causes from general automotive knowledge, not a diagnosis of your car. Only check things you’re comfortable with, with the engine off and cool. Brakes, steering, airbags, fuel leaks and hybrid/EV high-voltage parts are always a job for a mechanic.';

const styles = StyleSheet.create({
  diy: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  section: { gap: space.md },
  meter: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  segments: { flexDirection: 'row', gap: 2 },
  segment: { width: 10, height: 6, borderRadius: 2 },
  banner: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.md, borderWidth: 1, alignItems: 'flex-start' },
});
