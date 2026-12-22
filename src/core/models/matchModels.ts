// Finding our model-database entries (CLAUDE.md §20) for a car: from a VIN, or from make/model/year text.
// Pure TS. VIN hints only pre-fill; the user always confirms the model.
import { CATALOG, catalogModel, type CatalogMake, type CatalogModel } from '../data/catalog';
import { MODELS } from '../data/knowledge';
import type { CarModel, Engine, ModelProblem } from '../data/knowledgeSchema';
import { tr } from '../i18n/i18n';
import type { Powertrain } from '../types';
import { otherNamesFor } from './decodedNames';

const YEAR_CODES = 'ABCDEFGHJKLMNPRSTVWXY123456789';

/**
 * Model year from VIN position 10 (30-year cycle). Returns the most recent year that isn't in the future.
 * European VINs don't always encode the year here, so callers treat it as a hint.
 */
export function modelYearFromVin(vin: string, currentYear = new Date().getFullYear()): number | null {
  const ch = vin.toUpperCase()[9];
  const i = ch ? YEAR_CODES.indexOf(ch) : -1;
  if (i === -1) return null;
  const base = 1980 + i;
  let year = base;
  while (year + 30 <= currentYear + 1) year += 30;
  return year;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
/** "Opel / Vauxhall" → ["opel", "vauxhall"]. */
const names = (s: string) => s.split('/').map(norm).filter(Boolean);

const inYears = (m: { years: [number, number] | number[] }, year: number | null, slack = 1) =>
  year === null || (year >= m.years[0] - slack && year <= m.years[1] + slack);

/** Make shown to the user ("Opel / Vauxhall"), sorted, unique. */
export function listMakes(models: readonly CarModel[] = MODELS): string[] {
  return [...new Set(models.map((m) => m.make))].sort((a, b) => a.localeCompare(b));
}

export function modelsForMake(make: string, models: readonly CarModel[] = MODELS): CarModel[] {
  return models.filter((m) => m.make === make).sort((a, b) => a.model.localeCompare(b.model) || a.years[0] - b.years[0]);
}

/** Every make we offer when picking a car: the catalog plus any make that has full model pages. */
export function listAllMakes(catalog: readonly CatalogMake[] = CATALOG, models: readonly CarModel[] = MODELS): string[] {
  const out = new Map<string, string>();
  for (const c of catalog) out.set(norm(c.make), c.make);
  // Model pages may group makes ("Opel / Vauxhall"): each name is already in the catalog; add any that isn't.
  for (const m of models) if (!names(m.make).some((n) => out.has(n))) out.set(norm(m.make), m.make);
  return [...out.values()].sort((a, b) => a.localeCompare(b));
}

/** Names that say what the body is: a Golf Variant is an estate, whatever else the page covers. */
const NAMED_BODIES: readonly [RegExp, string][] = [
  [/\b(variant|estate|touring|avant|allroad|alltrack|kombi|combi|wagon|sw)\b/i, 'estate'],
  [/\b(cabriolet|cabrio|convertible|roadster|spider|spyder)\b/i, 'convertible'],
  [/\bgran coup[eé]/i, 'sedan'],
  [/\bcoup[eé]\b/i, 'coupe'],
  [/\b(active|gran) tourer\b/i, 'mpv'],
];
const bodiesOf = (model: string, page: readonly string[]): string[] => {
  const body = NAMED_BODIES.find(([re]) => re.test(model))?.[1];
  return body && page.includes(body) ? [body] : [...page];
};

/**
 * A page as one of the cars it covers: "Volkswagen up!" read as "Skoda Citigo", 2011-2020, with the engines that car
 * had and only the problems it can have. Same page id, so its problems are found; the car keeps its own make, name and
 * generation.
 */
function asNamed(page: CarModel, n: NonNullable<CarModel['names']>[number]): CarModel {
  const [from, to] = n.years;
  // An engine's years stop where this car's do ("1.0 TSI, 2017–2023" on a car that ended in 2020).
  const engines = page.engines
    .filter((e) => (!n.engines || n.engines.includes(e.id)) && (!e.years || (e.years[0] <= to && e.years[1] >= from)))
    .map((e) => (e.years ? { ...e, years: [Math.max(e.years[0], from), Math.min(e.years[1], to)] as [number, number] } : e));
  const had = new Set(engines.map((e) => e.id));
  return {
    ...page,
    make: n.make,
    model: n.model,
    generation: n.generation,
    years: n.years,
    body: bodiesOf(n.model, page.body),
    engines,
    problems: page.problems.filter(
      (p) =>
        (!p.cars || p.cars.includes(n.model)) &&
        (!p.years || (p.years[0] <= to && p.years[1] >= from)) &&
        (p.engines.includes('all') || p.engines.some((e) => had.has(e))),
    ),
  };
}

/** Every car a page covers, one entry per name (and per make for "Opel / Vauxhall" pages). */
export function carsOnPage(page: CarModel): CarModel[] {
  if (page.names) return page.names.map((n) => asNamed(page, n));
  return page.make.split(' / ').map((make) => (make === page.make ? page : { ...page, make }));
}

export const carsOnPageById = (id: string): CarModel[] | null => {
  const page = MODELS.find((m) => m.id === id);
  return page ? carsOnPage(page) : null;
};
/** Was this car sold that year (one year of slack: model years and registrations differ)? */
export const yearFits = (m: CarModel, year: number) => inYears(m, year, 1);

/** The name entry of a saved car on its page (its own generation code), or the page itself. */
export function carOnPage(page: CarModel, make: string | null, model: string | null): CarModel {
  const cars = carsOnPage(page);
  return cars.find((c) => norm(c.make) === norm(make ?? '') && modelKey(c.model) === modelKey(model ?? '')) ?? page;
}

/** The model page of a saved car, read as that car: its own engines and only its problems. */
export function modelOfCar(car: { modelId: string | null; make: string | null; model: string | null }): CarModel | undefined {
  const page = car.modelId ? MODELS.find((m) => m.id === car.modelId) : undefined;
  return page && carOnPage(page, car.make, car.model);
}

// One collator for every sort: localeCompare with options builds a new one each time, and the lists are long.
const byName = new Intl.Collator(undefined, { numeric: true }).compare;

/** Every car on every page, by make. Built once: going through ~1,650 pages for each make took over a second. */
let carsByMake: Map<string, CarModel[]> | null = null;
function carsOf(wanted: readonly string[], models: readonly CarModel[]): CarModel[] {
  if (models !== MODELS) return models.flatMap(carsOnPage).filter((m) => wanted.includes(norm(m.make)));
  if (!carsByMake) {
    carsByMake = new Map();
    for (const car of MODELS.flatMap(carsOnPage)) {
      const key = norm(car.make);
      const list = carsByMake.get(key);
      if (list) list.push(car);
      else carsByMake.set(key, [car]);
    }
  }
  return wanted.flatMap((m) => carsByMake!.get(m) ?? []);
}

/** The generations of this make that have a page, each under the car's own name ("Citigo" for Skoda, "GLA"). */
export function modelPagesForMake(make: string, models: readonly CarModel[] = MODELS): CarModel[] {
  return carsOf([...new Set(names(make))], models).sort((a, b) => byName(a.model, b.model) || a.years[0] - b.years[0]);
}

/** Model-name key for the catalog: keeps "+" ("Ka" vs "Ka+") and folds accents ("Citroën" = "citroen"). */
const modelKey = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9+]/g, '');

/** When the car list names no engines for some years: offer the fuels, so the year can still be picked. */
const FUEL_ONLY_ENGINES = ['Petrol / gas', 'Diesel', 'Hybrid', 'Electric'] as const;
/** A "fuel only" engine: shown as the fuel's name and not saved as the engine (the fuel is saved already). */
export const isFuelOnlyEngine = (name: string) => (FUEL_ONLY_ENGINES as readonly string[]).includes(name);
const FUEL_ENGINES: CatalogModel['engines'] = [
  { name: 'Petrol / gas', fuel: 'gas' },
  { name: 'Diesel', fuel: 'diesel' },
  { name: 'Hybrid', fuel: 'hybrid' },
  { name: 'Electric', fuel: 'ev' },
];

/** Runs of years in [from, to] that no model page covers, e.g. [[2025, 2026]] for a Duster when pages stop at 2024. */
export function uncoveredYears(from: number, to: number, covered: ReadonlySet<number>): [number, number][] {
  const out: [number, number][] = [];
  for (let y = from; y <= to; y++) {
    if (covered.has(y)) continue;
    const last = out[out.length - 1];
    if (last && last[1] === y - 1) last[1] = y;
    else out.push([y, y]);
  }
  return out;
}

const FIRST_YEAR = 1992;

/**
 * The make's other models (name + body types, from the catalog): those without any full model page, plus the years of
 * a model that its pages don't cover (`partial`), so every year of every model can be picked (owner, 2026-12-21:
 * a 2025 Duster and a 2023 Civic couldn't be picked because older generations had pages).
 */
export function otherModelsForMake(
  make: string,
  catalog: readonly CatalogMake[] = CATALOG,
  models: readonly CarModel[] = MODELS,
  thisYear: number = new Date().getFullYear(),
): CatalogModel[] {
  const wanted = names(make);
  const covered = new Map<string, Set<number>>();
  for (const pg of modelPagesForMake(make, models)) {
    const years = covered.get(modelKey(pg.model)) ?? new Set<number>();
    for (let y = pg.years[0]; y <= pg.years[1]; y++) years.add(y);
    covered.set(modelKey(pg.model), years);
  }
  const seen = new Set<string>();
  const out: CatalogModel[] = [];
  for (const c of catalog) {
    if (!names(c.make).some((n) => wanted.includes(n))) continue;
    for (const entry of c.models) {
      const m = catalogModel(entry);
      const key = modelKey(m.name);
      if (seen.has(key)) continue;
      seen.add(key);
      const pageYears = covered.get(key);
      if (!pageYears) {
        out.push(m);
        continue;
      }
      const to = m.years[1] ?? thisYear;
      // When every engine in the car list says when it was sold, years with no engine weren't sold at all (the old
      // Puma ended in 2002, the new one came in 2019): leave them out, so the entry's years are true.
      const sold = m.engines.length && m.engines.every((e) => e.years) ? new Set<number>() : null;
      if (sold) for (const e of m.engines) for (let y = e.years![0]; y <= (e.years![1] ?? to); y++) sold.add(y);
      const notOffered = new Set(pageYears);
      if (m.notSold) for (let y = m.notSold[0]; y <= m.notSold[1]; y++) notOffered.add(y);
      if (sold) for (let y = m.years[0]; y <= to; y++) if (!sold.has(y)) notOffered.add(y);
      for (const [a, b] of uncoveredYears(m.years[0], to, notOffered)) {
        // The generations start in 1992: no leftover "1990" row next to them.
        if (b < FIRST_YEAR) continue;
        const engines = m.engines.filter((e) => !e.years || (e.years[0] <= b && (e.years[1] ?? to) >= a));
        out.push({
          ...m,
          years: [a, b === to && m.years[1] === null ? null : b],
          engines: (engines.length ? engines : FUEL_ENGINES).map((e) => ({ name: e.name, fuel: e.fuel })),
          partial: true,
        });
      }
    }
  }
  return out.sort((a, b) => byName(a.name, b.name) || a.years[0] - b.years[0]);
}

/** One model name of a make, with everything that can be picked under it. */
export interface ModelGroup {
  name: string;
  /** First and last year over all its entries (last = null while still sold). */
  years: [number, number | null];
  /** Generations with a page, and car-list entries (no page, or only the years no page covers), oldest last. */
  entries: ({ kind: 'page'; model: CarModel } | { kind: 'name'; name: CatalogModel })[];
}

/**
 * Every model of the make once, A to Z ("3 Series", "Golf"), so the list stays short however many generations there
 * are; the generation is picked next. `pagesOnly`: for linking a saved car to a page.
 */
export function modelGroupsForMake(make: string, pagesOnly = false, thisYear: number = new Date().getFullYear()): ModelGroup[] {
  const groups = new Map<string, ModelGroup>();
  const add = (name: string, from: number, to: number | null, entry: ModelGroup['entries'][number]) => {
    const g = groups.get(modelKey(name));
    if (!g) return void groups.set(modelKey(name), { name, years: [from, to], entries: [entry] });
    g.years = [Math.min(g.years[0], from), g.years[1] === null || to === null ? null : Math.max(g.years[1], to)];
    g.entries.push(entry);
  };
  for (const m of modelPagesForMake(make)) add(m.model, m.years[0], m.years[1] >= thisYear ? null : m.years[1], { kind: 'page', model: m });
  if (!pagesOnly) for (const n of otherModelsForMake(make)) add(n.name, n.years[0], n.years[1], { kind: 'name', name: n });
  const start = (e: ModelGroup['entries'][number]) => (e.kind === 'page' ? e.model.years[0] : e.name.years[0]);
  for (const g of groups.values()) g.entries.sort((a, b) => start(b) - start(a));
  return [...groups.values()].sort((a, b) => byName(a.name, b.name));
}

type GroupEntry = ModelGroup['entries'][number];
/** One entry of a make's list, as a route param ("vw-golf-mk6:Golf", "Tiggo 7:2016"). */
export const entryKey = (e: GroupEntry) => (e.kind === 'page' ? `${e.model.id}:${e.model.model}` : `${e.name.name}:${e.name.years[0]}`);
/** The entry a key names, as a model to show or pick (car-list names have no known problems). */
export function modelByEntryKey(make: string, key: string): CarModel | null {
  for (const g of modelGroupsForMake(make))
    for (const e of g.entries) if (entryKey(e) === key) return e.kind === 'page' ? e.model : catalogAsModel(make.split(' / ')[0], e.name);
  return null;
}

const plain = (x: string) =>
  x
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** An entry's name (as a key) and its words, worked out once: the search runs over every car at each letter typed. */
const searchable = new WeakMap<ModelGroup['entries'][number], { key: string; tokens: string[] }>();
function searchableOf(e: ModelGroup['entries'][number]) {
  const known = searchable.get(e);
  if (known) return known;
  const name = e.kind === 'page' ? e.model.model : e.name.name;
  const tokens = plain(`${name} ${e.kind === 'page' ? e.model.generation : ''}`).split(/[^a-z0-9+!]+/);
  // "Mk6" is found by "6" too.
  tokens.push(...tokens.map((x) => /^mk(\d+)$/.exec(x)?.[1] ?? '').filter(Boolean));
  const out = { key: modelKey(name), tokens };
  searchable.set(e, out);
  return out;
}

/** What was typed, word by word. Romanians write "Seria 3" and "Clasa C". */
const searchWords = (query: string) =>
  plain(query)
    .split(/[^a-z0-9+!]+/)
    .filter(Boolean)
    .map((w) => ({ seria: 'series', clasa: 'class' })[w] ?? w);

/**
 * Finds a car as people type it: "e36", "golf 6" (the Mk6, not every Golf sold in 2006), "w124", "3 series 2004",
 * "cclass". Every word must start a word of the name or generation, or be one of its years.
 */
export function searchGroups(
  groups: readonly ModelGroup[],
  query: string,
  thisYear: number = new Date().getFullYear(),
): ModelGroup['entries'] {
  const words = searchWords(query);
  if (!words.length) return [];
  const typed = modelKey(query);
  const found = (e: ModelGroup['entries'][number]) => {
    const [from, to] = e.kind === 'page' ? e.model.years : e.name.years;
    const { key, tokens } = searchableOf(e);
    const isYear = (w: string) => /^(19|20)\d\d$/.test(w) && Number(w) >= from && Number(w) <= (to ?? thisYear);
    return key.startsWith(typed) || words.every((w) => tokens.some((x) => x.startsWith(w)) || isYear(w));
  };
  return groups.flatMap((g) => g.entries.filter(found));
}

/** How people shorten a make when the short form isn't the start of its name ("mercedes" and "alfa" already are). */
const MAKE_SHORT: Record<string, string> = { vw: 'volkswagen', chevy: 'chevrolet', merc: 'mercedes', mb: 'mercedes' };

let everyGroup: { make: string; words: string[]; groups: ModelGroup[] }[] | null = null;
const allGroups = () =>
  (everyGroup ??= listAllMakes().map((make) => ({
    make,
    words: plain(make)
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
    groups: modelGroupsForMake(make),
  })));

const makeWords = (query: string) => searchWords(query).map((w) => MAKE_SHORT[w] ?? w);

/** Makes as people type them ("vw", "mercedes benz", "rover"): names that start like it first. */
export function searchMakes(query: string, makes: readonly string[] = listAllMakes()): string[] {
  const words = makeWords(query);
  if (!words.length) return [...makes];
  const typed = words.join(' ');
  const starts = (m: string) => plain(m).startsWith(typed);
  return makes
    .filter((m) => {
      const own = plain(m).split(/[^a-z0-9]+/);
      return words.every((w) => own.some((x) => x.startsWith(w)));
    })
    .sort((a, b) => Number(starts(b)) - Number(starts(a)));
}

/**
 * The same search before a make is picked: "golf 6", "bmw e36", "vw polo 2010". Words that are the make's name only
 * choose the make; the rest must match the model. A make alone finds nothing here (the list shows the make itself).
 */
export function searchAllMakes(query: string, limit = 30): { make: string; entry: ModelGroup['entries'][number] }[] {
  const words = makeWords(query);
  if (words.join('').length < 2) return [];
  const out: { make: string; entry: ModelGroup['entries'][number]; rank: number }[] = [];
  for (const m of allGroups()) {
    const rest = words.filter((w) => w.length < 2 || !m.words.some((x) => x.startsWith(w)));
    if (!rest.length) continue;
    const first = rest.join('');
    for (const entry of searchGroups(m.groups, rest.join(' '))) {
      const name = searchableOf(entry).key;
      // The make was typed too, then the exact name, then names that start like it.
      const rank = (rest.length < words.length ? 0 : 3) + (name === first ? 0 : name.startsWith(first) ? 1 : 2);
      out.push({ make: m.make, entry, rank });
    }
  }
  return out
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ make, entry }) => ({ make, entry }));
}

const FUEL_WORDS: Record<Powertrain, RegExp> = {
  gas: /petrol|\b(TSI|TFSI|THP|VTi|PureTech|MPI|SCe|TCe|EcoBoost|16v|8v)\b/i,
  diesel: /diesel|\b(TDI|dCi|HDi|D-4D|CDTI|CRDi|TDCi|CDI)\b/i,
  hybrid: /hybrid|PHEV/i,
  ev: /\bEV\b|electric version/i,
};

/** Engine sizes in a text, ranges filled in: "1.2-1.4 TSI" → 1.2, 1.3, 1.4. */
function sizesIn(s: string): number[] {
  const out: number[] = [];
  for (const m of s.matchAll(/(\d\.\d)(?:\s?[-–]\s?(\d\.\d))?/g))
    for (let v = Math.round(Number(m[1]) * 10); v <= Math.round(Number(m[2] ?? m[1]) * 10); v++) out.push(v);
  return out;
}

/** Strengths and buying tips worth showing for this car: "1.9 TDI is durable" says nothing about a 1.4 petrol. */
export function adviceFor(
  texts: readonly string[],
  engine: Engine | null | undefined,
  fuel: Powertrain | null,
  /** The page's engines: when the car's own isn't known yet, the ones with its fuel say which sizes fit. */
  engines: readonly Engine[] = [],
): string[] {
  const own = engine?.fuel ?? fuel;
  const mayBe = engine ? [engine] : own ? engines.filter((e) => e.fuel === own) : [];
  const ownSizes = mayBe.every((e) => sizesIn(e.name).length) ? mayBe.flatMap((e) => sizesIn(e.name)) : [];
  return texts.filter((x) => {
    const about = (Object.keys(FUEL_WORDS) as Powertrain[]).filter((f) => FUEL_WORDS[f].test(x));
    // A hybrid has a petrol engine too.
    if (own && about.length && !about.includes(own) && !(own === 'hybrid' && about.includes('gas'))) return false;
    const sizes = sizesIn(x);
    return !sizes.length || !ownSizes.length || sizes.some((v) => ownSizes.includes(v));
  });
}

const CATALOG_ID = 'catalog:';

/**
 * A model from the car list (name, years, engines, bodies) shaped like a model page with no known problems, so
 * picking it goes through the same screens as a model page: engine → year → save (owner, 2026-12-08).
 */
export function catalogAsModel(make: string, m: CatalogModel, thisYear: number = new Date().getFullYear()): CarModel {
  return {
    id: `${CATALOG_ID}${norm(make)}:${modelKey(m.name)}`,
    make,
    model: m.name,
    generation: '',
    years: [m.years[0], m.years[1] ?? thisYear],
    markets: ['global'],
    body: m.bodies,
    engines: m.engines.map((e, i) => ({
      id: `e${i + 1}`,
      name: e.name,
      fuel: e.fuel,
      ...(e.years ? { years: [e.years[0], e.years[1] ?? m.years[1] ?? thisYear] as [number, number] } : {}),
    })),
    strengths: [],
    problems: [],
    buying_tips: [],
  };
}

/** True for a car-list model shaped by catalogAsModel (it has no model page: never store its id). */
export const isCatalogModel = (m: CarModel) => m.id.startsWith(CATALOG_ID);

/** Years to offer once an engine is picked: the engine's own years when it wasn't fitted for the whole model. */
export function yearsFor(m: CarModel, e: Engine | null): [number, number] {
  if (!e?.years) return m.years;
  return [Math.max(m.years[0], e.years[0]), Math.min(m.years[1], e.years[1])];
}

/** "2017–2020", or "from 2024" when the engine runs to the model's last (or current) year. */
export function engineYearsLabel(e: [number, number], model: [number, number], thisYear: number = new Date().getFullYear()): string {
  if (e[1] >= model[1] && model[1] >= thisYear) return tr('from {year}', { year: e[0] });
  return e[0] === e[1] ? String(e[0]) : `${e[0]}–${e[1]}`;
}

/** "Volkswagen Golf · Mk7", or "Chery Tiggo 4" for a car-list model (no generation). */
export const modelTitle = (m: CarModel) => `${m.make} ${m.model}${m.generation ? ` · ${m.generation}` : ''}`;

export interface VinMatch {
  /** Make guessed from the manufacturer code (first 3 characters), if we know it. */
  make: string | null;
  year: number | null;
  /** Model generations that fit the VIN (manufacturer code, VW-group model code, year), best first. */
  candidates: CarModel[];
}

export function findModelsByVin(vin: string, models: readonly CarModel[] = MODELS, currentYear?: number): VinMatch {
  const v = vin.toUpperCase();
  const wmi = v.slice(0, 3);
  const code = v.slice(6, 8);
  const year = modelYearFromVin(v, currentYear);
  const byWmi = models.filter((m) => m.vin?.wmi.includes(wmi));
  if (byWmi.length === 0) return { make: null, year, candidates: [] };
  const make = mostCommon(byWmi.map((m) => m.make));
  // A VW-group model code (positions 7-8) is specific; otherwise all models of the manufacturer are candidates.
  const withCode = byWmi.filter((m) => m.vin?.model_codes?.includes(code));
  const pool = withCode.length ? withCode : byWmi;
  // European VINs don't always encode the year, so only narrow by year if something still matches.
  const byYear = pool.filter((m) => inYears(m, year, 0));
  const candidates = (byYear.length ? byYear : pool).sort((a, b) => b.years[0] - a.years[0]);
  return { make, year, candidates };
}

function mostCommon(xs: string[]): string {
  const counts = new Map<string, number>();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/** Matches NHTSA or user text ("HONDA", "CR-V", 2015) to our generations. */
export function findModelsByName(
  make: string | null,
  model: string | null,
  year: number | null,
  models: readonly CarModel[] = MODELS,
): CarModel[] {
  if (!make || !model) return [];
  const mk = norm(make);
  const md = norm(model);
  const makeFits = (n: string) => n === mk || mk.startsWith(n) || n.startsWith(mk);
  // "Corolla Cross", "Equinox EV" and "Rogue Sport" are models of their own, not a Corolla, Equinox or Rogue: when
  // the exact name is known, only that name counts.
  const known =
    CATALOG.some((c) => names(c.make).some(makeFits) && c.models.some((m) => norm(m.name) === md)) ||
    models.some((page) => carsOnPage(page).some((c) => makeFits(norm(c.make)) && norm(c.model) === md));
  const pagesWhere = (nameFits: (n: string) => boolean, slack = 0) =>
    models.filter((page) => carsOnPage(page).some((c) => makeFits(norm(c.make)) && nameFits(norm(c.model)) && inYears(c, year, slack)));
  const found = pagesWhere((n) => (known ? n === md : prefixMatch(md, n)));
  if (found.length) return found;
  // NHTSA files Scions under both makes ("Toyota Scion tC").
  if (mk === 'toyota' && md.startsWith('scion') && md.length > 5) return findModelsByName('Scion', md.slice(5), year, models);
  const others = otherNamesFor(make, model);
  const byOther = others.length ? pagesWhere((n) => others.includes(n)) : [];
  // A US model year can be one off the years a car was built (a 2015 Jaguar XK was built in 2014).
  return byOther.length ? byOther : pagesWhere((n) => n === md || others.includes(n), 1);
}

/**
 * "silverado1500" is a Silverado, "es350" an ES, "claclass" a CLA; but "gleclass" is not a "gl" and "glk" isn't either:
 * a short page name only matches when what follows isn't more letters (or is just "class").
 */
function prefixMatch(decoded: string, pageName: string): boolean {
  if (!decoded.startsWith(pageName)) return false;
  const rest = decoded.slice(pageName.length);
  if (/\d$/.test(pageName) && /^\d/.test(rest)) return false; // an M340i is no M3
  return pageName.length >= 4 || !/^[a-z]/.test(rest) || rest === 'class';
}

/** Engines of the model that fit a powertrain (used to pre-select or narrow the engine choice). */
export function enginesForPowertrain(model: CarModel, powertrain: Powertrain | null): CarModel['engines'] {
  return powertrain ? model.engines.filter((e) => e.fuel === powertrain) : model.engines;
}

/**
 * The engine that fits what NHTSA decoded from the VIN (fuel + displacement, e.g. "2.5L 4-cyl"), when exactly one
 * engine of the generation fits. Engine names can list several sizes ("1.4/1.6 TDCi"); any of them counts.
 */
export function engineFromDecode(
  model: CarModel,
  powertrain: Powertrain | null,
  engineDesc: string | null,
): CarModel['engines'][number] | null {
  const pool = enginesForPowertrain(model, powertrain);
  if (pool.length === 1) return pool[0];
  const m = engineDesc?.match(/(\d+(?:\.\d+)?)\s*L\b/i);
  if (!m) return null;
  const liters = Number(m[1]);
  const hits = pool.filter((e) => (e.name.match(/\d\.\d+/g) ?? []).some((x) => Math.abs(Number(x) - liters) < 0.06));
  return hits.length === 1 ? hits[0] : null;
}

/** The engine this car has: the one the user chose, else the one its VIN decode points to, else unknown. */
export function engineOfCar(
  car: { engineId: string | null; powertrain: Powertrain; engineDesc: string | null },
  model: CarModel | undefined,
): CarModel['engines'][number] | null {
  if (!model) return null;
  return model.engines.find((e) => e.id === car.engineId) ?? engineFromDecode(model, car.powertrain, car.engineDesc);
}

/** True when the generation's problems differ by engine, i.e. choosing the engine changes what we show. */
export function engineChangesProblems(model: CarModel): boolean {
  return model.problems.some((p) => !p.engines.includes('all'));
}

export interface ProblemsForCar {
  /** Problems for this engine (or "all" engines) and year. */
  relevant: ModelProblem[];
  /** Problems that only affect other engines or years of this generation. */
  other: ModelProblem[];
}

const FREQ = { common: 0, occasional: 1 } as const;
const SEV = { critical: 0, major: 1, minor: 2, info: 3 } as const;

/** Engine not known yet: its fuel still rules problems out (a diesel has no petrol timing-chain problem). */
export function problemsFor(model: CarModel, engineId: string | null, year: number | null, fuel: Powertrain | null = null): ProblemsForCar {
  const sameFuel = fuel === null ? [] : model.engines.filter((e) => e.fuel === fuel).map((e) => e.id);
  const fits = (id: string) => (engineId !== null ? id === engineId : !sameFuel.length || sameFuel.includes(id));
  const relevant: ModelProblem[] = [];
  const other: ModelProblem[] = [];
  for (const p of model.problems) {
    const engineOk = p.engines.includes('all') || p.engines.some(fits);
    const yearOk = !p.years || year === null || (year >= p.years[0] && year <= p.years[1]);
    (engineOk && yearOk ? relevant : other).push(p);
  }
  // Serious ones (fire, airbags, brakes) first even when rare, then the common ones.
  const order = (a: ModelProblem, b: ModelProblem) =>
    Number(b.severity === 'critical') - Number(a.severity === 'critical') ||
    FREQ[a.frequency] - FREQ[b.frequency] ||
    SEV[a.severity] - SEV[b.severity];
  return { relevant: relevant.sort(order), other: other.sort(order) };
}

/** Complaint groups our data says matter for this car (pushes those checklist items first). */
export function modelComplaintGroups(
  model: CarModel | null | undefined,
  engineId: string | null,
  year: number | null,
  fuel: Powertrain | null = null,
): string[] {
  if (!model) return [];
  return [
    ...new Set(
      problemsFor(model, engineId, year, fuel)
        .relevant.map((p) => p.complaint_group)
        .filter((g): g is string => !!g),
    ),
  ];
}
