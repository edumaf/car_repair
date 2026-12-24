// The car report's "instrument cluster" (design B, owner 2026-12-20): four warning lamps that light up when there is
// something to look at, like a dashboard. Pure TS: decides each lamp's state, badge and short note from the report.
//
// Colors are about attention, never a verdict on the car (CLAUDE.md §2.1): amber = look at this, red = NHTSA says
// don't drive / park outside, green = a good official crash rating only, info = something to read, dim = nothing found,
// off = no data here.
//
// Outside the US (owner, 2026-12-22) the same lamps use European data: EU recall alerts, how the model does at the
// UK's yearly inspection (instead of owner complaints), and crash tests (core/europe/europe.ts).
import { inspectionLooksWorse, usStars, type EuropeData } from '../europe/europe';
import type { Recall, VehicleReport } from '../vehicle/types';

export type LampId = 'problems' | 'recalls' | 'complaints' | 'inspection' | 'crash';
export type LampState = 'lit' | 'alert' | 'good' | 'info' | 'dim' | 'off';

export interface Lamp {
  id: LampId;
  state: LampState;
  /** Small number on the lamp ("12", "2.3k", "5★"); null when there is nothing to count. */
  badge: string | null;
  /** One short line under the label (English key for tr()), or null. */
  note: string | null;
}

export interface LampInput {
  report: VehicleReport | null;
  /** Known problems for this car's engine and year from our model data; null when the car has no model page. */
  knownProblems: number | null;
  /** The car could get a model page if the user picks the exact model (shown as a hint on the dim lamp). */
  modelPageMayFit: boolean;
  /** Decimal separator for the compact badge ("2.3k" / "2,3k"). */
  decimal?: '.' | ',';
  /** European data for a car NHTSA doesn't cover; null/left out = none (then the lamps ask for the VIN: a US buyer). */
  europe?: EuropeData | null;
  /** The car's generation is too new for known problems (model page with too_new). */
  tooNew?: boolean;
  /** The owner complaints are still on their way (useComplaints). */
  complaintsLoading?: boolean;
}

/** 2315 → "2.3k", 12000 → "12k", 950 → "950". */
export function compactCount(n: number, decimal: '.' | ',' = '.'): string {
  if (n < 1000) return String(n);
  if (n < 10000)
    return `${(Math.floor(n / 100) / 10)
      .toFixed(1)
      .replace('.', decimal)
      .replace(/[.,]0$/, '')}k`;
  return `${Math.floor(n / 1000)}k`;
}

/** A US buyer who picked the car by name: the official US data needs the VIN. */
export const NEEDS_VIN = 'Needs the VIN';
/** Added by VIN, but not a car NHTSA knows (built for another country). */
export const NO_US_DATA = 'No US data';

const severeRecall = (r: Recall) => r.parkIt || r.parkOutside;

const starsLamp = (stars: number, note: string): Lamp => ({
  id: 'crash',
  state: stars >= 4 ? 'good' : stars === 3 ? 'lit' : 'alert',
  badge: `${stars}★`,
  note,
});

/** Recalls, yearly inspection and crash test from the European sources. */
function europeLamps(europe: EuropeData, modelPageMayFit: boolean): Lamp[] {
  const { recalls, inspection, crash } = europe;
  // Without a page of ours there's nothing to match the sources to.
  const none = modelPageMayFit ? 'Pick the model' : 'Not in our data';
  return [
    recalls === null
      ? { id: 'recalls', state: 'off', badge: null, note: none }
      : recalls.length
        ? { id: 'recalls', state: 'lit', badge: String(recalls.length), note: 'EU alerts' }
        : { id: 'recalls', state: 'dim', badge: '0', note: 'None found' },
    inspection
      ? { id: 'inspection', state: inspectionLooksWorse(inspection) ? 'lit' : 'info', badge: `${inspection.fail}%`, note: 'fail' }
      : { id: 'inspection', state: recalls === null ? 'off' : 'dim', badge: null, note: recalls === null ? none : 'Too few tests' },
    crash?.us
      ? starsLamp(usStars(crash.us), 'US test')
      : crash?.eu
        ? { id: 'crash', state: 'info', badge: String(crash.eu.year), note: 'Euro NCAP' }
        : { id: 'crash', state: recalls === null ? 'off' : 'dim', badge: null, note: recalls === null ? none : 'Not online' },
  ];
}

export function reportLamps({
  report,
  knownProblems,
  modelPageMayFit,
  decimal = '.',
  tooNew = false,
  europe = null,
  complaintsLoading = false,
}: LampInput): Lamp[] {
  // The report, only when its recall/complaint/rating data can exist (US-market car).
  const us = report && report.coverage !== 'none' ? report : null;
  const usOnly = (id: LampId): Lamp => ({
    id,
    state: 'off',
    badge: null,
    note: report ? (report.decode.vin ? NO_US_DATA : NEEDS_VIN) : null,
  });

  const problems: Lamp =
    knownProblems === null
      ? { id: 'problems', state: 'off', badge: null, note: modelPageMayFit ? 'Pick the model' : 'Not in our data' }
      : tooNew
        ? { id: 'problems', state: 'dim', badge: null, note: 'Too new' }
        : knownProblems === 0
          ? { id: 'problems', state: 'dim', badge: '0', note: 'None listed' }
          : { id: 'problems', state: 'lit', badge: String(knownProblems), note: null };

  if (!us && report && europe) return [problems, ...europeLamps(europe, modelPageMayFit)];

  let recalls: Lamp;
  if (!us) recalls = usOnly('recalls');
  else if (us.recalls === null) recalls = { id: 'recalls', state: 'off', badge: null, note: 'Couldn’t load' };
  else if (us.recalls.length === 0) recalls = { id: 'recalls', state: 'dim', badge: '0', note: 'None found' };
  else
    recalls = {
      id: 'recalls',
      state: us.recalls.some(severeRecall) ? 'alert' : 'lit',
      badge: String(us.recalls.length),
      note: null,
    };

  let complaints: Lamp;
  if (!us) complaints = usOnly('complaints');
  else if (us.complaints === null)
    complaints = { id: 'complaints', state: 'off', badge: null, note: complaintsLoading ? 'Loading…' : 'Couldn’t load' };
  else if (us.complaints.total === 0) complaints = { id: 'complaints', state: 'dim', badge: '0', note: 'None on file' };
  else complaints = { id: 'complaints', state: 'lit', badge: compactCount(us.complaints.total, decimal), note: null };

  let crash: Lamp;
  const stars = us?.safety?.overall ?? null;
  if (!us) crash = usOnly('crash');
  else if (!stars && us.incomplete?.includes('safety')) crash = { id: 'crash', state: 'off', badge: null, note: 'Couldn’t load' };
  else if (!stars) crash = { id: 'crash', state: 'dim', badge: null, note: 'Not rated' };
  else crash = starsLamp(stars, 'out of 5');

  return [problems, recalls, complaints, crash];
}

/** Fuel-gauge segments lit for an inspection: at least one as soon as one check is done, all when complete. */
export function gaugeSegments(checked: number, total: number, segments: number): number {
  if (total <= 0 || checked <= 0) return 0;
  if (checked >= total) return segments;
  return Math.min(segments - 1, Math.max(1, Math.round((checked / total) * segments)));
}
