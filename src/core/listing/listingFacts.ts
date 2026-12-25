// The asking price and mileage written in a pasted listing, read on the phone (no AI). Only taken when the text gives
// exactly one of each: with "was $9,000, now $8,500" or "belt changed at 120,000 km" the user types it instead.
import { parseNumber } from '../parseNumber';

export interface ListingFacts {
  price?: number;
  mileage?: number;
  mileageUnit?: 'mi' | 'km';
}

const NUM = String.raw`\d{1,3}(?:,\d{2})+,\d{3}|\d{1,3}(?:[., '’]\d{3})+|\d{3,7}`;
const SYMBOLS: Record<string, string> = {
  $: String.raw`\$|usd\b`,
  '£': String.raw`£|gbp\b`,
  '€': String.raw`€|euro?\b`,
  zł: String.raw`zł|pln\b`,
  Kč: String.raw`kc\b|czk\b`,
  Ft: String.raw`ft\b|huf\b`,
  kr: String.raw`kr\b|sek\b|nok\b|dkk\b`,
  CHF: String.raw`chf\b|fr\.`,
  '₹': String.raw`₹|rs\.?|inr\b`,
  R$: String.raw`r\$|brl\b`,
  RM: String.raw`(?<![a-z])rm|myr\b`,
  R: String.raw`(?<![a-z])r|zar\b`,
};
/** "250 €/month", "rate de la 150 euro pe luna", "avans 500 €": money, but not the price of the car. */
const INSTALMENT = /^\s*(?:\/|per|a|pe|p\.)?\s*(?:mo\b|month|week|luna|lunar|saptamana)/;
const NOT_PRICE_BEFORE = /(?:avans|rata|rate|deposit|down|discount|reducere|save|under|over)\W*(?:de |de la |of |from )?\W*$/;

const single = (found: Set<number>): number | undefined => (found.size === 1 ? [...found][0] : undefined);

/** `symbol`: the currency the app shows ("$", "€", "£"); a price in another currency (lei) is left alone. */
export function listingFacts(text: string, symbol: string): ListingFacts {
  const t = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00a0\u202f]/g, ' ');
  const facts: ListingFacts = {};

  const sym = SYMBOLS[symbol];
  if (sym) {
    const prices = new Set<number>();
    for (const m of t.matchAll(new RegExp(`(?:${sym})\\s?(${NUM})(?![\\d])|(?<![\\d.,])(${NUM})\\s?(?:${sym})`, 'g'))) {
      const n = parseNumber(m[1] ?? m[2]);
      const after = t.slice(m.index + m[0].length);
      if (n === null || n < 300 || INSTALMENT.test(after) || NOT_PRICE_BEFORE.test(t.slice(0, m.index))) continue;
      prices.add(n);
    }
    // "₹3.5 lakh": 350,000.
    if (symbol === '₹')
      for (const m of t.matchAll(/(\d{1,3}(?:\.\d{1,2})?)\s?(?:lakhs?|lacs?)\b(?!\s?km)/g)) prices.add(Math.round(Number(m[1]) * 100_000));
    facts.price = single(prices);
  }

  const readings = new Map<number, 'mi' | 'km'>();
  // "120.000 km", "98k miles", "60.000 mile", "120 mii km", "150 tkm", "laufleistung: 180.000 kilometer"
  const reading = new RegExp(
    `(?<![\\d.,])(?:(${NUM})|(\\d{2,3})(?: ?k| ?mii(?: de)?| ?tys\\.?| ?t(?=km)))\\s?(?:de )?(?:(?:original|actual|true|genuine|real|highway|motorway)\\s){0,2}(miles?|mi|kms?|kilomet(?:ers?|res?|ri))\\b(?!\\s?/)`,
    'g',
  );
  for (const m of t.matchAll(reading)) {
    const n = m[1] ? parseNumber(m[1]) : Number(m[2]) * 1000;
    if (n !== null && n >= 1000 && n < 1_500_000) readings.set(n, m[3].startsWith('m') ? 'mi' : 'km');
  }
  if (readings.size === 1) [[facts.mileage, facts.mileageUnit]] = [...readings];
  return facts;
}
