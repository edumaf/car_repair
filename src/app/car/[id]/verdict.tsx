// Verdict & report (CLAUDE.md §6.5, §8): traffic-light verdict + why, estimated repairs, seller questions,
// negotiation script (2 tones). Always shows that this is a self-check, not a professional inspection.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { listingFlagsForCar } from '@/core/listing/fieldFlags';
import { complaintGroupLabel } from '@/core/vehicle/labels';
import { negotiationScript, sellerQuestions, suggestedOffer, type Tone } from '@/core/verdict/negotiation';
import { REPAIR_COST_DISCLAIMER, SELF_CHECK_DISCLAIMER } from '@/core/verdict/strings';
import { computeVerdict, INCOMPLETE_COVERAGE } from '@/core/verdict/verdict';
import { confirmedAnswers } from '@/db/answersRepository';
import { AppText } from '@/design/components/AppText';
import { FormScroll } from '@/design/components/FormScroll';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { CostRangeBar, usd } from '@/design/components/CostRangeBar';
import { Divider } from '@/design/components/Row';
import { ErrorState, LoadingState } from '@/design/components/States';
import { Tag } from '@/design/components/Tag';
import { TextField, parseNumber } from '@/design/components/TextField';
import { VerdictSignal } from '@/design/components/VerdictSignal';
import { NightPanel } from '@/design/components/NightPanel';
import { SectionHead } from '@/design/components/SectionHead';
import { FuelGauge } from '@/features/car/ReportCluster';
import { FLAG_COLOR, flagTagLabel } from '@/features/car/listingFlagStyle';
import { radius, space, useTheme } from '@/design/tokens';
import { useUpdateCar } from '@/hooks/useCars';
import { useInspection } from '@/hooks/useInspection';
import { usePriceCheck } from '@/hooks/usePriceCheck';
import { useRegion } from '@/hooks/useRegion';
import { showRepairCosts } from '@/core/region';
import { tr } from '@/core/i18n/i18n';
import { track } from '@/analytics/analytics';
import { coverageBucket } from '@/core/analyticsEvents';

const TONES = [
  { value: 'friendly', label: 'Friendly' },
  { value: 'firm', label: 'Firm' },
] as const;

function Bullet({ children, icon = 'ellipse', color }: { children: string; icon?: 'ellipse' | 'help-circle-outline'; color?: string }) {
  const t = useTheme();
  return (
    <View style={styles.bullet}>
      <Ionicons name={icon} size={icon === 'ellipse' ? 7 : 18} color={color ?? t.muted} style={{ marginTop: icon === 'ellipse' ? 8 : 2 }} />
      <AppText style={{ flex: 1 }}>{children}</AppText>
    </View>
  );
}

export default function VerdictScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const inspection = useInspection(id);
  const update = useUpdateCar(id);
  const [tone, setTone] = useState<Tone>('friendly');
  const [price, setPrice] = useState('');
  const region = useRegion();
  const priceResult = usePriceCheck(id).result;
  const costs = showRepairCosts(region);

  const car = inspection.car.data;
  const answers = useMemo(() => confirmedAnswers(inspection.answers.data ?? {}), [inspection.answers.data]);
  // Same warning signs as the listing card: phrases in the listing text + price far below similar listings, etc.
  const listingMatches = useMemo(() => (car ? listingFlagsForCar(car, priceResult) : []), [car, priceResult]);
  const result = useMemo(() => {
    if (!car) return null;
    return computeVerdict({
      items: inspection.entries.map((e) => e.item),
      answers,
      openRecallCount: car.report?.recalls?.length ?? 0,
      topComplaintGroups: inspection.topGroups,
      listingFlags: listingMatches.map((m) => m.flag),
      pricePosition: priceResult?.position ?? 'unknown',
    });
  }, [car, inspection.entries, inspection.topGroups, answers, listingMatches, priceResult?.position]);

  // Save the verdict with the car (garage badge) and give a success/warning haptic when it changes (§12).
  const signature = result ? `${result.verdict}|${result.possibleScam}` : null;
  useEffect(() => {
    if (!car || !result || inspection.answers.isPending) return;
    const saved = car.verdictJson ? (JSON.parse(car.verdictJson) as { signature?: string }).signature : null;
    if (saved !== signature) {
      track('verdict_shown', { verdict: result.verdict, coverage: coverageBucket(result.coverage) });
      update.mutate({
        verdict: result.verdict,
        verdictJson: JSON.stringify({
          coverage: result.coverage,
          repairEstimate: result.repairEstimate,
          problems: result.problemItems.length,
          possibleScam: result.possibleScam,
          signature,
        }),
      });
      if (result.verdict !== 'INCOMPLETE') {
        Haptics.notificationAsync(
          result.verdict === 'LOOKS_GOOD_SO_FAR' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
        ).catch(() => {});
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, car?.id, inspection.answers.isPending]);

  if (inspection.car.isPending || inspection.answers.isPending) return <LoadingState label="Working out the verdict…" />;
  if (!car || !result) return <ErrorState title="Car not found" message="It may have been removed." />;

  const questions = sellerQuestions({
    listingFlags: listingMatches.map((m) => m.flag),
    problemItems: result.problemItems,
    recalls: car.report?.recalls ?? [],
  });
  const offer = costs ? suggestedOffer(car.askingPrice, result.repairEstimate, priceResult?.fairRange?.low ?? null) : null;
  const issueNames = result.repairs.map((r) => tr(r.cost.name));
  const script = negotiationScript(tone, {
    issues: issueNames.length ? issueNames : result.problemItems.map((i) => i.title),
    estimate: costs ? result.repairEstimate : null,
    offer,
  });
  const checked = Math.round(result.coverage * inspection.entries.length);
  const showScript = result.problemItems.length > 0 && result.verdict !== 'INCOMPLETE';
  const scriptNeeds = Math.ceil(INCOMPLETE_COVERAGE * inspection.entries.length);

  const copy = async (text: string, what: 'questions' | 'script') => {
    await Clipboard.setStringAsync(text);
    Haptics.selectionAsync().catch(() => {});
    Alert.alert(
      'Copied',
      what === 'script'
        ? 'Script copied. Paste it into a message to the seller.'
        : 'Questions copied. Paste them into a message to the seller.',
    );
  };

  return (
    <FormScroll contentContainerStyle={styles.content}>
      <NightPanel style={styles.signal}>
        <VerdictSignal key={signature ?? ''} verdict={result.verdict} possibleScam={result.possibleScam} reveal night />
        <FuelGauge checked={checked} total={inspection.entries.length} label="Based on" flush />
        {car.listingText ? (
          <AppText variant="caption" tone="onNightMuted">
            Also counts the warning signs in the listing text.
          </AppText>
        ) : null}
      </NightPanel>

      <SectionHead style={styles.head} icon="reader-outline" color={t.lane} title="Why" />
      <Card>
        {result.reasons.map((r, i) => (
          <Bullet key={i}>{r}</Bullet>
        ))}
        {listingMatches.length ? (
          <View style={styles.flags}>
            <Divider />
            <AppText variant="bodyStrong">Warning signs in the listing</AppText>
            {listingMatches.map((m) => (
              <View key={m.flag.id} style={styles.flag}>
                <Tag label={flagTagLabel(m)} color={FLAG_COLOR[m.flag.severity]} icon="alert-circle" />
                {m.matched.length ? <AppText variant="bodyStrong">“{m.matched.join('”, “')}”</AppText> : null}
                <AppText variant="label">{m.flag.explanation}</AppText>
              </View>
            ))}
          </View>
        ) : null}
        {result.knownIssueOverlap.length ? (
          <View style={styles.tags}>
            {result.knownIssueOverlap.map((g) => (
              <Tag
                key={g}
                label={tr('Known issue for this model: {area}', { area: tr(complaintGroupLabel(g)) })}
                color="brand"
                icon="flag"
              />
            ))}
          </View>
        ) : null}
      </Card>

      {result.repairEstimate && costs ? (
        <SectionHead
          style={styles.head}
          icon="construct-outline"
          color={t.lane}
          title="Estimated repairs"
          sub="Typical US range at an independent shop"
        />
      ) : null}
      {result.repairEstimate && costs ? (
        <Card>
          <CostRangeBar range={result.repairEstimate} scaleMax={Math.max(result.repairEstimate.high * 1.2, 1000)} />
          {result.repairs.map((r) => (
            <View key={r.cost.id} style={styles.repairRow}>
              <AppText style={{ flex: 1 }}>{r.cost.name}</AppText>
              <AppText variant="label" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
                {usd(r.cost.low)}–{usd(r.cost.high)}
              </AppText>
            </View>
          ))}
          <AppText variant="caption" tone="muted">
            {REPAIR_COST_DISCLAIMER}
          </AppText>
        </Card>
      ) : null}

      <SectionHead
        style={styles.head}
        icon="chatbubble-ellipses-outline"
        color={t.lane}
        title="Questions to ask the seller"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Copy all questions')}
            onPress={() => copy(questions.join('\n'), 'questions')}
            style={styles.copy}
            hitSlop={8}>
            <Ionicons name="copy-outline" size={20} color={t.brand} />
          </Pressable>
        }
      />
      <Card>
        {questions.map((q, i) => (
          <Bullet key={i} icon="help-circle-outline" color={t.brand}>
            {q}
          </Bullet>
        ))}
      </Card>

      {showScript || (result.verdict === 'INCOMPLETE' && result.problemItems.length > 0) ? (
        <SectionHead style={styles.head} icon="megaphone-outline" color={t.lane} title="Negotiation script" />
      ) : null}
      {showScript ? (
        <Card>
          <ChoiceChips choices={TONES} value={tone} onChange={setTone} />
          {costs && car.askingPrice == null ? (
            <View style={{ gap: space.sm }}>
              <TextField
                label="Asking price (for a suggested offer)"
                prefix="$"
                keyboardType="number-pad"
                value={price}
                onChangeText={setPrice}
                placeholder="15,900"
              />
              <Button
                label="Save price"
                kind="secondary"
                disabled={parseNumber(price) == null}
                onPress={() => update.mutate({ askingPrice: parseNumber(price) })}
              />
            </View>
          ) : offer != null ? (
            <AppText variant="label">
              Suggested offer: <AppText variant="bodyStrong">{usd(offer)}</AppText> (asking {usd(car.askingPrice ?? 0)} minus the middle of
              the repair range)
            </AppText>
          ) : null}
          <View style={[styles.script, { backgroundColor: t.sunken }]}>
            <AppText>“{script}”</AppText>
          </View>
          <Button
            label="Copy the script"
            icon="copy-outline"
            kind="secondary"
            onPress={() => {
              track('script_copied', { tone });
              copy(script, 'script');
            }}
          />
        </Card>
      ) : null}

      {result.verdict === 'INCOMPLETE' && result.problemItems.length > 0 ? (
        // Say when the script comes, so it isn't a mystery (owner looked for it at 14 of 54 checks).
        <Card>
          <AppText tone="muted">
            {tr('It appears once you’ve done {need} of the {total} checks ({left} to go).', {
              need: scriptNeeds,
              total: inspection.entries.length,
              left: Math.max(1, scriptNeeds - checked),
            })}
          </AppText>
        </Card>
      ) : null}

      <View style={[styles.disclaimer, { borderColor: t.border }]}>
        <Ionicons name="shield-checkmark-outline" size={20} color={t.muted} />
        <AppText variant="label" tone="muted" style={{ flex: 1 }}>
          {SELF_CHECK_DISCLAIMER}
        </AppText>
      </View>

      {result.verdict !== 'INCOMPLETE' ? (
        <Button
          label="Share card"
          icon="share-outline"
          kind="secondary"
          onPress={() => router.push({ pathname: '/car/[id]/share', params: { id } })}
        />
      ) : null}
      <Button
        label={result.verdict === 'INCOMPLETE' ? 'Keep checking' : 'Back to the checklist'}
        icon="clipboard-outline"
        kind="secondary"
        onPress={() => router.back()}
      />
      <Divider />
      <AppText variant="label" tone="muted" align="center">
        Decided?
      </AppText>
      <View style={styles.decide}>
        <View style={{ flex: 1 }}>
          <Button
            label={car.status === 'bought' ? 'Bought ✓' : 'I bought it'}
            kind="ghost"
            onPress={() => update.mutate({ status: car.status === 'bought' ? 'considering' : 'bought' })}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label={car.status === 'passed' ? 'Passed ✓' : 'I passed'}
            kind="ghost"
            onPress={() => update.mutate({ status: car.status === 'passed' ? 'considering' : 'passed' })}
          />
        </View>
      </View>
    </FormScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxxl },
  signal: { gap: space.md },
  head: { marginTop: space.md },
  copy: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  bullet: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  flags: { gap: space.sm, marginTop: space.xs },
  flag: { gap: space.xs, alignItems: 'flex-start' },
  repairRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  script: { borderRadius: radius.md, padding: space.lg },
  disclaimer: { flexDirection: 'row', gap: space.sm, borderWidth: 1, borderRadius: radius.md, padding: space.md },
  decide: { flexDirection: 'row', gap: space.sm },
});
