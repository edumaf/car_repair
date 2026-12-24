// The money in a car, for people who buy and sell (owner, 2026-12-22): what it cost, what it can bring, how long it
// has been sitting, and the most to pay for the next one. Only the user's own numbers, never a price we made up.
// Pure TS.
import type { Car } from '../types';
import { daysBetween, today as todayOf } from './day';

export const COST_KINDS = ['repair', 'parts', 'cosmetic', 'papers', 'transport', 'other'] as const;
export type CostKind = (typeof COST_KINDS)[number];
export const COST_KIND_LABEL: Record<CostKind, string> = {
  repair: 'Repairs',
  parts: 'Parts',
  cosmetic: 'Cleaning and paint',
  papers: 'Papers and taxes',
  transport: 'Transport',
  other: 'Other',
};

/** The first that fits: "ITP" is papers, "plăcuțe frână" parts. Prefixes of words, English and Romanian, without accents. */
const COST_WORDS: readonly [CostKind, RegExp][] = [
  // Before the fuel itself: a fuel pump isn't transport. And before "taxa": an auction's fee isn't a paper.
  ['parts', /\b(fuel|petrol|diesel|gas) (pump|filter|line|tank)|\b(pompa|filtru) (de )?(benzin|motorin|combustib)/],
  ['other', /\b(auction|licitat|comision|commission)/],
  [
    'papers',
    /\b(itp|mot\b|tva\b|vat\b|vama|vamal|customs|dut(y|ies)\b|tax|inspection|inmatricul|radier|registr|rca|asigur|insur|acte|notar|viniet|numere|title|dmv|v5)/,
  ],
  ['transport', /\b(transport|platforma|tractar|tow|trailer|motorina|benzina|combustibil|fuel|petrol|gas\b|ferry|drum\b|delivery)/],
  ['cosmetic', /\b(spal|wash|detail|polish|clean|curat|cosmet|vopsi|paint|respray|dent|tapit|upholster|ozon)/],
  ['repair', /\b(repar|repair|manoper|labou?r|service|revizi|mecanic|mechanic|diagno)/],
  [
    'parts',
    /\b(part|pies|parbriz|anvelop|cauciuc|tyre|tire|jant|wheel|rim|filt|bateri|batter|acumul|placut|pads?\b|disc|ulei|oil|belt|curea|distribut|radiator|gasket|garnitur|pump|pompa|kit|bec|bulb|bujii|plugs?\b|amortiz|shock|ambreiaj|clutch|volant|turbo|inject)/,
  ],
];
/** What a cost was for, from the words of its note; null when they don't say. */
export function costKindOf(note: string): CostKind | null {
  const text = note
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return COST_WORDS.find(([, words]) => words.test(text))?.[0] ?? null;
}

export interface Cost {
  id: string;
  kind: CostKind;
  amount: number;
  note: string | null;
}

/** looking: not bought (yet); stock: bought or the user's own, not sold; sold; passed on. */
export type Stage = 'looking' | 'stock' | 'sold' | 'passed';

type MoneyCar = Pick<
  Car,
  'status' | 'purpose' | 'askingPrice' | 'paidPrice' | 'paidOn' | 'targetPrice' | 'goalProfit' | 'soldPrice' | 'soldOn'
>;

export function stageOf(car: Pick<Car, 'status' | 'purpose' | 'soldPrice' | 'soldOn'>): Stage {
  if (car.soldPrice !== null || car.soldOn !== null) return 'sold';
  if (car.status === 'bought' || car.purpose === 'sell') return 'stock';
  return car.status === 'passed' ? 'passed' : 'looking';
}

/** The user's own car (bought, or added to sell): buyer's advice ("ask the seller") makes no sense there. */
export const isMine = (car: Pick<Car, 'status' | 'purpose' | 'soldPrice' | 'soldOn'>): boolean => ['stock', 'sold'].includes(stageOf(car));

/** Does the user buy cars to sell them on? Then money comes first on every car. (One car of their own says nothing.) */
export const resellsCars = (cars: readonly MoneyCar[]): boolean =>
  cars.some((c) => stageOf(c) === 'looking' && c.targetPrice !== null) ||
  cars.filter((c) => c.purpose === 'buy' && isMine(c) && c.paidPrice !== null).length > 1;

/** What the user wants for it. For a car they added to sell that's its asking price; for one they bought, the asking price was the seller's. */
export const priceWanted = (car: Pick<Car, 'purpose' | 'askingPrice' | 'targetPrice'>): number | null =>
  car.purpose === 'sell' ? car.askingPrice : car.targetPrice;

export interface Deal {
  stage: Stage;
  /** Everything spent on it besides the price. */
  costs: number;
  /** Paid + costs; null until it's bought and the price paid is known. */
  invested: number | null;
  /** Sold: what it brought. */
  profit: number | null;
  /** Not sold: what it brings at the price wanted. */
  expected: number | null;
  /** Profit (or the expected one) as a share of the money put in, in %. */
  margin: number | null;
  /** Days since it was bought (until it was sold). */
  days: number | null;
  /** Not bought yet: the most to pay and still make the profit wanted. */
  payAtMost: number | null;
}

export function dealOf(car: MoneyCar, costs: readonly Pick<Cost, 'amount'>[], today: string = todayOf()): Deal {
  const stage = stageOf(car);
  const spent = costs.reduce((sum, c) => sum + c.amount, 0);
  const owned = stage === 'stock' || stage === 'sold';
  // (A car put back from "bought" keeps its price in case it was a slip, but there's no money in it.)
  const invested = !owned || car.paidPrice === null ? null : car.paidPrice + spent;
  const brings = (price: number | null) => (price === null || invested === null ? null : price - invested);
  const profit = stage === 'sold' ? brings(car.soldPrice) : null;
  const expected = stage === 'stock' ? brings(priceWanted(car)) : null;
  const shown = profit ?? expected;
  return {
    stage,
    costs: spent,
    invested,
    profit,
    expected,
    margin: shown !== null && invested ? Math.round((shown / invested) * 100) : null,
    days: car.paidOn && owned ? Math.max(0, daysBetween(car.paidOn, car.soldOn ?? today)) : null,
    payAtMost: !owned && car.targetPrice !== null ? Math.max(0, car.targetPrice - spent - (car.goalProfit ?? 0)) : null,
  };
}

export interface Stock {
  /** Cars bought and not sold. */
  count: number;
  /** Money in them, of the ones whose price is known. */
  money: number;
  /** Cars in stock without the price paid. */
  unpriced: number;
  soldThisMonth: number;
  profitThisMonth: number;
  /** The last 12 months, this one included: on the first of a month the work of the month before must not be gone. */
  soldThisYear: number;
  profitThisYear: number;
  /** Sold this month without both prices, so not in the profit. */
  profitMissing: number;
  /** The car that has been waiting the longest. */
  oldest: { id: string; days: number } | null;
}

export function stockOf(
  cars: readonly (MoneyCar & { id: string })[],
  costs: Readonly<Record<string, readonly Pick<Cost, 'amount'>[]>>,
  today: string = todayOf(),
): Stock {
  const out: Stock = {
    count: 0,
    money: 0,
    unpriced: 0,
    soldThisMonth: 0,
    profitThisMonth: 0,
    soldThisYear: 0,
    profitThisYear: 0,
    profitMissing: 0,
    oldest: null,
  };
  const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4, 7)}`;
  for (const car of cars) {
    const d = dealOf(car, costs[car.id] ?? [], today);
    if (d.stage === 'stock') {
      out.count++;
      if (d.invested === null) out.unpriced++;
      else out.money += d.invested;
      if (d.days !== null && (!out.oldest || d.days > out.oldest.days)) out.oldest = { id: car.id, days: d.days };
    } else if (d.stage === 'sold' && car.soldOn && car.soldOn.slice(0, 7) > yearAgo) {
      if (d.profit !== null) {
        out.soldThisYear++;
        out.profitThisYear += d.profit;
      }
      if (car.soldOn.slice(0, 7) !== today.slice(0, 7)) continue;
      out.soldThisMonth++;
      if (d.profit === null) out.profitMissing++;
      else out.profitThisMonth += d.profit;
    }
  }
  return out;
}
