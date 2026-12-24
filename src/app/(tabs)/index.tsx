import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getModel } from '@/core/data/knowledge';
import { recallCountOf } from '@/core/europe/europe';
import { formatNumber, money, showRepairCosts, signedMoney } from '@/core/region';
import { dealOf, stageOf, stockOf, type Deal, type Stage } from '@/core/deal/deal';
import { inQuickCheck, quickEntries } from '@/core/checklist/quickCheck';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { checklistProgress } from '@/core/checklist/buildChecklist';
import { answerSummaries } from '@/db/answersRepository';
import { getDb, saveSide } from '@/db/db';
import { useQuery } from '@tanstack/react-query';
import type { Verdict } from '@/core/types';
import { assessCar, checklistForCar, knowledgeOfCar, verdictIsNext } from '@/core/verdict/carVerdict';
import { POSSIBLE_SCAM_HEADLINE, VERDICT_HEADLINE } from '@/core/verdict/strings';
import { carTitle, type CarRecord } from '@/db/carsRepository';
import { comparablesByCar } from '@/db/comparablesRepository';
import { AppText } from '@/design/components/AppText';
import { InfoLine } from '@/design/components/InfoLine';
import { Button } from '@/design/components/Button';
import { CarArt } from '@/design/components/CarArt';
import { NightPanel } from '@/design/components/NightPanel';
import { RoadScene } from '@/design/components/RoadScene';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { Screen } from '@/design/components/Screen';
import { SearchBox } from '@/design/components/SearchBox';
import { ErrorState } from '@/design/components/States';
import { Tag } from '@/design/components/Tag';
import { minTouch, radius, space, useTheme, verdictColor } from '@/design/tokens';
import { carKeys, useCars } from '@/hooks/useCars';
import { usePremium } from '@/hooks/usePremium';
import { infoLine, plural, tk, tr, trGen } from '@/core/i18n/i18n';
import { sideOf, type Side } from '@/core/side';
import { track } from '@/analytics/analytics';
import { openCarStep } from '@/features/car/openCar';
import { SideSwitch } from '@/features/garage/SideSwitch';
import { boughtAgoText, soldInText } from '@/features/deal/MoneyPanel';
import { StockPanel } from '@/features/deal/StockPanel';
import { openLookUp } from '@/features/model/openLookUp';
import { useAllCosts } from '@/hooks/useCosts';
import { useFlags } from '@/hooks/useFlags';
import { useRegion } from '@/hooks/useRegion';
import { photoFileUri } from '@/media/photos';
import { gaugeSegments } from '@/core/report/lamps';
import { router } from '@/navigation';
import { setFlags } from '@/state/appFlags';

type Progress = { checked: number; total: number };
/** The verdict to show on a car's card. */
type Shown = { verdict: Verdict; possibleScam: boolean };

const SEGMENTS = 12;

/** The bottom line of a card: where this car stands, and the one thing to do next with it. */
type Next =
  | { kind: 'new' | 'checking' }
  | { kind: 'verdict'; verdict: Verdict; label: string }
  /** The user's own car: its selling plan. */
  | { kind: 'sell'; sold: boolean }
  /** A car they bought: what it cost and what it brings. */
  | { kind: 'money'; value: string | null; text: string; tone: 'go' | 'stop' | 'ink' };

const NEXT_ACTION_LABEL: Record<Next['kind'], string> = {
  new: 'Start the inspection',
  checking: 'Continue',
  verdict: 'See the verdict',
  sell: 'Selling plan',
  money: 'Money',
};

/** The line about the money in a car they own or sold. */
function moneyNext(d: Deal): Next {
  const shown = d.profit ?? d.expected;
  if (shown !== null)
    return {
      kind: 'money',
      value: signedMoney(shown),
      text: tr(d.profit === null ? 'expected' : shown < 0 ? 'loss' : 'profit'),
      tone: shown < 0 ? 'stop' : 'go',
    };
  if (d.stage === 'sold') return { kind: 'money', value: null, text: 'Sold', tone: 'ink' };
  return d.invested !== null
    ? { kind: 'money', value: money(d.invested), text: 'in it so far', tone: 'ink' }
    : { kind: 'money', value: null, text: 'Write what you paid', tone: 'ink' };
}

function NextStep({
  car,
  progress,
  next,
  onContinue,
  resumed,
}: {
  car: CarRecord;
  progress: Progress;
  next: Next;
  onContinue: () => void;
  /** This car is the banner's "Continue" button: don't repeat the word here. */
  resumed?: boolean;
}) {
  const t = useTheme();
  const go = () => {
    if (next.kind === 'verdict' || next.kind === 'sell' || next.kind === 'money') openCarStep(car.id, next.kind);
    else if (next.kind === 'checking') onContinue();
    else router.push({ pathname: '/car/[id]', params: { id: car.id } }); // the report gates the free inspection
  };
  const action = next.kind === 'sell' && next.sold ? 'After the sale' : NEXT_ACTION_LABEL[next.kind];
  // Read on its own by VoiceOver: "See the verdict" three times in a row didn't say of which car, nor what it is.
  const state =
    next.kind === 'verdict'
      ? tr(next.label)
      : next.kind === 'money'
        ? [next.value, tr(next.text)].filter(Boolean).join(' ')
        : next.kind === 'checking'
          ? tr('{checked} of {total} checked', progress)
          : null;
  const gauge = next.kind === 'checking' || (next.kind === 'sell' && !next.sold && progress.checked > 0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[carTitle(car), state, tr(action)].filter(Boolean).join(', ')}
      onPress={go}
      style={({ pressed }) => [styles.next, { borderTopColor: t.border, opacity: pressed ? 0.7 : 1 }]}>
      {next.kind === 'verdict' ? (
        <View style={styles.verdictLine}>
          <View style={[styles.verdictDot, { backgroundColor: t[verdictColor[next.verdict]] }]} />
          <AppText
            variant="label"
            numberOfLines={2}
            style={{
              flex: 1,
              color: t.text[verdictColor[next.verdict]],
            }}>
            {next.label}
          </AppText>
        </View>
      ) : next.kind === 'money' ? (
        <View style={styles.moneyLine}>
          {next.value ? (
            <AppText variant="heading" raw tone={next.tone}>
              {next.value}
            </AppText>
          ) : null}
          <AppText variant="label" tone="muted" style={{ flexShrink: 1 }}>
            {next.text}
          </AppText>
        </View>
      ) : gauge ? (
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
          {next.kind === 'sell' && next.sold ? 'The last papers to sort' : 'Not inspected yet'}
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
  next,
  deal,
  onContinue,
  selecting,
  selected,
  onSelect,
  resumed,
}: {
  car: CarRecord;
  progress: Progress;
  shown: Shown | null;
  next: Next;
  deal: Deal;
  onContinue: () => void;
  selecting?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  resumed?: boolean;
}) {
  const t = useTheme();
  const verdict = shown?.verdict ?? null;
  const verdictLabel = shown ? (shown.possibleScam ? POSSIBLE_SCAM_HEADLINE : VERDICT_HEADLINE[shown.verdict]) : null;
  // Once it's bought, what was asked for it no longer matters; how long it's been there does.
  const owned = car.purpose === 'buy' && (deal.stage === 'stock' || deal.stage === 'sold');
  const recalls = owned || deal.stage === 'sold' ? null : recallCountOf(car); // a reason to buy or not; once it's bought, the car's own page has them
  const facts = [
    !owned && car.askingPrice != null ? money(car.askingPrice) : null,
    car.mileage != null ? `${formatNumber(car.mileage)} ${car.mileageUnit}` : null,
  ];
  // On a line of its own: next to the price it broke the line in two, with a dot left hanging.
  const note =
    owned && deal.days !== null
      ? deal.stage === 'sold'
        ? tr('Sold') + ' ' + soldInText(deal.days)
        : boughtAgoText(deal.days)
      : recalls
        ? plural(recalls, '{n} recall', '{n} recalls', '{n} de rechemări')
        : null;
  // Which half of the garage it's in says the rest.
  const tag = deal.stage === 'sold' ? 'Sold' : deal.stage === 'passed' ? 'Passed' : owned && deal.days === null ? 'Bought' : null;
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: selected ? t.brand : t.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[
          carTitle(car) + (verdictLabel ? tr(', verdict {verdict}', { verdict: tr(verdictLabel) }) : ''),
          ...facts,
          note,
          tag ? tr(tag) : null,
        ]
          .filter(Boolean)
          .join(', ')}
        accessibilityState={selecting ? { checked: !!selected } : undefined}
        onPress={() => (selecting ? onSelect?.() : router.push({ pathname: '/car/[id]', params: { id: car.id } }))}
        style={({ pressed }) => [styles.cardMain, { opacity: pressed ? 0.85 : 1 }]}>
        <View style={[styles.art, { backgroundColor: t.night }]}>
          {car.photoUri ? (
            <Image source={{ uri: photoFileUri(car.photoUri) }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <CarArt kind={bodyKind(car.body, car.modelId ? getModel(car.modelId)?.body[0] : null)} width={70} color={t.onNight} />
          )}
          <View style={[styles.artLane, { backgroundColor: verdict ? t[verdictColor[verdict]] : t.lane }]} />
        </View>
        <View style={styles.text}>
          <AppText variant="heading">{carTitle(car)}</AppText>
          {car.trim || car.engineDesc ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {infoLine(car.trim ? trGen(car.trim) : null, car.engineDesc ? trGen(car.engineDesc).replace(/ \([^)]*\)$/, '') : null)}
            </AppText>
          ) : null}
          <InfoLine parts={facts} variant="label" tone="muted" />
          {note ? (
            <AppText variant="label" tone="muted" raw>
              {note}
            </AppText>
          ) : null}
          {tag ? (
            <View style={styles.tags}>
              <Tag label={tag} color={deal.stage === 'sold' ? 'go' : 'slate'} />
            </View>
          ) : null}
        </View>
        {selecting ? (
          <Ionicons name={selected ? 'checkbox' : 'square-outline'} size={24} color={selected ? t.brand : t.faint} />
        ) : (
          <Ionicons name="chevron-forward" size={18} color={t.faint} />
        )}
      </Pressable>
      {selecting ? null : <NextStep car={car} progress={progress} next={next} onContinue={onContinue} resumed={resumed} />}
    </View>
  );
}

/** Where a car stands, as filters inside one half of the garage. */
const FILTER_LABEL: Record<Stage, string> = { looking: 'Considering', passed: 'Passed', stock: 'Mine', sold: 'Sold' };
/** This many cars in one half of the garage and it gets a search box. */
const SEARCH_FROM = 8;
/** Done with: at the end of the list. */
const DONE: readonly Stage[] = ['sold', 'passed'];

export default function GarageScreen() {
  const t = useTheme();
  const cars = useCars();
  const all = cars.data ?? [];

  const premium = usePremium();
  const region = useRegion();
  const { side, quickFirst } = useFlags();
  const list = all.filter((c) => sideOf(c) === side);
  const costs = useAllCosts();
  const summaries = useQuery({ queryKey: [...carKeys.all, 'progress'], queryFn: () => answerSummaries(getDb()) });
  const progressOf = (c: CarRecord): Progress => checklistProgress(c, summaries.data?.[c.id]?.answers ?? {});
  const comps = useQuery({ queryKey: [...carKeys.all, 'comparables'], queryFn: () => comparablesByCar(getDb()) });
  // Worked out from the current answers, listing and price, so a card never shows a verdict from before a change.
  const shownVerdicts = useMemo(() => {
    const out: Record<string, Shown> = {};
    for (const c of cars.data ?? []) {
      if (sideOf(c) === 'sell') continue; // already theirs: nothing left to decide
      const answers = summaries.data?.[c.id]?.answers ?? {};
      const { result } = assessCar(c, answers, comps.data?.[c.id] ?? []);
      if (verdictIsNext(c.verdict, result.verdict, checklistProgress(c, answers)))
        out[c.id] = { verdict: result.verdict, possibleScam: result.possibleScam };
    }
    return out;
  }, [cars.data, summaries.data, comps.data]);
  // The inspection you were in the middle of most recently (for the "Continue" button). Not for cars already
  // bought or passed on.
  const resume = list
    .filter((c) => stageOf(c) === 'looking' && !shownVerdicts[c.id] && progressOf(c).checked > 0)
    .sort((a, b) => (summaries.data?.[b.id]?.lastAt ?? 0) - (summaries.data?.[a.id]?.lastAt ?? 0))[0];
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | Stage>('all');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const comparing = selecting && side === 'buy'; // comparing helps choose which one to buy

  // The read failed (a locked or damaged database): never "Check your first car" at someone whose cars are still there.
  const reads = [cars, summaries, comps, costs];
  if (reads.some((q) => q.isError))
    return (
      <ErrorState
        icon="alert-circle-outline"
        title="Couldn’t open your cars"
        message="They are still on this phone. Try again, or close the app and open it again."
        onRetry={() => reads.forEach((q) => q.isError && q.refetch())}
      />
    );
  // Still opening the database: nothing yet, instead of flashing "Check your first car" at someone with cars.
  if (cars.isPending || summaries.isPending || comps.isPending || costs.isPending) return <Screen>{null}</Screen>;

  const count = (x: Side) => all.filter((c) => sideOf(c) === x && !DONE.includes(stageOf(c))).length;
  const menu = (
    <SideSwitch
      side={side}
      counts={{ buy: count('buy'), sell: count('sell') }}
      onChange={(x) => {
        track('side_opened', { side: x });
        saveSide(x);
      }}
    />
  );
  const addCar = () => {
    setFlags({ adding: side });
    router.navigate('/check');
  };

  if (list.length > 0) {
    // Answering checks or adding the car counts as activity; opening the verdict (which saves it) doesn't.
    const activity = (c: CarRecord) => Math.max(summaries.data?.[c.id]?.lastAt ?? 0, c.createdAt ?? 0);
    const done = (c: CarRecord) => Number(DONE.includes(stageOf(c)));
    const sorted = [...list].sort((a, b) => done(a) - done(b) || activity(b) - activity(a));
    // Filters only when there's something to tell apart; one that was on and is gone means "All" again.
    const stages = (Object.keys(FILTER_LABEL) as Stage[]).filter((x) => list.some((c) => stageOf(c) === x));
    const filters = list.length > 2 && stages.length > 1;
    const wanted = filters && filter !== 'all' && stages.includes(filter) ? filter : 'all';
    // Many cars: a search box finds one by any words of its name.
    const searching = list.length >= SEARCH_FROM ? search.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
    const shown = sorted.filter(
      (c) => (wanted === 'all' || stageOf(c) === wanted) && searching.every((w) => carTitle(c).toLowerCase().includes(w)),
    );
    const dealOfCar = (c: CarRecord) => dealOf(c, costs.data?.[c.id] ?? []);
    const nextOf = (c: CarRecord): Next => {
      const stage = stageOf(c);
      const verdict = shownVerdicts[c.id];
      if (side === 'sell' && c.paidPrice !== null) return moneyNext(dealOfCar(c));
      if (c.purpose === 'sell' || stage === 'sold') return { kind: 'sell', sold: stage === 'sold' };
      if (stage === 'stock') return moneyNext(dealOfCar(c)); // bought: "Write what you paid"
      if (verdict)
        return {
          kind: 'verdict',
          verdict: verdict.verdict,
          label: verdict.possibleScam ? POSSIBLE_SCAM_HEADLINE : VERDICT_HEADLINE[verdict.verdict],
        };
      return { kind: progressOf(c).checked > 0 ? 'checking' : 'new' };
    };
    const carryOn = (c: CarRecord) => {
      const known = knowledgeOfCar(c);
      const quick = quickEntries(checklistForCar(c, known), c, known.topGroups);
      openCarStep(c.id, 'inspect', quickFirst && inQuickCheck(quick, summaries.data?.[c.id]?.answers ?? {}));
    };
    // The sums, once there's a price paid to add up.
    const stock = side === 'sell' && list.some((c) => c.paidPrice !== null) ? stockOf(list, costs.data ?? {}) : null;
    const oldest = stock?.oldest ? list.find((c) => c.id === stock.oldest!.id) : null;
    const decided = Object.keys(shownVerdicts).length;
    const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 3 ? s : [...s, id]));
    return (
      <Screen>
        {menu}
        <NightPanel style={styles.banner}>
          <AppText variant="display" tone="onNight" accessibilityRole="header">
            {side === 'sell' ? 'Your cars' : 'Your list'}
          </AppText>
          {stock ? (
            <StockPanel stock={stock} oldestName={oldest ? carTitle(oldest) : null} />
          ) : (
            <>
              <InfoLine
                parts={[
                  plural(list.length, '1 car', '{n} cars', '{n} de mașini'),
                  decided ? plural(decided, '1 with a verdict', '{n} with a verdict') : null,
                ]}
                variant="label"
                tone="onNightMuted"
              />
              <RoadScene hero={bodyKind(list[0].body)} heroWidth={120} height={92} />
            </>
          )}
          {!comparing && resume ? (
            <>
              <Button label={tr('Continue: {car}', { car: carTitle(resume) })} kind="road" icon="play" onPress={() => carryOn(resume)} />
              <Button label="Check another car" kind="roadGhost" icon="add" onPress={addCar} />
            </>
          ) : !comparing ? (
            <Button label={side === 'buy' ? 'Check another car' : 'Add another car'} kind="road" icon="add" onPress={addCar} />
          ) : null}
        </NightPanel>
        {list.length >= SEARCH_FROM ? <SearchBox value={search} onChange={setSearch} placeholder="Search your cars" /> : null}
        {filters ? (
          <ChoiceChips
            choices={[{ value: 'all', label: 'All' }, ...stages.map((x) => ({ value: x, label: FILTER_LABEL[x] }))]}
            value={wanted}
            onChange={setFilter}
          />
        ) : null}
        {comparing ? (
          <AppText variant="label" tone="muted">
            Pick 2 or 3 cars to compare ({selected.length}/3).
          </AppText>
        ) : null}
        {searching.length && !shown.length ? <AppText tone="muted">No car with that name.</AppText> : null}
        {shown.map((c) => (
          <CarCard
            key={c.id}
            car={c}
            progress={progressOf(c)}
            shown={shownVerdicts[c.id] ?? null}
            next={nextOf(c)}
            deal={dealOfCar(c)}
            onContinue={() => carryOn(c)}
            selecting={comparing}
            selected={selected.includes(c.id)}
            onSelect={() => toggle(c.id)}
            resumed={!comparing && c.id === resume?.id}
          />
        ))}
        {side === 'buy' && list.length >= 2 && (comparing || shown.length) ? (
          comparing ? (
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
      {menu}
      <NightPanel style={styles.hero}>
        <AppText variant="hero" tone="onNight" accessibilityRole="header">
          {side === 'sell' ? 'Sell your car without surprises' : all.length ? 'Check your next car' : 'Check your first car'}
        </AppText>
        <AppText tone="onNightMuted">
          {side === 'sell'
            ? 'Add your car. We’ll show you what to sort first, the papers you need and what buyers will ask.'
            : 'Add the car you’re looking at. We’ll pull its recalls and known problem areas, then guide you through a 15-minute check.'}
        </AppText>
        <RoadScene hero="hatchback" heroWidth={170} height={128} />
        <Button
          label={side === 'sell' ? 'Add my car' : 'Check a car'}
          kind="road"
          icon={side === 'sell' ? 'add' : 'scan'}
          onPress={addCar}
        />
        {side === 'sell' ? null : <Button label="Look up a model" kind="roadGhost" icon="book-outline" onPress={openLookUp} />}
      </NightPanel>
      <AppText variant="overline" tone="muted">
        How it works
      </AppText>
      {(side === 'sell' ? SELL_STEPS : STEPS).map((x, i) => (
        <View key={x.title} style={[styles.step, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View style={[styles.stepNum, { backgroundColor: t.night }]}>
            <AppText variant="heading" tone="lane">
              {String(i + 1)}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="heading">{x.title}</AppText>
            <AppText variant="label" tone="muted">
              {x === STEPS[2] && !showRepairCosts(region) ? VERDICT_WITHOUT_PRICES : x.text}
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
  { title: 'Get a clear verdict', text: tk('Likely repairs, questions for the seller and an offer.') },
];
/** Repair prices, and the offer made from them, exist only for the US. */
const VERDICT_WITHOUT_PRICES = tk('What you found, questions for the seller and what to say.');

const SELL_STEPS = [
  { title: 'Add your car', text: 'Scan the VIN or pick the make and model.' },
  { title: 'Check it like a buyer', text: 'See what they would find, before they do.' },
  { title: 'Sort, then sell', text: 'What to fix first, papers, and an ad written for you.' },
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
  moneyLine: { flex: 1, flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: space.xs },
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
