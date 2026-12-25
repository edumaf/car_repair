// Compare 2-3 cars side by side (CLAUDE.md §6.8): verdict, repairs, recalls, known problem areas, price, mileage.
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { toGarage } from '@/features/car/CarMissing';
import { recallCountOf } from '@/core/europe/europe';
import { priceFarBelowSimilar } from '@/core/listing/fieldFlags';
import type { PriceCheckResult } from '@/core/price/priceCheck';
import { formatNumber, money, moneyRange, showRepairCosts } from '@/core/region';
import type { CostRange, Verdict } from '@/core/types';
import { complaintGroupLabel } from '@/core/vehicle/labels';
import { assessCar, knowledgeOfCar } from '@/core/verdict/carVerdict';
import { POSSIBLE_SCAM_HEADLINE, VERDICT_HEADLINE } from '@/core/verdict/strings';
import { confirmedAnswers, getAnswers } from '@/db/answersRepository';
import { carTitle, getCar, type CarRecord } from '@/db/carsRepository';
import { listComparables } from '@/db/comparablesRepository';
import { getDb } from '@/db/db';
import Ionicons from '@expo/vector-icons/Ionicons';

import { AppText } from '@/design/components/AppText';
import { Card } from '@/design/components/Card';
import { Divider } from '@/design/components/Row';
import { ErrorState, LoadingState } from '@/design/components/States';
import { Tag } from '@/design/components/Tag';
import { radius, space, useTheme, verdictColor } from '@/design/tokens';
import { useRegion } from '@/hooks/useRegion';
import { tr, trGen } from '@/core/i18n/i18n';
import { track } from '@/analytics/analytics';
import { router } from '@/navigation';

interface Column {
  car: CarRecord;
  price: PriceCheckResult;
  farBelow: boolean;
  /** Null until the inspection has started. */
  verdict: Verdict | null;
  repairEstimate: CostRange | null;
  possibleScam: boolean;
  problemAreas: string[];
  /** Known problems for the engine and year; 'too_new' for a brand-new generation; null without a model page. */
  knownProblems: number | 'too_new' | null;
}

async function loadColumn(id: string): Promise<Column | null> {
  const car = await getCar(getDb(), id);
  if (!car) return null;
  const comps = await listComparables(getDb(), id);
  const answers = confirmedAnswers(await getAnswers(getDb(), id));
  const { result, price } = assessCar(car, answers, comps);
  const { model, problems: modelProblems, topGroups } = knowledgeOfCar(car);
  return {
    car,
    price,
    farBelow: priceFarBelowSimilar(car.askingPrice, price),
    // Nothing checked and nothing wrong in the listing: "Not inspected", like in the garage.
    verdict: result.coverage > 0 || result.verdict !== 'INCOMPLETE' ? result.verdict : null,
    repairEstimate: result.repairEstimate,
    possibleScam: result.possibleScam,
    problemAreas: topGroups.slice(0, 3).map((g) => tr(complaintGroupLabel(g))),
    // All of them, like the problem areas above: "Fuel system" next to "0 problems" made no sense.
    knownProblems: model?.too_new ? 'too_new' : model && !model.not_listed ? modelProblems.length : null,
  };
}

const NOTHING = '—';
const PRICE_LABEL = { below: 'Below typical', within: 'Typical', above: 'Above typical', unknown: '—' } as const;

export default function CompareScreen() {
  const t = useTheme();
  const region = useRegion();
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  const idList = [...new Set((ids ?? '').split(',').filter(Boolean))].slice(0, 3);
  useEffect(() => track('compare_opened', { cars: idList.length }), [idList.length]);
  const q = useQuery({
    queryKey: ['cars', 'compare', ...idList],
    queryFn: async () => (await Promise.all(idList.map(loadColumn))).filter((c): c is Column => !!c),
  });

  if (q.isPending) return <LoadingState label="Comparing…" />;
  const cols = q.data ?? [];
  if (cols.length < 2)
    return <ErrorState title="Pick two cars to compare" message="Go to your garage and choose 2 or 3 cars." action={toGarage} />;

  /** `say`: what VoiceOver reads for a value, after the car's name. */
  const rows: { label: string; say: (c: Column) => string; render?: (c: Column) => React.ReactNode }[] = [
    {
      label: 'Verdict',
      say: (c) =>
        tr(
          c.verdict === null
            ? 'Not inspected'
            : c.verdict === 'WALK_AWAY' && c.possibleScam
              ? POSSIBLE_SCAM_HEADLINE
              : VERDICT_HEADLINE[c.verdict],
        ),
      render: (c) => {
        const v = c.verdict;
        return v ? (
          <Tag label={v === 'WALK_AWAY' && c.possibleScam ? POSSIBLE_SCAM_HEADLINE : VERDICT_HEADLINE[v]} color={verdictColor[v]} />
        ) : (
          <AppText variant="label" tone="muted">
            Not inspected
          </AppText>
        );
      },
    },
    ...(showRepairCosts(region)
      ? [
          {
            label: 'Likely repairs',
            say: (c: Column) => (c.repairEstimate ? moneyRange(c.repairEstimate.low, c.repairEstimate.high, 'us') : NOTHING),
          },
        ]
      : []),
    {
      label: 'Asking price',
      say: (c) => (c.car.askingPrice != null ? money(c.car.askingPrice, region) : NOTHING),
      render: (c) => (
        <AppText variant="bodyStrong" raw>
          {c.car.askingPrice != null ? money(c.car.askingPrice, region) : NOTHING}
        </AppText>
      ),
    },
    {
      label: 'Price vs similar',
      say: (c) => tr(c.farBelow ? 'Far below typical' : PRICE_LABEL[c.price.position]),
      render: (c) => (
        <AppText variant="label" tone={c.farBelow ? 'warn' : 'ink'}>
          {c.farBelow ? 'Far below typical' : PRICE_LABEL[c.price.position]}
        </AppText>
      ),
    },
    { label: 'Mileage', say: (c) => (c.car.mileage != null ? `${formatNumber(c.car.mileage)} ${c.car.mileageUnit}` : NOTHING) },
    { label: 'Year', say: (c) => String(c.car.year ?? NOTHING) },
    { label: 'Engine', say: (c) => (c.car.engineDesc ? trGen(c.car.engineDesc) : NOTHING) },
    { label: 'Recalls', say: (c) => String(recallCountOf(c.car) ?? NOTHING) },
    {
      label: 'Known problem areas',
      say: (c) => c.problemAreas.join(', ') || NOTHING,
      // Three narrow columns: large text would break "Transmission" in the middle.
      render: (c) => (
        <AppText variant="label" maxFontSizeMultiplier={cols.length > 2 ? 1.15 : undefined} raw>
          {c.problemAreas.join(', ') || NOTHING}
        </AppText>
      ),
    },
    { label: 'Known problems', say: (c) => (c.knownProblems === 'too_new' ? tr('Too new') : String(c.knownProblems ?? NOTHING)) },
  ];

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content}>
      {/* Equal columns that fit the screen (2 or 3 cars on an iPhone SE); each row's label sits above its values. */}
      <View style={styles.cols}>
        {cols.map((c) => (
          <Pressable
            key={c.car.id}
            accessibilityRole="button"
            accessibilityLabel={tr('Open {car}', { car: carTitle(c.car) })}
            onPress={() => router.push({ pathname: '/car/[id]', params: { id: c.car.id } })}
            style={({ pressed }) => [styles.head, { backgroundColor: t.surface, borderColor: t.border, opacity: pressed ? 0.8 : 1 }]}>
            {/* Year and make small, the model bold: three columns fit an iPhone SE without breaking words. */}
            <AppText variant="caption" tone="muted" numberOfLines={2} raw>
              {[c.car.year, c.car.make].filter(Boolean).join(' ')}
            </AppText>
            <AppText variant={cols.length > 2 ? 'bodyStrong' : 'heading'} raw>
              {c.car.model ?? carTitle(c.car)}
            </AppText>
            <View style={styles.open}>
              <AppText variant="label" tone="brand">
                Open
              </AppText>
              <Ionicons name="chevron-forward" size={14} color={t.brand} />
            </View>
          </Pressable>
        ))}
      </View>
      <Card>
        {rows.map((r, i) => (
          <View key={r.label} style={styles.row}>
            {i > 0 ? <Divider /> : null}
            <AppText variant="overline" tone="muted">
              {r.label}
            </AppText>
            <View style={styles.values}>
              {cols.map((c) => (
                <View
                  key={c.car.id}
                  style={styles.cell}
                  accessible
                  accessibilityLabel={`${carTitle(c.car)}: ${r.say(c) === NOTHING ? tr('not known') : r.say(c)}`}>
                  {r.render?.(c) ?? (
                    <AppText variant="label" raw>
                      {r.say(c)}
                    </AppText>
                  )}
                </View>
              ))}
            </View>
          </View>
        ))}
      </Card>
      <AppText variant="caption" tone="muted">
        Verdicts come from your own checks. Get a pre-purchase inspection on the car you choose before you pay.
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxxl },
  cols: { flexDirection: 'row', gap: space.sm },
  values: { flexDirection: 'row', gap: space.md },
  head: { flex: 1, borderRadius: radius.md, borderWidth: 1, padding: space.md, gap: 2, minHeight: 44 },
  open: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  row: { gap: space.xs },
  cell: { flex: 1, minWidth: 0 },
});
