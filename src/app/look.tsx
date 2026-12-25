// Look up a model without adding a car (owner, 2026-12-22): what we know about it, for someone who is only curious or
// still choosing. Nothing is saved. Two ways in: a model from our list (make + entry), or a US model by its official
// name (year + make + model), with NHTSA's data for that year.
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { toGarage } from '@/features/car/CarMissing';
import { track } from '@/analytics/analytics';
import { vehicleClient } from '@/core/api/clients';
import { europeOfCar } from '@/core/europe/europe';
import { tr, trGen } from '@/core/i18n/i18n';
import { manualReport } from '@/core/models/manualReport';
import {
  engineOfCar,
  findModelsByName,
  modelOfUsCar,
  isCatalogModel,
  modelByEntryKey,
  modelOfCar,
  problemsFor,
} from '@/core/models/matchModels';
import { formatDate } from '@/core/region';
import { reportLamps, type LampId } from '@/core/report/lamps';
import type { Powertrain } from '@/core/types';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { fuelLabel } from '@/core/vehicle/labels';
import type { VehicleReport } from '@/core/vehicle/types';
import { carTitle } from '@/db/carsRepository';
import { errorText } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { SectionHead } from '@/design/components/SectionHead';
import { ErrorState, LoadingState } from '@/design/components/States';
import { space, useTheme } from '@/design/tokens';
import { CrashCard, EuRecallsCard, YearlyTestCard } from '@/features/car/EuropeCards';
import { ReportCluster } from '@/features/car/ReportCluster';
import { ProblemAreasCard, RecallsCard, SafetyCard } from '@/features/car/UsReportCards';
import { ModelCard, type ModelCardCar } from '@/features/model/ModelCard';
import { useComplaints, withComplaints } from '@/hooks/useComplaints';
import { useRegion } from '@/hooks/useRegion';
import { setFlags } from '@/state/appFlags';
import { router } from '@/navigation';

type Params = { make?: string; entry?: string; model?: string; year?: string; powertrain?: Powertrain };
type LookCar = ModelCardCar & { body: string | null; report: VehicleReport };

/** The report's facts as a car that isn't saved anywhere. */
const carOf = (report: VehicleReport, modelId: string | null, powertrain: Powertrain): LookCar => ({
  ...report.decode,
  vin: null, // a model, not one car: nothing here comes from a VIN
  powertrain,
  modelId,
  engineId: null,
  report,
});

export default function LookScreen() {
  const p = useLocalSearchParams<Params>();
  const official = !p.entry && p.year && p.make && p.model ? { year: Number(p.year), make: p.make, model: p.model } : null;
  const nhtsa = useQuery({
    queryKey: ['report', { ...official, powertrainHint: p.powertrain }],
    queryFn: () => vehicleClient.getReport({ ...official!, powertrainHint: p.powertrain }),
    enabled: !!official,
    staleTime: 3_600_000,
  });
  const owners = useComplaints(nhtsa.data);
  const car = useMemo(() => {
    if (p.entry) {
      const model = modelByEntryKey(p.make ?? '', p.entry);
      if (!model) return null;
      const report = manualReport({ model, engine: null, year: null, vin: null });
      return carOf(report, isCatalogModel(model) ? null : model.id, report.decode.powertrain);
    }
    if (!nhtsa.data) return null;
    const d = nhtsa.data.decode;
    const report = owners.complaints ? withComplaints(nhtsa.data, owners.complaints) : nhtsa.data;
    const powertrain = p.powertrain ?? d.powertrain;
    return carOf(report, modelOfUsCar({ ...d, powertrain })?.id ?? null, powertrain);
  }, [p.make, p.entry, p.powertrain, nhtsa.data, owners.complaints]);

  if (official && nhtsa.isPending) return <LoadingState label="Looking up the car with NHTSA…" />;
  if (official && nhtsa.isError)
    return <ErrorState title="Couldn’t look up the car" message={errorText(nhtsa.error)} onRetry={() => nhtsa.refetch()} />;
  if (!car) return <ErrorState title="Model not found" message="Go back and pick it from the list." action={toGarage} />;
  // Pulling the page down asks NHTSA again (a US model only: the rest is on the phone).
  const again = official ? { busy: nhtsa.isRefetching, run: () => void nhtsa.refetch() } : null;
  return <Look found={car} params={p} owners={owners} again={again} />;
}

type Anchor = 'model' | 'recalls' | 'complaints' | 'inspection' | 'safety';
const ANCHORS: Anchor[] = ['model', 'recalls', 'complaints', 'inspection', 'safety'];

function Look({
  found,
  params,
  owners,
  again,
}: {
  found: LookCar;
  params: Params;
  owners: ReturnType<typeof useComplaints>;
  again: { busy: boolean; run: () => void } | null;
}) {
  const t = useTheme();
  const region = useRegion();
  const [pick, setPick] = useState<{ engineId: string | null; powertrain: Powertrain }>({ engineId: null, powertrain: found.powertrain });
  const car = { ...found, ...pick };
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const anchors = useRef<Partial<Record<Anchor, number>>>({});
  const mark = useMemo(() => {
    const handlers = {} as Record<Anchor, (e: LayoutChangeEvent) => void>;
    for (const a of ANCHORS)
      handlers[a] = (e) => {
        anchors.current[a] = e.nativeEvent.layout.y;
      };
    return handlers;
  }, []);
  const jump = (a: Anchor) => {
    const y = anchors.current[a];
    if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - space.md), animated: true });
  };

  const page = modelOfCar(car);
  const hasPage = !!page && !page.not_listed;
  useEffect(() => {
    track('model_looked_up', { has_page: hasPage });
  }, [hasPage]);

  // The model as picked: its page, or its entry in the car list (years, engines and bodies, no problems).
  const listed = page ?? (params.entry ? modelByEntryKey(params.make ?? '', params.entry) : null);
  const engine = engineOfCar(car, page);
  const known = page && !page.not_listed ? problemsFor(page, engine?.id ?? null, car.year, car.powertrain).relevant : null;
  const us = car.report.coverage !== 'none';
  const europe = us || region === 'us' ? null : europeOfCar(car);
  const lamps = reportLamps({
    report: car.report,
    europe,
    knownProblems: known ? known.length : null,
    tooNew: !!page?.too_new,
    complaintsLoading: owners.loading,
    modelPageMayFit: !page && findModelsByName(car.make, car.model, car.year).length > 0,
    decimal: region === 'ro' || region === 'eu' ? ',' : '.',
  });
  const onLamp = (id: LampId) => jump(id === 'problems' || (!us && !europe?.recalls) ? 'model' : id === 'crash' ? 'safety' : id);
  const amber = t.scheme === 'light' ? t.text.caution : t.lane;
  const recallColor = lamps[1].state === 'alert' ? t.stop : lamps[1].state === 'lit' ? amber : t.faint;

  const years = listed ? `${listed.years[0]}–${listed.years[1] >= new Date().getFullYear() ? tr('now') : listed.years[1]}` : null;
  const fuels = [...new Set(listed?.engines.map((e) => e.fuel) ?? [])];
  const add = () => {
    setFlags({ adding: 'buy' }); // a car they found, not the one they're selling
    if (params.entry)
      router.push({
        pathname: '/add/model',
        params: { make: params.make!, entry: params.entry, ...(pick.engineId ? { engine: pick.engineId } : {}) },
      });
    else
      router.push({
        pathname: '/add/confirm',
        params: { year: params.year!, make: params.make!, model: params.model!, powertrain: car.powertrain, method: 'ymm' },
      });
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        refreshControl={again ? <RefreshControl refreshing={again.busy} onRefresh={again.run} tintColor={t.brand} /> : undefined}>
        <ReportCluster
          title={carTitle(car)}
          spec={[page?.generation ? trGen(page.generation) : null, us ? null : years, us ? tr(fuelLabel(car.powertrain, region)) : null]}
          vin={null}
          kind={bodyKind(car.body, listed?.body[0] ?? null)}
          lamps={lamps}
          onLamp={onLamp}
        />
        {!us && fuels.length > 1 ? (
          <ChoiceChips
            label="Problems and recalls differ by fuel"
            choices={fuels.map((f) => ({ value: f, label: fuelLabel(f, region) }))}
            value={car.powertrain}
            onChange={(powertrain) => setPick({ engineId: null, powertrain })}
          />
        ) : null}

        <View onLayout={mark.model}>
          <ModelCard car={car} onEngine={(engineId, powertrain) => setPick({ engineId, powertrain })} />
        </View>

        {us ? (
          <>
            <View onLayout={mark.recalls} style={styles.section}>
              <SectionHead
                icon="alert-circle-outline"
                color={recallColor}
                title="Safety recalls"
                sub={car.report.recalls?.length ? tr('{n} for this model year', { n: car.report.recalls.length }) : undefined}
              />
              <RecallsCard report={car.report} />
            </View>
            <View onLayout={mark.complaints} style={styles.section}>
              <SectionHead
                icon="chatbubbles-outline"
                color={car.report.complaints?.total ? amber : t.faint}
                title="Owner complaints"
                sub="Problem areas owners reported to NHTSA. Tap a bar to read what they wrote."
              />
              <ProblemAreasCard report={car.report} loading={owners.loading} onRetry={owners.retry ?? again?.run} />
            </View>
            <View onLayout={mark.safety} style={styles.section}>
              <SectionHead icon="star-outline" color={lamps[3].state === 'good' ? t.go : t.faint} title="Crash test" />
              <SafetyCard report={car.report} />
            </View>
            <AppText variant="caption" tone="muted">
              Recall, complaint and rating data: U.S. National Highway Traffic Safety Administration (NHTSA), as of{' '}
              {formatDate(car.report.fetchedAt, region)}. Not a vehicle history report. Not affiliated with NHTSA or any manufacturer.
            </AppText>
          </>
        ) : europe?.recalls ? (
          <>
            <View onLayout={mark.recalls} style={styles.section}>
              <SectionHead
                icon="alert-circle-outline"
                color={recallColor}
                title="Safety recalls"
                sub={europe.recalls.length ? 'Official EU alerts for this model, all years.' : undefined}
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
            <AppText variant="caption" tone="muted">
              Recalls: European Commission, Safety Gate. Yearly inspection: DVSA, UK, Open Government Licence v3.0. Crash stars: NHTSA, US.
              Not a vehicle history report. Not affiliated with any of them.
            </AppText>
          </>
        ) : null}
      </ScrollView>
      <SafeAreaView edges={{ bottom: 'maximum' }} style={[styles.cta, { backgroundColor: t.surface, borderTopColor: t.border }]}>
        <Button label="Check a car like this" icon="add" onPress={add} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.xl, paddingBottom: space.xxxl },
  section: { gap: space.md },
  cta: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.md, borderTopWidth: StyleSheet.hairlineWidth },
});
