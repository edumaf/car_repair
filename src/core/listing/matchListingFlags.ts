// Offline listing red-flag matching (CLAUDE.md §6.6): case-insensitive whole-phrase match against
// data/listing_red_flags.json. Flags are "common warning signs — ask about it", never accusations (§2.6).
import { LISTING_FLAGS } from '../data/seed';
import type { ListingFlag } from '../data/seedSchema';
import { isDenied } from './denied';

export interface ListingFlagMatch {
  flag: ListingFlag;
  /** The words found, as the ad wrote them (empty for field-based flags, see fieldFlags.ts). */
  matched: string[];
}

export type ListingOverall = 'looks_normal' | 'ask_questions' | 'possible_scam';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Normalizes case, accents, curly quotes and whitespace, so "as‑is" / "as  is" still match and Romanian ads
 * match with or without diacritics ("plată în avans" = "plata in avans").
 */
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/[‐-―]/g, '-')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/[^\S\n]+/g, ' ');

const wordsOf = (phrase: string) => new RegExp(`(?<![a-z0-9])${escape(phrase).replace(/ /g, '\\s')}(?![a-z0-9])`, 'g');

/**
 * Which mention of the phrase counts (0 = the first one), or -1 when there is none or each one is denied. `harmless`: where
 * the flag's `unless` phrases stand ("no title issues" isn't "no title").
 */
function mention(hay: string, phrase: string, flag: ListingFlag, harmless: readonly [number, number][]): number {
  return [...hay.matchAll(wordsOf(phrase))].findIndex((m) => {
    const end = m.index + m[0].length;
    if (harmless.some(([from, to]) => m.index < to && end > from)) return false;
    return flag.even_if_denied || !isDenied(phrase, hay.slice(Math.max(0, m.index - 200), m.index), hay.slice(end, end + 120));
  });
}

/** That mention as the ad wrote it ("Mașina e în depozit"), not cleaned up like the text we search. */
function asWritten(text: string, phrase: string, nth: number): string {
  const loose = [...phrase]
    .map((c) => (c === ' ' ? '\\s+' : c === "'" ? "['‘’]" : c === '-' ? '[-‐-―]' : /[a-z]/.test(c) ? `${c}[\u0300-\u036f]*` : escape(c)))
    .join('');
  const found = [...text.normalize('NFD').matchAll(new RegExp(`(?<![\\p{L}\\p{N}\u0300-\u036f])${loose}(?![\\p{L}\\p{N}])`, 'giu'))][nth];
  return found ? found[0].normalize('NFC').replace(/\s+/g, ' ') : phrase;
}

const SEVERITY_ORDER = { scam: 0, critical: 1, major: 2, caution: 3 } as const;

export function matchListingFlags(text: string, flags: readonly ListingFlag[] = LISTING_FLAGS): ListingFlagMatch[] {
  const hay = clean(text);
  const out: ListingFlagMatch[] = [];
  for (const flag of flags) {
    const harmless = (flag.unless ?? []).flatMap((u) =>
      [...hay.matchAll(wordsOf(clean(u)))].map((m): [number, number] => [m.index, m.index + m[0].length]),
    );
    const matched = flag.match.flatMap((m) => {
      const phrase = clean(m);
      const nth = mention(hay, phrase, flag, harmless);
      return nth < 0 ? [] : [asWritten(text, phrase, nth)];
    });
    // "check engine light on" says it all: not also "check engine light" and "engine light on".
    const said = matched.map((m) => m.toLowerCase());
    const longest = matched.filter((_, i) => !said.some((x, k) => k !== i && x.includes(said[i]) && (x.length > said[i].length || k < i)));
    if (longest.length) out.push({ flag, matched: longest });
  }
  return sortMatches(out);
}

/** Most serious first (stable for equal severities). */
export function sortMatches(matches: ListingFlagMatch[]): ListingFlagMatch[] {
  return matches.sort((a, b) => SEVERITY_ORDER[a.flag.severity] - SEVERITY_ORDER[b.flag.severity]);
}

export function listingOverall(matches: readonly ListingFlagMatch[]): ListingOverall {
  if (matches.some((m) => m.flag.severity === 'scam')) return 'possible_scam';
  return matches.length ? 'ask_questions' : 'looks_normal';
}
