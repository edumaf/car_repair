// The car report's "instrument cluster" (design B, owner 2026-12-20): four warning lamps that light up when there is
// something to look at, like a dashboard. Pure TS: decides each lamp's state, badge and short note from the report.
//
// Colors are about attention, never a verdict on the car (CLAUDE.md §2.1): amber = look at this, red = NHTSA says
// don't drive / park outside, green = a good official crash rating only, dim = nothing found, off = no data here.
import type { Recall, VehicleReport } from '../vehicle/types';

export type LampId = 'problems' | 'recalls' | 'complaints' | 'crash';
export type LampState = 'lit' | 'alert' | 'good' | 'dim' | 'off';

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
  /** The car's generation is too new for known problems (model page with too_new). */
  tooNew?: boolean;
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

const severeRecall = (r: Recall) => r.parkIt || r.parkOutside;

export function reportLamps({ report, knownProblems, modelPageMayFit, decimal = '.', tooNew = false }: LampInput): Lamp[] {
  // The report, only when its recall/complaint/rating data can exist (US-market car).
  const us = report && report.coverage !== 'none' ? report : null;
  const usOnly = (id: LampId): Lamp => ({ id, state: 'off', badge: null, note: report ? 'US cars only' : null });

  const problems: Lamp =
    knownProblems === null
      ? { id: 'problems', state: 'off', badge: null, note: modelPageMayFit ? 'Pick the model' : 'Not in our data' }
      : tooNew
        ? { id: 'problems', state: 'dim', badge: null, note: 'Too new' }
        : knownProblems === 0
          ? { id: 'problems', state: 'dim', badge: '0', note: 'None listed' }
          : { id: 'problems', state: 'lit', badge: String(knownProblems), note: null };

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
  else if (us.complaints === null) complaints = { id: 'complaints', state: 'off', badge: null, note: 'Couldn’t load' };
  else if (us.complaints.total === 0) complaints = { id: 'complaints', state: 'dim', badge: '0', note: 'None on file' };
  else complaints = { id: 'complaints', state: 'lit', badge: compactCount(us.complaints.total, decimal), note: null };

  let crash: Lamp;
  const stars = us?.safety?.overall ?? null;
  if (!us) crash = usOnly('crash');
  else if (!stars) crash = { id: 'crash', state: 'dim', badge: null, note: 'Not rated' };
  else crash = { id: 'crash', state: stars >= 4 ? 'good' : stars === 3 ? 'lit' : 'alert', badge: `${stars}★`, note: 'out of 5' };

  return [problems, recalls, complaints, crash];
}

/** Fuel-gauge segments lit for an inspection: at least one as soon as one check is done, all when complete. */
export function gaugeSegments(checked: number, total: number, segments: number): number {
  if (total <= 0 || checked <= 0) return 0;
  if (checked >= total) return segments;
  return Math.min(segments - 1, Math.max(1, Math.round((checked / total) * segments)));
}
