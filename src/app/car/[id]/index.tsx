// Vehicle report (CLAUDE.md §6.3): decode header, recalls, owner-complaint problem areas, crash rating, CTA.
// Cars sold in the US: NHTSA responses stored with the car. Other cars: European data for the model (features/car/EuropeCards).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listingClient, vehicleClient } from '@/core/api/clients';
import { aiIsSample } from '@/core/api/mode';
import { ApiError, type VehicleLookup } from '@/core/api/types';
import { isOnlyLink } from '@/core/listing/onlyLink';
import { listingFlagsForCar } from '@/core/listing/fieldFlags';
import { listingFacts } from '@/core/listing/listingFacts';
import { listingOverall } from '@/core/listing/matchListingFlags';
import type { PriceCheckResult } from '@/core/price/priceCheck';
import { currencySymbol, formatDate, formatNumber, historyLinks, money } from '@/core/region';
import { fuelLabel } from '@/core/vehicle/labels';
import { mergeReport } from '@/core/vehicle/mergeReport';
import { carTitle, type CarRecord } from '@/db/carsRepository';
import { errorText, showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { CarDetailsEditor } from '@/features/car/CarDetailsEditor';
import { FLAG_COLOR, flagTagLabel } from '@/features/car/listingFlagStyle';
import { ProblemAreasCard, RecallsCard, SafetyCard } from '@/features/car/UsReportCards';
import { Divider, Row } from '@/design/components/Row';
import { ErrorState, LoadingState } from '@/design/components/States';
import { Tag } from '@/design/components/Tag';
import { TextField } from '@/design/components/TextField';
import { space, useTheme } from '@/design/tokens';
import { saveFlag } from '@/db/db';
import { ModelCard } from '@/features/model/ModelCard';
import { useKeyboardShown } from '@/hooks/useKeyboardShown';
import { usePremium } from '@/hooks/usePremium';
import { usePriceCheck } from '@/hooks/usePriceCheck';
import { PhotoPermissionError, deleteTempImages, pickScreenshots } from '@/media/photos';
import { getFlags } from '@/state/appFlags';
import { useCar, useDeleteCar, useUpdateCar } from '@/hooks/useCars';
import { useRegion } from '@/hooks/useRegion';
import { infoLine, quoted, tr, trGen } from '@/core/i18n/i18n';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { modelOfCar, engineOfCar, findModelsByName, problemsFor } from '@/core/models/matchModels';
import { track } from '@/analytics/analytics';
import { recallsBucket } from '@/core/analyticsEvents';
import { europeOfCar } from '@/core/europe/europe';
import { firstForYou, type FirstStep } from '@/core/report/firstForYou';
import { reportLamps, type LampId } from '@/core/report/lamps';
import { PartLamp } from '@/design/components/PartLamp';
import { CrashCard, EuRecallsCard, YearlyTestCard } from '@/features/car/EuropeCards';
import { ReportCluster, ToolLamp } from '@/features/car/ReportCluster';
import { SectionHead } from '@/design/components/SectionHead';
import { router } from '@/navigation';
import { isMine, stageOf } from '@/core/deal/deal';
import { MoneyRow } from '@/features/deal/MoneyRow';
import { CheckStart } from '@/features/inspection/CheckStart';
import { useCheckProgress, useStartInspection } from '@/features/inspection/useStartInspection';
import { useFlags } from '@/hooks/useFlags';

const OVERALL = {
  looks_normal: { label: 'Looks normal', color: 'go', icon: 'checkmark-circle' },
  ask_questions: { label: 'Ask questions', color: 'caution', icon: 'help-circle' },
  possible_scam: { label: 'Possible scam', color: 'stop', icon: 'warning' },
} as const;

const FIRST_ICON = {
  listing: 'shield-outline',
  price: 'pricetag-outline',
  model: 'eye-outline',
  papers: 'document-text-outline',
} as const;

type ListingFill = { askingPrice?: number; mileage?: number; mileageUnit?: 'mi' | 'km' };

/** Listing check, pasted text (CLAUDE.md §6.6): instant, on-device matching against our red-flag list. */
function ListingCard({
  car,
  priceResult,
  premium,
  onSave,
  onFill,
  onTyping,
}: {
  car: CarRecord;
  priceResult: PriceCheckResult | null;
  premium: boolean;
  onSave: (text: string | null) => void;
  /** Asking price / mileage read from screenshots, for the fields the user hasn't filled in. */
  onFill: (fields: ListingFill) => void;
  /** The listing box got the keyboard: bring the card into view. */
  onTyping: () => void;
}) {
  // A saved link was never an ad we could check: open the box again instead of a verdict on it.
  const [editing, setEditing] = useState(!car.listingText || isOnlyLink(car.listingText));
  const [text, setText] = useState(car.listingText ?? '');
  const [reading, setReading] = useState(false);
  const [readFrom, setReadFrom] = useState<'ai' | 'sample' | null>(null);
  const [filled, setFilled] = useState<ListingFill | null>(null);
  const matches = listingFlagsForCar(car, priceResult);
  const overall = OVERALL[listingOverall(matches)];
  const onlyLink = isOnlyLink(text);

  // Screenshots of the ad → our server reads the text (Premium, CLAUDE.md §9) → the user checks it, then we match.
  const readScreenshots = async () => {
    if (!premium) {
      router.push({ pathname: '/paywall', params: { placement: 'premium_feature' } });
      return;
    }
    let uris: string[] = [];
    try {
      uris = await pickScreenshots(3);
      if (!uris.length) return;
      setReading(true);
      const r = await listingClient.extractListing(uris);
      setText(r.extracted_text);
      setReadFrom(aiIsSample() ? 'sample' : 'ai');
      setEditing(true);
      const fill: ListingFill = {};
      if (car.askingPrice == null && r.fields.price) fill.askingPrice = r.fields.price;
      if (car.mileage == null && r.fields.mileage) fill.mileage = r.fields.mileage;
      if (Object.keys(fill).length) onFill(fill);
    } catch (e) {
      if (e instanceof PhotoPermissionError)
        showAlert('Permission needed', tr('{message} Turn it on in the iPhone Settings app.', { message: tr(e.message) }));
      else if (e instanceof ApiError && e.code === 'quota_exceeded')
        router.push({ pathname: '/paywall', params: { placement: 'premium_feature' } });
      else showAlert('Couldn’t read the screenshots', errorText(e));
    } finally {
      deleteTempImages(uris);
      setReading(false);
    }
  };

  return (
    <Card>
      {editing ? (
        <>
          <Button
            label="Read it from screenshots"
            icon={premium ? 'images-outline' : 'lock-closed-outline'}
            accessibilityHint={premium ? undefined : tr('Premium feature')}
            kind="secondary"
            loading={reading}
            onPress={readScreenshots}
          />
          {readFrom ? (
            <AppText variant="caption" tone={readFrom === 'sample' ? 'caution' : 'muted'}>
              {readFrom === 'sample'
                ? 'Sample text: reading screenshots needs our server, which isn’t switched on yet.'
                : 'Read by AI from your screenshots, which were then deleted. Check the text: AI can misread.'}
            </AppText>
          ) : null}
          <TextField
            label="Or paste the listing text"
            multiline
            value={text}
            onChangeText={setText}
            onFocus={onTyping}
            placeholder={tr('Copy the ad’s description from Facebook Marketplace, Craigslist or a dealer site and paste it here.')}
          />
          {onlyLink ? (
            <AppText variant="label" tone="caution">
              This is only a link, and the app can’t open it. Open the ad, copy its text and paste it here.
            </AppText>
          ) : null}
          <Button
            label={!text.trim() && car.listingText ? 'Remove the listing text' : 'Check the listing'}
            icon={!text.trim() && car.listingText ? 'trash-outline' : 'search'}
            kind="secondary"
            disabled={onlyLink || (!text.trim() && !car.listingText)}
            onPress={() => {
              const saved = text.trim() || null;
              if (!saved) {
                onSave(null);
                setReadFrom(null);
                return;
              }
              track('listing_check_result', {
                overall: listingOverall(listingFlagsForCar({ ...car, listingText: saved }, priceResult)),
                source: readFrom ? 'screenshot' : 'paste',
              });
              onSave(saved);
              setEditing(false);
              const facts = listingFacts(saved, currencySymbol());
              const fill: ListingFill = {};
              if (car.askingPrice == null && facts.price) fill.askingPrice = facts.price;
              if (car.mileage == null && facts.mileage) Object.assign(fill, { mileage: facts.mileage, mileageUnit: facts.mileageUnit });
              const any = Object.keys(fill).length > 0;
              if (any) onFill(fill);
              setFilled(any ? fill : null);
            }}
          />
          {car.listingText ? (
            <Button
              label="Cancel"
              kind="ghost"
              onPress={() => {
                setText(car.listingText ?? '');
                setReadFrom(null);
                setEditing(false);
              }}
            />
          ) : null}
          <AppText variant="caption" tone="muted">
            Pasted text is checked on your phone. Nothing is uploaded.
          </AppText>
        </>
      ) : (
        <>
          <Tag label={overall.label} color={overall.color} icon={overall.icon} />
          {filled ? (
            <AppText variant="label" tone="muted">
              {tr('Filled in from the ad: {facts}', {
                facts: [
                  filled.askingPrice != null ? money(filled.askingPrice) : null,
                  filled.mileage != null ? `${formatNumber(filled.mileage)} ${filled.mileageUnit}` : null,
                ]
                  .filter(Boolean)
                  .join(' · '),
              })}
            </AppText>
          ) : null}
          {matches.length === 0 ? (
            <AppText variant="label" tone="muted">
              No common warning signs in the listing text. Still meet in a safe place and see the title before you pay.
            </AppText>
          ) : (
            matches.map((m) => (
              <View key={m.flag.id} style={{ gap: space.xs }}>
                <Divider />
                <Tag label={flagTagLabel(m)} color={FLAG_COLOR[m.flag.severity]} />
                {m.matched.length ? <AppText variant="bodyStrong">{m.matched.map(quoted).join(', ')}</AppText> : null}
                <AppText variant="label">{m.flag.explanation}</AppText>
                <AppText variant="label" tone="brand">
                  {tr('Ask: {question}', { question: tr(m.flag.ask_seller) })}
                </AppText>
              </View>
            ))
          )}
          {matches.length ? (
            <AppText variant="caption" tone="muted">
              These are common warning signs, not proof of anything. Ask the seller about them.
            </AppText>
          ) : null}
          <Button
            label="Edit the listing text"
            kind="ghost"
            onPress={() => {
              setFilled(null);
              setEditing(true);
            }}
          />
        </>
      )}
    </Card>
  );
}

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
  const remove = useDeleteCar();
  const [refreshing, setRefreshing] = useState(false);
  const premium = usePremium();
  const { result: priceResult, comps } = usePriceCheck(id);
  const region = useRegion();
  const { role, worry } = useFlags();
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

  // §14: once per opening of the report (counts only, no VIN).
  const reportFacts = car.data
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
  if (!car.data) return <ErrorState title="Car not found" message="It may have been removed." />;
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
    } catch (e) {
      showAlert('Couldn’t refresh', errorText(e));
    } finally {
      setRefreshing(false);
    }
  };

  const confirmDelete = () =>
    showAlert('Remove this car?', 'Its checks, notes and photos will be deleted from this phone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await remove.mutateAsync(c.id);
          router.back();
        },
      },
    ]);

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
  const first = role === 'dealer' || selling ? 'quick' : 'full';
  const showMoney = role === 'dealer' || c.paidPrice !== null || (mine && !selling);
  const planRow = mine && !selling; // (a car added to sell has it as the big button)
  // What the buyer said worries them most, on top until it's done. Only for a car they're still deciding on.
  const firstStep =
    role === 'buyer' && !selling && stage === 'looking' && checks && comps.data
      ? firstForYou(worry, {
          checked: progress.checked,
          hasListing: !!c.listingText,
          comparables: comps.data.length,
          knownProblems: known ? known.length : null,
        })
      : null;
  const openPrice = () =>
    premium
      ? router.push({ pathname: '/car/[id]/price', params: { id: c.id } })
      : router.push({ pathname: '/paywall', params: { placement: 'premium_feature' } });
  const openFirst: Record<FirstStep['id'], () => void> = {
    listing: () => jump('listing'),
    price: openPrice,
    model: () => jump('model'),
    papers: () => startInspection('full', progress.checked),
  };
  const openPlan = () => router.push({ pathname: '/car/[id]/sell', params: { id: c.id } });
  const fuel = tr(fuelLabel(c.powertrain, region));
  const engineName = engine ? trGen(engine.name) : c.engineDesc ? tr(trGen(c.engineDesc)) : null;
  const spec = infoLine(
    model ? trGen(model.generation) : c.trim ? trGen(c.trim) : null,
    engineName,
    c.drive ? tr(c.drive) : null,
    engineName?.toLowerCase().includes(fuel.toLowerCase()) ? null : fuel,
  );
  const amber = t.scheme === 'light' ? '#B45309' : t.lane;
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
        title="Listing check"
        sub="Common warning signs in the ad: scams, missing papers, hidden damage."
      />
      <ListingCard
        car={c}
        priceResult={priceResult}
        premium={premium}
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
          lamps={lamps}
          checked={progress.checked}
          total={progress.total}
          onLamp={onLamp}
          onInspect={() => startInspection(checks?.offerQuick ? first : 'full', progress.checked)}
        />
        <CarDetailsEditor car={c} variant="chips" />
        {firstStep ? (
          <Card>
            <Row
              icon={FIRST_ICON[firstStep.id]}
              title={firstStep.title}
              subtitle={firstStep.subtitle}
              right={firstStep.id === 'price' && !premium ? <Ionicons name="lock-closed" size={16} color={t.faint} /> : undefined}
              onPress={openFirst[firstStep.id]}
            />
          </Card>
        ) : null}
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
              <ToolLamp label="Listing" icon="newspaper-outline" hint="Checks the ad for warning signs" onPress={() => jump('listing')} />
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
        {/* Money: for people who trade cars, and for any car already bought. Bought and not sold: how to sell it. */}
        {showMoney || planRow ? (
          <Card>
            {showMoney ? <MoneyRow car={c} onPress={() => router.push({ pathname: '/car/[id]/money', params: { id: c.id } })} /> : null}
            {showMoney && planRow ? <Divider /> : null}
            {planRow ? (
              <Row
                icon="pricetags-outline"
                title={stage === 'sold' ? 'After the sale' : 'Get it ready to sell'}
                subtitle={stage === 'sold' ? 'The last papers to sort' : 'What to sort first, papers, questions and your ad'}
                onPress={openPlan}
              />
            ) : null}
          </Card>
        ) : null}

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
                          ? 'Official EU alerts for this model and year. A dealer can tell you if yours were fixed, and does it for free.'
                          : 'Official EU alerts for this model and year. Ask for proof they were fixed: recall repairs are free at dealers.'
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
                          ? '{n} for this model year. A dealer can tell you if yours were fixed, and does it for free.'
                          : '{n} for this model year. Ask for proof each was fixed: recall repairs are free at dealers.',
                        { n: report.recalls.length },
                      )
                    : undefined
                }
              />
              <RecallsCard recalls={report.recalls} />
            </View>
            <View onLayout={mark.complaints} style={styles.section}>
              <SectionHead
                icon="chatbubbles-outline"
                color={report.complaints?.total ? amber : t.faint}
                title="Owner complaints"
                sub="Problem areas owners reported to NHTSA. Tap a bar to read what they wrote."
              />
              <ProblemAreasCard report={report} />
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
        <Pressable accessibilityRole="button" onPress={confirmDelete} style={({ pressed }) => [styles.remove, pressed && { opacity: 0.6 }]}>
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
