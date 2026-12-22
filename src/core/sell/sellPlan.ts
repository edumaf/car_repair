// "I'm selling my car" (owner, 2026-12-22): what to put right first, what to say in the ad, and the text of the ad.
// Everything comes from the user's own answers, our reviewed data and official recalls. It never suggests hiding a
// problem: what isn't fixed goes in the ad (that also protects the seller). Pure TS.
import { flattenChecklist } from '../checklist/buildChecklist';
import type { ModelProblem } from '../data/knowledgeSchema';
import { getRepairCost } from '../data/seed';
import type { ChecklistItem, RepairCost } from '../data/seedSchema';
import { sellingSteps } from '../data/sellingGuide';
import { recallCountOf } from '../europe/europe';
import { curlyQuotes, tr } from '../i18n/i18n';
import { getRegion, type Region } from '../region';
import type { Answer } from '../types';
import { checklistForCar, knowledgeOfCar, type AssessedCar } from '../verdict/carVerdict';

/**
 * first: serious, before anyone comes to see it; easy: cheap to put right; say: get a price, then fix it or say it;
 * tell: what no repair puts right, only honesty (a mileage or VIN that doesn't add up).
 */
export type FixGroup = 'first' | 'tell' | 'easy' | 'say';

export interface FixItem {
  item: ChecklistItem;
  group: FixGroup;
  cost: RepairCost | null;
}

/** A repair up to this many dollars is "cheap to put right" (only sorts the list; prices show only in the US). */
const EASY_UP_TO = 500;

/** Found when the user bought it. "Sort this before anyone sees the car" would sound like changing the mileage. */
const ONLY_TELL = new Set(['odometer_plausible', 'vin_match']);

const groupOf = (item: ChecklistItem, cost: RepairCost | null): FixGroup => {
  if (ONLY_TELL.has(item.id)) return 'tell';
  if (item.severity === 'critical') return 'first';
  // Recall repairs are free at the dealer.
  if (item.id === 'open_recalls' || (cost && cost.high <= EASY_UP_TO)) return 'easy';
  return 'say';
};

export interface SellPlan {
  fixes: FixItem[];
  /** Checks answered "Not sure": a buyer will look at them. */
  unsure: ChecklistItem[];
  checked: number;
  total: number;
  /** Known problems of this model and engine that buyers read about, the most common first. */
  known: ModelProblem[];
  /** Recalls for the model; null = unknown. */
  recalls: number | null;
}

export const FIX_GROUPS: readonly FixGroup[] = ['first', 'tell', 'easy', 'say'];
const KNOWN_SHOWN = 4;

export function sellPlan(car: AssessedCar, answers: Readonly<Record<string, Answer | undefined>>): SellPlan {
  const known = knowledgeOfCar(car);
  const { problems } = known;
  const items = flattenChecklist(checklistForCar(car, known)).map((e) => e.item);
  const fixes = items
    .filter((i) => answers[i.id] === 'problem')
    .map((item): FixItem => {
      const cost = (item.repair_cost_id && getRepairCost(item.repair_cost_id)) || null;
      return { item, cost, group: groupOf(item, cost) };
    });
  return {
    fixes: FIX_GROUPS.flatMap((g) => fixes.filter((f) => f.group === g)),
    unsure: items.filter((i) => answers[i.id] === 'not_sure'),
    checked: items.filter((i) => ['ok', 'problem', 'not_sure'].includes(answers[i.id] ?? '')).length,
    total: items.length,
    known: [...problems].sort((a, b) => Number(b.frequency === 'common') - Number(a.frequency === 'common')).slice(0, KNOWN_SHOWN),
    recalls: recallCountOf(car),
  };
}

/** Selling steps ticked off, of the ones for this region. */
export function readySteps(ready: readonly string[], region: Region = getRegion()): { done: number; total: number } {
  const steps = sellingSteps(region);
  return { done: steps.filter((s) => ready.includes(s.id)).length, total: steps.length };
}

/** What a passed check says in an ad. Only what the owner checked and found fine. */
export const AD_GOOD_TEXT: Record<string, string> = {
  service_records: 'Service records',
  timing_belt_due: 'Timing belt changed on time',
  keys_count: 'All the keys',
  open_recalls: 'Recalls done',
  ac_heat: 'A/C and heating work',
  electronics: 'Windows, locks and screen work',
  lights_work: 'All the lights work',
  tire_tread: 'Good tire tread',
  brakes_drive: 'Brakes work well',
  start_idle: 'Starts easily and idles smoothly',
  transmission_shifts: 'Gears change smoothly',
  carpet_water: 'Dry inside, no leaks',
  body_rust: 'No body rust',
  dash_lights_startup: 'No warning lights',
  ev_battery_health: 'Battery health checked',
  hybrid_battery_health: 'Hybrid battery works well',
};
const GOOD_SHOWN = 8;

/**
 * The ad, written from facts: the car, the price, what was checked and is fine, and what isn't. `lines` are already in
 * the app's language and region.
 */
export function adText(input: {
  title: string;
  /** Generation, engine, fuel. */
  spec: string;
  mileage: string | null;
  price: string | null;
  plan: SellPlan;
  answers: Readonly<Record<string, Answer | undefined>>;
}): string {
  const { plan, answers } = input;
  const good = Object.keys(AD_GOOD_TEXT)
    .filter((id) => answers[id] === 'ok')
    .slice(0, GOOD_SHOWN)
    .map((id) => tr(AD_GOOD_TEXT[id]));
  const list = (title: string, lines: string[]) => (lines.length ? [`${tr(title)}\n${lines.map((l) => `- ${l}`).join('\n')}`] : []);
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return [
    [
      input.title,
      input.spec || null,
      input.mileage && tr('Mileage: {mileage}', { mileage: input.mileage }),
      input.price && tr('Price: {price}', { price: input.price }),
    ]
      .filter(Boolean)
      .join('\n'),
    ...list('What’s good:', good),
    ...list(
      'What you should know:',
      plan.fixes.map((f) => capital(curlyQuotes(tr(f.item.problem)))),
    ),
    tr('You’re welcome to bring a mechanic to look at it.'),
  ].join('\n\n');
}
