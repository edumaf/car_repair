// Pick a car from our model database: make → model generation → engine → year (CLAUDE.md §20.2). Works for any
// country. With a VIN, we pre-fill what the VIN tells us (make, VW-group model code, year). With carId, it attaches
// a model/engine to an existing car instead of creating one.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import type { CarModel, Engine } from '@/core/data/knowledgeSchema';
import { manualReport } from '@/core/models/manualReport';
import { BODY_TYPES, type BodyType, type CatalogModel } from '@/core/data/catalog';
import { findModelsByVin, listAllMakes, modelPagesForMake, otherModelsForMake } from '@/core/models/matchModels';
import { BodyChoice } from '@/features/add/BodyChoice';
import { YearChoice } from '@/features/add/YearChoice';
import { EngineChoice, engineDescription, type EngineValue } from '@/features/add/EngineChoice';
import { AppText } from '@/design/components/AppText';
import { FormScroll } from '@/design/components/FormScroll';
import { Button } from '@/design/components/Button';
import { CarHeader } from '@/design/components/CarHeader';
import { TextField } from '@/design/components/TextField';
import { minTouch, radius, space, useTheme } from '@/design/tokens';
import { type } from '@/design/typography';
import { CarDetailsForm, EMPTY_DETAILS, useDetailsValues } from '@/features/add/CarDetailsForm';
import { useCar, useCreateCar, useUpdateCar } from '@/hooks/useCars';
import { tr } from '@/core/i18n/i18n';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { track } from '@/analytics/analytics';

type Step = 'make' | 'model' | 'engine' | 'year' | 'save' | 'manual';

const FUELS = [
  { value: 'gas', label: 'Petrol / gas' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'ev', label: 'Electric' },
] as const;

function Row({ title, subtitle, onPress, highlight }: { title: string; subtitle?: string; onPress: () => void; highlight?: boolean }) {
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
        { borderColor: highlight ? t.brand : t.border, backgroundColor: pressed ? t.sunken : t.surface },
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
  const p = useLocalSearchParams<{ vin?: string; carId?: string }>();
  const attachCar = useCar(p.carId);
  const attaching = !!p.carId;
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
    // The picked model's years and engines (from the car list); none when the user types the car in.
    years: null as [number, number | null] | null,
    engines: [] as CatalogModel['engines'],
    engine: { engine: null, fuel: 'gas', size: null } as EngineValue,
  });
  // Model-page cars: the body, asked only when the generation came in several (e.g. sedan and estate).
  const [pageBody, setPageBody] = useState<BodyType | null>(null);
  // The manual form was reached by picking a model name from the list (make and model already known).
  const [fromList, setFromList] = useState(false);
  const create = useCreateCar();
  const update = useUpdateCar(p.carId ?? '');

  const vinCandidates = new Set(vinMatch?.candidates.map((m) => m.id) ?? []);
  const s = search.trim().toLowerCase();

  const openCar = (id: string) => {
    if (router.canDismiss()) router.dismissAll();
    router.push({ pathname: '/car/[id]', params: { id } });
  };

  const pickYear = (m: CarModel, e: Engine | null) => {
    if (attaching) {
      update.mutate({ modelId: m.id, engineId: e?.id ?? null, ...(e ? { powertrain: e.fuel } : {}) }, { onSuccess: () => router.back() });
      return;
    }
    const vinYear = vinMatch?.year;
    if (vinYear && vinYear >= m.years[0] && vinYear <= m.years[1]) {
      setYear(vinYear);
      setStep('save');
    } else setStep('year');
  };

  const save = async () => {
    if (!model) return;
    const report = manualReport({ model, engine, year, vin: p.vin ?? null, body: pageBody });
    const id = await create.mutateAsync({ report, modelId: model.id, engineId: engine?.id ?? null, ...values });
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
          years: null,
          engines: [],
          engine: { engine: null, fuel: 'gas', size: null },
        }));
        setFromList(false);
        setStep('manual');
      }}
    />
  );

  if (step === 'make') {
    const makes = listAllMakes().filter((m) => !s || m.toLowerCase().includes(s));
    return (
      <FlatList
        key="makes"
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            {header('Which make?', attaching ? 'Choose the model' : 'Add a car')}
            {searchBox('Search makes')}
          </View>
        }
        data={makes}
        keyExtractor={(x) => x}
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
        renderItem={({ item }) => (
          <Row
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
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            {header('Which model?', make)}
            {searchBox('Search models')}
          </View>
        }
        data={items}
        keyExtractor={(x) => (x.kind === 'page' ? x.model.id : x.kind === 'name' ? `name:${x.name.name}` : `label:${x.text}`)}
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
        renderItem={({ item: x }) =>
          x.kind === 'label' ? (
            <AppText variant="overline" tone="muted" style={styles.groupLabel}>
              {x.text}
            </AppText>
          ) : x.kind === 'page' ? (
            <Row
              title={x.model.model}
              subtitle={`${x.model.generation} · ${yearsLabel(x.model)}${vinCandidates.has(x.model.id) ? ` · ${tr('fits your VIN')}` : ''}`}
              highlight={vinCandidates.has(x.model.id)}
              onPress={() => {
                setModel(x.model);
                setSearch('');
                setStep('engine');
              }}
            />
          ) : (
            <Row
              title={x.name.name}
              onPress={() => {
                // Make, model and body types are known: only year and fuel left (+ body if it came in several).
                setManual((m) => ({
                  ...m,
                  make: make.split(' / ')[0],
                  model: x.name.name,
                  year: '',
                  bodies: x.name.bodies,
                  body: x.name.bodies.length === 1 ? x.name.bodies[0] : null,
                  years: x.name.years,
                  engines: x.name.engines,
                  // One engine (or one fuel, e.g. electric only): nothing to ask.
                  engine:
                    x.name.engines.length === 1
                      ? { engine: x.name.engines[0].name, fuel: x.name.engines[0].fuel, size: null }
                      : { engine: null, fuel: x.name.engines[0]?.fuel ?? 'gas', size: null },
                }));
                setFromList(true);
                setSearch('');
                setStep('manual');
              }}
            />
          )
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
            <AppText variant="title">{`${model.make} ${model.model} ${model.generation}`}</AppText>
            <AppText variant="label" tone="muted">
              {vinMatch?.year ? tr('Built {years} · probably {year}', { years: yearsLabel(model), year: vinMatch.year }) : yearsLabel(model)}
            </AppText>
            <Button label="Not this car? Change the model" kind="ghost" onPress={() => setStep('model')} />
          </View>
        ) : null}
        {fromVin ? (
          <AppText variant="title" accessibilityRole="header">
            Which engine?
          </AppText>
        ) : (
          header('Which engine?', `${model.make} ${model.model} · ${model.generation}`)
        )}
        <AppText variant="label" tone="muted">
          It’s on the registration document, the listing, or the back of the car. Not sure? Pick “Not sure”: you’ll see the problems for all
          engines.
        </AppText>
        {model.engines.map((e) => (
          <Row
            key={e.id}
            title={e.name}
            subtitle={FUELS.find((f) => f.value === e.fuel)?.label}
            onPress={() => {
              setEngine(e);
              pickYear(model, e);
            }}
          />
        ))}
        <Row
          title="Not sure"
          onPress={() => {
            setEngine(null);
            pickYear(model, null);
          }}
        />
        <Button label="Change the model" kind="ghost" onPress={() => setStep(make ? 'model' : 'make')} />
      </ScrollView>
    );
  }

  if (step === 'year' && model) {
    const years = Array.from({ length: model.years[1] - model.years[0] + 1 }, (_, i) => model.years[1] - i);
    return (
      <FlatList
        key="years"
        style={{ backgroundColor: t.bg }}
        contentContainerStyle={styles.list}
        ListHeaderComponent={header('Which year?', `${model.make} ${model.model} · ${model.generation}`)}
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
              setStep('save');
            }}
            style={({ pressed }) => [styles.yearCell, { borderColor: t.border, backgroundColor: pressed ? t.sunken : t.surface }]}>
            <AppText variant="heading">{item}</AppText>
          </Pressable>
        )}
      />
    );
  }

  if (step === 'manual') {
    const canSave = manual.make.trim() && manual.model.trim();
    return (
      <FormScroll contentContainerStyle={styles.list}>
        {fromList ? header(`${manual.make} ${manual.model}`, 'Add a car') : header('Tell us about the car', 'Not in our list')}
        <AppText variant="label" tone="muted">
          You’ll still get the full inspection and verdict. We just won’t have model-specific problems for it yet.
        </AppText>
        {fromList ? (
          <Button
            label="Change the model"
            kind="ghost"
            onPress={() => {
              setFromList(false);
              setStep('model');
            }}
          />
        ) : (
          <>
            <TextField
              label="Make"
              value={manual.make}
              onChangeText={(v) => setManual({ ...manual, make: v })}
              placeholder={tr('e.g. Lada')}
            />
            <TextField
              label="Model"
              value={manual.model}
              onChangeText={(v) => setManual({ ...manual, model: v })}
              placeholder={tr('e.g. Niva')}
            />
          </>
        )}
        {manual.bodies.length > 1 ? (
          <BodyChoice bodies={manual.bodies} value={manual.body} onChange={(body) => setManual({ ...manual, body })} />
        ) : null}
        <YearChoice value={manual.year} onChange={(year) => setManual({ ...manual, year })} range={manual.years ?? undefined} />
        {manual.engines.length === 1 ? null : (
          <EngineChoice engines={manual.engines} value={manual.engine} onChange={(engine) => setManual({ ...manual, engine })} />
        )}
        <CarDetailsForm value={details} onChange={setDetails} />
        <Button
          label="Save and see the report"
          icon="arrow-forward"
          disabled={!canSave}
          loading={create.isPending}
          onPress={saveManual}
        />
      </FormScroll>
    );
  }

  if (step === 'save' && model) {
    const pageBodies = model.body.filter((b): b is BodyType => (BODY_TYPES as readonly string[]).includes(b));
    return (
      <FormScroll contentContainerStyle={styles.list}>
        <CarHeader
          overline="Your car"
          title={[year, model.make, model.model].filter(Boolean).join(' ')}
          trim={model.generation}
          engineDesc={engine?.name ?? 'Engine not chosen'}
          powertrain={engine?.fuel ?? model.engines[0].fuel}
          vin={p.vin ?? null}
          kind={bodyKind(pageBody ?? model.body[0])}
        />
        <Button label="Change" kind="ghost" onPress={() => setStep('engine')} />
        {pageBodies.length > 1 ? <BodyChoice bodies={pageBodies} value={pageBody} onChange={setPageBody} /> : null}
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
  header: { gap: space.xs, marginBottom: space.sm },
  groupLabel: { marginTop: space.md },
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
