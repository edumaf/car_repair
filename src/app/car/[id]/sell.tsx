// "I'm selling my car" (owner, 2026-12-22): check it like a buyer will, sort what matters first, have the papers and
// the answers ready, and an honest ad written from the checks. Logic in core/sell/sellPlan.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { type ScrollView, StyleSheet, View } from 'react-native';

import { CarMissing } from '@/features/car/CarMissing';
import { track } from '@/analytics/analytics';
import { buyerQuestions, SELLING_GUIDE } from '@/core/data/sellingGuide';
import { formatDay, today } from '@/core/deal/day';
import { priceWanted, stageOf } from '@/core/deal/deal';
import { infoLine, plural, tr, trGen } from '@/core/i18n/i18n';
import { engineOfCar, modelOfCar } from '@/core/models/matchModels';
import { formatNumber, money, showRepairCosts } from '@/core/region';
import { adEngine, adText, FIX_GROUPS, readySteps, sellPlan, type FixGroup, type FixItem } from '@/core/sell/sellPlan';
import { fuelLabel } from '@/core/vehicle/labels';
import { carTitle } from '@/db/carsRepository';
import { showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { usd } from '@/design/components/CostRangeBar';
import { FormScroll } from '@/design/components/FormScroll';
import { NightPanel } from '@/design/components/NightPanel';
import { Divider } from '@/design/components/Row';
import { SectionHead } from '@/design/components/SectionHead';
import { LoadingState } from '@/design/components/States';
import { SeverityTag } from '@/design/components/Tag';
import { radius, space, useTheme } from '@/design/tokens';
import { CarDetailsEditor } from '@/features/car/CarDetailsEditor';
import { DealForm } from '@/features/deal/DealForm';
import { MoneyRow } from '@/features/deal/MoneyRow';
import { CheckStart } from '@/features/inspection/CheckStart';
import { useCheckProgress, useStartInspection } from '@/features/inspection/useStartInspection';
import { ProblemRow } from '@/features/model/ModelCard';
import { SellSteps } from '@/features/sell/SellSteps';
import { useCar, useUpdateCar } from '@/hooks/useCars';
import { useRegion } from '@/hooks/useRegion';
import { router } from '@/navigation';

const GROUP_LABEL: Record<FixGroup, string> = {
  first: 'Sort these before anyone sees the car',
  tell: 'Tell every buyer, in writing',
  easy: 'Cheap to put right',
  say: 'Get a price: fix it, or say it in the ad',
};

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One number of the plan on the night panel. */
function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.figure} accessible accessibilityLabel={`${tr(label)}: ${value}`}>
      <AppText variant="number" tone="onNight" raw numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      <AppText variant="caption" tone="onNightMuted">
        {label}
      </AppText>
    </View>
  );
}

function FixCard({ fixes, unsure, checked, costs }: { fixes: FixItem[]; unsure: string[]; checked: number; costs: boolean }) {
  const groups = FIX_GROUPS.filter((g) => fixes.some((f) => f.group === g));
  return (
    <Card>
      {fixes.length === 0 ? (
        <AppText variant="label" tone="muted">
          {checked === 0
            ? 'Nothing here yet. What you find in the checks comes here, the most important first.'
            : 'No problems found in the checks you did.'}
        </AppText>
      ) : null}
      {groups.map((g, i) => (
        <View key={g} style={{ gap: space.sm }}>
          {i > 0 ? <Divider /> : null}
          <AppText variant="overline" tone="muted">
            {GROUP_LABEL[g]}
          </AppText>
          {fixes
            .filter((f) => f.group === g)
            .map((f) => (
              <View key={f.item.id} style={styles.fix}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyStrong" raw>
                    {capital(tr(f.item.problem))}
                  </AppText>
                  {costs && f.cost ? (
                    <AppText variant="caption" tone="muted">
                      {tr('Typically {low}–{high} at an independent shop', { low: usd(f.cost.low), high: usd(f.cost.high) })}
                    </AppText>
                  ) : null}
                </View>
                <SeverityTag severity={f.item.severity} />
              </View>
            ))}
        </View>
      ))}
      {unsure.length ? (
        <>
          <Divider />
          <AppText variant="label" tone="muted">
            {tr('You weren’t sure about: {checks}. Buyers look there too.', { checks: unsure.join(', ') })}
          </AppText>
        </>
      ) : null}
      {fixes.length ? (
        <>
          <Divider />
          <AppText variant="label">
            What you don’t fix, say in the ad. Buyers find it anyway, and hiding it can cost you after the sale.
          </AppText>
        </>
      ) : null}
    </Card>
  );
}

export default function SellPlanScreen() {
  const t = useTheme();
  const region = useRegion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const car = useCar(id);
  const update = useUpdateCar(id);
  const progress = useCheckProgress(car.data);
  const start = useStartInspection(car.data);
  // Ticks show at once and add up, however quickly they're tapped.
  const [ticked, setTicked] = useState<string[] | null>(null);
  const [selling, setSelling] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const plan = useMemo(() => (car.data && progress ? sellPlan(car.data, progress.answers) : null), [car.data, progress]);
  const opened = !!plan;
  useEffect(() => {
    if (opened) track('sell_plan_opened', {});
  }, [opened]);

  if (car.isPending || (car.data && !plan)) return <LoadingState label="Loading…" />;
  if (!car.data || !plan || !progress) return <CarMissing query={car} />;
  const c = car.data;
  const sold = stageOf(c) === 'sold';
  const ready = ticked ?? c.ready;
  const steps = readySteps(ready, region);
  const toggle = (step: string) => {
    const next = ready.includes(step) ? ready.filter((x) => x !== step) : [...ready, step];
    setTicked(next);
    update.mutate({ ready: next });
  };

  const model = modelOfCar(c);
  const engine = engineOfCar(c, model);
  const engineName = engine ? adEngine(trGen(engine.name)) : c.engineDesc ? adEngine(tr(trGen(c.engineDesc))) : null;
  const fuel = tr(fuelLabel(c.powertrain, region));
  const price = priceWanted(c);
  const ad = adText({
    title: carTitle(c),
    spec: infoLine(engineName, engineName?.toLowerCase().includes(fuel.toLowerCase()) ? null : fuel),
    mileage: c.mileage === null ? null : `${formatNumber(c.mileage, region)} ${c.mileageUnit}`,
    price: price === null ? null : money(price, region),
    plan,
    answers: progress.answers,
    notes: progress.notes,
  });

  // Someone who writes down the money also writes the sale price; a private seller only needs the last steps.
  const keepsBooks = c.paidPrice !== null;
  const openMoney = () => router.push({ pathname: '/car/[id]/money', params: { id } });
  const saveSale = (sale: { soldPrice?: number; soldOn: string }) => {
    update.mutate(sale);
    setSelling(false);
    scroll.current?.scrollTo({ y: 0, animated: false }); // the page is now a short list of what's left
  };

  return (
    <FormScroll ref={scroll} contentContainerStyle={styles.content}>
      <NightPanel style={styles.panel}>
        <AppText variant="overline" tone="lane" raw>
          {sold ? (c.soldOn ? tr('Sold on {day}', { day: formatDay(c.soldOn, region) }) : tr('Sold')) : tr('Getting it ready to sell')}
        </AppText>
        <AppText variant="display" tone="onNight" raw accessibilityRole="header">
          {carTitle(c)}
        </AppText>
        {sold ? null : (
          <View style={[styles.figures, { borderTopColor: t.nightRaised }]}>
            <Figure value={`${plan.checked}/${plan.total}`} label="checks done" />
            <Figure
              value={plan.checked ? String(plan.fixes.length) : '–'}
              label={plan.fixes.length === 1 ? 'problem to sort' : 'problems to sort'}
            />
            <Figure value={`${steps.done}/${steps.total}`} label="steps ready" />
          </View>
        )}
      </NightPanel>

      {sold ? (
        <>
          {keepsBooks ? (
            <Card>
              <MoneyRow car={c} onPress={openMoney} />
            </Card>
          ) : null}
          <SectionHead icon="document-text-outline" color={t.lane} title="Still to do" style={styles.head} />
          <SellSteps region={region} ready={ready} only="after" onToggle={toggle} />
          <Button
            label="Not sold after all"
            kind="ghost"
            icon="arrow-undo-outline"
            onPress={() =>
              showAlert('Back in stock?', 'The sale price and day will be cleared.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Back in stock', onPress: () => update.mutate({ soldPrice: null, soldOn: null }) },
              ])
            }
          />
        </>
      ) : (
        <>
          <CarDetailsEditor car={c} variant="chips" />

          <SectionHead
            icon="search-outline"
            color={t.lane}
            title="Check it like a buyer will"
            sub="So nothing surprises you when they come."
            style={styles.head}
          />
          <CheckStart progress={progress} first="quick" onStart={start} />

          <SectionHead icon="construct-outline" color={t.lane} title="What to sort first" style={styles.head} />
          <FixCard fixes={plan.fixes} unsure={plan.unsure.map((i) => tr(i.title))} checked={plan.checked} costs={showRepairCosts(region)} />

          <SectionHead icon="chatbubbles-outline" color={t.lane} title="What buyers will ask" style={styles.head} />
          <Card>
            {plan.known.length ? (
              <>
                <AppText variant="label" tone="muted">
                  Known problems of this model. Buyers read about them before they come, so have your answer ready.
                </AppText>
                {plan.known.map((p) => (
                  <View key={p.id} style={{ gap: space.md }}>
                    <Divider />
                    <ProblemRow problem={p} showCost={false} />
                  </View>
                ))}
                <Divider />
              </>
            ) : null}
            {plan.recalls ? (
              <>
                <AppText variant="label">
                  {plural(
                    plan.recalls,
                    '1 safety recall for this model. A dealer can tell you if yours was fixed, and usually does it for free.',
                    '{n} safety recalls for this model. A dealer can tell you if yours were fixed, and usually does it for free.',
                    '{n} de rechemări pentru acest model. O reprezentanță îți spune dacă la a ta s-au făcut și le face gratuit.',
                  )}
                </AppText>
                <Divider />
              </>
            ) : null}
            {buyerQuestions(car.data?.powertrain ?? 'gas').map((q) => (
              <View key={q} style={styles.line}>
                <Ionicons name="help-circle-outline" size={18} color={t.brand} style={{ marginTop: 2 }} />
                <AppText style={{ flex: 1 }}>{q}</AppText>
              </View>
            ))}
          </Card>

          <SectionHead icon="document-text-outline" color={t.lane} title="Papers and steps" style={styles.head} />
          <SellSteps region={region} ready={ready} onToggle={toggle} />

          <SectionHead
            icon="newspaper-outline"
            color={t.lane}
            title="Your ad"
            sub="Written from your car and your checks. Add your own words after you paste it."
            style={styles.head}
          />
          <Card>
            <View style={[styles.ad, { backgroundColor: t.sunken }]}>
              <AppText raw selectable>
                {ad}
              </AppText>
            </View>
            <Button
              label="Copy the ad"
              icon="copy-outline"
              kind="secondary"
              onPress={async () => {
                await Clipboard.setStringAsync(ad);
                Haptics.selectionAsync().catch(() => {});
                track('ad_copied', {});
                showAlert('Copied', 'Paste it where you post your ad.');
              }}
            />
          </Card>

          <SectionHead icon="shield-checkmark-outline" color={t.lane} title="Stay safe" style={styles.head} />
          <Card>
            {SELLING_GUIDE.safety.map((x) => (
              <View key={x} style={styles.line}>
                <Ionicons name="shield-checkmark-outline" size={18} color={t.go} style={{ marginTop: 2 }} />
                <AppText style={{ flex: 1 }}>{x}</AppText>
              </View>
            ))}
          </Card>

          {selling ? (
            <DealForm
              kind="sell"
              start={price}
              notBefore={c.paidOn}
              scroller={scroll}
              onCancel={() => setSelling(false)}
              onSave={(soldPrice, soldOn) => {
                saveSale({ soldPrice, soldOn });
                track('money_saved', { what: 'sold' });
              }}
            />
          ) : (
            <Button
              label="I sold it"
              icon="checkmark-done-outline"
              onPress={() => (keepsBooks ? setSelling(true) : saveSale({ soldOn: today() }))}
            />
          )}
        </>
      )}
    </FormScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxxl },
  head: { marginTop: space.md },
  panel: { gap: space.xs },
  figures: { flexDirection: 'row', gap: space.md, borderTopWidth: 1, marginTop: space.md, paddingTop: space.md },
  figure: { flex: 1, gap: 2 },
  fix: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  line: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  ad: { borderRadius: radius.md, padding: space.lg },
});
