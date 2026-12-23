// Offline listing red-flag matching (CLAUDE.md §6.6): case-insensitive whole-phrase match against
// data/listing_red_flags.json. Flags are "common warning signs — ask about it", never accusations (§2.6).
import { LISTING_FLAGS } from '../data/seed';
import type { ListingFlag } from '../data/seedSchema';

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

// "No accidents", "never flooded", "nu are rugină", "fără daună totală", "kein Unfallwagen" say the opposite of the warning sign. The "no"
// has to be in the same sentence and at most 3 words before; "nothing but", "only" and "doar" turn it around again.
const DENIED =
  /(?:^|[^a-z0-9'])(?:no|not|never|without|zero|nu|n-a|n-are|fara|nici|niciun|nicio|niciodata|kein|keine|keinen|keinerlei|nicht|nie|niemals|ohne|[a-z]+n't)((?: [a-z0-9'-]+){0,3}) ?$/;
const EXCEPTION = /\b(?:but|only|except|just|decat|doar|numai|nur|aber|ausser)\b/;
const OWN_NEGATION = /^(?:no|not|nu|fara|kein|keine|ohne|nicht)\b/;

function isDenied(phrase: string, before: string): boolean {
  if (OWN_NEGATION.test(phrase)) return false; // "no title", "nu porneste"
  const m = before.match(DENIED);
  return m !== null && !EXCEPTION.test(m[1]);
}

/** Which mention of the phrase counts (0 = the first one), or -1 when there is none or each one is denied. */
function mention(hay: string, phrase: string, evenIfDenied = false): number {
  const re = new RegExp(`(?<![a-z0-9])${escape(phrase).replace(/ /g, '\\s')}(?![a-z0-9])`, 'g');
  return [...hay.matchAll(re)].findIndex((m) => evenIfDenied || !isDenied(phrase, hay.slice(Math.max(0, m.index - 60), m.index)));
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
    const matched = flag.match.flatMap((m) => {
      const phrase = clean(m);
      const nth = mention(hay, phrase, flag.even_if_denied);
      return nth < 0 ? [] : [asWritten(text, phrase, nth)];
    });
    if (matched.length) out.push({ flag, matched });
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
