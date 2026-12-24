// Verdict & report (CLAUDE.md §6.5, §8): traffic-light verdict + why, estimated repairs, seller questions,
// negotiation script (2 tones). Always shows that this is a self-check, not a professional inspection.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { complaintGroupLabel } from '@/core/vehicle/labels';
import { negotiationScript, politeNo, repairsTooMuch, sellerQuestions, suggestedOffer, type Tone } from '@/core/verdict/negotiation';
import { REPAIR_COST_DISCLAIMER, SELF_CHECK_DISCLAIMER } from '@/core/verdict/strings';
import { assessCar } from '@/core/verdict/carVerdict';
import { INCOMPLETE_COVERAGE, NOT_TO_THEIR_FACE, problemNames } from '@/core/verdict/verdict';
import { confirmedAnswers } from '@/db/answersRepository';
import { safeJson } from '@/db/safeJson';
import { showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { FormScroll } from '@/design/components/FormScroll';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { CostRangeBar, usd } from '@/design/components/CostRangeBar';
import { Divider } from '@/design/components/Row';
import { LoadingState } from '@/design/components/States';
import { Tag } from '@/design/components/Tag';
import { parsePrice } from '@/core/parseNumber';
import { TextField } from '@/design/components/TextField';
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
import { formatNumber, money, showRepairCosts } from '@/core/region';
import { plural, quoted, tr } from '@/core/i18n/i18n';
import { progress, sectionsNotChecked } from '@/core/checklist/buildChecklist';
import { track } from '@/analytics/analytics';
import { coverageBucket } from '@/core/analyticsEvents';
import { CarMissing } from '@/features/car/CarMissing';
import { router } from '@/navigation';

const STATUS_CHOICES = [
  { value: 'considering', label: 'Still deciding' },
  { value: 'bought', label: 'Bought it' },
  { value: 'passed', label: 'Passed' },
] as const;

const TONES = [
  { value: 'friendly', label: 'Friendly' },
  { value: 'firm', label: 'Firm' },
] as const;

function Bullet({
  children,
  icon = 'ellipse',
  color,
}: {
  children: string;
  icon?: 'ellipse' | 'ellipse-outline' | 'help-circle-outline';
  color?: string;
}) {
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
  const { comps } = usePriceCheck(id);
  const costs = showRepairCosts(region);

  const car = inspection.car.data;
  const answers = useMemo(() => confirmedAnswers(inspection.answers.data ?? {}), [inspection.answers.data]);
  // The answers, the listing's warning signs and the price against similar listings (the garage does the same).
  const assessment = useMemo(() => (car && comps.data ? assessCar(car, answers, comps.data) : null), [car, answers, comps.data]);
  const result = assessment?.result ?? null;

  // Remember that the user saw this verdict, with a success/warning haptic when it changes (§12).
  const signature = result ? `${result.verdict}|${result.possibleScam}` : null;
  useEffect(() => {
    if (!car || !result || inspection.answers.isPending) return;
    const saved = safeJson<{ signature?: string }>(car.verdictJson, {}).signature ?? null;
    if (saved !== signature) {
      track('verdict_shown', { verdict: result.verdict, coverage: coverageBucket(result.coverage) });
      update.mutate({
        verdict: result.verdict,
        verdictJson: JSON.stringify({ signature }),
      });
      if (result.verdict !== 'INCOMPLETE') {
        Haptics.notificationAsync(
          result.verdict === 'LOOKS_GOOD_SO_FAR' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
        ).catch(() => {});
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, car?.id, inspection.answers.isPending]);

  if (inspection.car.isPending || inspection.answers.isPending || comps.isPending) return <LoadingState label="Working out the verdict…" />;
  if (!car || !assessment || !result) return <CarMissing query={inspection.car} />;

  const { listing: listingMatches, price: priceResult } = assessment;
  const questions = sellerQuestions({
    listingFlags: listingMatches.map((m) => m.flag),
    problemItems: [...result.problemItems, ...result.unsureItems],
    recalls: car.report?.recalls ?? [],
    modelRecalls: car.report?.coverage === 'none' ? result.openRecallCount : 0,
  });
  // Outside the US there are no repair prices, but a price above similar cars is still something to talk about.
  const fair = priceResult.fairRange;
  const estimate = costs ? result.repairEstimate : null;
  const offer = suggestedOffer(car.askingPrice, estimate, fair);
  const tooMuch = repairsTooMuch(car.askingPrice, estimate);
  // Where the number comes from: repairs off the asking price, or what similar cars cost.
  const fromFair = offer != null && fair != null && offer !== suggestedOffer(car.askingPrice, estimate);
  // "Walk away" and an offer for the same car would contradict each other: there it's a polite way to say no.
  const walkAway = result.verdict === 'WALK_AWAY';
  const issues = problemNames(result, walkAway ? NOT_TO_THEIR_FACE : undefined);
  const script = walkAway
    ? politeNo(issues)
    : negotiationScript(tone, { issues, estimate, offer, fair, mechanicFirst: result.verdict === 'GET_PRO_INSPECTION' });
  const checked = Math.round(result.coverage * inspection.entries.length);
  // After the quick check the full verdict still waits, but its problems are already worth talking about.
  const quick = progress(inspection.quick, answers);
  const quickUnsure = inspection.quick.filter((e) => answers[e.item.id] === 'not_sure').length;
  const allTouched = progress(inspection.entries, answers).touched;
  const quickDone = result.verdict === 'INCOMPLETE' && quick.touched === quick.total && quick.checked > 0;
  // A good verdict says which parts of the car it doesn't cover ("Test drive").
  const notChecked = walkAway || result.verdict === 'INCOMPLETE' ? [] : sectionsNotChecked(inspection.sections, answers);
  const tooDear = result.verdict === 'NEGOTIATE' && !result.problemItems.length && offer != null;
  const showScript = walkAway
    ? !result.possibleScam
    : tooDear || (result.problemItems.length > 0 && (result.verdict !== 'INCOMPLETE' || quickDone));
  const scriptNeeds = Math.ceil(INCOMPLETE_COVERAGE * inspection.entries.length);

  const copy = async (text: string, what: 'questions' | 'script') => {
    await Clipboard.setStringAsync(text);
    Haptics.selectionAsync().catch(() => {});
    showAlert('Copied', what === 'script' ? 'Paste it into a message to the seller.' : 'Paste them into a message to the seller.');
  };

  return (
    <FormScroll contentContainerStyle={styles.content}>
      <NightPanel style={styles.signal}>
        <VerdictSignal key={signature ?? ''} verdict={result.verdict} possibleScam={result.possibleScam} reveal night />
        <FuelGauge checked={checked} total={inspection.entries.length} label="Based on" flush />
        {listingMatches.length ? (
          <AppText variant="caption" tone="onNightMuted">
            Also counts the warning signs in the ad.
          </AppText>
        ) : null}
      </NightPanel>

      {quickDone ? (
        <Card>
          <AppText variant="heading">
            {result.problemItems.length
              ? plural(result.problemItems.length, 'Quick check done: 1 problem found', 'Quick check done: {n} problems found')
              : quickUnsure
                ? tr('Quick check done: you weren’t sure about {n} of {total} points', { n: quickUnsure, total: quick.total })
                : 'Quick check done: no problems found'}
          </AppText>
          <AppText variant="label" tone="muted">
            {result.problemItems.length
              ? 'That’s already enough to ask for a lower price. Before you pay, do the full check too: it looks at things the quick one skips.'
              : quickUnsure
                ? 'That’s fine, but it means they aren’t checked. Look at them again with someone who knows cars, or have a mechanic check them before you pay.'
                : 'A good first sign, not a verdict. Before you pay, do the full check too: it looks at things the quick one skips.'}
          </AppText>
        </Card>
      ) : null}

      <SectionHead style={styles.head} icon="reader-outline" color={t.lane} title="Why" />
      <Card>
        {result.reasons.map((r, i) => (
          <Bullet key={i}>{r}</Bullet>
        ))}
        {notChecked.length ? (
          <Bullet icon="ellipse-outline" color={t.faint}>
            {tr('Not checked yet: {parts}.', { parts: notChecked.map((s) => tr(s.title)).join(', ') })}
          </Bullet>
        ) : null}
        {listingMatches.length ? (
          <View style={styles.flags}>
            <Divider />
            <AppText variant="bodyStrong">Warning signs in the ad</AppText>
            {listingMatches.map((m) => (
              <View key={m.flag.id} style={styles.flag}>
                <Tag label={flagTagLabel(m)} color={FLAG_COLOR[m.flag.severity]} icon="alert-circle" />
                {m.matched.length ? <AppText variant="bodyStrong">{m.matched.map(quoted).join(', ')}</AppText> : null}
                <AppText variant="label">{m.flag.explanation}</AppText>
              </View>
            ))}
          </View>
        ) : null}
        {result.knownIssueOverlap.length ? (
          <View style={{ gap: space.xs, marginTop: space.xs }}>
            {result.knownIssueOverlap.map((g) => (
              <View key={g} style={styles.known}>
                <Ionicons name="flag" size={16} color={t.brand} style={{ marginTop: 2 }} />
                <AppText variant="label" tone="brand" style={{ flex: 1 }}>
                  {tr('Known issue for this model: {area}', { area: tr(complaintGroupLabel(g)) })}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      {result.repairEstimate && costs ? (
        <SectionHead style={styles.head} icon="construct-outline" color={t.lane} title="Estimated repairs" />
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
        <SectionHead
          style={styles.head}
          icon="megaphone-outline"
          color={t.lane}
          title={walkAway ? 'How to say no' : 'Negotiation script'}
        />
      ) : null}
      {showScript ? (
        <Card>
          {walkAway ? null : <ChoiceChips choices={TONES} value={tone} onChange={setTone} />}
          {walkAway ? null : costs && car.askingPrice == null ? (
            <View style={{ gap: space.sm }}>
              <TextField
                label="Asking price (for a suggested offer)"
                prefix="$"
                keyboardType="number-pad"
                value={price}
                onChangeText={setPrice}
                placeholder={tr('e.g. {n}', { n: formatNumber(8500, 'us') })}
              />
              <Button
                label="Save price"
                kind="secondary"
                disabled={parsePrice(price) == null}
                onPress={() => update.mutate({ askingPrice: parsePrice(price) })}
              />
            </View>
          ) : offer != null ? (
            <AppText variant="label">
              Suggested offer: <AppText variant="bodyStrong">{money(offer)}</AppText>{' '}
              {fromFair
                ? estimate
                  ? '(what similar cars cost, minus the repairs)'
                  : '(the high end of what similar cars cost)'
                : tr('(asking {price} minus the middle of the repair range)', { price: money(car.askingPrice ?? 0) })}
            </AppText>
          ) : tooMuch ? (
            <AppText variant="label">
              The likely repairs cost half the asking price or more. Have a mechanic price them before you offer anything.
            </AppText>
          ) : null}
          <View style={[styles.script, { backgroundColor: t.sunken }]}>
            <AppText raw>{quoted(script)}</AppText>
          </View>
          <Button
            label={walkAway ? 'Copy the text' : 'Copy the script'}
            icon="copy-outline"
            kind="secondary"
            onPress={() => {
              track('script_copied', { tone: walkAway ? 'polite_no' : tone });
              copy(script, 'script');
            }}
          />
        </Card>
      ) : null}

      {!showScript && result.verdict === 'INCOMPLETE' && result.problemItems.length > 0 ? (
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

      {/* Where this car stands: one control instead of two loose buttons (shown in the garage filters). */}
      <SectionHead style={styles.head} icon="flag-outline" color={t.lane} title="Decided?" />
      <ChoiceChips choices={STATUS_CHOICES} value={car.status} onChange={(status) => update.mutate({ status })} />
      {result.verdict !== 'INCOMPLETE' ? (
        <Button
          label="Share card"
          icon="share-outline"
          kind="secondary"
          onPress={() => router.push({ pathname: '/car/[id]/share', params: { id } })}
        />
      ) : null}
      <Button
        label={quickDone ? 'Do the full check' : result.verdict === 'INCOMPLETE' ? 'Keep checking' : 'Back to the checklist'}
        icon="clipboard-outline"
        kind={result.verdict === 'INCOMPLETE' ? 'primary' : 'ghost'}
        // The checklist itself, also when the verdict was opened from the garage or the car's page.
        // (Still inside the quick check: back to it; done with it: on to the full one.)
        onPress={() =>
          router.dismissTo({
            pathname: '/car/[id]/inspect',
            params: { id, mode: quick.touched > 0 && quick.touched < quick.total && quick.touched === allTouched ? 'quick' : 'full' },
          })
        }
      />
    </FormScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxxl },
  signal: { gap: space.md },
  head: { marginTop: space.md },
  copy: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  bullet: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  known: { flexDirection: 'row', gap: space.sm },
  flags: { gap: space.sm, marginTop: space.xs },
  flag: { gap: space.xs, alignItems: 'flex-start' },
  repairRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  script: { borderRadius: radius.md, padding: space.lg },
  disclaimer: { flexDirection: 'row', gap: space.sm, borderWidth: 1, borderRadius: radius.md, padding: space.md },
});
