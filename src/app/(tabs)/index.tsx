import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getModel } from '@/core/data/knowledge';
import { recallCountOf } from '@/core/europe/europe';
import { formatNumber, money } from '@/core/region';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { checklistProgress } from '@/core/checklist/buildChecklist';
import { answerSummaries } from '@/db/answersRepository';
import { getDb } from '@/db/db';
import { useQuery } from '@tanstack/react-query';
import type { CarStatus, Verdict } from '@/core/types';
import { assessCar, verdictIsNext } from '@/core/verdict/carVerdict';
import { POSSIBLE_SCAM_HEADLINE, VERDICT_HEADLINE } from '@/core/verdict/strings';
import { carTitle, type CarRecord } from '@/db/carsRepository';
import { comparablesByCar } from '@/db/comparablesRepository';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { CarArt } from '@/design/components/CarArt';
import { NightPanel } from '@/design/components/NightPanel';
import { RoadScene } from '@/design/components/RoadScene';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { Screen } from '@/design/components/Screen';
import { Tag } from '@/design/components/Tag';
import { minTouch, radius, space, useTheme, verdictColor } from '@/design/tokens';
import { carKeys, useCars } from '@/hooks/useCars';
import { usePremium } from '@/hooks/usePremium';
import { infoLine, plural, tr, trGen } from '@/core/i18n/i18n';
import { openCarStep } from '@/features/car/openCar';
import { gaugeSegments } from '@/core/report/lamps';
import { router } from '@/navigation';

type Progress = { checked: number; total: number };
/** The verdict to show on a car's card. */
type Shown = { verdict: Verdict; possibleScam: boolean };

const SEGMENTS = 12;

/** The one thing to do next with this car: start, continue, or read the verdict. */
function NextStep({
  car,
  progress,
  verdict,
  verdictLabel,
  resumed,
}: {
  car: CarRecord;
  progress: Progress;
  /** Null until the verdict is the next thing to look at. */
  verdict: Verdict | null;
  verdictLabel: string | null;
  /** This car is the banner's "Continue" button: don't repeat the word here. */
  resumed?: boolean;
}) {
  const t = useTheme();
  const started = progress.checked > 0;
  const go = () =>
    verdict
      ? openCarStep(car.id, 'verdict')
      : started
        ? openCarStep(car.id, 'inspect')
        : router.push({ pathname: '/car/[id]', params: { id: car.id } }); // the report gates the free inspection
  const action = verdict ? 'See the verdict' : started ? 'Continue' : 'Start the inspection';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr(action)}
      onPress={go}
      style={({ pressed }) => [styles.next, { borderTopColor: t.border, opacity: pressed ? 0.7 : 1 }]}>
      {verdict ? (
        <View style={styles.verdictLine}>
          <View style={[styles.verdictDot, { backgroundColor: t[verdictColor[verdict]] }]} />
          <AppText
            variant="label"
            numberOfLines={2}
            style={{ flex: 1, color: verdictColor[verdict] === 'caution' && t.scheme === 'light' ? '#B45309' : t[verdictColor[verdict]] }}>
            {verdictLabel ?? VERDICT_HEADLINE[verdict]}
          </AppText>
        </View>
      ) : started ? (
        <View style={styles.progressWrap}>
          {/* The same fuel-gauge segments as the car report. */}
          <View style={styles.segments}>
            {Array.from({ length: SEGMENTS }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.segment,
                  { backgroundColor: i < gaugeSegments(progress.checked, progress.total, SEGMENTS) ? t.brand : t.sunken },
                ]}
              />
            ))}
          </View>

          <AppText variant="caption" tone="muted">
            {tr('{checked} of {total} checked', progress)}
          </AppText>
        </View>
      ) : (
        <AppText variant="label" tone="muted" style={{ flex: 1 }}>
          Not inspected yet
        </AppText>
      )}
      <View style={styles.nextAction}>
        {resumed ? null : (
          <AppText variant="label" tone="brand">
            {action}
          </AppText>
        )}
        <Ionicons name="chevron-forward" size={16} color={resumed ? t.faint : t.brand} />
      </View>
    </Pressable>
  );
}

function CarCard({
  car,
  progress,
  shown,
  selecting,
  selected,
  onSelect,
  resumed,
}: {
  car: CarRecord;
  progress: Progress;
  shown: Shown | null;
  selecting?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  resumed?: boolean;
}) {
  const t = useTheme();
  const recalls = recallCountOf(car);
  const verdict = shown?.verdict ?? null;
  const verdictLabel = shown ? (shown.possibleScam ? POSSIBLE_SCAM_HEADLINE : VERDICT_HEADLINE[shown.verdict]) : null;
  const facts = [
    car.askingPrice != null ? money(car.askingPrice) : null,
    car.mileage != null ? `${formatNumber(car.mileage)} ${car.mileageUnit}` : null,
    recalls != null ? plural(recalls, '{n} recall', '{n} recalls', '{n} de rechemări') : null,
  ]
    .filter((x) => x !== null)
    .map((x) => x.replace(/ /g, '\u00a0')); // a long line breaks between facts, never "12 / recalls"
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: selected ? t.brand : t.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={carTitle(car) + (verdictLabel ? tr(', verdict {verdict}', { verdict: tr(verdictLabel) }) : '')}
        accessibilityState={selecting ? { checked: !!selected } : undefined}
        onPress={() => (selecting ? onSelect?.() : router.push({ pathname: '/car/[id]', params: { id: car.id } }))}
        style={({ pressed }) => [styles.cardMain, { opacity: pressed ? 0.85 : 1 }]}>
        <View style={[styles.art, { backgroundColor: t.night }]}>
          <CarArt kind={bodyKind(car.body, car.modelId ? getModel(car.modelId)?.body[0] : null)} width={70} color={t.onNight} />
          <View style={[styles.artLane, { backgroundColor: verdict ? t[verdictColor[verdict]] : t.lane }]} />
        </View>
        <View style={styles.text}>
          <AppText variant="heading">{carTitle(car)}</AppText>
          {car.trim || car.engineDesc ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {infoLine(car.trim ? trGen(car.trim) : null, car.engineDesc ? trGen(car.engineDesc) : null)}
            </AppText>
          ) : null}
          {facts.length ? (
            <AppText variant="label" tone="muted">
              {facts.join(' · ')}
            </AppText>
          ) : null}
          {car.status !== 'considering' ? (
            <View style={styles.tags}>
              <Tag label={car.status === 'bought' ? 'Bought' : 'Passed'} color="slate" />
            </View>
          ) : null}
        </View>
        {selecting ? (
          <Ionicons name={selected ? 'checkbox' : 'square-outline'} size={24} color={selected ? t.brand : t.faint} />
        ) : (
          <Ionicons name="chevron-forward" size={18} color={t.faint} />
        )}
      </Pressable>
      {selecting ? null : <NextStep car={car} progress={progress} verdict={verdict} verdictLabel={verdictLabel} resumed={resumed} />}
    </View>
  );
}

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'considering', label: 'Considering' },
  { value: 'bought', label: 'Bought' },
  { value: 'passed', label: 'Passed' },
] as const;

export default function GarageScreen() {
  const t = useTheme();
  const cars = useCars();
  const list = cars.data ?? [];

  const premium = usePremium();
  const summaries = useQuery({ queryKey: [...carKeys.all, 'progress'], queryFn: () => answerSummaries(getDb()) });
  const progressOf = (c: CarRecord): Progress => checklistProgress(c.powertrain, summaries.data?.[c.id]?.answers ?? {});
  const comps = useQuery({ queryKey: [...carKeys.all, 'comparables'], queryFn: () => comparablesByCar(getDb()) });
  // Worked out from the current answers, listing and price, so a card never shows a verdict from before a change.
  const shownVerdicts = useMemo(() => {
    const out: Record<string, Shown> = {};
    for (const c of cars.data ?? []) {
      const answers = summaries.data?.[c.id]?.answers ?? {};
      const { result } = assessCar(c, answers, comps.data?.[c.id] ?? []);
      if (verdictIsNext(c.verdict, result.verdict, checklistProgress(c.powertrain, answers)))
        out[c.id] = { verdict: result.verdict, possibleScam: result.possibleScam };
    }
    return out;
  }, [cars.data, summaries.data, comps.data]);
  // The inspection you were in the middle of most recently (for the "Continue" button). Not for cars already
  // bought or passed on.
  const resume = list
    .filter((c) => c.status === 'considering' && !shownVerdicts[c.id] && progressOf(c).checked > 0)
    .sort((a, b) => (summaries.data?.[b.id]?.lastAt ?? 0) - (summaries.data?.[a.id]?.lastAt ?? 0))[0];
  const [filter, setFilter] = useState<'all' | CarStatus>('all');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  // Still opening the database: nothing yet, instead of flashing "Check your first car" at someone with cars.
  if (cars.isPending || summaries.isPending || comps.isPending) return <Screen>{null}</Screen>;

  if (list.length > 0) {
    // Answering checks or adding the car counts as activity; opening the verdict (which saves it) doesn't.
    const activity = (c: CarRecord) => Math.max(summaries.data?.[c.id]?.lastAt ?? 0, c.createdAt ?? 0);
    const sorted = [...list].sort((a, b) => activity(b) - activity(a));
    // The filters only show with 3 cars or more; removing one must not leave a filter on that nobody can see.
    const filters = list.length > 2;
    const shown = filter === 'all' || !filters ? sorted : sorted.filter((c) => c.status === filter);
    const decided = Object.keys(shownVerdicts).length;
    const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 3 ? s : [...s, id]));
    return (
      <Screen>
        <NightPanel style={styles.banner}>
          <AppText variant="display" tone="onNight" accessibilityRole="header">
            Your garage
          </AppText>
          <AppText variant="label" tone="onNightMuted">
            {[
              plural(list.length, '1 car', '{n} cars', '{n} de mașini'),
              decided ? plural(decided, '1 with a verdict', '{n} with a verdict') : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
          <RoadScene hero={bodyKind(list[0].body)} heroWidth={120} height={92} />
          {!selecting && resume ? (
            <>
              <Button
                label={tr('Continue: {car}', { car: carTitle(resume) })}
                kind="road"
                icon="play"
                onPress={() => openCarStep(resume.id, 'inspect')}
              />
              <Button label="Check another car" kind="roadGhost" icon="add" onPress={() => router.navigate('/check')} />
            </>
          ) : !selecting ? (
            <Button label="Check another car" kind="road" icon="add" onPress={() => router.navigate('/check')} />
          ) : null}
        </NightPanel>
        {filters ? <ChoiceChips choices={FILTERS} value={filter} onChange={setFilter} /> : null}
        {selecting ? (
          <AppText variant="label" tone="muted">
            Pick 2 or 3 cars to compare ({selected.length}/3).
          </AppText>
        ) : null}
        {shown.map((c) => (
          <CarCard
            key={c.id}
            car={c}
            progress={progressOf(c)}
            shown={shownVerdicts[c.id] ?? null}
            selecting={selecting}
            selected={selected.includes(c.id)}
            onSelect={() => toggle(c.id)}
            resumed={!selecting && c.id === resume?.id}
          />
        ))}
        {shown.length === 0 ? (
          <AppText tone="muted" align="center">
            {filter === 'bought'
              ? 'No cars marked as bought yet. Mark one on its verdict.'
              : filter === 'passed'
                ? 'No cars you passed on yet.'
                : 'No cars here.'}
          </AppText>
        ) : null}
        {list.length >= 2 ? (
          selecting ? (
            <View style={{ gap: space.sm }}>
              <Button
                label={tr('Compare {n} cars', { n: selected.length })}
                icon="git-compare-outline"
                disabled={selected.length < 2}
                onPress={() => {
                  router.push({ pathname: '/compare', params: { ids: selected.join(',') } });
                  setSelecting(false);
                  setSelected([]);
                }}
              />
              <Button
                label="Cancel"
                kind="ghost"
                onPress={() => {
                  setSelecting(false);
                  setSelected([]);
                }}
              />
            </View>
          ) : (
            <Button
              label="Compare cars"
              icon={premium ? 'git-compare-outline' : 'lock-closed-outline'}
              accessibilityHint={premium ? undefined : tr('Premium feature')}
              kind="secondary"
              onPress={() =>
                premium ? setSelecting(true) : router.push({ pathname: '/paywall', params: { placement: 'premium_feature' } })
              }
            />
          )
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen>
      <NightPanel style={styles.hero}>
        <AppText variant="hero" tone="onNight" accessibilityRole="header">
          Check your first car
        </AppText>
        <AppText tone="onNightMuted">
          Add the car you’re looking at. We’ll pull its recalls and known problem areas, then guide you through a 15-minute check.
        </AppText>
        <RoadScene hero="hatchback" heroWidth={170} height={128} />
        <Button label="Check a car" kind="road" icon="scan" onPress={() => router.navigate('/check')} />
      </NightPanel>
      <AppText variant="overline" tone="muted">
        How it works
      </AppText>
      {STEPS.map((x, i) => (
        <View key={x.title} style={[styles.step, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View style={[styles.stepNum, { backgroundColor: t.night }]}>
            <AppText variant="heading" tone="lane">
              {String(i + 1)}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="heading">{x.title}</AppText>
            <AppText variant="label" tone="muted">
              {x.text}
            </AppText>
          </View>
        </View>
      ))}
    </Screen>
  );
}

const STEPS = [
  { title: 'Add the car', text: 'Scan the VIN or pick the make and model.' },
  { title: 'Walk around it', text: 'A 15-minute guided check, problem areas first.' },
  { title: 'Get a clear verdict', text: 'Likely repairs, questions for the seller and an offer.' },
] as const;

const styles = StyleSheet.create({
  hero: { gap: space.md, paddingBottom: space.xl },
  banner: { gap: space.xs, paddingBottom: space.lg },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.md, borderWidth: 1 },
  stepNum: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  cardMain: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: minTouch + 4,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderTopWidth: 1,
  },
  nextAction: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  progressWrap: { flex: 1, gap: 4 },
  verdictLine: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  verdictDot: { width: 9, height: 9, borderRadius: 5 },
  segments: { flexDirection: 'row', gap: 2, maxWidth: 180 },
  segment: { flex: 1, height: 6, borderRadius: 1.5 },
  art: {
    width: 88,
    height: 64,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    overflow: 'hidden',
  },
  artLane: { position: 'absolute', left: 10, right: 10, bottom: 7, height: 3, borderRadius: 2 },
  text: { flex: 1, gap: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.xs },
});
