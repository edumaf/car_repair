import { MODELS } from './knowledge';
import { CATALOG, catalogFileSchema, catalogModel, rawCatalog } from './catalog';
import {
  catalogAsModel,
  isCatalogModel,
  isFuelOnlyEngine,
  listAllMakes,
  modelPagesForMake,
  modelTitle,
  otherModelsForMake,
  yearsFor,
} from '../models/matchModels';
import { manualReport } from '../models/manualReport';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const modelKey = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9+]/g, '');

describe('catalog of makes and models (pick any car)', () => {
  it('matches the schema', () => {
    expect(catalogFileSchema.safeParse(rawCatalog).success).toBe(true);
  });

  it('has no duplicate makes, and no duplicate models within a make', () => {
    const makes = CATALOG.map((c) => norm(c.make));
    expect(new Set(makes).size).toBe(makes.length);
    for (const c of CATALOG) {
      const models = c.models.map((m) => modelKey(m.name));
      expect({ make: c.make, dupes: models.filter((m, i) => models.indexOf(m) !== i) }).toEqual({ make: c.make, dupes: [] });
    }
  });

  it('is broad: many makes, including the newer Chinese brands sold in Europe', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(80);
    const all = listAllMakes();
    for (const make of ['Chery', 'MG', 'BYD', 'Omoda', 'Leapmotor', 'Lada', 'Daewoo', 'Cupra', 'Mini', 'Land Rover'])
      expect(all).toContain(make);
    expect(CATALOG.find((c) => c.make === 'Chery')?.models.map((m) => m.name)).toEqual(
      expect.arrayContaining(['Tiggo 4', 'Tiggo 7', 'Tiggo 8']),
    );
  });

  it('every make with full model pages is in the list, also grouped ones (Opel / Vauxhall, Hyundai / Kia)', () => {
    const all = listAllMakes().map(norm);
    for (const m of MODELS) for (const n of m.make.split('/').map(norm)) expect(all).toContain(n);
  });

  it('full pages first, then the other names without duplicates', () => {
    expect(modelPagesForMake('Kia').map((m) => m.model)).toEqual(expect.arrayContaining(['Sportage', 'Rio']));
    expect(modelPagesForMake('Vauxhall').length).toBeGreaterThan(0); // the "Opel / Vauxhall" pages
    const vw = otherModelsForMake('Volkswagen')
      .filter((m) => !m.partial)
      .map((m) => m.name);
    expect(vw).not.toContain('Golf'); // has full pages (only years no page covers come back, as `partial`)
    expect(vw).not.toContain('Atlas');
    expect(otherModelsForMake('Chery').map((m) => m.name)).toEqual(expect.arrayContaining(['Tiggo 7 Pro']));
    // "Ka+" is a car of its own and must not be swallowed by "Ka".
    expect(modelPagesForMake('Ford').map((m) => m.model)).toEqual(expect.arrayContaining(['Ka', 'Ka+']));
  });

  it('knows each model’s body type, and lists several only where the model came in several', () => {
    const find = (make: string, name: string) => catalogModel(CATALOG.find((c) => c.make === make)!.models.find((m) => m.name === name)!);
    expect(find('Chery', 'Tiggo 4').bodies).toEqual(['suv']); // owner: it showed as a sedan
    expect(find('Volkswagen', 'Passat').bodies).toEqual(['sedan', 'estate']);
    expect(find('Dacia', 'Logan MCV').bodies).toEqual(['estate']);
    expect(find('Ford', 'Ranger').bodies).toEqual(['pickup']);
  });

  it('knows the years and, for the first batch of makes, the engines (owner: Tiggo 4 showed years back to 1990, no engines)', () => {
    const find = (make: string, name: string) => catalogModel(CATALOG.find((c) => c.make === make)!.models.find((m) => m.name === name)!);
    expect(find('Chery', 'Tiggo 4').years).toEqual([2017, null]);
    expect(find('Chery', 'Tiggo 4').engines.length).toBeGreaterThan(0);
    expect(find('Volkswagen', 'Arteon').years).toEqual([2017, 2024]);
    expect(find('Volkswagen', 'Arteon').engines.map((e) => e.fuel)).toEqual(expect.arrayContaining(['gas', 'diesel', 'hybrid']));
    const thisYear = new Date().getFullYear();
    for (const c of CATALOG)
      for (const m of c.models) {
        expect(m.years[0]).toBeGreaterThanOrEqual(1950);
        expect(m.years[1] ?? thisYear).toBeLessThanOrEqual(thisYear + 1);
      }
  });

  it('every make has something to pick (SsangYong and KGM are two makes)', () => {
    expect(modelPagesForMake('SsangYong').map((m) => m.model)).toEqual(expect.arrayContaining(['Tivoli', 'Korando']));
    expect(modelPagesForMake('KGM').map((m) => m.model)).toEqual(expect.arrayContaining(['Torres', 'Tivoli']));
    for (const make of listAllMakes())
      expect({ make, n: modelPagesForMake(make).length + otherModelsForMake(make).length }).not.toEqual({ make, n: 0 });
  });

  it('every model without a full page has its engines (owner: all models must have engines and years)', () => {
    const missing = listAllMakes().flatMap((make) =>
      otherModelsForMake(make)
        .filter((m) => m.engines.length === 0)
        .map((m) => `${make} ${m.name}`),
    );
    expect(missing).toEqual([]);
  });

  it('a car-list model goes through the model-page screens (engine → year → save), without a model page id', () => {
    const tiggo = otherModelsForMake('Chery').find((m) => m.name === 'Tiggo 4')!;
    const m = catalogAsModel('Chery', tiggo, 2026);
    expect(isCatalogModel(m)).toBe(true);
    expect(isCatalogModel(MODELS[0])).toBe(false);
    expect(m.years).toEqual([2017, 2026]);
    expect(m.engines.map((e) => e.name)).toEqual(tiggo.engines.map((e) => e.name));
    expect(m.problems).toEqual([]);
    expect(modelTitle(m)).toBe('Chery Tiggo 4');
    expect(modelTitle(MODELS.find((x) => x.generation === 'Mk7')!)).toMatch(/ · Mk7$/);
  });

  it('after picking an engine, only the years it was fitted are offered (owner, 2026-12-08)', () => {
    const tiggo = catalogAsModel(
      'Chery',
      otherModelsForMake('Chery').find((m) => m.name === 'Tiggo 4')!,
      2026,
    );
    expect(
      yearsFor(
        tiggo,
        tiggo.engines.find((e) => e.name === '1.5 hybrid')!,
      ),
    ).toEqual([2024, 2026]);
    expect(
      yearsFor(
        tiggo,
        tiggo.engines.find((e) => e.name.startsWith('1.5 turbo'))!,
      ),
    ).toEqual([2017, 2026]);
    expect(yearsFor(tiggo, null)).toEqual([2017, 2026]);
    const golf7 = MODELS.find((m) => m.id === 'vw_golf_mk7')!;
    expect(
      yearsFor(
        golf7,
        golf7.engines.find((e) => e.id === 'tsi10')!,
      ),
    ).toEqual([2015, 2020]);
    expect(
      yearsFor(
        golf7,
        golf7.engines.find((e) => e.id === 'tdi20')!,
      ),
    ).toEqual([2012, 2020]);
  });
});

describe('years no model page covers stay pickable (owner, 2026-12-21: no 2025 Duster)', () => {
  const page = (years: [number, number]) =>
    ({ ...MODELS.find((m) => m.make === 'Dacia' && m.model === 'Duster')!, years }) as (typeof MODELS)[number];
  const catalog = [{ make: 'Dacia', models: [{ name: 'Duster', body: ['suv' as const], years: [2010, null] as [number, null] }] }];

  it('lists the uncovered years after the last generation, up to now', () => {
    const out = otherModelsForMake('Dacia', catalog, [page([2010, 2017]), page([2017, 2024])], 2026);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ name: 'Duster', years: [2025, null], partial: true });
    // No engines in the car list for these years: the fuels, so the year can still be picked.
    expect(out[0].engines.map((e) => e.fuel)).toEqual(['gas', 'diesel', 'hybrid', 'ev']);
    expect(catalogAsModel('Dacia', out[0], 2026).years).toEqual([2025, 2026]);
  });

  it('a fuel-only choice is saved as the fuel, not as an engine', () => {
    const out = otherModelsForMake('Dacia', catalog, [page([2010, 2017]), page([2017, 2024])], 2026);
    const m = catalogAsModel('Dacia', out[0], 2026);
    const diesel = m.engines.find((e) => e.fuel === 'diesel')!;
    expect(isFuelOnlyEngine(diesel.name)).toBe(true);
    const r = manualReport({ model: m, engine: diesel, year: 2025, vin: null });
    expect(r.decode.powertrain).toBe('diesel');
    expect(r.decode.engineDesc).toBeNull();
  });

  it('leaves out years in which no engine was sold (old Puma 1997-2002, new from 2019)', () => {
    const puma = [
      {
        make: 'Ford',
        models: [
          {
            name: 'Puma',
            body: ['suv' as const],
            years: [1997, null] as [number, null],
            engines: [
              ['1.7', 'gas', 1997, 2002],
              ['1.0 EcoBoost', 'gas', 2019, null],
            ] as [string, 'gas', number, number | null][],
          },
        ],
      },
    ];
    const newPuma = { ...MODELS.find((m) => m.make === 'Ford')!, names: undefined, model: 'Puma', years: [2019, 2026] as [number, number] };
    const out = otherModelsForMake('Ford', puma, [newPuma], 2026);
    expect(out.map((m) => m.years)).toEqual([[1997, 2002]]);
  });

  it('a car that shares a page keeps its own name, years and engines (Skoda Citigo on the VW up! page)', () => {
    const citigo = modelPagesForMake('Skoda').find((m) => m.model === 'Citigo')!;
    expect(citigo).toMatchObject({ id: 'vw_up', make: 'Skoda', years: [2011, 2020] });
    expect(citigo.problems.length).toBeGreaterThan(0);
    const r = manualReport({ model: citigo, engine: null, year: 2015, vin: null });
    expect([r.decode.make, r.decode.model]).toEqual(['Skoda', 'Citigo']);
    // An electric-only name offers only the electric engine.
    const e208 = modelPagesForMake('Peugeot').find((m) => m.model === 'e-208')!;
    expect(e208.engines.map((e) => e.fuel)).toEqual(['ev']);
    // Kia lists the Sportage, not "Hyundai / Kia Tucson / Sportage".
    expect(modelPagesForMake('Kia').map((m) => m.model)).toEqual(expect.arrayContaining(['Sportage']));
    expect(modelPagesForMake('Kia').map((m) => m.model)).not.toContain('Tucson');
  });

  it('every car a page covers is spelled as in the car list, so the list never shows it twice', () => {
    const key = (s: string) => modelKey(s);
    const unknown = MODELS.flatMap((m) => m.names ?? []).filter(
      (n) => !CATALOG.some((c) => c.make === n.make && c.models.some((x) => key(x.name) === key(n.model))),
    );
    expect(unknown.map((n) => `${n.make} ${n.model}`)).toEqual([]);
    // No joined names left in what the user sees.
    const joined = listAllMakes().flatMap((make) => modelPagesForMake(make).filter((m) => / \/ /.test(m.make + m.model)));
    expect(joined.map((m) => `${m.make} ${m.model}`)).toEqual([]);
  });

  it('lists nothing when the pages cover every year', () => {
    expect(otherModelsForMake('Dacia', catalog, [page([2010, 2017]), page([2017, 2026])], 2026)).toEqual([]);
  });

  it('finds gaps between generations too', () => {
    const out = otherModelsForMake('Dacia', catalog, [page([2010, 2012]), page([2015, 2026])], 2026);
    expect(out.map((m) => m.years)).toEqual([[2013, 2014]]);
  });
});
