// Car report for cars NHTSA doesn't cover: EU recall alerts, the UK's yearly inspection results for the model, and
// crash tests. Data and rules in core/europe/europe.ts. Always about the model, never about this exact car.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { INSPECTION_PART_LABEL, RECALL_PART_LABEL, RECALL_RISK_LABEL } from '@/core/europe/labels';
import { inspectionsFile, type CrashTests, type EuRecall, type InspectionStat } from '@/core/europe/europe';
import { getLang, tr } from '@/core/i18n/i18n';
import { formatNumber, getRegion } from '@/core/region';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { Divider } from '@/design/components/Row';
import { minTouch, radius, space, useTheme } from '@/design/tokens';

function LinkRow({ label, note, url }: { label: string; note?: string; url: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={note ? `${tr(label)}. ${tr(note)}` : tr(label)}
      onPress={() => Linking.openURL(url)}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong" tone="brand">
          {label}
        </AppText>
        {note ? (
          <AppText variant="caption" tone="muted">
            {note}
          </AppText>
        ) : null}
      </View>
      <Ionicons name="open-outline" size={18} color={t.brand} />
    </Pressable>
  );
}

const builtYears = (r: EuRecall) =>
  r.from === null
    ? tr('Cars built until {year}', { year: r.to })
    : r.from === r.to
      ? tr('Cars built in {year}', { year: r.to })
      : tr('Cars built {from}–{to}', { from: r.from, to: r.to });

function EuRecallItem({ recall }: { recall: EuRecall }) {
  const [open, setOpen] = useState(false);
  const romanian = getLang() === 'ro' && !!recall.ro;
  return (
    <View style={styles.item}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${tr(RECALL_PART_LABEL[recall.part])}. ${tr(RECALL_RISK_LABEL[recall.risk])} ${builtYears(recall)}`}
        accessibilityHint={tr(open ? 'Hides details' : 'Shows details')}
        onPress={() => setOpen((x) => !x)}
        style={({ pressed }) => [styles.itemHead, pressed && { opacity: 0.7 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodyStrong">{RECALL_PART_LABEL[recall.part]}</AppText>
          <AppText variant="label">{RECALL_RISK_LABEL[recall.risk]}</AppText>
          <AppText variant="caption" tone="muted" raw>
            {builtYears(recall)}
          </AppText>
        </View>
        <AppText tone="brand" variant="label">
          {open ? 'Less' : 'More'}
        </AppText>
      </Pressable>
      {open ? (
        <>
          <AppText variant="label" tone="muted" raw>
            {romanian ? recall.ro : recall.en}
          </AppText>
          <AppText variant="caption" tone="faint">
            {romanian ? 'Official EU text, translated automatically by the European Commission.' : 'Official EU text.'}
          </AppText>
          {recall.url ? <LinkRow label="Open the official alert" url={recall.url} /> : null}
        </>
      ) : null}
    </View>
  );
}

const SHOWN = 3;

export function EuRecallsCard({ recalls }: { recalls: EuRecall[] }) {
  const [all, setAll] = useState(false);
  return (
    <Card>
      {recalls.length === 0 ? (
        <AppText>No EU recall alerts found for this model and year.</AppText>
      ) : (
        (all ? recalls : recalls.slice(0, SHOWN)).map((r, i) => (
          <View key={r.id} style={{ gap: space.sm }}>
            {i > 0 ? <Divider /> : null}
            <EuRecallItem recall={r} />
          </View>
        ))
      )}
      {recalls.length > SHOWN ? (
        <Button
          label={all ? 'Show fewer' : tr('Show all {n} recalls', { n: recalls.length })}
          kind="ghost"
          onPress={() => setAll((x) => !x)}
        />
      ) : null}
      <AppText variant="caption" tone="muted">
        {recalls.length
          ? 'Not every car of this model is affected. A dealer of the make can check this one by its VIN.'
          : 'Not every recall is in the EU list. A dealer of the make can check this car by its VIN.'}
      </AppText>
    </Card>
  );
}

/** One bar with its share: this model, or the average car of the same age. */
function ShareBar({ label, pct, max, strong }: { label: string; pct: number; max: number; strong?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ gap: space.xs }} accessible accessibilityLabel={`${tr(label)}: ${pct}%`}>
      <View style={styles.barLabels}>
        <AppText variant={strong ? 'bodyStrong' : 'label'} tone={strong ? 'ink' : 'muted'}>
          {label}
        </AppText>
        <AppText variant={strong ? 'bodyStrong' : 'label'} tone={strong ? 'ink' : 'muted'} style={styles.tabular} raw>
          {pct}%
        </AppText>
      </View>
      <View style={[styles.track, { backgroundColor: t.sunken }]}>
        <View style={[styles.fill, { width: `${Math.max(3, (pct / max) * 100)}%`, backgroundColor: strong ? t.brand : t.faint }]} />
      </View>
    </View>
  );
}

const ratio = (pct: number, avg: number) => pct / Math.max(avg, 0.1);
/** 5.6 vs 0.9 → "6.2×", with a comma where the region uses one. */
const times = (pct: number, avg: number) => {
  const n = ratio(pct, avg).toFixed(1);
  return `${getRegion() === 'ro' || getRegion() === 'eu' ? n.replace('.', ',') : n}×`;
};

export function YearlyTestCard({ stat }: { stat: InspectionStat }) {
  const t = useTheme();
  const max = Math.max(stat.fail, stat.avg) * 1.15;
  return (
    <Card>
      <ShareBar label="This model" pct={stat.fail} max={max} strong />
      <ShareBar label="Average car of the same age" pct={stat.avg} max={max} />
      {stat.worse.length ? (
        <>
          <Divider />
          <AppText variant="bodyStrong">Fails more often than other cars here:</AppText>
          {[...stat.worse]
            .sort((a, b) => ratio(b[1], b[2]) - ratio(a[1], a[2]))
            .map(([part, pct, avg]) => (
              <View
                key={part}
                style={styles.worse}
                accessible
                accessibilityLabel={tr('{part}: {n} the average', { part: tr(INSPECTION_PART_LABEL[part]), n: times(pct, avg) })}>
                <Ionicons name="alert-circle-outline" size={17} color={t.scheme === 'light' ? '#B45309' : t.lane} />
                <AppText variant="label" style={{ flex: 1 }}>
                  {INSPECTION_PART_LABEL[part]}
                </AppText>
                <AppText variant="label" tone="muted" style={styles.tabular} raw>
                  {tr('{n} the average', { n: times(pct, avg) })}
                </AppText>
              </View>
            ))}
        </>
      ) : (
        <AppText variant="label" tone="muted">
          No part fails clearly more often than on other cars of the same age.
        </AppText>
      )}
      <AppText variant="caption" tone="muted">
        {tr('From {n} tests of this model in the UK in {year}. It’s about the model, not this car.', {
          n: formatNumber(stat.tests),
          year: inspectionsFile()._meta.year,
        })}
      </AppText>
    </Card>
  );
}

const NCAP_SITE = 'https://www.euroncap.com/';

function Stars({ label, stars }: { label: string; stars: number }) {
  const t = useTheme();
  return (
    <View style={styles.starsRow} accessible accessibilityLabel={`${tr(label)}: ${tr('{n} out of 5 stars', { n: stars })}`}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Ionicons key={n} name={n <= stars ? 'star' : 'star-outline'} size={20} color={t.ink} />
        ))}
      </View>
    </View>
  );
}

export function CrashCard({ crash }: { crash: CrashTests | null }) {
  return (
    <Card>
      {crash?.us ? (
        <>
          {crash.us.stars ? <Stars label="Overall" stars={crash.us.stars} /> : null}
          {crash.us.front ? <Stars label="Front crash" stars={crash.us.front} /> : null}
          {crash.us.side ? <Stars label="Side crash" stars={crash.us.side} /> : null}
          <AppText variant="caption" tone="muted">
            {tr('US government test (NHTSA) of the {year} model. Cars sold in Europe can have other equipment.', { year: crash.us.year })}
          </AppText>
        </>
      ) : null}
      {crash?.us && crash.eu ? <Divider /> : null}
      {crash?.eu ? (
        <LinkRow
          label="See its Euro NCAP test"
          note={tr('Tested in {year}. Opens the official result.', { year: crash.eu.year })}
          url={crash.eu.url}
        />
      ) : null}
      {!crash?.us && !crash?.eu ? (
        <>
          <AppText variant="label" tone="muted">
            Euro NCAP’s website only shows cars tested from 2017 on, and we found no official result for this one.
          </AppText>
          <LinkRow label="Look on the Euro NCAP website" url={NCAP_SITE} />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  item: { gap: space.sm },
  itemHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, minHeight: minTouch },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: minTouch },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  tabular: { fontVariant: ['tabular-nums'] },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  worse: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  starsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
