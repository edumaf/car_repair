// Pick a car from our model database: make → model generation → engine → year (CLAUDE.md §20.2). Works for any
// country. With a VIN, we pre-fill what the VIN tells us (make, VW-group model code, year). With carId, it attaches
// a model/engine to an existing car instead of creating one. With for=parts, it picks a car for the parts guide
// (nothing is saved to the garage) and swaps itself for that car's parts. With for=look it only picks a model and
// opens its page (/look), which comes back here with make + entry to add that car.
import Ionicons from '@expo/vector-icons/Ionicons';
import { makeModel } from '@/core/models/carName';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { CarModel, Engine } from '@/core/data/knowledgeSchema';
import { manualReport } from '@/core/models/manualReport';
import { BODY_TYPES, type BodyType } from '@/core/data/catalog';
import {
  catalogAsModel,
  engineYearsLabel,
  findModelsByVin,
  isCatalogModel,
  modelGroupsForMake,
  carsOnPageById,
  entryKey,
  isFuelOnlyEngine,
  modelByEntryKey,
  yearFits,
  yearsFor,
  type ModelGroup,
} from '@/core/models/matchModels';
import { searchCars, searchGroups, shorten, typedCar, type SearchHelp } from '@/core/models/searchCars';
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
import { errorText, showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { FormScroll } from '@/design/components/FormScroll';
import { Button } from '@/design/components/Button';
import { CarHeader } from '@/design/components/CarHeader';
import { TextField } from '@/design/components/TextField';
import { SearchBox } from '@/design/components/SearchBox';
import { minTouch, radius, space, useTheme } from '@/design/tokens';
import { CarDetailsForm, newDetails, useDetailsValues } from '@/features/add/CarDetailsForm';
import { useCar, useCars, useCreateCar, useUpdateCar } from '@/hooks/useCars';
import { infoLine, tr, trGen } from '@/core/i18n/i18n';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { track } from '@/analytics/analytics';
import { router } from '@/navigation';

type Step = 'make' | 'model' | 'generation' | 'engine' | 'year' | 'fuel' | 'save' | 'manual';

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

/** What to say when the words name no car: a motorbike, a number plate, or "family car". */
const HELP: Record<SearchHelp, string> = {
  plate: 'That looks like a license plate. We can’t look a car up by its plate: type the make and model, or use the VIN.',
  other_vehicle:
    'This app is for cars, vans and pickups. It doesn’t cover motorcycles, heavy trucks, tractors or trailers. For a camper, pick the van it’s built on.',
  words: 'Type the name of a car, for example {example}. Or type only the make to see its models.',
};
function NotACar({ help, example, onVin }: { help: SearchHelp; example: string; onVin?: () => void }) {
  return (
    <View style={{ gap: space.md, marginBottom: space.md }}>
      <AppText variant="body" tone="muted">
        {tr(HELP[help], { example })}
      </AppText>
      {help === 'plate' && onVin ? <Button label="Type the VIN" icon="keypad-outline" kind="secondary" onPress={onVin} /> : null}
    </View>
  );
}

/** "Renault Trafic · 3rd gen", the generation in the app's language. */
// One engine: nothing to ask. (A page may leave out a rare petrol version, so only when it's electric.)
const oneEngine = (m: CarModel) => m.engines.length === 1 && (isCatalogModel(m) || m.engines[0].fuel === 'ev');

const titleOf = (m: CarModel) => [makeModel(m.make, m.model), trGen(m.generation)].filter(Boolean).join(' · ');
type Entry = ModelGroup['entries'][number];
const posBetween = (before: boolean, after: boolean): Pos => (before ? (after ? 'middle' : 'last') : after ? 'first' : 'only');
const entryYears = (e: Entry): [number, number | null] => (e.kind === 'page' ? e.model.years : e.name.years);
const entryName = (e: Entry) => (e.kind === 'page' ? e.model.model : e.name.name);
const entryDetail = (e: Entry) => infoLine(e.kind === 'page' ? trGen(e.model.generation) : null, yearsText(entryYears(e)));
/** A model of this make with its code, as the search hint ("3 Series E46"). */
const searchExample = (groups: ModelGroup[]) => {
  const e = groups.flatMap((g) => g.entries).find((x) => x.kind === 'page' && x.model.generation.length <= 6 && x.model.generation);
  return e ? [entryName(e), e.kind === 'page' ? e.model.generation : ''].join(' ') : (groups[0]?.name ?? '');
};
const yearsText = ([from, to]: [number, number | null]) => `${from}–${to === null || to >= new Date().getFullYear() ? tr('now') : to}`;
const yearsLabel = (m: CarModel) => `${m.years[0]}–${m.years[1] >= new Date().getFullYear() ? tr('now') : m.years[1]}`;

export default function PickModel() {
  const t = useTheme();
  const region = useRegion();
  const p = useLocalSearchParams<{ vin?: string; carId?: string; for?: string; make?: string; entry?: string; engine?: string }>();
  const attachCar = useCar(p.carId);
  const attaching = !!p.carId;
  const forParts = p.for === 'parts';
  const forLook = p.for === 'look';
  const nav = useNavigation();
  const qc = useQueryClient();
  // Parts mode: the garage's cars and the last picked car as one-tap choices.
  const savedCars = useCars();
  const lastParts = useLastPartsCar();
  useEffect(() => {
    if (forParts) nav.setOptions({ title: tr('Parts for your car') });
    if (forLook) nav.setOptions({ title: tr('Look up a model') });
  }, [forParts, forLook, nav]);
  // The search over every make needs its lists built once: do it while the screen is still, not at the first letter.
  useEffect(() => {
    const warm = setTimeout(() => searchCars('warm'), 500);
    return () => clearTimeout(warm);
  }, []);
  const vinMatch = useMemo(() => (p.vin ? findModelsByVin(p.vin) : null), [p.vin]);

  const only = vinMatch && vinMatch.candidates.length === 1 ? vinMatch.candidates[0] : null;
  // Coming from a model's own page: the model (and the engine, if they picked one there) is already picked.
  const [preset] = useState(() => (p.make && p.entry ? modelByEntryKey(p.make, p.entry) : null));
  const [presetEngine] = useState(
    () => preset?.engines.find((e) => e.id === p.engine) ?? (preset && oneEngine(preset) ? preset.engines[0] : null),
  );
  const [step, setStep] = useState<Step>(presetEngine ? 'year' : only || preset ? 'engine' : vinMatch?.make ? 'model' : 'make');
  const [make, setMake] = useState<string | null>(only?.make ?? vinMatch?.make ?? (preset ? p.make! : null));
  const [model, setModel] = useState<CarModel | null>(only ?? preset);
  const [group, setGroup] = useState<ModelGroup | null>(null);
  const [engine, setEngine] = useState<Engine | null>(presetEngine);
  const [year, setYear] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [details, setDetails] = useState(newDetails);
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
  // Engine "Not sure" on a model whose engines use different fuels: which fuel (decides the checks that apply).
  const [unsureFuel, setUnsureFuel] = useState<Powertrain | null>(null);
  const create = useCreateCar();
  const update = useUpdateCar(p.carId ?? '');

  // The letters show at once; the list follows a moment later, so typing never waits for the search.
  const later = useDeferredValue(search);
  const found = useMemo(() => searchCars(later, 30, region === 'uk'), [later, region]);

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

  // From the VIN we know the page, not which of its cars it is (A-Class or GLA?): ask on the save screen. The list
  // already has one row per car.
  const sisters =
    model && p.vin && !isCatalogModel(model) ? (carsOnPageById(model.id) ?? []).filter((c) => !year || yearFits(c, year)) : [];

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
    });
    let id: string | null;
    try {
      id = await create.save({
        report,
        modelId: listed ? null : model.id,
        engineId: listed ? null : (engine?.id ?? null),
        ...values,
      });
    } catch (e) {
      showAlert('Couldn’t save the car', errorText(e));
      return;
    }
    if (!id) return;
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
    let id: string | null;
    try {
      id = await create.save({ report, ...values });
    } catch (e) {
      showAlert('Couldn’t save the car', errorText(e));
      return;
    }
    if (!id) return;
    track('car_added', { method: 'model_list', powertrain: report.decode.powertrain, has_report: false });
    openCar(id);
  };

  const pickEntry = (e: Entry, of = make) => {
    if (forLook) {
      // The list stays as it is underneath: Back is the way to another model.
      router.push({ pathname: '/look', params: { make: of ?? '', entry: entryKey(e) } });
      return;
    }
    setSearch('');
    setPageBody(null);
    setUnsureFuel(null);
    // A car-list model goes through the same screens as a model page (engine → year → save), without known problems.
    const m = e.kind === 'page' ? e.model : catalogAsModel((of ?? '').split(' / ')[0], e.name);
    setModel(m);
    if (oneEngine(m)) {
      setEngine(m.engines[0]);
      pickYear(m, m.engines[0]);
    } else {
      setEngine(null);
      setStep('engine');
    }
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

  const adding = !attaching && !forLook && !forParts;
  const typeVin = () => router.push('/add/vin');

  const searchBox = (placeholder: string, params?: Record<string, string>) => (
    <SearchBox value={search} onChange={setSearch} placeholder={placeholder} vars={params} />
  );

  const notListed = (
    <Button
      label="My car isn’t listed"
      kind="ghost"
      onPress={() => {
        setManual((m) => ({
          ...m,
          // What was searched for is most of what the form asks.
          ...(make ? { model: '' } : typedCar(search)),
          ...(make ? { make: make.split(' / ')[0] } : {}),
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
            subtitle={infoLine(last.generation ? trGen(last.generation) : null, last.engine ? trGen(last.engine) : null) || undefined}
            highlight
            onPress={() => router.replace({ pathname: '/parts', params: partsCarToParams(last) })}
          />
        ) : null}
        {garage.map((c, i) => (
          <Row
            key={c.id}
            pos={posOf(i + (last && !lastIsSaved ? 1 : 0), garage.length + (last && !lastIsSaved ? 1 : 0))}
            title={carTitle({ year: c.year, make: c.make, model: c.model })}
            subtitle={infoLine(c.trim ? trGen(c.trim) : null, c.engineDesc ? trGen(c.engineDesc) : null) || undefined}
            onPress={() => router.replace({ pathname: '/parts', params: { carId: c.id } })}
          />
        ))}
        <AppText variant="overline" tone="muted" style={styles.groupLabel}>
          Or pick another car
        </AppText>
      </View>
    ) : null;

  if (step === 'make') {
    // A search finds makes and, straight away, cars: "golf 6", "bmw e36" (when linking a saved car, pages only).
    const { makes } = found;
    const cars = found.cars.filter((x) => !attaching || x.entry.kind === 'page');
    const items = [
      ...makes.map((name) => ({ key: name, title: name, make: name, entry: null as Entry | null })),
      ...cars.map((x) => ({
        key: `${x.make}:${entryKey(x.entry)}`,
        title: makeModel(x.make.split(' / ')[0], entryName(x.entry)),
        make: x.make,
        entry: x.entry,
      })),
    ];
    return (
      <FlatList
        key="makes"
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={styles.flatList}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.md }}>
            {header('Which make?', forParts ? 'Pick your car' : forLook ? undefined : attaching ? 'Choose the model' : 'Add a car')}
            {forParts && !s ? partsQuickPicks : null}
            {searchBox('Make, model or code, e.g. BMW E36')}
          </View>
        }
        data={items}
        keyExtractor={(x) => x.key}
        renderItem={({ item, index }) => (
          <Row
            pos={posOf(index, items.length)}
            title={item.title}
            subtitle={item.entry ? entryDetail(item.entry) : undefined}
            onPress={() => {
              if (item.entry) {
                setMake(item.make);
                return pickEntry(item.entry, item.make);
              }
              setMake(item.make);
              setSearch('');
              setStep('model');
            }}
          />
        )}
        ListEmptyComponent={
          found.help ? (
            <NotACar help={found.help} example={region === 'us' ? 'Civic, F-150' : 'Golf, Duster'} onVin={adding ? typeVin : undefined} />
          ) : (
            <AppText variant="label" tone="muted" style={{ marginBottom: space.md }}>
              {tr('No car matches “{search}”.', { search: shorten(search) })}
            </AppText>
          )
        }
        ListFooterComponent={!adding || found.help ? undefined : notListed}
      />
    );
  }

  if (step === 'model' && make) {
    // Every model once; its generations come next. A search goes straight to them ("E36", "Golf 6", "W124").
    // (When choosing the model for a saved car, only model pages can be linked to it.)
    const groups = modelGroupsForMake(make, attaching);
    const fits = groups.flatMap((g) => g.entries.filter((e) => e.kind === 'page' && vinCandidates.has(e.model.id)));
    type Item = { kind: 'label'; text: string } | { kind: 'group'; group: ModelGroup } | { kind: 'entry'; entry: Entry };
    const label = (text: string) => ({ kind: 'label' as const, text });
    const entries = (list: Entry[]) => list.map((entry) => ({ kind: 'entry' as const, entry }));
    const items: Item[] = s
      ? entries(searchGroups(groups, s))
      : [
          ...(fits.length ? [label(tr('Fits your VIN')), ...entries(fits), label(tr('All {make} models', { make }))] : []),
          ...groups.map((group) => ({ kind: 'group' as const, group })),
        ];
    return (
      <FlatList
        key="models"
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={styles.flatList}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.md }}>
            {header('Which model?', make)}
            {searchBox('Model or code, e.g. {example}', { example: searchExample(groups) })}
          </View>
        }
        data={items}
        keyExtractor={(x) =>
          x.kind === 'label' ? `label:${x.text}` : x.kind === 'group' ? `group:${x.group.name}` : `entry:${entryKey(x.entry)}`
        }
        renderItem={({ item: x, index }) => {
          if (x.kind === 'label')
            return (
              <AppText variant="overline" tone="muted" style={styles.groupLabel}>
                {x.text}
              </AppText>
            );
          const joins = (o: Item | undefined) => !!o && o.kind !== 'label';
          const pos = posBetween(joins(items[index - 1]), joins(items[index + 1]));
          if (x.kind === 'entry')
            return <Row pos={pos} title={entryName(x.entry)} subtitle={entryDetail(x.entry)} onPress={() => pickEntry(x.entry)} />;
          const g = x.group;
          return (
            <Row
              pos={pos}
              title={g.name}
              subtitle={yearsText(g.years)}
              onPress={() => {
                if (g.entries.length === 1) return pickEntry(g.entries[0]);
                setGroup(g);
                setStep('generation');
              }}
            />
          );
        }}
        ListEmptyComponent={
          <AppText variant="label" tone="muted" style={{ marginBottom: space.md }}>
            {tr('No {make} model matches “{search}”.', { make, search: shorten(search) })}
          </AppText>
        }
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
            {attaching || forLook ? null : notListed}
          </View>
        }
      />
    );
  }

  if (step === 'generation' && make && group) {
    return (
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.list}>
        {header('Which generation?', makeModel(make.split(' / ')[0], group.name))}
        <AppText variant="label" tone="muted">
          Pick it by the year. Years can overlap when the new model came out.
        </AppText>
        <View>
          {group.entries.map((e, i) => (
            <Row
              key={entryKey(e)}
              pos={posOf(i, group.entries.length)}
              title={yearsText(entryYears(e))}
              subtitle={e.kind === 'page' && e.model.generation ? infoLine(trGen(e.model.generation)) : undefined}
              onPress={() => pickEntry(e)}
            />
          ))}
        </View>
        <Button label="Change the model" kind="ghost" onPress={() => setStep('model')} />
      </ScrollView>
    );
  }

  /** The way back from the year (or fuel): to the engine, or past it when there was nothing to choose. */
  const changeEngine =
    model && oneEngine(model) ? (
      <Button label="Change the model" kind="ghost" onPress={() => setStep(make ? 'model' : 'make')} />
    ) : (
      <Button label="Change the engine" kind="ghost" onPress={() => setStep('engine')} />
    );

  const engineList = (model: CarModel, fromVin: boolean) => (
    <>
      {fromVin ? (
        <AppText variant="title" accessibilityRole="header">
          Which engine?
        </AppText>
      ) : (
        header('Which engine?', titleOf(model))
      )}
      <AppText variant="label" tone="muted">
        {isCatalogModel(model)
          ? 'It’s on the registration document, in the ad, or on the back of the car.'
          : 'It’s on the registration document, in the ad, or on the back of the car. Not sure? Pick “Not sure”: you’ll see the problems for all engines.'}
      </AppText>
      <View>
        {model.engines.map((e, i) => (
          <Row
            key={e.id}
            pos={posOf(i, model.engines.length + 1)}
            title={isFuelOnlyEngine(e.name) ? fuelLabel(e.fuel, region) : trGen(e.name)}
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
    </>
  );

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
            <AppText variant="title">{`${makeModel(model.make, model.model)} ${trGen(model.generation)}`.trim()}</AppText>
            <AppText variant="label" tone="muted">
              {vinMatch?.year
                ? tr('Built {years} · probably {year}', { years: yearsLabel(model), year: vinMatch.year })
                : yearsLabel(model)}
            </AppText>
            {oneEngine(model) ? (
              <Button
                label="Yes, that’s the car"
                onPress={() => {
                  setEngine(model.engines[0]);
                  pickYear(model, model.engines[0]);
                }}
              />
            ) : null}
            <Button label="Not this car? Change the model" kind="ghost" onPress={() => setStep('model')} />
          </View>
        ) : null}
        {oneEngine(model) ? null : engineList(model, fromVin)}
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
        ListHeaderComponent={header('Which year?', titleOf(model))}
        ListFooterComponent={changeEngine}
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
        {header('Petrol, diesel or…?', titleOf(model))}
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
        {changeEngine}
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
            ? 'We’ll show the parts for this kind of car. With your VIN, a parts shop can look up the exact part.'
            : 'You’ll still get the full inspection and verdict. We just won’t have model-specific problems for it yet.'}
        </AppText>
        <TextField
          label="Make"
          maxLength={40}
          value={manual.make}
          onChangeText={(v) => setManual({ ...manual, make: v })}
          placeholder={tr('e.g. Lada')}
        />
        <TextField
          label="Model"
          maxLength={40}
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
            <View style={styles.details}>
              <CarDetailsForm value={details} onChange={setDetails} />
            </View>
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
    const askFuel = needsFuel(model, engine);
    const pageBodies = model.body.filter((b): b is BodyType => (BODY_TYPES as readonly string[]).includes(b));
    return (
      <FormScroll contentContainerStyle={styles.list}>
        <CarHeader
          overline="You picked"
          title={[year, makeModel(model.make, model.model)].filter(Boolean).join(' ')}
          trim={model.generation || null}
          engineDesc={engine ? (isFuelOnlyEngine(engine.name) ? fuelLabel(engine.fuel, region) : engine.name) : tr('Engine not chosen')}
          powertrain={engine?.fuel ?? unsureFuel ?? (askFuel ? null : model.engines[0].fuel)}
          vin={p.vin ?? null}
          kind={bodyKind(pageBody ?? model.body[0])}
        />
        {/* With one engine there's no engine page to go back to (only the VIN's "Not this car?"). */}
        <Button label="Change" kind="ghost" onPress={() => setStep(oneEngine(model) && only?.id !== model.id ? 'year' : 'engine')} />
        {sisters.length > 1 ? (
          <ChoiceChips
            label="Which model?"
            choices={sisters.map((c) => ({ value: makeModel(c.make, c.model), label: makeModel(c.make, c.model) }))}
            value={makeModel(model.make, model.model)}
            onChange={(v) => setModel(sisters.find((c) => makeModel(c.make, c.model) === v) ?? model)}
          />
        ) : null}
        {pageBodies.length > 1 ? <BodyChoice bodies={pageBodies} value={pageBody} onChange={setPageBody} /> : null}
        {askFuel ? (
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
        <View style={styles.details}>
          <CarDetailsForm value={details} onChange={setDetails} />
        </View>
        {/* The fuel decides which checks apply (a diesel has no spark plugs), so it is never guessed. */}
        <Button
          label={askFuel && !unsureFuel ? 'Pick the fuel first' : 'Save and see the report'}
          icon="arrow-forward"
          disabled={askFuel && !unsureFuel}
          loading={create.isPending}
          onPress={save}
        />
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
  details: { marginVertical: space.md },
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
});
