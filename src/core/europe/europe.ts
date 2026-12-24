// Official European data for cars outside NHTSA's reach (owner, 2026-12-22: the icons must work outside the US too).
// Bundled in data/europe/*.json, made by scripts/europe; it works offline. Three sources:
//  - recalls: EU Safety Gate alerts (European Commission);
//  - yearly inspection: UK MOT results for the same model (DVSA, Open Government Licence);
//  - crash test: NHTSA stars when the same model was sold in the US; for Euro NCAP only the address of its own page
//    (it doesn't allow its ratings to be copied in commercial apps).
// Everything is about the model, never about this exact car. Pure TS.
import { modelOfCar } from '../models/matchModels';
import { getRegion } from '../region';
import type { Car, Powertrain } from '../types';
import type { VehicleReport } from '../vehicle/types';

export interface EuRecall {
  id: string;
  /** Build years; from = null when the alert only says "until". */
  from: number | null;
  to: number;
  /** Key of RECALL_PART_LABEL / RECALL_RISK_LABEL. */
  part: string;
  risk: string;
  published: number;
  /** Official text (English), and the Commission's machine translation. */
  en: string;
  ro: string | null;
  /** The alert's own page, when it has one. */
  url: string | null;
}
export interface InspectionStat {
  tests: number;
  /** % that fail the first time, for this model and on average for cars of the same age. */
  fail: number;
  avg: number;
  /** Parts that fail clearly more often than on cars of the same age: [part, % here, % average], worst first. */
  worse: [string, number, number][];
}
/** NHTSA: one overall rating from 2011 on, separate front and side stars before. */
export interface UsStars {
  stars?: number;
  front?: number;
  side?: number;
  year: number;
}
export interface CrashTests {
  us?: UsStars;
  eu?: { year: number; url: string };
}
export interface EuropeData {
  /** null = the car has no page of ours, so we can't match alerts to it. */
  recalls: EuRecall[] | null;
  inspection: InspectionStat | null;
  crash: CrashTests | null;
}

type Raw<T> = Record<string, T | string>;
interface RawRecall {
  from: number | null;
  to: number;
  last: number;
  part: string;
  risk: string;
  published: number;
  en: string;
  ro: string | null;
  fuel?: Powertrain[];
}
type FuelKey = 'all' | Powertrain;
export interface RecallsFile {
  _meta: { source: string; from: number; to: number };
  recalls: Record<string, RawRecall>;
  cars: Raw<string[]>;
}
export interface InspectionsFile {
  _meta: { source: string; licence: string; year: number; tests: number };
  cars: Raw<Partial<Record<FuelKey, InspectionStat>>>;
}
export interface CrashFile {
  _meta: { us: string; eu: string };
  cars: Raw<{ us?: UsStars; eu?: { year: number; page: string } }>;
}

// Loaded the first time a car needs them, not at app start (the recall texts are ~1.6 MB).
export const recallsFile = () => require('../../../data/europe/recalls.json') as RecallsFile;
export const inspectionsFile = () => require('../../../data/europe/inspections.json') as unknown as InspectionsFile;
export const crashFile = () => require('../../../data/europe/crash_tests.json') as CrashFile;

/** A car's entry; the value may point to another name of the same car ("Golf Variant" → "Golf"). */
function entry<T>(cars: Raw<T>, key: string): T | null {
  const v = cars[key];
  if (typeof v !== 'string') return v ?? null;
  const target = cars[v];
  return typeof target === 'string' ? null : (target ?? null);
}

type EuropeCar = Pick<Car, 'modelId' | 'make' | 'model' | 'year' | 'powertrain'>;

const num = (id: string) => Number(id.replace(/\D/g, ''));

const ALERT_PAGE = 'https://ec.europa.eu/safety-gate-alerts/screen/webReport/alertDetail/';
const NCAP_PAGE = 'https://www.euroncap.com/assessments/';

function recallsFor(key: string, car: EuropeCar): EuRecall[] {
  const file = recallsFile();
  const out = new Map<string, EuRecall>();
  for (const id of entry(file.cars, key) ?? []) {
    const r = file.recalls[id];
    // Built in those years (a car made late in the year is often registered the next one).
    if (car.year !== null && ((r.from !== null && car.year < r.from) || car.year > r.last)) continue;
    if (r.fuel && !r.fuel.includes(car.powertrain)) continue;
    // Countries often report the same problem again for other build dates: one line per problem, the newest alert.
    const problem = `${r.part}|${r.risk}`;
    const before = out.get(problem);
    if (before && (before.published > r.published || (before.published === r.published && num(before.id) > num(id)))) continue;
    out.set(problem, {
      id,
      from: r.from,
      to: r.to,
      part: r.part,
      risk: r.risk,
      published: r.published,
      en: r.en,
      ro: r.ro,
      url: /^\d+$/.test(id) ? ALERT_PAGE + id : null,
    });
  }
  // An alert that only says "airbags" repeats the ones about the driver's or passenger's airbag.
  for (const risk of ['fragments', 'airbag_fails'])
    if (out.has(`airbag_driver|${risk}`) || out.has(`airbag_passenger|${risk}`)) out.delete(`airbag|${risk}`);
  return [...out.values()].sort((a, b) => b.published - a.published || num(b.id) - num(a.id));
}

/**
 * The tests of cars with this fuel, unless most of the model's tests aren't filed under any fuel we know: 2,594 of the Leaf's
 * 42,784 were, and only those few would say it hardly ever fails.
 */
function inspectionFor(stats: Partial<Record<FuelKey, InspectionStat>>, fuel: Powertrain): InspectionStat | null {
  const { all = null, ...byFuel } = stats;
  const known = Object.values(byFuel).reduce((sum, s) => sum + s.tests, 0);
  return all && known < all.tests / 2 ? all : (stats[fuel] ?? all);
}

const NO_DATA: EuropeData = { recalls: null, inspection: null, crash: null };

/** Everything the European sources say about this car's model, build year and fuel. */
export function europeOfCar(car: EuropeCar): EuropeData {
  const model = modelOfCar(car);
  if (!model) return NO_DATA;
  const key = `${model.id}|${model.model}`;
  const stats = entry(inspectionsFile().cars, key);
  const crash = entry(crashFile().cars, key);
  // One page can hold the same name twice (Audi RS4 B7 and B8): only a test of this one counts.
  const ours = (year: number) => year >= model.years[0] - 1 && year <= (model.years[1] ?? year);
  return {
    recalls: recallsFor(key, car),
    inspection: stats && inspectionFor(stats, car.powertrain),
    crash: crash && {
      ...(crash.us && ours(crash.us.year) ? { us: crash.us } : {}),
      ...(crash.eu && ours(crash.eu.year) ? { eu: { year: crash.eu.year, url: `${NCAP_PAGE}${crash.eu.page}/` } } : {}),
    },
  };
}

/**
 * How many recalls to ask the seller about: NHTSA's for this car, else the EU alerts for its model. Null = unknown
 * (no page of ours, or a US buyer who hasn't added the VIN).
 */
export function recallCountOf(car: EuropeCar & { report: VehicleReport | null }): number | null {
  if (car.report && car.report.coverage !== 'none') return car.report.recalls?.length ?? null;
  return car.report && getRegion() !== 'us' ? (europeOfCar(car).recalls?.length ?? null) : null;
}

/** The stars to show on the icon: the overall rating, or the lower of front and side. */
export const usStars = (us: UsStars): number => us.stars ?? Math.min(us.front ?? 5, us.side ?? 5);

/** Worth a look: it fails more than cars of the same age, or about as often but with weak spots of its own. */
export const inspectionLooksWorse = (s: InspectionStat): boolean => s.fail >= s.avg + 3 || (s.worse.length > 0 && s.fail > s.avg - 3);
