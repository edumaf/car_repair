// NHTSA's data for a car sold in the US: recalls, what owners complained about, crash rating. Used by the car report
// and when looking up a model.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { getLang, quoted, tr } from '@/core/i18n/i18n';
import { formatNumber } from '@/core/region';
import { complaintGroupLabel, recallComponentLabel, recallGist } from '@/core/vehicle/labels';
import type { ComplaintGroupStat, Recall, VehicleReport } from '@/core/vehicle/types';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { ProblemAreaBar } from '@/design/components/ProblemAreaBar';
import { Divider } from '@/design/components/Row';
import { Tag } from '@/design/components/Tag';
import { space, useTheme } from '@/design/tokens';

function RecallItem({ recall }: { recall: Recall }) {
  const [open, setOpen] = useState(false);
  return (
    // Only the head is the button: VoiceOver reads nothing else inside one. The two warnings are in its label.
    <View style={styles.recall}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={[
          tr('Recall: {component}', { component: tr(recallComponentLabel(recall.component)) }),
          recall.parkIt ? tr('NHTSA: don’t drive until fixed') : null,
          recall.parkOutside ? tr('NHTSA: park outside (fire risk)') : null,
        ]
          .filter(Boolean)
          .join('. ')}
        accessibilityHint={tr(open ? 'Hides details' : 'Shows details')}
        onPress={() => setOpen((x) => !x)}
        style={styles.recallHead}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodyStrong">{recallComponentLabel(recall.component)}</AppText>
          <AppText variant="caption" tone="muted">
            Campaign {recall.campaign}
            {recall.reportDate ? ` · ${recall.reportDate.slice(0, 4)}` : ''}
          </AppText>
        </View>
        <AppText tone="brand" variant="label">
          {open ? 'Less' : 'More'}
        </AppText>
      </Pressable>
      {recall.parkIt ? <Tag label="NHTSA: don’t drive until fixed" color="stop" icon="warning" /> : null}
      {recall.parkOutside ? <Tag label="NHTSA: park outside (fire risk)" color="stop" icon="flame" /> : null}
      <AppText variant="label" numberOfLines={open ? undefined : 2}>
        {open ? recall.summary : recallGist(recall.summary)}
      </AppText>
      {open && recall.consequence ? (
        <AppText variant="caption" tone="muted">
          Risk: {recall.consequence}
        </AppText>
      ) : null}
      {open && recall.remedy ? (
        <AppText variant="caption" tone="muted">
          Fix: {recall.remedy}
        </AppText>
      ) : null}
    </View>
  );
}

const RECALLS_SHOWN = 3;

export function RecallsCard({ report }: { report: VehicleReport }) {
  const [all, setAll] = useState(false);
  const { recalls } = report;
  return (
    <Card>
      {recalls === null ? (
        <AppText tone="muted">Recalls couldn’t be loaded right now. Pull down to try again.</AppText>
      ) : recalls.length === 0 ? (
        <AppText>No recalls found for this model year.</AppText>
      ) : (
        <>
          {(all ? recalls : recalls.slice(0, RECALLS_SHOWN)).map((r, i) => (
            <View key={r.campaign} style={{ gap: space.sm }}>
              {i > 0 ? <Divider /> : null}
              <RecallItem recall={r} />
            </View>
          ))}
          {recalls.length > RECALLS_SHOWN ? (
            <Button
              label={all ? 'Show fewer' : tr('Show all {n} recalls', { n: recalls.length })}
              kind="ghost"
              onPress={() => setAll((x) => !x)}
            />
          ) : null}
          {/* We never translate or shorten the meaning of an official text; say why it's in English. */}
          {getLang() === 'en' ? null : (
            <AppText variant="caption" tone="muted">
              Official NHTSA text, only available in English.
            </AppText>
          )}
        </>
      )}
      {recalls && report.incomplete?.includes('names') ? (
        <AppText variant="caption" tone="muted">
          NHTSA didn’t answer everything this time, so there may be more. Pull down to try again.
        </AppText>
      ) : null}
    </Card>
  );
}

export function ProblemAreasCard({
  report,
  loading,
  onRetry,
}: {
  report: VehicleReport;
  loading?: boolean;
  onRetry?: (() => void) | null;
}) {
  const t = useTheme();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const c = report.complaints;
  const top: ComplaintGroupStat[] = c?.groups.slice(0, 5) ?? [];
  return (
    <Card>
      {c === null && loading ? (
        <View style={styles.loading} accessible accessibilityRole="progressbar" accessibilityLabel={tr('Loading what owners reported…')}>
          <ActivityIndicator color={t.brand} />
          <AppText tone="muted" style={{ flex: 1 }}>
            Loading what owners reported… For a popular car this can take half a minute.
          </AppText>
        </View>
      ) : c === null ? (
        <>
          <AppText tone="muted">Complaints couldn’t be loaded right now.</AppText>
          {onRetry ? <Button label="Try again" kind="secondary" icon="refresh" onPress={onRetry} /> : null}
        </>
      ) : c.total === 0 ? (
        <AppText>NHTSA has no owner complaints on file for this model year.</AppText>
      ) : (
        <>
          <AppText variant="label" tone="muted">
            {formatNumber(c.total)} complaints from owners
            {c.crashes || c.fires ? ` · ${tr('{crashes} mention a crash, {fires} a fire', { crashes: c.crashes, fires: c.fires })}` : ''}
          </AppText>
          {top.map((g) => (
            <Pressable
              key={g.group}
              accessibilityRole="button"
              accessibilityState={{ expanded: openGroup === g.group }}
              accessibilityHint={tr('Shows what owners wrote')}
              onPress={() => setOpenGroup(openGroup === g.group ? null : g.group)}
              style={{ gap: space.sm }}>
              <ProblemAreaBar label={complaintGroupLabel(g.group)} count={g.count} max={top[0].count} />
              {openGroup === g.group
                ? g.samples.map((sample, i) => (
                    <AppText key={i} variant="caption" tone="muted" style={styles.quote}>
                      {quoted(sample)}
                    </AppText>
                  ))
                : null}
            </Pressable>
          ))}
          <AppText variant="caption" tone="muted">
            Complaints are unverified reports from owners; popular models get more complaints.
          </AppText>
        </>
      )}
    </Card>
  );
}

export function SafetyCard({ report }: { report: VehicleReport }) {
  const t = useTheme();
  const s = report.safety;
  return (
    <Card>
      {s?.overall ? (
        <View style={styles.stars} accessible accessibilityLabel={tr('Overall rating {n} out of 5 stars', { n: s.overall })}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Ionicons key={n} name={n <= s.overall! ? 'star' : 'star-outline'} size={22} color={t.ink} />
          ))}
          <AppText variant="label" tone="muted">
            {' '}
            {s.overall}/5 overall
          </AppText>
        </View>
      ) : report.incomplete?.includes('safety') ? (
        <AppText tone="muted">The crash rating couldn’t be loaded right now. Pull down to try again.</AppText>
      ) : (
        <AppText tone="muted">Not rated by NHTSA for this model year.</AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  recall: { gap: space.sm },
  recallHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  loading: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  quote: { fontStyle: 'italic', paddingLeft: space.md },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
