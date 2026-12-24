// Vehicle report (CLAUDE.md §6.3): decode header, recalls, owner-complaint problem areas, crash rating, CTA.
// Cars sold in the US: NHTSA responses stored with the car. Other cars: European data for the model (features/car/EuropeCards).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CarMissing } from '@/features/car/CarMissing';
import { vehicleClient } from '@/core/api/clients';
import { type VehicleLookup } from '@/core/api/types';
import { formatDate, historyLinks } from '@/core/region';
import { fuelLabel } from '@/core/vehicle/labels';
import { mergeReport } from '@/core/vehicle/mergeReport';
import { carTitle } from '@/db/carsRepository';
import { errorText, showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { CarDetailsEditor } from '@/features/car/CarDetailsEditor';
import { ProblemAreasCard, RecallsCard, SafetyCard } from '@/features/car/UsReportCards';
import { Divider, Row } from '@/design/components/Row';
import { LoadingState } from '@/design/components/States';
import { space, useTheme } from '@/design/tokens';
import { saveFlag } from '@/db/db';
import { ListingCard } from '@/features/listing/ListingCard';
import { ModelCard } from '@/features/model/ModelCard';
import { useKeyboardShown } from '@/hooks/useKeyboardShown';
import { usePremium } from '@/hooks/usePremium';
import { usePriceCheck } from '@/hooks/usePriceCheck';
import { getFlags } from '@/state/appFlags';
import { useCar, useCars, useDeleteCar, useUpdateCar } from '@/hooks/useCars';
import { useRegion } from '@/hooks/useRegion';
import { tr, trGen } from '@/core/i18n/i18n';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { modelOfCar, engineOfCar, findModelsByName, problemsFor } from '@/core/models/matchModels';
import { track } from '@/analytics/analytics';
import { recallsBucket } from '@/core/analyticsEvents';
import { europeOfCar } from '@/core/europe/europe';
import { reportLamps, type LampId } from '@/core/report/lamps';
import { PartLamp } from '@/design/components/PartLamp';
import { CrashCard, EuRecallsCard, YearlyTestCard } from '@/features/car/EuropeCards';
import { useCarPhoto } from '@/features/car/useCarPhoto';
import { ReportCluster, ToolLamp } from '@/features/car/ReportCluster';
import { SectionHead } from '@/design/components/SectionHead';
import { router } from '@/navigation';
import { isMine, resellsCars, stageOf } from '@/core/deal/deal';
import { MoneyRow } from '@/features/deal/MoneyRow';
import { CheckStart } from '@/features/inspection/CheckStart';
import { useCheckProgress, useStartInspection } from '@/features/inspection/useStartInspection';
import { useComplaints, withComplaints } from '@/hooks/useComplaints';
import { useFlags } from '@/hooks/useFlags';

/** Official history checks for the region (the UK's MOT); for a US car picked by name, how to see its official data. */
function HistoryCard({ hasVin, us }: { hasVin: boolean; us: boolean }) {
  const t = useTheme();
  const region = useRegion();
  const links = historyLinks(region);
  return (
    <Card>
      {links.map((l, i) => (
        <View key={l.url} style={{ gap: space.sm }}>
          {i > 0 ? <Divider /> : null}
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${tr(l.label)}. ${tr(l.note)}`}
            onPress={() => Linking.openURL(l.url)}
            style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.7 }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="bodyStrong">{l.label}</AppText>
              <AppText variant="caption" tone="muted">
                {l.note}
              </AppText>
            </View>
            <Ionicons name="open-outline" size={18} color={t.brand} />
          </Pressable>
        </View>
      ))}
      {!us && region === 'us' && !hasVin ? (
        <>
          <AppText variant="label">
            Is it a US car? Check it by VIN to see its official recalls, owner complaints and crash-test ratings.
          </AppText>
          <Button label="Check it by VIN" kind="secondary" icon="barcode-outline" onPress={() => router.push('/add/vin')} />
        </>
      ) : null}
    </Card>
  );
}

const ANCHORS = ['recalls', 'complaints', 'inspection', 'model', 'safety', 'listing', 'history'] as const;
type Anchor = (typeof ANCHORS)[number];

export default function CarReport() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const car = useCar(id);
  const update = useUpdateCar(id);
  const askPhoto = useCarPhoto(car.data);
  const resells = resellsCars(useCars().data ?? []);
  const remove = useDeleteCar();
  const [refreshing, setRefreshing] = useState(false);
  const premium = usePremium();
  const { result: priceResult } = usePriceCheck(id);
  const region = useRegion();
  const { quickFirst } = useFlags();
  const checks = useCheckProgress(car.data);
  const startInspection = useStartInspection(car.data);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const anchors = useRef<Partial<Record<Anchor, number>>>({});
  // One onLayout handler per section, made once (only called on layout, never during render).
  const mark = useMemo(() => {
    const handlers = {} as Record<Anchor, (e: LayoutChangeEvent) => void>;
    for (const a of ANCHORS)
      handlers[a] = (e) => {
        anchors.current[a] = e.nativeEvent.layout.y;
      };
    return handlers;
  }, []);
  // While typing: hide the bottom button. Only the listing box jumps the report to the listing card (a big multi-line
  // box); other fields (price, mileage) are kept above the keyboard by the ScrollView itself. Jumping on every
  // keyboard threw the price field off screen (phone test 2026-12-07).
  const typing = useKeyboardShown();
  const jump = (a: Anchor) => {
    const y = anchors.current[a];
    if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - space.md), animated: true });
  };
  const loaded = !!car.data;
  // The owner complaints arrive after the rest of the report, and are then kept with the car.
  const owners = useComplaints(car.data?.report);
  const saveReport = update.mutate;
  useEffect(() => {
    if (owners.complaints && car.data?.report?.complaintsAsk) saveReport({ report: withComplaints(car.data.report, owners.complaints) });
  }, [owners.complaints, car.data?.report, saveReport]);

  // §14: once per opening of the report (counts only, no VIN).
  const reportFacts =
    car.data && !owners.loading
      ? `${recallsBucket(car.data.report?.recalls?.length)}|${(car.data.report?.complaints?.total ?? 0) > 0}|${car.data.report?.coverage ?? 'nhtsa'}`
      : null;
  useEffect(() => {
    if (!reportFacts) return;
    const [recalls_count, hasComplaints, coverage] = reportFacts.split('|');
    track('vehicle_report_viewed', { recalls_count, has_complaints: hasComplaints === 'true', coverage: coverage as 'nhtsa' | 'none' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, !!reportFacts]);

  // Paywall placement 1 (CLAUDE.md §9): once, after the first vehicle report. Dismissible. Only while the report is the
  // screen in front: someone who already started the inspection must not get it on top of a check.
  useFocusEffect(
    useCallback(() => {
      if (!loaded || premium || getFlags().firstPaywallShown) return;
      const timer = setTimeout(() => {
        saveFlag('firstPaywallShown', true);
        router.push({ pathname: '/paywall', params: { placement: 'first_report' } });
      }, 1200);
      return () => clearTimeout(timer);
    }, [loaded, premium]),
  );

  if (car.isPending) return <LoadingState label="Opening…" />;
  if (!car.data) return <CarMissing query={car} />;
  const c = car.data;
  const report = c.report;

  const refresh = async () => {
    setRefreshing(true);
    try {
      const lookup: VehicleLookup = c.vin
        ? { vin: c.vin }
        : { year: c.year!, make: c.make!, model: c.model!, powertrainHint: c.powertrain };
      const fresh = await vehicleClient.getReport(lookup);
      await update.mutateAsync({ report: mergeReport(report, fresh) });
      owners.retry?.();
    } catch (e) {
      showAlert('Couldn’t refresh', errorText(e));
    } finally {
      setRefreshing(false);
    }
  };

  const confirmDelete = () =>
    showAlert(
      'Remove this car?',
      c.paidPrice !== null
        ? 'Its checks, notes, photos and numbers will be deleted from this phone. What it earned is no longer counted in your profit.'
        : 'Its checks, notes and photos will be deleted from this phone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await remove.mutateAsync(c.id);
            router.back();
          },
        },
      ],
    );

  // Instrument cluster (design B): the model's known problems for this engine/year + NHTSA's recalls, complaints, rating.
  const model = modelOfCar(c);
  const engine = engineOfCar(c, model);
  const known = model && !model.not_listed ? problemsFor(model, engine?.id ?? null, c.year, c.powertrain).relevant : null;
  const us = !!report && report.coverage !== 'none';
  // Outside NHTSA's coverage: European data for the model. A US buyer who picked the car by name gets the VIN hint instead.
  const europe = report && !us && region !== 'us' ? europeOfCar(c) : null;
  const lamps = reportLamps({
    report: report ?? null,
    europe,
    knownProblems: known ? known.length : null,
    tooNew: !!model?.too_new,
    complaintsLoading: owners.loading,
    modelPageMayFit: !model && findModelsByName(c.make, c.model, c.year).length > 0,
    decimal: region === 'ro' || region === 'eu' ? ',' : '.',
  });
  // Not on one of our pages (or a US car without its VIN): there's nothing to open but the model or the VIN hint.
  const onLamp = (id: LampId) =>
    jump(id === 'problems' ? 'model' : !us && !europe ? 'history' : europe && !europe.recalls ? 'model' : id === 'crash' ? 'safety' : id);
  const progress = checks?.full ?? { checked: 0, total: 0 };
  // The user's own car, or one in their stock: advice for the owner, not "ask the seller". A car added to sell has no
  // verdict or listing check at all, but a selling plan.
  const mine = isMine(c);
  const selling = c.purpose === 'sell';
  const stage = stageOf(c);
  const first = quickFirst || selling ? 'quick' : 'full'; // the way they checked last time
  const planRow = mine && !selling; // (a car added to sell has it as the big button)
  const openPrice = () =>
    premium
      ? router.push({ pathname: '/car/[id]/price', params: { id: c.id } })
      : router.push({ pathname: '/paywall', params: { placement: 'premium_feature' } });
  const openPlan = () => router.push({ pathname: '/car/[id]/sell', params: { id: c.id } });
  // Money: the most to pay for one to resell, or what a car of yours cost and brings. Bought and not sold: how to sell it.
  // Someone buying a car to drive never needs it, so it waits at the bottom until they own the car or used it before.
  const moneyFirst = stage !== 'looking' || resells;
  const moneyCard =
    stage === 'passed' ? null : (
      <Card>
        <MoneyRow car={c} onPress={() => router.push({ pathname: '/car/[id]/money', params: { id: c.id } })} />
        {planRow ? <Divider /> : null}
        {planRow ? (
          <Row
            icon="pricetags-outline"
            title={stage === 'sold' ? 'After the sale' : 'Get it ready to sell'}
            subtitle={stage === 'sold' ? 'The last papers to sort' : 'What to sort first, papers, questions and your ad'}
            onPress={openPlan}
          />
        ) : null}
      </Card>
    );
  const fuel = tr(fuelLabel(c.powertrain, region));
  const engineName = engine ? trGen(engine.name) : c.engineDesc ? tr(trGen(c.engineDesc)) : null;
  const spec = [
    model ? trGen(model.generation) : c.trim ? trGen(c.trim) : null,
    engineName,
    c.drive ? tr(c.drive) : null,
    engineName?.toLowerCase().includes(fuel.toLowerCase()) ? null : fuel,
  ];
  const amber = t.scheme === 'light' ? t.text.caution : t.lane;
  const recallColor = lamps[1].state === 'alert' ? t.stop : lamps[1].state === 'lit' ? amber : t.faint;
  const modelCard = (
    <ModelCard
      car={c}
      mine={mine}
      onEngine={(engineId, powertrain) => update.mutate({ engineId, powertrain })}
      onChooseModel={() => router.push({ pathname: '/add/model', params: { carId: c.id } })}
    />
  );
  const listing = selling ? null : (
    <View onLayout={mark.listing} style={styles.section}>
      <SectionHead
        icon="newspaper-outline"
        color={t.lane}
        title="Ad check"
        sub="Common warning signs in the ad: scams, missing papers, hidden damage."
      />
      <ListingCard
        car={c}
        priceResult={priceResult}
        onSave={(text) => update.mutate({ listingText: text })}
        onFill={(fields) => update.mutate(fields)}
        onTyping={() => setTimeout(() => jump('listing'), 250)}
      />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        // Nothing to fetch for cars outside NHTSA's coverage, so no pull-down there.
        refreshControl={
          report?.coverage === 'none' ? undefined : <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.brand} />
        }>
        <ReportCluster
          title={carTitle(c)}
          spec={spec}
          vin={c.vin}
          kind={bodyKind(c.body, model?.body[0] ?? null)}
          photo={c.photoUri}
          onPhoto={askPhoto}
          lamps={lamps}
          checked={progress.checked}
          total={progress.total}
          onLamp={onLamp}
          onInspect={() => startInspection(checks?.offerQuick ? first : 'full', progress.checked)}
        />
        <CarDetailsEditor car={c} variant="chips" />
        <View style={styles.tools}>
          <ToolLamp
            label="Price"
            icon="pricetag-outline"
            locked={!premium}
            hint="Compares the asking price with similar listings"
            onPress={openPrice}
          />
          <ToolLamp
            label="Parts"
            art={<PartLamp id="brakes" size={30} bare />}
            hint="Well-known brands for this car, from budget to premium"
            disabled={!c.make || !c.model}
            onPress={() => router.push({ pathname: '/parts', params: { carId: c.id } })}
          />
          {selling ? (
            <ToolLamp label="Plan" icon="list-outline" hint="What to sort, papers and your ad" onPress={openPlan} />
          ) : (
            <>
              <ToolLamp label="Ad" icon="newspaper-outline" hint="Checks the ad for warning signs" onPress={() => jump('listing')} />
              <ToolLamp
                label="Verdict"
                icon="speedometer-outline"
                disabled={!c.verdict && progress.checked === 0}
                hint={c.verdict || progress.checked ? 'Opens the verdict' : 'Appears once you start the inspection'}
                onPress={() => router.push({ pathname: '/car/[id]/verdict', params: { id: c.id } })}
              />
            </>
          )}
        </View>
        {moneyFirst ? moneyCard : null}

        {report && report.coverage === 'none' ? (
          <>
            <View onLayout={mark.model}>{modelCard}</View>
            {europe?.recalls ? (
              <>
                <View onLayout={mark.recalls} style={styles.section}>
                  <SectionHead
                    icon="alert-circle-outline"
                    color={recallColor}
                    title="Safety recalls"
                    sub={
                      europe.recalls.length
                        ? mine
                          ? 'Official EU alerts for this model and year. A dealer can tell you if yours were fixed, and usually does it for free.'
                          : 'Official EU alerts for this model and year. Ask for proof they were fixed: recall repairs are usually free at dealers.'
                        : undefined
                    }
                  />
                  <EuRecallsCard recalls={europe.recalls} />
                </View>
                {europe.inspection ? (
                  <View onLayout={mark.inspection} style={styles.section}>
                    <SectionHead
                      icon="clipboard-outline"
                      color={lamps[2].state === 'lit' ? amber : t.brand}
                      title="At the yearly inspection"
                      sub="How many fail the first time, and what fails."
                    />
                    <YearlyTestCard stat={europe.inspection} />
                  </View>
                ) : null}
                <View onLayout={mark.safety} style={styles.section}>
                  <SectionHead icon="star-outline" color={lamps[3].state === 'good' ? t.go : t.faint} title="Crash test" />
                  <CrashCard crash={europe.crash} />
                </View>
              </>
            ) : null}
            {historyLinks(region).length || (region === 'us' && !c.vin) ? (
              <View onLayout={mark.history} style={styles.section}>
                <SectionHead
                  icon="document-text-outline"
                  color={t.brand}
                  title={historyLinks(region).length ? 'History' : 'Recalls and ratings'}
                />
                <HistoryCard hasVin={!!c.vin} us={false} />
              </View>
            ) : null}
            {listing}
            {europe?.recalls ? (
              <AppText variant="caption" tone="muted">
                Recalls: European Commission, Safety Gate. Yearly inspection: DVSA, UK, Open Government Licence v3.0. Crash stars: NHTSA,
                US. Not a vehicle history report. Not affiliated with any of them.
              </AppText>
            ) : null}
          </>
        ) : report ? (
          <>
            <View onLayout={mark.recalls} style={styles.section}>
              <SectionHead
                icon="alert-circle-outline"
                color={recallColor}
                title="Safety recalls"
                sub={
                  report.recalls?.length
                    ? tr(
                        mine
                          ? '{n} for this model year. A dealer can tell you if yours were fixed, and usually does it for free.'
                          : '{n} for this model year. Ask for proof each was fixed: recall repairs are usually free at dealers.',
                        { n: report.recalls.length },
                      )
                    : undefined
                }
              />
              <RecallsCard report={report} />
            </View>
            <View onLayout={mark.complaints} style={styles.section}>
              <SectionHead
                icon="chatbubbles-outline"
                color={report.complaints?.total ? amber : t.faint}
                title="Owner complaints"
                sub="Problem areas owners reported to NHTSA. Tap a bar to read what they wrote."
              />
              <ProblemAreasCard report={report} loading={owners.loading} onRetry={owners.retry ?? refresh} />
            </View>
            <View onLayout={mark.model}>{modelCard}</View>
            <View onLayout={mark.safety} style={styles.section}>
              <SectionHead icon="star-outline" color={lamps[3].state === 'good' ? t.go : t.faint} title="Crash test" />
              <SafetyCard report={report} />
            </View>
            {historyLinks(region).length ? (
              // A car imported from the US still has a history here (MOT).
              <View style={styles.section}>
                <SectionHead icon="document-text-outline" color={t.brand} title="History" />
                <HistoryCard hasVin={!!c.vin} us />
              </View>
            ) : null}
            {listing}
            <AppText variant="caption" tone="muted">
              Recall, complaint and rating data: U.S. National Highway Traffic Safety Administration (NHTSA), as of{' '}
              {formatDate(report.fetchedAt, region)}. Not a vehicle history report. Not affiliated with NHTSA or any manufacturer.
            </AppText>
          </>
        ) : (
          <AppText tone="muted">No report saved yet. Pull down to load it.</AppText>
        )}
        {moneyFirst ? null : moneyCard}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Remove from garage')}
          onPress={confirmDelete}
          style={({ pressed }) => [styles.remove, pressed && { opacity: 0.6 }]}>
          <Ionicons name="trash-outline" size={16} color={t.faint} />
          <AppText variant="label" tone="faint">
            Remove from garage
          </AppText>
        </Pressable>
      </ScrollView>
      {typing || (stage === 'sold' && !selling) ? null : (
        <SafeAreaView edges={{ bottom: 'maximum' }} style={[styles.cta, { backgroundColor: t.surface, borderTopColor: t.border }]}>
          {selling ? (
            <Button label={stage === 'sold' ? 'After the sale' : 'Get it ready to sell'} icon="pricetags-outline" onPress={openPlan} />
          ) : checks ? (
            <CheckStart progress={checks} first={first} onStart={startInspection} />
          ) : null}
        </SafeAreaView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.xl, paddingBottom: space.xxxl },
  section: { gap: space.md },
  tools: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.xs },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 },
  remove: { flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'flex-start', minHeight: 44 },
  cta: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.md, borderTopWidth: StyleSheet.hairlineWidth },
});
