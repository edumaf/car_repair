// Compare 2-3 cars side by side (CLAUDE.md §6.8): verdict, repairs, recalls, known problem areas, price, mileage.
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { getModel } from '@/core/data/knowledge';
import { problemsFor } from '@/core/models/matchModels';
import { priceFarBelowSimilar } from '@/core/listing/fieldFlags';
import { priceCheck, type PriceCheckResult } from '@/core/price/priceCheck';
import { formatNumber, money, showRepairCosts } from '@/core/region';
import { VERDICTS, type CostRange, type Verdict } from '@/core/types';
import { complaintGroupLabel } from '@/core/vehicle/labels';
import { topComplaintGroups } from '@/core/vehicle/normalize';
import { POSSIBLE_SCAM_HEADLINE, VERDICT_HEADLINE } from '@/core/verdict/strings';
import { carTitle, getCar, type CarRecord } from '@/db/carsRepository';
import { listComparables } from '@/db/comparablesRepository';
import { getDb } from '@/db/db';
import Ionicons from '@expo/vector-icons/Ionicons';

import { AppText } from '@/design/components/AppText';
import { Card } from '@/design/components/Card';
import { Divider } from '@/design/components/Row';
import { LoadingState } from '@/design/components/States';
import { Tag } from '@/design/components/Tag';
import { radius, space, useTheme, verdictColor } from '@/design/tokens';
import { useRegion } from '@/hooks/useRegion';
import { tr, trGen } from '@/core/i18n/i18n';
import { track } from '@/analytics/analytics';

interface Column {
  car: CarRecord;
  price: PriceCheckResult;
  farBelow: boolean;
  repairEstimate: CostRange | null;
  possibleScam: boolean;
  problemAreas: string[];
  /** Common problems for the engine and year; 'too_new' for a brand-new generation; null without a model page. */
  commonProblems: number | 'too_new' | null;
}

async function loadColumn(id: string): Promise<Column | null> {
  const car = await getCar(getDb(), id);
  if (!car) return null;
  const comps = await listComparables(getDb(), id);
  const saved = car.verdictJson ? (JSON.parse(car.verdictJson) as { repairEstimate?: CostRange | null; possibleScam?: boolean }) : {};
  const model = car.modelId ? getModel(car.modelId) : undefined;
  const modelProblems = model ? problemsFor(model, car.engineId, car.year).relevant : [];
  const areas = [
    ...new Set([
      ...topComplaintGroups(car.report?.complaints ?? null, 3),
      ...modelProblems.map((p) => p.complaint_group).filter((g): g is string => !!g),
    ]),
  ];
  const price = priceCheck({ askingPrice: car.askingPrice, mileage: car.mileage, year: car.year }, comps);
  return {
    car,
    price,
    farBelow: priceFarBelowSimilar(car.askingPrice, price),
    repairEstimate: saved.repairEstimate ?? null,
    possibleScam: !!saved.possibleScam,
    problemAreas: areas.slice(0, 3).map((g) => tr(complaintGroupLabel(g))),
    commonProblems: model?.too_new
      ? 'too_new'
      : model && !model.not_listed
        ? modelProblems.filter((p) => p.frequency === 'common').length
        : null,
  };
}

const PRICE_LABEL = { below: 'Below typical', within: 'Typical', above: 'Above typical', unknown: '—' } as const;

export default function CompareScreen() {
  const t = useTheme();
  const region = useRegion();
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  const idList = (ids ?? '').split(',').filter(Boolean).slice(0, 3);
  useEffect(() => track('compare_opened', { cars: idList.length }), [idList.length]);
  const q = useQuery({
    queryKey: ['cars', 'compare', ...idList],
    queryFn: async () => (await Promise.all(idList.map(loadColumn))).filter((c): c is Column => !!c),
  });

  if (q.isPending) return <LoadingState label="Comparing…" />;
  const cols = q.data ?? [];

  const rows: { label: string; render: (c: Column) => React.ReactNode }[] = [
    {
      label: 'Verdict',
      render: (c) => {
        const v = VERDICTS.includes(c.car.verdict as Verdict) ? (c.car.verdict as Verdict) : null;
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
            render: (c: Column) => (
              <AppText variant="label">
                {c.repairEstimate ? `${money(c.repairEstimate.low, 'us')}–${money(c.repairEstimate.high, 'us')}` : '—'}
              </AppText>
            ),
          },
        ]
      : []),
    {
      label: 'Asking price',
      render: (c) => <AppText variant="bodyStrong">{c.car.askingPrice != null ? money(c.car.askingPrice, region) : '—'}</AppText>,
    },
    {
      label: 'Price vs similar',
      render: (c) => (
        <AppText variant="label" tone={c.farBelow ? 'warn' : 'ink'}>
          {c.farBelow ? 'Far below typical' : PRICE_LABEL[c.price.position]}
        </AppText>
      ),
    },
    {
      label: 'Mileage',
      render: (c) => (
        <AppText variant="label">{c.car.mileage != null ? `${formatNumber(c.car.mileage)} ${c.car.mileageUnit}` : '—'}</AppText>
      ),
    },
    { label: 'Year', render: (c) => <AppText variant="label">{c.car.year ?? '—'}</AppText> },
    { label: 'Engine', render: (c) => <AppText variant="label">{c.car.engineDesc ? trGen(c.car.engineDesc) : '—'}</AppText> },
    {
      label: 'Recalls',
      render: (c) => <AppText variant="label">{c.car.report?.recalls ? String(c.car.report.recalls.length) : '—'}</AppText>,
    },
    { label: 'Known problem areas', render: (c) => <AppText variant="label">{c.problemAreas.join(', ') || '—'}</AppText> },
    {
      label: 'Common model problems',
      render: (c) => (
        <AppText variant="label">
          {c.commonProblems === 'too_new' ? 'Too new' : c.commonProblems == null ? '—' : String(c.commonProblems)}
        </AppText>
      ),
    },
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
            <View style={styles.cols}>
              {cols.map((c) => (
                <View key={c.car.id} style={styles.cell}>
                  {r.render(c)}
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
  head: { flex: 1, borderRadius: radius.md, borderWidth: 1, padding: space.md, gap: 2, minHeight: 44 },
  open: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  row: { gap: space.xs },
  cell: { flex: 1, minWidth: 0 },
});
