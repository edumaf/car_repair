// Builds the model-aware inspection checklist (CLAUDE.md §6.4).
import { CHECKLIST_ITEMS, SECTIONS } from '../data/seed';
import type { ModelProblem } from '../data/knowledgeSchema';
import type { ChecklistItem, Section } from '../data/seedSchema';
import type { Answer, CarPurpose, Powertrain } from '../types';
import { problemsAbout } from './problemsAbout';

export interface ChecklistEntry {
  item: ChecklistItem;
  /** Owners report this area a lot (NHTSA), or the model has a known problem this check can find. */
  knownProblemArea: boolean;
}

export interface ChecklistSection {
  section: Section;
  entries: ChecklistEntry[];
}

/** What a checklist is made for. `purpose`: "sell" = the user's own car, before selling it. */
export interface ChecklistCar {
  powertrain: Powertrain;
  purpose?: CarPurpose;
  /** "1.8 hybrid (122 hp)": tells a hybrid that can't be plugged in. */
  engineDesc?: string | null;
}

/** Questions about a stranger's car: is it theirs, is the mileage true, did they warm it up. Not for your own. */
const ONLY_WHEN_BUYING = new Set(['vin_match', 'title_status', 'odometer_plausible', 'engine_cold_start']);

/** "1.8 hybrid" has no charge port; "eHybrid", "330e", "GTE" and a range extender do. Engine not known: the check says so. */
const HYBRID = /hybrid|e:?hev|e-?power|e-tech/i;
const HAS_PLUG = /plug|phev|\be-?hybrid|range|\br-?ev\b|reev|\brex\b|recharge|\d{3} ?e\b|4xe|energi|prime|gte|tfsi ?e/i;
const cannotPlugIn = (car: ChecklistCar): boolean =>
  car.powertrain === 'hybrid' && HYBRID.test(car.engineDesc ?? '') && !HAS_PLUG.test(car.engineDesc ?? '');

export const appliesTo = (item: ChecklistItem, car: ChecklistCar): boolean =>
  (item.powertrain.includes('all') || item.powertrain.includes(car.powertrain)) &&
  !(car.purpose === 'sell' && ONLY_WHEN_BUYING.has(item.id)) &&
  !(item.id === 'ev_charging' && cannotPlugIn(car));

/** The check as this car needs it: without parts it doesn't have, and without a seller when it's your own. */
export const itemFor = (item: ChecklistItem, car: ChecklistCar): ChecklistItem => {
  const fuel = item.by_fuel?.[car.powertrain];
  const own = car.purpose === 'sell' ? item.own_car : undefined;
  return fuel || own ? { ...item, ...fuel, ...own } : item;
};

/**
 * Filters items by the car (fuel, buying or selling), keeps sections in `order` (dropping empty ones), and within each
 * section puts the model's weak points first, otherwise keeping data order: checks in an area owners complain about a
 * lot (`topComplaintGroups`) and checks that can find one of the model's known `problems`.
 */
export function buildChecklist(
  car: ChecklistCar,
  topComplaintGroups: readonly string[],
  problems: readonly ModelProblem[] = [],
  items: readonly ChecklistItem[] = CHECKLIST_ITEMS,
  sections: readonly Section[] = SECTIONS,
): ChecklistSection[] {
  const top = new Set(topComplaintGroups);
  return [...sections]
    .sort((a, b) => a.order - b.order)
    .map((section) => {
      const entries = items
        .filter((i) => i.section === section.id && appliesTo(i, car))
        .map((i) => itemFor(i, car))
        .map((item) => ({
          item,
          knownProblemArea: (item.complaint_group !== null && top.has(item.complaint_group)) || problemsAbout(item, problems).length > 0,
        }));
      // Array.prototype.sort is stable, so non-flagged items keep their data order.
      entries.sort((a, b) => Number(b.knownProblemArea) - Number(a.knownProblemArea));
      return { section, entries };
    })
    .filter((s) => s.entries.length > 0);
}

export const flattenChecklist = (sections: readonly ChecklistSection[]): ChecklistEntry[] => sections.flatMap((s) => s.entries);

/** A confirmed answer (AI suggestions that weren't confirmed don't count, CLAUDE.md §2.3). */
export interface ConfirmedAnswers {
  [itemId: string]: Answer | undefined;
}

/** Items answered ok/problem/not_sure ("skip" doesn't count as checked), per CLAUDE.md §8.2 coverage. */
export function progress(
  entries: readonly ChecklistEntry[],
  answers: ConfirmedAnswers,
): { checked: number; touched: number; total: number } {
  let checked = 0;
  let touched = 0;
  for (const e of entries) {
    const a = answers[e.item.id];
    if (a) touched++;
    if (a === 'ok' || a === 'problem' || a === 'not_sure') checked++;
  }
  return { checked, touched, total: entries.length };
}

/** Checked / total for a car without building its sections (garage cards). Same counting as `progress`. */
export function checklistProgress(
  car: ChecklistCar,
  answers: ConfirmedAnswers,
  items: readonly ChecklistItem[] = CHECKLIST_ITEMS,
): { checked: number; total: number } {
  let checked = 0;
  let total = 0;
  for (const i of items) {
    if (!appliesTo(i, car)) continue;
    total++;
    const a = answers[i.id];
    if (a === 'ok' || a === 'problem' || a === 'not_sure') checked++;
  }
  return { checked, total };
}

/** Parts of the car nobody looked at yet (no real answer; "Skip" is not one), in checklist order. */
export const sectionsNotChecked = (sections: readonly ChecklistSection[], answers: ConfirmedAnswers): Section[] =>
  sections.filter((s) => progress(s.entries, answers).checked === 0).map((s) => s.section);
