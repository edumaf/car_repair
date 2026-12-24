// NHTSA lookups (CLAUDE.md §7.1): vPIC decode, recalls, complaints, safety ratings, and the year/make/model lists.
// Pure TS with an injected HTTP getter, so the same code runs in the /vehicle Edge Function (Deno), in the dev-only
// "direct" client on the phone, in the fixture script and in tests. Facts come only from these responses (§2.2).
import type { Powertrain } from '../types';
import { displayMake, displayModel, normalizeDecode, normalizeRecalls, normalizeSafety, summarizeComplaints } from './normalize';
import type { ComplaintsAsk, ComplaintSummary, Recall, SafetyRating, VehicleDecode, VehicleReport } from './types';

/** GET a URL and return parsed JSON. Must throw on network errors, timeouts and non-JSON. */
export type HttpGet = (url: string) => Promise<any>;

export class NhtsaError extends Error {
  constructor(
    public readonly code: 'not_found' | 'network' | 'timeout',
    message: string,
  ) {
    super(message);
    this.name = 'NhtsaError';
  }
}

export const NHTSA_TIMEOUT_MS = 10_000;
/** The complaints of a popular car take NHTSA 12 to 25 seconds, every time (measured 2026-12-24: CR-V 15 s, Cherokee 23 s). */
export const COMPLAINTS_TIMEOUT_MS = 50_000;

/**
 * Wraps fetch with a timeout and NHTSA's quirk: api.nhtsa.gov answers "no results" with HTTP 400 and a normal
 * body ({count: 0, results: []}), which we treat as an empty result rather than an error.
 */
export function makeHttpGet(fetchImpl: typeof fetch, timeoutMs = NHTSA_TIMEOUT_MS): HttpGet {
  return async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
      const body = await res.json().catch(() => null);
      if (res.ok && body) return body;
      if (res.status === 400 && body && (Array.isArray(body.results) || Array.isArray(body.Results))) return body;
      throw new NhtsaError('network', 'NHTSA isn’t answering right now. Try again in a minute.');
    } catch (e) {
      if (e instanceof NhtsaError) throw e;
      if ((e as Error)?.name === 'AbortError') throw new NhtsaError('timeout', 'NHTSA took too long to answer. Try again.');
      // fetch() itself failed ("Failed to fetch" / "Network request failed"): no connection.
      throw new NhtsaError('network', 'No connection. Check your internet and try again.');
    } finally {
      clearTimeout(timer);
    }
  };
}

const VPIC = 'https://vpic.nhtsa.dot.gov/api/vehicles';
const API = 'https://api.nhtsa.gov';
const q = encodeURIComponent;

// ---------- Decode ----------

export async function decodeVin(http: HttpGet, vin: string): Promise<VehicleDecode> {
  const body = await http(`${VPIC}/DecodeVinValues/${q(vin)}?format=json`);
  const row = body?.Results?.[0];
  const decode = row ? normalizeDecode(row, vin) : null;
  if (!decode || !decode.make || !decode.model || !decode.year) {
    throw new NhtsaError(
      'not_found',
      "NHTSA couldn't decode this VIN. Check it against the door sticker, or pick the year, make and model instead.",
    );
  }
  return decode;
}

// ---------- Model-name variants ----------

const normName = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

/**
 * Spelling variants only ("F150" ↔ "F-150"); never a different model (dropping words could turn "Civic Hybrid"
 * into "Civic" and show the wrong car's data). The original name always comes first.
 */
export function modelVariants(model: string): string[] {
  const m = model.trim();
  const out = [m, m.replace(/-/g, ''), m.replace(/-/g, ' '), m.replace(/([A-Za-z])(\d)/g, '$1-$2')];
  const seen = new Set<string>();
  return out.filter((v) => {
    const k = v.toUpperCase();
    if (!v || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Other names NHTSA files a decoded car under, built from vPIC's trim/series (eval: docs/eval-vehicle.md):
 * Mercedes-Benz decodes as "C-Class" + "C300-4M" but its recalls are filed as "C300"; Lexus decodes as "ES" + "350"
 * but is filed as "ES350" / "ES 350". Never a different car: the alternatives come from this VIN's own decode.
 */
export function altModelNames(model: string | null, trim: string | null): string[] {
  if (!model || !trim) return [];
  const out: string[] = [];
  // Mercedes-style class name + model code in the trim ("C300-4M", "GLC 300-4M", "E350").
  if (/-CLASS$/i.test(model)) {
    const m = trim.match(/^([A-Z]{1,3})\s?(\d{2,3})/i);
    if (m) out.push(`${m[1].toUpperCase()}${m[2]}`, `${m[1].toUpperCase()} ${m[2]}`);
  }
  // Lexus-style letters-only model + displacement-style trim ("ES" + "350", "RX" + "450h").
  if (/^[A-Z]{2,3}$/i.test(model)) {
    const m = trim.match(/^(\d{3})([A-Z]{0,2})\b/i);
    if (m) out.push(`${model.toUpperCase()}${m[1]}${m[2].toUpperCase()}`, `${model.toUpperCase()} ${m[1]}${m[2].toUpperCase()}`);
  }
  return out;
}

/** `partial`: NHTSA answered for the recalls or for the complaints only, so names may be missing. */
export type NameList = { names: string[]; partial: boolean };

/** Names from NHTSA's two lists (cars with recalls, cars with complaints), deduped, as NHTSA writes them. */
async function namesFrom(http: HttpGet, field: 'make' | 'model', url: (issueType: 'r' | 'c') => string): Promise<NameList> {
  const lists = await Promise.allSettled((['r', 'c'] as const).map((t) => http(url(t))));
  const failed = lists.filter((l) => l.status === 'rejected');
  if (failed.length === lists.length) throw failed[0].reason;
  const names = new Map<string, string>();
  for (const l of lists) {
    if (l.status !== 'fulfilled') continue;
    for (const row of l.value?.results ?? []) {
      const name = typeof row?.[field] === 'string' ? row[field].trim() : '';
      if (name) names.set(normName(name), name);
    }
  }
  return { names: [...names.values()].sort((a, b) => a.localeCompare(b)), partial: failed.length > 0 };
}

/** Model names NHTSA uses for a make/year. (Without "max" it sends the first 10 only.) */
export const listModels = (http: HttpGet, year: number, make: string): Promise<NameList> =>
  namesFrom(http, 'model', (t) => `${API}/products/vehicle/models?modelYear=${year}&make=${q(make)}&issueType=${t}&max=1000`);

/** Makes NHTSA has recall or complaint records for in a model year. */
export const listMakes = (http: HttpGet, year: number): Promise<NameList> =>
  namesFrom(http, 'make', (t) => `${API}/products/vehicle/makes?modelYear=${year}&issueType=${t}`);

// ---------- NHTSA's names for one car ----------

/** Words that only say which cab, body, drive or engine: an "F-150 SUPER CREW" is an F-150. */
const SAME_CAR =
  /^(CREW|QUAD|REGULAR|EXTENDED|SUPER|SUPERCAB|SUPERCREW|DOUBLE|ACCESS|KING|MEGA|CREWMAX|CAB|CARGO|PASSENGER|PASS|WAGON|VAN|CUTAWAY|HIGH|MEDIUM|LOW|ROOF|SD|DUTY|LWB|SWB|SEATS?|DOORS?|HARDTOP|MIATA|CARRERA|XDRIVE|4MATIC|QUATTRO|ALL4|AWD|FWD|RWD|4WD|2WD|ALL|VARIANTS|KWH|BATTERY|[TBD]\d|G\d{4}|P?\d+[DI]?)$/;
/** Close enough when NHTSA has nothing nearer: a Sienna of 2022 is only filed as "SIENNA HYBRID". */
const SAME_FAMILY = /^(HYBRID|PLUG|IN|PHEV|HEV|RECHARGE|PLUS|DIESEL|CONVERTIBLE|CABRIO|CABRIOLET|COUPE|SEDAN|HATCHBACK|LIFTBACK|SI)$/;

/**
 * How NHTSA files this car in its own list of names. "exact": the car's name. "same": the same car by cab or engine
 * ("TACOMA CREW CAB", "XC90 T6"); NHTSA answers any of them with all of them. "near": only if there's nothing else.
 * Never another model: "RANGE ROVER EVOQUE" isn't a Range Rover, "CX-30" isn't a CX-3.
 */
export function nameFamily(make: string, model: string, list: readonly string[]): { exact: string[]; same: string[]; near: string[] } {
  const own = (raw: string) => {
    let x = raw.toUpperCase().trim();
    if (x.startsWith(`${make.toUpperCase()} `)) x = x.slice(make.length + 1).trim(); // "AUDI A4"
    return /^mini$/i.test(make) ? x.replace(/^(COOPER S|COOPER|JCW)\s+(?=\S)/, '') : x; // "COOPER S COUNTRYMAN"
  };
  const target = normName(own(model));
  // A BMW 330i is filed as "330I" or as "3 SERIES", depending on the year.
  const series = /^bmw$/i.test(make) ? /^(\d)\d\d[A-Z]*$/.exec(target)?.[1] : undefined;
  const out = { exact: [] as string[], same: [] as string[], near: [] as string[] };
  if (!target) return out;
  for (const raw of list) {
    const name = own(raw);
    if (series && name === `${series} SERIES`) {
      out.exact.push(raw);
      continue;
    }
    let i = 0;
    let k = 0;
    for (; i < name.length && k < target.length; i++) {
      if (!/[A-Z0-9]/.test(name[i])) continue;
      if (name[i] !== target[k]) break;
      k++;
    }
    if (k < target.length || /[A-Z0-9]/.test(name[i] ?? ' ')) continue; // another name, or "CX-30" for a CX-3
    const rest = name
      .slice(i)
      .split(/[^A-Z0-9]+/)
      .filter(Boolean);
    if (!rest.length) out.exact.push(raw);
    else if (rest.every((w) => SAME_CAR.test(w))) out.same.push(raw);
    else if (rest.every((w) => SAME_CAR.test(w) || SAME_FAMILY.test(w))) out.near.push(raw);
  }
  return out;
}

export const MAX_NAMES = 12;

/** Names NHTSA uses that no list tells: heavy Fords are "F-250 SD", some recalls say just "SIERRA", a C300 is a C-Class. */
function otherNames(make: string, model: string): string[] {
  const m = model.trim();
  const size = /^(.+?) [123]500( ?HD)?$/i.exec(m)?.[1];
  const heavy = /^ford$/i.test(make) ? /^F-?([2-6]50)$/i.exec(m)?.[1] : undefined;
  const benz = /^mercedes/i.test(make) ? /^([A-Z]{1,3}) ?\d{2,3}/i.exec(m)?.[1] : undefined;
  // "IS250" for the complaints, "IS 250" for the recalls.
  const code = /^(mercedes|lexus|infiniti)/i.test(make) ? /^([A-Z]{1,3}) ?(\d{2,3}[A-Z]{0,2})$/i.exec(m) : null;
  return [
    ...(code ? [`${code[1]}${code[2]}`, `${code[1]} ${code[2]}`] : []),
    ...(size ? [size] : []),
    ...(heavy ? [`F-${heavy} SD`] : []),
    ...(benz ? [`${benz.toUpperCase()}-CLASS`] : []),
  ];
}

/**
 * The names to ask NHTSA about for one car. Recalls and complaints don't use the same ones (a 330i's complaints are under
 * "3 SERIES", its recalls under "330I"), so the car's own name is always asked. Recalls: every name of the car, a missed
 * recall is a safety matter. Complaints are slow and come back for the whole family: one or two of its names are enough.
 */
export function namesToAsk(
  make: string,
  model: string,
  alternates: readonly string[],
  list: readonly string[],
): { recalls: string[]; complaints: string[] } {
  const { exact, same, near } = nameFamily(make, model, list);
  const own = exact.find((x) => normName(x) === normName(model));
  const sure = [
    ...(own ? [own] : list.length ? [model.trim()] : modelVariants(model)),
    ...exact.slice(0, 4),
    ...alternates,
    ...otherNames(make, model),
  ];
  const family = exact.length || same.length ? same : near;
  const unique = (names: readonly string[]) => {
    const seen = new Set<string>();
    return names.filter((n) => !seen.has(n.toUpperCase()) && seen.add(n.toUpperCase())).slice(0, MAX_NAMES);
  };
  return {
    recalls: unique([...sure, ...family]),
    complaints: unique([...sure, ...(family.length > 1 ? [family[0], family[family.length - 1]] : family)]),
  };
}

export async function fetchRecalls(http: HttpGet, year: number, make: string, names: readonly string[]): Promise<Recall[]> {
  const rows = await Promise.all(
    names.map(async (m) => {
      const body = await http(`${API}/recalls/recallsByVehicle?make=${q(make)}&model=${q(m)}&modelYear=${year}`);
      return (body?.results ?? []) as any[];
    }),
  );
  return normalizeRecalls(rows.flat()); // de-duplicates by campaign
}

/** `partial`: one of the names wasn't answered, so there may be more. */
export async function fetchComplaintRows(
  http: HttpGet,
  year: number,
  make: string,
  names: readonly string[],
): Promise<{ rows: any[]; partial: boolean }> {
  const answers = await Promise.allSettled(
    names.map(async (m) => {
      const body = await http(`${API}/complaints/complaintsByVehicle?make=${q(make)}&model=${q(m)}&modelYear=${year}`);
      return (body?.results ?? []) as any[];
    }),
  );
  const rows = answers.flatMap((a) => (a.status === 'fulfilled' ? a.value : []));
  const failed = answers.find((a) => a.status === 'rejected');
  if (failed && !rows.length) throw failed.reason; // "none on file" only when every name was answered
  // The same complaint comes back under each of the names we asked for: count it once.
  const seen = new Set<string>();
  const once = rows.filter((r) => {
    const id = r?.odiNumber != null ? String(r.odiNumber) : null;
    if (id === null) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  return { rows: once, partial: !!failed };
}

/** The owner complaints of a report, asked on their own because NHTSA is so slow with them (`report.complaintsAsk`). */
export async function getComplaints(
  http: HttpGet,
  ask: ComplaintsAsk,
  keywordGroups: Readonly<Record<string, readonly string[]>>,
): Promise<ComplaintSummary> {
  const { rows, partial } = await fetchComplaintRows(http, ask.year, ask.make, ask.names);
  return { ...summarizeComplaints(rows, keywordGroups), ...(partial ? { partial } : {}) };
}

/** The first name that was tested; between the cabs of one pickup, the lowest rating (its description says which cab). */
export async function fetchSafety(http: HttpGet, year: number, make: string, names: readonly string[]): Promise<SafetyRating | null> {
  const found = await Promise.all(
    names.map(async (m) => {
      const list = await http(`${API}/SafetyRatings/modelyear/${year}/make/${q(make)}/model/${q(m)}`);
      const id = list?.Results?.[0]?.VehicleId;
      if (!id) return null;
      const detail = await http(`${API}/SafetyRatings/VehicleId/${id}`);
      return normalizeSafety(detail?.Results?.[0]);
    }),
  );
  const own = found[0]?.overall ? found[0] : null;
  const rated = found.filter((x): x is SafetyRating => !!x?.overall).sort((a, b) => a.overall! - b.overall!);
  return own ?? rated[0] ?? found.find((x) => !!x) ?? null;
}

// ---------- Full report ----------

export type ReportLookup = { vin: string } | { year: number; make: string; model: string; powertrain?: Powertrain };

/**
 * Builds a VehicleReport. Decode failures throw (nothing to show); recalls and ratings load in parallel and become null
 * individually if they fail (partial results are fine, CLAUDE.md §7.1; `incomplete` says which). The owner complaints
 * come later: `complaintsAsk` says what to ask for (getComplaints). Without NHTSA's list of names that would find none for
 * cars it files under others ("F-150 SUPER CREW"), so then they count as "couldn't be loaded".
 */
export async function getVehicleReport(http: HttpGet, lookup: ReportLookup, now: () => number = Date.now): Promise<VehicleReport> {
  const decode: VehicleDecode =
    'vin' in lookup
      ? await decodeVin(http, lookup.vin)
      : {
          vin: null,
          year: lookup.year,
          make: displayMake(lookup.make),
          model: displayModel(lookup.model),
          trim: null,
          body: null,
          powertrain: lookup.powertrain ?? 'gas',
          engineDesc: null,
          drive: null,
          plantCountry: null,
          decodeWarnings: [],
        };
  // Query with the names as given (NHTSA matching is case-insensitive); show the display versions.
  const year = decode.year as number;
  const make = 'vin' in lookup ? (decode.make as string) : lookup.make;
  const model = 'vin' in lookup ? (decode.model as string) : lookup.model;

  // VIN lookups: also the names NHTSA files this car under (Mercedes "C300", Lexus "ES 350"); a year/make/model
  // pick already uses NHTSA's own name.
  const alternates = 'vin' in lookup ? altModelNames(decode.model, decode.trim) : [];
  const list = await listModels(http, year, make).catch((): NameList => ({ names: [], partial: true }));
  const names = namesToAsk(make, model, alternates, list.names);
  const [recalls, safety] = await Promise.allSettled([
    fetchRecalls(http, year, make, names.recalls),
    fetchSafety(http, year, make, names.complaints),
  ]);
  const incomplete = [...(list.partial ? ['names' as const] : []), ...(safety.status === 'rejected' ? ['safety' as const] : [])];
  return {
    decode,
    recalls: recalls.status === 'fulfilled' ? recalls.value : null,
    complaints: null,
    ...(list.partial ? {} : { complaintsAsk: { year, make, names: names.complaints } }),
    safety: safety.status === 'fulfilled' ? safety.value : null,
    ...(incomplete.length ? { incomplete } : {}),
    coverage: 'nhtsa',
    fetchedAt: now(),
  };
}

/** The report with the complaints in it (or without them, when NHTSA doesn't answer), for the scripts. */
export async function getFullReport(
  http: HttpGet,
  lookup: ReportLookup,
  keywordGroups: Readonly<Record<string, readonly string[]>>,
): Promise<VehicleReport> {
  const { complaintsAsk, ...report } = await getVehicleReport(http, lookup);
  return { ...report, complaints: complaintsAsk ? await getComplaints(http, complaintsAsk, keywordGroups).catch(() => null) : null };
}
