// Pick a car from our model database: make → model generation → engine → year (CLAUDE.md §20.2). Works for any
// country. With a VIN, we pre-fill what the VIN tells us (make, VW-group model code, year). With carId, it attaches
// a model/engine to an existing car instead of creating one. With for=parts, it picks a car for the parts guide
// (nothing is saved to the garage) and swaps itself for that car's parts.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import type { CarModel, Engine } from '@/core/data/knowledgeSchema';
import { manualReport } from '@/core/models/manualReport';
import { BODY_TYPES, type BodyType, type CatalogModel } from '@/core/data/catalog';
import {
  catalogAsModel,
  engineYearsLabel,
  findModelsByVin,
  isCatalogModel,
  listAllMakes,
  modelPagesForMake,
  modelTitle,
  isFuelOnlyEngine,
  otherModelsForMake,
  yearsFor,
} from '@/core/models/matchModels';
import { partsCarToParams } from '@/core/parts/params';
import { partsCarTitle, type PartsCar } from '@/core/parts/parts';
import type { Powertrain } from '@/core/types';
import { carTitle } from '@/db/carsRepository';
import { saveLastPartsCar, useLastPartsCar } from '@/features/parts/usePartsCar';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { BodyChoice } from '@/features/add/BodyChoice';
import { YearChoice } from '@/features/add/YearChoice';
import { EngineChoice, engineDescription, type EngineValue } from '@/features/add/EngineChoice';
import { fuelLabel } from '@/core/vehicle/labels';
import { useRegion } from '@/hooks/useRegion';
import { AppText } from '@/design/components/AppText';
import { FormScroll } from '@/design/components/FormScroll';
import { Button } from '@/design/components/Button';
import { CarHeader } from '@/design/components/CarHeader';
import { TextField } from '@/design/components/TextField';
import { minTouch, radius, space, useTheme } from '@/design/tokens';
import { type } from '@/design/typography';
import { CarDetailsForm, EMPTY_DETAILS, useDetailsValues } from '@/features/add/CarDetailsForm';
import { useCar, useCars, useCreateCar, useUpdateCar } from '@/hooks/useCars';
import { tr, trGen } from '@/core/i18n/i18n';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { track } from '@/analytics/analytics';

type Step = 'make' | 'model' | 'engine' | 'year' | 'fuel' | 'save' | 'manual';

const FUELS = [
  { value: 'gas', label: 'Petrol / gas' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'ev', label: 'Electric' },
] as const;

/** Where a row sits in its group: rows of one group share borders, so a list reads as one list, not a pile of boxes. */
type Pos = 'only' | 'first' | 'middle' | 'last';
const posOf = (i: number, n: number): Pos => (n === 1 ? 'only' : i === 0 ? 'first' : i === n - 1 ? 'last' : 'middle');
const POS_STYLE: Record<Pos, object> = {
  only: {},
  first: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  middle: { borderRadius: 0, marginTop: -1 },
  last: { borderTopLeftRadius: 0, borderTopRightRadius: 0, marginTop: -1 },
};

function Row({
  title,
  subtitle,
  onPress,
  highlight,
  pos = 'only',
}: {
  title: string;
  subtitle?: string;
  onPress: () => void;
  highlight?: boolean;
  pos?: Pos;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle]
        .filter((x): x is string => !!x)
        .map((x) => tr(x))
        .join(', ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        POS_STYLE[pos],
        { borderColor: highlight ? t.brand : t.border, backgroundColor: pressed ? t.sunken : t.surface },
        highlight && { zIndex: 1 },
      ]}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={t.faint} />
    </Pressable>
  );
}

const yearsLabel = (m: CarModel) => `${m.years[0]}–${m.years[1] >= new Date().getFullYear() ? tr('now') : m.years[1]}`;

export default function PickModel() {
  const t = useTheme();
  const region = useRegion();
  const p = useLocalSearchParams<{ vin?: string; carId?: string; for?: string }>();
  const attachCar = useCar(p.carId);
  const attaching = !!p.carId;
  const forParts = p.for === 'parts';
  const nav = useNavigation();
  const qc = useQueryClient();
  // Parts mode: the garage's cars and the last picked car as one-tap choices.
  const savedCars = useCars();
  const lastParts = useLastPartsCar();
  useEffect(() => {
    if (forParts) nav.setOptions({ title: tr('Parts for your car') });
  }, [forParts, nav]);
  const vinMatch = useMemo(() => (p.vin ? findModelsByVin(p.vin) : null), [p.vin]);

  const only = vinMatch && vinMatch.candidates.length === 1 ? vinMatch.candidates[0] : null;
  const [step, setStep] = useState<Step>(only ? 'engine' : vinMatch?.make ? 'model' : 'make');
  const [make, setMake] = useState<string | null>(only?.make ?? vinMatch?.make ?? null);
  const [model, setModel] = useState<CarModel | null>(only);
  const [engine, setEngine] = useState<Engine | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [details, setDetails] = useState(EMPTY_DETAILS);
  const values = useDetailsValues(details);
  const [manual, setManual] = useState({
    make: '',
    model: '',
    year: '',
    // Body types the picked model came in (from the car list); the user picks one only if there are several.
    bodies: [...BODY_TYPES] as BodyType[],
    body: null as BodyType | null,
    engine: { engine: null, fuel: 'gas', size: null } as EngineValue,
  });
  // Model-page cars: the body, asked only when the generation came in several (e.g. sedan and estate).
  const [pageBody, setPageBody] = useState<BodyType | null>(null);
  // The name picked on the save screen, kept per page (another page starts with none).
  const [namePick, setNamePick] = useState<{ id: string; name: string } | null>(null);
  // Engine "Not sure" on a model whose engines use different fuels: which fuel (decides the checks that apply).
  const [unsureFuel, setUnsureFuel] = useState<Powertrain | null>(null);
  const create = useCreateCar();
  const update = useUpdateCar(p.carId ?? '');

  const vinCandidates = new Set(vinMatch?.candidates.map((m) => m.id) ?? []);
  const s = search.trim().toLowerCase();

  const openCar = (id: string) => {
    if (router.canDismiss()) router.dismissAll();
    router.push({ pathname: '/car/[id]', params: { id } });
  };

  /** Parts mode: remember the car and show its parts in place of the picker. */
  const showParts = async (car: PartsCar) => {
    await saveLastPartsCar(car, qc);
    router.replace({ pathname: '/parts', params: partsCarToParams(car) });
  };
  const pickedForParts = (m: CarModel, e: Engine | null, y: number | null, fuel: Powertrain | null): PartsCar => ({
    make: m.make,
    model: m.model,
    generation: m.generation || null,
    year: y,
    powertrain: e?.fuel ?? fuel ?? m.engines[0].fuel,
    engine: e && !isFuelOnlyEngine(e.name) ? e.name : null,
    body: m.body[0] ?? null,
  });
  // "Not sure" of the engine on a model with petrol and diesel (etc.): the fuel decides which parts apply.
  const needsFuel = (m: CarModel, e: Engine | null) => !e && new Set(m.engines.map((x) => x.fuel)).size > 1;

  const pickYear = (m: CarModel, e: Engine | null) => {
    if (attaching) {
      update.mutate({ modelId: m.id, engineId: e?.id ?? null, ...(e ? { powertrain: e.fuel } : {}) }, { onSuccess: () => router.back() });
      return;
    }
    const vinYear = vinMatch?.year;
    const [from, to] = yearsFor(m, e);
    if (vinYear && vinYear >= from && vinYear <= to) {
      setYear(vinYear);
      setStep('save');
    } else setStep('year');
  };

  // A page can cover several names ("Hyundai / Kia", "3008 / 5008"): the car is saved under the ones the user means.
  const pageMakes = model ? model.make.split(' / ').map((x) => x.trim()) : [];
  const pickedMake = make && pageMakes.length > 1 ? (pageMakes.find((m) => m === make.split(' / ')[0]) ?? null) : null;
  const pageNames = model && !isCatalogModel(model) ? model.model.split(' / ').map((x) => x.trim()) : [];
  const pageName = namePick && model && namePick.id === model.id ? namePick.name : null;
  const setPageName = (name: string) => model && setNamePick({ id: model.id, name });

  const save = async () => {
    if (!model) return;
    const listed = isCatalogModel(model);
    const report = manualReport({
      model,
      engine,
      year,
      vin: p.vin ?? null,
      body: pageBody,
      powertrain: engine ? null : unsureFuel,
      makeName: pickedMake,
      modelName: pageNames.length > 1 ? pageName : null,
    });
    const id = await create.mutateAsync({
      report,
      modelId: listed ? null : model.id,
      engineId: listed ? null : (engine?.id ?? null),
      ...values,
    });
    track('car_added', { method: 'model_list', powertrain: report.decode.powertrain, has_report: false });
    openCar(id);
  };

  const saveManual = async () => {
    const report = manualReport({
      make: manual.make.trim(),
      modelName: manual.model.trim(),
      year: Number(manual.year) || null,
      powertrain: manual.engine.fuel,
      engineDesc: engineDescription(manual.engine),
      body: manual.body,
      vin: p.vin ?? null,
    });
    const id = await create.mutateAsync({ report, ...values });
    track('car_added', { method: 'model_list', powertrain: report.decode.powertrain, has_report: false });
    openCar(id);
  };

  const header = (title: string, overline?: string) => (
    <View style={styles.header}>
      {overline ? (
        <AppText variant="overline" tone="muted">
          {overline}
        </AppText>
      ) : null}
      <AppText variant="title">{title}</AppText>
      {p.vin && step !== 'manual' ? (
        <AppText variant="caption" tone="muted">
          {vinMatch?.make
            ? vinMatch.year
              ? tr('From the VIN: {make}, probably {year}. Please confirm.', { make: vinMatch.make, year: vinMatch.year })
              : tr('From the VIN: {make}. Please confirm.', { make: vinMatch.make })
            : 'We couldn’t read the make from this VIN. Pick it below.'}
        </AppText>
      ) : null}
    </View>
  );

  const searchBox = (placeholder: string) => (
    <View style={[styles.search, { backgroundColor: t.surface, borderColor: t.border }]}>
      <Ionicons name="search" size={18} color={t.muted} />
      <TextInput
        returnKeyType="search"
        submitBehavior="blurAndSubmit"
        value={search}
        onChangeText={setSearch}
        placeholder={tr(placeholder)}
        placeholderTextColor={t.faint}
        autoCorrect={false}
        accessibilityLabel={tr(placeholder)}
        style={[type.body, { flex: 1, color: t.ink, paddingVertical: space.sm }]}
      />
    </View>
  );

  const notListed = (
    <Button
      label="My car isn’t listed"
      kind="ghost"
      onPress={() => {
        setManual((m) => ({
          ...m,
          make: make?.split(' / ')[0] ?? m.make,
          model: '',
          bodies: [...BODY_TYPES],
          body: null,
          engine: { engine: null, fuel: 'gas', size: null },
        }));
        setStep('manual');
      }}
    />
  );

  // Parts mode, make step: the last picked car and the garage's cars, one tap away.
  const garage = (savedCars.data ?? []).filter((c) => c.make && c.model);
  const last = lastParts.data;
  const lastIsSaved = !!last && garage.some((c) => partsCarTitle(last) === carTitle({ year: c.year, make: c.make, model: c.model }));
  const partsQuickPicks =
    (last && !lastIsSaved) || garage.length ? (
      <View style={{ marginBottom: space.sm }}>
        <AppText variant="overline" tone="muted" style={styles.labelGap}>
          Your cars
        </AppText>
        {last && !lastIsSaved ? (
          <Row
            pos={posOf(0, garage.length + 1)}
            title={partsCarTitle(last)}
            subtitle={[last.generation ? trGen(last.generation) : null, last.engine].filter(Boolean).join(' · ') || undefined}
            highlight
            onPress={() => router.replace({ pathname: '/parts', params: partsCarToParams(last) })}
          />
        ) : null}
        {garage.map((c, i) => (
          <Row
            key={c.id}
            pos={posOf(i + (last && !lastIsSaved ? 1 : 0), garage.length + (last && !lastIsSaved ? 1 : 0))}
            title={carTitle({ year: c.year, make: c.make, model: c.model })}
            subtitle={[c.trim ? trGen(c.trim) : null, c.engineDesc].filter(Boolean).join(' · ') || undefined}
            onPress={() => router.replace({ pathname: '/parts', params: { carId: c.id } })}
          />
        ))}
        <AppText variant="overline" tone="muted" style={styles.groupLabel}>
          Or pick another car
        </AppText>
      </View>
    ) : null;

  if (step === 'make') {
    const makes = listAllMakes().filter((m) => !s || m.toLowerCase().includes(s));
    return (
      <FlatList
        key="makes"
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={styles.flatList}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.md }}>
            {header('Which make?', forParts ? 'Pick your car' : attaching ? 'Choose the model' : 'Add a car')}
            {forParts && !s ? partsQuickPicks : null}
            {searchBox('Search makes')}
          </View>
        }
        data={makes}
        keyExtractor={(x) => x}
        renderItem={({ item, index }) => (
          <Row
            pos={posOf(index, makes.length)}
            title={item}
            onPress={() => {
              setMake(item);
              setSearch('');
              setStep('model');
            }}
          />
        )}
        ListFooterComponent={attaching ? undefined : notListed}
      />
    );
  }

  if (step === 'model' && make) {
    const models = modelPagesForMake(make)
      .filter((m) => !s || `${m.model} ${m.generation}`.toLowerCase().includes(s))
      .sort((a, b) => Number(vinCandidates.has(b.id)) - Number(vinCandidates.has(a.id)));
    // Every other model of the make, from the catalog: picked by name, then year and fuel (no model page yet).
    // (Not when choosing the model for a saved car: only model pages can be linked to it.)
    const others = attaching ? [] : otherModelsForMake(make).filter((n) => !s || n.name.toLowerCase().includes(s));
    type Item = { kind: 'page'; model: CarModel } | { kind: 'label'; text: string } | { kind: 'name'; name: CatalogModel };
    const items: Item[] = [
      ...(models.length ? [{ kind: 'label' as const, text: tr('With known problems and checks') }] : []),
      ...models.map((m) => ({ kind: 'page' as const, model: m })),
      ...(others.length
        ? [{ kind: 'label' as const, text: models.length ? tr('Other {make} models', { make }) : tr('{make} models', { make }) }]
        : []),
      ...others.map((n) => ({ kind: 'name' as const, name: n })),
    ];
    return (
      <FlatList
        key="models"
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={styles.flatList}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            {header('Which model?', make)}
            {searchBox('Search models')}
          </View>
        }
        data={items}
        keyExtractor={(x) =>
          x.kind === 'page' ? x.model.id : x.kind === 'name' ? `name:${x.name.name}:${x.name.years[0]}` : `label:${x.text}`
        }
        renderItem={({ item: x, index }) => {
          const prev = items[index - 1];
          const next = items[index + 1];
          const pos: Pos =
            (!prev || prev.kind === 'label') && (!next || next.kind === 'label')
              ? 'only'
              : !prev || prev.kind === 'label'
                ? 'first'
                : !next || next.kind === 'label'
                  ? 'last'
                  : 'middle';
          return x.kind === 'label' ? (
            <AppText variant="overline" tone="muted" style={styles.groupLabel}>
              {x.text}
            </AppText>
          ) : x.kind === 'page' ? (
            <Row
              pos={pos}
              title={x.model.model}
              subtitle={`${trGen(x.model.generation)} · ${yearsLabel(x.model)}${vinCandidates.has(x.model.id) ? ` · ${tr('fits your VIN')}` : ''}`}
              highlight={vinCandidates.has(x.model.id)}
              onPress={() => {
                setModel(x.model);
                setSearch('');
                setStep('engine');
              }}
            />
          ) : (
            <Row
              pos={pos}
              title={x.name.name}
              // Years a model's pages don't cover (e.g. the newest Duster): say which years this entry is.
              subtitle={
                x.name.partial
                  ? `${x.name.years[0]}–${x.name.years[1] == null || x.name.years[1] >= new Date().getFullYear() ? tr('now') : x.name.years[1]}`
                  : undefined
              }
              onPress={() => {
                // Same screens as a model page (engine → year → save), just without known problems.
                const m = catalogAsModel(make.split(' / ')[0], x.name);
                setModel(m);
                setSearch('');
                setPageBody(null);
                setUnsureFuel(null);
                if (m.engines.length === 1) {
                  // One engine (e.g. electric only): nothing to ask.
                  setEngine(m.engines[0]);
                  pickYear(m, m.engines[0]);
                } else {
                  setEngine(null);
                  setStep('engine');
                }
              }}
            />
          );
        }}
        ListFooterComponent={
          <View>
            <Button
              label="Change the make"
              kind="ghost"
              onPress={() => {
                setSearch('');
                setStep('make');
              }}
            />
            {attaching ? null : notListed}
          </View>
        }
      />
    );
  }

  if (step === 'engine' && model) {
    // The VIN pointed to exactly this model, so we skipped the model list: say so clearly, with a way out.
    const fromVin = !!only && only.id === model.id;
    return (
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.list}>
        {fromVin ? (
          <View style={[styles.vinPick, { borderColor: t.brand, backgroundColor: t.tint.brand }]}>
            <AppText variant="overline" tone="brand">
              From your VIN
            </AppText>
            <AppText variant="title">{`${model.make} ${model.model} ${trGen(model.generation)}`}</AppText>
            <AppText variant="label" tone="muted">
              {vinMatch?.year
                ? tr('Built {years} · probably {year}', { years: yearsLabel(model), year: vinMatch.year })
                : yearsLabel(model)}
            </AppText>
            <Button label="Not this car? Change the model" kind="ghost" onPress={() => setStep('model')} />
          </View>
        ) : null}
        {fromVin ? (
          <AppText variant="title" accessibilityRole="header">
            Which engine?
          </AppText>
        ) : (
          header('Which engine?', modelTitle(model))
        )}
        <AppText variant="label" tone="muted">
          {isCatalogModel(model)
            ? 'It’s on the registration document, the listing, or the back of the car.'
            : 'It’s on the registration document, the listing, or the back of the car. Not sure? Pick “Not sure”: you’ll see the problems for all engines.'}
        </AppText>
        <View>
          {model.engines.map((e, i) => (
            <Row
              key={e.id}
              pos={posOf(i, model.engines.length + 1)}
              title={isFuelOnlyEngine(e.name) ? fuelLabel(e.fuel, region) : e.name}
              subtitle={[
                isFuelOnlyEngine(e.name) ? null : tr(fuelLabel(e.fuel, region)),
                e.years ? engineYearsLabel(e.years, model.years) : null,
              ]
                .filter(Boolean)
                .join(' · ')}
              onPress={() => {
                setEngine(e);
                pickYear(model, e);
              }}
            />
          ))}
          <Row
            pos="last"
            title="Not sure"
            onPress={() => {
              setEngine(null);
              pickYear(model, null);
            }}
          />
        </View>
        {/* From the VIN, the box at the top already offers "Not this car? Change the model". */}
        {fromVin ? null : <Button label="Change the model" kind="ghost" onPress={() => setStep(make ? 'model' : 'make')} />}
      </ScrollView>
    );
  }

  if (step === 'year' && model) {
    // Only the years the chosen engine was fitted (owner, 2026-12-08); "Not sure" → the whole model range.
    const [from, to] = yearsFor(model, engine);
    const years = Array.from({ length: to - from + 1 }, (_, i) => to - i);
    return (
      <FlatList
        key="years"
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={styles.list}
        ListHeaderComponent={header('Which year?', modelTitle(model))}
        data={years}
        numColumns={3}
        columnWrapperStyle={{ gap: space.sm }}
        keyExtractor={(y) => String(y)}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={String(item)}
            onPress={() => {
              setYear(item);
              if (!forParts) setStep('save');
              else if (needsFuel(model, engine)) setStep('fuel');
              else showParts(pickedForParts(model, engine, item, null));
            }}
            style={({ pressed }) => [styles.yearCell, { borderColor: t.border, backgroundColor: pressed ? t.sunken : t.surface }]}>
            <AppText variant="heading">{item}</AppText>
          </Pressable>
        )}
      />
    );
  }

  if (step === 'fuel' && model) {
    return (
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.list}>
        {header('Petrol, diesel or…?', modelTitle(model))}
        <AppText variant="label" tone="muted">
          The parts differ by fuel (glow plugs, spark plugs, AdBlue…).
        </AppText>
        <View>
          {FUELS.filter((f) => model.engines.some((e) => e.fuel === f.value)).map((f, i, all) => (
            <Row
              key={f.value}
              pos={posOf(i, all.length)}
              title={fuelLabel(f.value, region)}
              onPress={() => showParts(pickedForParts(model, null, year, f.value))}
            />
          ))}
        </View>
        <Button label="Change the engine" kind="ghost" onPress={() => setStep('engine')} />
      </ScrollView>
    );
  }

  if (step === 'manual') {
    const canSave = manual.make.trim() && manual.model.trim();
    return (
      <FormScroll contentContainerStyle={styles.list}>
        {header('Tell us about the car', 'Not in our list')}
        <AppText variant="label" tone="muted">
          {forParts
            ? 'We’ll show the parts for this kind of car. Your VIN gets you the exact part at any parts shop.'
            : 'You’ll still get the full inspection and verdict. We just won’t have model-specific problems for it yet.'}
        </AppText>
        <TextField label="Make" value={manual.make} onChangeText={(v) => setManual({ ...manual, make: v })} placeholder={tr('e.g. Lada')} />
        <TextField
          label="Model"
          value={manual.model}
          onChangeText={(v) => setManual({ ...manual, model: v })}
          placeholder={tr('e.g. Niva')}
        />
        {manual.bodies.length > 1 ? (
          <BodyChoice bodies={manual.bodies} value={manual.body} onChange={(body) => setManual({ ...manual, body })} />
        ) : null}
        <YearChoice value={manual.year} onChange={(year) => setManual({ ...manual, year })} />
        <EngineChoice engines={[]} value={manual.engine} onChange={(engine) => setManual({ ...manual, engine })} />
        {forParts ? (
          <Button
            label="Show parts"
            icon="arrow-forward"
            disabled={!canSave}
            onPress={() =>
              showParts({
                make: manual.make.trim(),
                model: manual.model.trim(),
                year: Number(manual.year) || null,
                powertrain: manual.engine.fuel,
                engine: engineDescription(manual.engine),
                body: manual.body,
              })
            }
          />
        ) : (
          <>
            <CarDetailsForm value={details} onChange={setDetails} />
            <Button
              label="Save and see the report"
              icon="arrow-forward"
              disabled={!canSave}
              loading={create.isPending}
              onPress={saveManual}
            />
          </>
        )}
      </FormScroll>
    );
  }

  if (step === 'save' && model) {
    const pageBodies = model.body.filter((b): b is BodyType => (BODY_TYPES as readonly string[]).includes(b));
    return (
      <FormScroll contentContainerStyle={styles.list}>
        <CarHeader
          overline="Your car"
          title={[year, pickedMake ?? model.make, (pageNames.length > 1 && pageName) || model.model].filter(Boolean).join(' ')}
          trim={model.generation || null}
          engineDesc={engine ? (isFuelOnlyEngine(engine.name) ? fuelLabel(engine.fuel, region) : engine.name) : 'Engine not chosen'}
          powertrain={engine?.fuel ?? unsureFuel ?? model.engines[0].fuel}
          vin={p.vin ?? null}
          kind={bodyKind(pageBody ?? model.body[0])}
        />
        <Button label="Change" kind="ghost" onPress={() => setStep('engine')} />
        {pageNames.length > 1 ? (
          <ChoiceChips
            label="Which model?"
            choices={pageNames.map((n) => ({ value: n, label: n }))}
            value={pageName}
            onChange={setPageName}
          />
        ) : null}
        {pageBodies.length > 1 ? <BodyChoice bodies={pageBodies} value={pageBody} onChange={setPageBody} /> : null}
        {!engine && new Set(model.engines.map((e) => e.fuel)).size > 1 ? (
          <ChoiceChips
            label="Fuel"
            choices={FUELS.filter((f) => model.engines.some((e) => e.fuel === f.value)).map((f) => ({
              ...f,
              label: fuelLabel(f.value, region),
            }))}
            value={unsureFuel}
            onChange={setUnsureFuel}
          />
        ) : null}
        <CarDetailsForm value={details} onChange={setDetails} />
        <Button label="Save and see the report" icon="arrow-forward" loading={create.isPending} onPress={save} />
      </FormScroll>
    );
  }

  // Attach mode waits for the car; otherwise restart.
  if (attaching && attachCar.isPending) return null;
  return (
    <View style={[styles.list, { flex: 1, backgroundColor: t.bg }]}>
      <Button label="Start again" onPress={() => setStep('make')} />
    </View>
  );
}

const styles = StyleSheet.create({
  vinPick: { borderWidth: 1.5, borderRadius: radius.md, padding: space.lg, gap: space.xs },
  list: { padding: space.xl, gap: space.sm, paddingBottom: space.xxxl },
  /** Grouped rows touch each other: no gap between the list's cells. */
  flatList: { padding: space.xl, paddingBottom: space.xxxl },
  header: { gap: space.xs, marginBottom: space.sm },
  groupLabel: { marginTop: space.lg, marginBottom: space.sm },
  labelGap: { marginBottom: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: minTouch + 10,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  yearCell: {
    flex: 1,
    // A short last row keeps the same cell width as the rows above.
    maxWidth: '32%',
    minHeight: minTouch + 8,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.md,
  },
});
