// Seller questions, suggested offer and negotiation script (CLAUDE.md §8.3). Template-based; no LLM.
import type { ChecklistItem, ListingFlag } from '../data/seedSchema';
import { curlyQuotes, plural, tr } from '../i18n/i18n';
import type { CostRange } from '../types';
import type { Recall } from '../vehicle/types';

export const PPI_QUESTION = 'Can I take it to a mechanic for a pre-purchase inspection?';
export const MAX_RECALL_QUESTIONS = 3;

export function sellerQuestions(input: {
  listingFlags: readonly Pick<ListingFlag, 'ask_seller'>[];
  problemItems: readonly ChecklistItem[];
  recalls: readonly Pick<Recall, 'campaign'>[];
  /** EU alerts for the model (no campaign numbers to ask about one by one). */
  modelRecalls?: number;
}): string[] {
  const modelRecalls = input.recalls.length > MAX_RECALL_QUESTIONS ? input.recalls.length : (input.modelRecalls ?? 0);
  const out: string[] = [];
  for (const f of input.listingFlags) out.push(tr(f.ask_seller));
  // One question per check (data/inspection_checklist.json). The recall list below asks about recalls more exactly.
  for (const i of input.problemItems) if (!(i.id === 'open_recalls' && (input.recalls.length || modelRecalls))) out.push(tr(i.ask_seller));
  // A few recalls get one question each; many are combined so the list stays readable.
  if (modelRecalls) {
    out.push(
      plural(
        modelRecalls,
        'There is a recall for this model. Has it been done? Can you show me the dealer paperwork?',
        'There are {n} recalls for this model. Have they all been done? Can you show me the dealer paperwork?',
        'Sunt {n} de rechemări pentru acest model. Au fost făcute toate? Îmi puteți arăta actele de la reprezentanță?',
      ),
    );
  } else {
    for (const r of input.recalls)
      out.push(tr('Has recall {campaign} been completed? Can you show me the paperwork?', { campaign: r.campaign }));
  }
  // Always ask for a pre-purchase inspection, unless a listing question already does.
  const ppi = tr(PPI_QUESTION);
  if (!out.some((q) => q === ppi || /pre-?purchase inspection|inspecți[ae] înainte de cumpărare/i.test(q))) out.push(ppi);
  return [...new Set(out)];
}

export const roundTo50 = (n: number) => Math.round(n / 50) * 50;

/**
 * asking − midpoint(repair estimate), floored at the low end of the comparables' fair range if known,
 * rounded to $50. Null when there's no asking price or nothing to subtract.
 */
export function suggestedOffer(askingPrice: number | null, estimate: CostRange | null, fairRangeLow: number | null = null): number | null {
  if (askingPrice == null || askingPrice <= 0 || !estimate) return null;
  let offer = askingPrice - (estimate.low + estimate.high) / 2;
  // (A car already priced under the fair range has no floor: repairs still come off its price.)
  if (fairRangeLow != null && fairRangeLow < askingPrice) offer = Math.max(offer, fairRangeLow);
  return Math.max(0, roundTo50(offer));
}

const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

export type Tone = 'friendly' | 'firm';

const listed = (issues: readonly string[]) => {
  const [a, b] = issues.map((s) => curlyQuotes(tr(s)));
  if (issues.length > 2) return tr('{a}, {b} and other issues', { a, b });
  // "dents and scratches" already has its "and".
  const twoAnds = /\s(and|și)\s/.test(`${a} ${b ?? ''}`);
  return b ? tr(twoAnds ? '{a}, plus {b}' : '{a} and {b}', { a, b }) : a;
};

/** The script the buyer can read or copy. `issues`: names of the found problems (problemNames), most serious first. */
export function negotiationScript(
  tone: Tone,
  input: { issues: readonly string[]; estimate: CostRange | null; offer: number | null },
): string {
  const issues = listed(input.issues);
  const cost = input.estimate
    ? tr(', which typically cost {low}–{high} to fix', { low: usd(input.estimate.low), high: usd(input.estimate.high) })
    : '';
  if (tone === 'friendly') {
    const offer =
      input.offer != null
        ? tr(' Would you take {offer}? I can do it today.', { offer: usd(input.offer) })
        : tr(' Is there some room on the price?');
    return tr('I really like the car, thanks for letting me look at it. The inspection showed {issues}{cost}.', { issues, cost }) + offer;
  }
  const offer =
    input.offer != null
      ? tr(' My offer is {offer}, and I can do it today.', { offer: usd(input.offer) })
      : tr(' I need the price to reflect that.');
  return tr('I’m interested, but the inspection showed {issues}{cost}.', { issues, cost }) + offer;
}

/** "Walk away" gets no offer, only a polite way out. */
export function politeNo(issues: readonly string[]): string {
  return issues.length
    ? tr('Thanks for showing me the car. The inspection showed {issues}, so it isn’t the right one for me.', { issues: listed(issues) })
    : tr('Thanks for your time, but this isn’t the right car for me.');
}
