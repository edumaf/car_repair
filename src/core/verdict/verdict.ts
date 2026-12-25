// Deterministic verdict engine (CLAUDE.md §8). Pure TS, no React Native.
// Only confirmed answers count (§2.3); repair costs come only from data/repair_costs.json (§2.2).
import { getRepairCost } from '../data/seed';
import type { ChecklistItem, ListingFlag, RepairCost } from '../data/seedSchema';
import type { Answer, CostRange, PricePosition, Severity, Verdict } from '../types';
import { REASON } from './strings';

export interface VerdictInput {
  /** Items that apply to this car (after the powertrain filter). */
  items: readonly ChecklistItem[];
  /** Confirmed answers only: item id → answer. */
  answers: Readonly<Record<string, Answer | undefined>>;
  openRecallCount: number;
  topComplaintGroups: readonly string[];
  /** Listing flags that matched the car's listing text. */
  listingFlags: readonly Pick<ListingFlag, 'id' | 'severity'>[];
  pricePosition: PricePosition;
}

export interface RepairLine {
  cost: RepairCost;
  /** Problem items that share this repair (counted once). */
  itemIds: string[];
}

export interface VerdictResult {
  verdict: Verdict;
  /** WALK_AWAY because of a scam-pattern listing flag ("Possible scam"). */
  possibleScam: boolean;
  /** answered (ok | problem | not_sure) / applicable items, 0..1. */
  coverage: number;
  problemItems: ChecklistItem[];
  /** One line per distinct repair_cost_id among confirmed problems. */
  /** Serious checks answered "Not sure": worth a question to the seller too. */
  unsureItems: ChecklistItem[];
  repairs: RepairLine[];
  /** Sum of the distinct repair ranges, or null when no problem has a cost. */
  repairEstimate: CostRange | null;
  reasons: string[];
  /** Top complaint groups that overlap with problem items ("Known issue for this model"). */
  knownIssueOverlap: string[];
  openRecallCount: number;
}

export const INCOMPLETE_COVERAGE = 0.4;
/** With more serious checks open than this (skipped, or not reached yet), nothing "looks good so far". */
export const OPEN_CRITICAL = 2;

const SEVERITY_ORDER: Severity[] = ['critical', 'major', 'minor', 'info'];

/** Said to a seller's face, these are an accusation (CLAUDE.md §2.6): a polite "no" leaves them out. */
export const NOT_TO_THEIR_FACE: ReadonlySet<string> = new Set([
  'vin_match',
  'title_status',
  'odometer_plausible',
  'flood_signs_exterior',
  'carpet_water',
]);

/** The found problems by name ("worn tires"), most serious first, then the most expensive to fix. */
export function problemNames(result: Pick<VerdictResult, 'problemItems'>, except: ReadonlySet<string> = new Set()): string[] {
  const cost = (i: ChecklistItem) => (i.repair_cost_id ? (getRepairCost(i.repair_cost_id)?.high ?? 0) : 0);
  return result.problemItems
    .filter((i) => !except.has(i.id))
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || cost(b) - cost(a))
    .map((i) => i.problem);
}

const bySeverity = (items: ChecklistItem[], s: Severity) => items.filter((i) => i.severity === s);

export function computeVerdict(input: VerdictInput): VerdictResult {
  const { items, answers, listingFlags } = input;
  const answered = items.filter((i) => {
    const a = answers[i.id];
    return a === 'ok' || a === 'problem' || a === 'not_sure';
  }).length;
  const coverage = items.length ? answered / items.length : 0;

  const problems = items.filter((i) => answers[i.id] === 'problem');
  const notSureCritical = items.filter((i) => answers[i.id] === 'not_sure' && i.severity === 'critical');
  // Skipped or never reached. ("Not sure" is an answer: it asks for a mechanic.)
  const openCritical = items.filter((i) => i.severity === 'critical' && !['ok', 'problem', 'not_sure'].includes(answers[i.id] ?? ''));
  const flagsOf = (s: ListingFlag['severity']) => listingFlags.filter((f) => f.severity === s);
  const scam = flagsOf('scam');
  const criticalFlags = flagsOf('critical');
  const majorFlags = flagsOf('major');
  const critical = bySeverity(problems, 'critical');
  const major = bySeverity(problems, 'major');
  const minor = bySeverity(problems, 'minor');

  // Reasons for every rule that holds, most serious first (the verdict comes from the first one).
  const reasons: string[] = [];
  if (scam.length) reasons.push(REASON.scamFlag(scam.length));
  critical.forEach((i) => reasons.push(REASON.criticalProblem(i.problem)));
  if (criticalFlags.length) reasons.push(REASON.criticalFlag(criticalFlags.length));
  if (coverage < INCOMPLETE_COVERAGE) reasons.push(REASON.lowCoverage(Math.round(coverage * 100)));
  major.forEach((i) => reasons.push(REASON.majorProblem(i.problem)));
  if (notSureCritical.length > 2) reasons.push(REASON.notSureMany(notSureCritical.map((i) => i.title)));
  else notSureCritical.forEach((i) => reasons.push(REASON.notSureCritical(i.title)));
  if (majorFlags.length) reasons.push(REASON.majorFlag(majorFlags.length));
  minor.forEach((i) => reasons.push(REASON.minorProblem(i.problem)));
  if (input.pricePosition === 'above') reasons.push(REASON.priceAbove);

  let verdict: Verdict;
  let possibleScam = false;
  if (scam.length) {
    verdict = 'WALK_AWAY';
    possibleScam = true;
  } else if (critical.length || criticalFlags.length) verdict = 'WALK_AWAY';
  else if (coverage < INCOMPLETE_COVERAGE) verdict = 'INCOMPLETE';
  else if (major.length || notSureCritical.length || majorFlags.length) verdict = 'GET_PRO_INSPECTION';
  else if (minor.length || input.pricePosition === 'above') verdict = 'NEGOTIATE';
  else if (openCritical.length > OPEN_CRITICAL) verdict = 'INCOMPLETE';
  else verdict = 'LOOKS_GOOD_SO_FAR';

  // The verdict came from a scam sign or a serious problem: don't say "finish more checks for a verdict".
  if (verdict !== 'INCOMPLETE' && coverage < INCOMPLETE_COVERAGE) {
    const pct = Math.round(coverage * 100);
    const i = reasons.indexOf(REASON.lowCoverage(pct));
    if (i !== -1) reasons[i] = REASON.lowCoverageAnyway(pct);
  }
  if (verdict === 'LOOKS_GOOD_SO_FAR') reasons.push(REASON.allClear);
  // "Looks good so far" with the frame or the airbags skipped has to say so.
  if (openCritical.length && coverage >= INCOMPLETE_COVERAGE && verdict !== 'WALK_AWAY')
    reasons.push(REASON.openCritical(openCritical.map((i) => i.title)));
  if (input.openRecallCount > 0) reasons.push(REASON.openRecalls(input.openRecallCount));

  // Repair estimate: each distinct repair_cost_id counted once.
  const lines = new Map<string, RepairLine>();
  for (const i of problems) {
    if (!i.repair_cost_id) continue;
    const cost = getRepairCost(i.repair_cost_id);
    if (!cost) continue;
    const line = lines.get(cost.id) ?? { cost, itemIds: [] };
    line.itemIds.push(i.id);
    lines.set(cost.id, line);
  }
  const repairs = [...lines.values()].sort((a, b) => b.cost.high - a.cost.high);
  const repairEstimate = repairs.length
    ? repairs.reduce((acc, r) => ({ low: acc.low + r.cost.low, high: acc.high + r.cost.high }), { low: 0, high: 0 })
    : null;

  const top = new Set(input.topComplaintGroups);
  const knownIssueOverlap = [...new Set(problems.map((i) => i.complaint_group).filter((g): g is string => !!g && top.has(g)))];

  return {
    verdict,
    possibleScam,
    coverage,
    problemItems: problems,
    unsureItems: notSureCritical,
    repairs,
    repairEstimate,
    reasons,
    knownIssueOverlap,
    openRecallCount: input.openRecallCount,
  };
}
