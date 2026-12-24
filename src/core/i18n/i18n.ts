// Tiny gettext-style i18n (English + Romanian at launch, CLAUDE.md scope change §6). Pure TS, no RN imports.
//
// The English text IS the key: code keeps readable English, `ro.json` maps it to Romanian, and anything missing
// falls back to English. AppText translates its string children automatically, so most screens need no changes;
// use tr() for text that doesn't go through AppText (alerts, placeholders, headers, clipboard) or has variables:
//   tr('Only {pct}% of the checks are done.', { pct })
// Mark static strings that are shown later (e.g. in a lookup table) with tk() so the extractor finds them.
// `npm run i18n` lists strings without a Romanian translation; a Jest test fails if any are missing.
import roData from '../../../data/i18n/ro.json';
import { formatNumber, getRegion } from '../region';
import { englishFor } from './british';
import ro from './ro.json';

export const LANGS = ['en', 'ro'] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_NAMES: Record<Lang, string> = { en: 'English', ro: 'Română' };

// UI strings (ro.json) plus reviewed data text: checklist, listing warning signs, guides (data/i18n/ro.json).
const DICTS: Record<Lang, Record<string, string>> = { en: {}, ro: { ...roData, ...ro } as Record<string, string> };

export function langFromLocale(locale: string | undefined): Lang {
  return locale?.toLowerCase().startsWith('ro') ? 'ro' : 'en';
}

function deviceLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

let lang: Lang = langFromLocale(deviceLocale());
const listeners = new Set<(l: Lang) => void>();

export const getLang = (): Lang => lang;

export function setLang(next: Lang): void {
  if (next === lang || !LANGS.includes(next)) return;
  lang = next;
  listeners.forEach((l) => l(lang));
}

export function onLangChange(listener: (l: Lang) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export type Vars = Record<string, string | number>;

/** Romanian counts with "de" from 20 up: "10 verificări", "56 de verificări". `{total:de}` in a translation adds it. */
const withDe = (value: string): string =>
  /^\d+$/.test(value) && (+value === 0 || +value % 100 === 0 || +value % 100 >= 20) ? `${value} de` : value;
const fill = (s: string, vars?: Vars) =>
  vars ? s.replace(/\{(\w+)(:de)?\}/g, (m, k: string, de?: string) => (k in vars ? (de ? withDe : String)(String(vars[k])) : m)) : s;

/** Translates English source text to the current language. Surrounding whitespace is kept (JSX fragments). */
export function tr(source: string, vars?: Vars, to: Lang = lang): string {
  if (!source) return source;
  if (to === 'en') return fill(englishFor(source, getRegion()), vars);
  const trimmed = source.trim();
  const hit = DICTS[to][trimmed];
  if (hit === undefined) return fill(source, vars);
  const lead = source.slice(0, source.indexOf(trimmed));
  const trail = source.slice(source.indexOf(trimmed) + trimmed.length);
  return lead + fill(hit, vars) + trail;
}

/** Marks a static English string for translation without translating it now (it's translated when shown). */
export const tk = <T extends string>(source: T): T => source;

/**
 * Generation names from the model data ("2nd gen (incl. MCV)", "Mk6", "electric") in the current language. Codes
 * like "Mk6" or "W204" stay as they are; ordinals and the few plain words are translated.
 */
export function trGen(text: string, to: Lang = lang): string {
  // The data says "petrol"; Americans say "gas" (the fuel label under it does too).
  if (to !== 'ro') return getRegion() === 'us' ? text.replace(/\bpetrol\b/g, 'gas') : text;
  if (!text) return text;
  const nth = (n: string) => (n === '1' ? 'generația 1' : `generația a ${n}-a`);
  return (
    text
      .replace(/\b(\d+)(?:st|nd|rd|th)\/(\d+)(?:st|nd|rd|th) gen\b/g, 'generațiile $1/$2')
      .replace(/\b(\d+)(?:st|nd|rd|th) \/ (\d+)(?:st|nd|rd|th) gen\b/g, 'generațiile $1 și $2')
      .replace(/\b(\d+)(?:st|nd|rd|th)-(\d+)(?:st|nd|rd|th) gen\b/g, 'generațiile $1-$2')
      .replace(/\((\d{4}) update\)/g, '(din $1)')
      .replace(/\bUS base\b/g, 'SUA, de bază')
      .replace(/\b(\d+)(?:st|nd|rd|th) and (\d+)(?:st|nd|rd|th) gen\b/g, 'generațiile $1 și $2')
      .replace(/\b(\d+)(?:st|nd|rd|th) gen\b/g, (_m, n: string) => nth(n))
      .replace(/\bUS\b/g, 'SUA')
      .replace(/\bEU\b/g, 'UE')
      // Engine names: "3.0 six-cylinder turbo (US, 306 hp)", "2.0 plug-in hybrid", "electric, all-wheel drive".
      .replace(/\bhp\b/g, 'CP')
      .replace(/\bLPG\b/g, 'GPL')
      .replace(/\bCNG\b/g, 'GNC')
      .replace(/\bplug-in hybrid\b/g, 'hibrid plug-in')
      .replace(/\bPlug-in hybrid\b/g, 'Hibrid plug-in')
      .replace(/(^|[^-\w] ?|\d )hybrid\b/g, (m: string, before: string, at: number, all: string) =>
        /(mild|full) $/.test(all.slice(0, at + before.length)) ? m : `${before}hibrid`,
      )
      .replace(/\bflat-six\b/g, '6 cilindri boxer')
      .replace(/\b(three|four|five|six)-cylinder\b/g, (_m, w: string) => `cu ${{ three: 3, four: 4, five: 5, six: 6 }[w]} cilindri`)
      .replace(/\b(four|six)\b/g, (_m, w: string) => `cu ${{ four: 4, six: 6 }[w]} cilindri`)
      .replace(/^cu (\d cilindri)/, '$1')
      .replace(/\btwin-rotor\b/g, 'birotor')
      .replace(/\btwin[- ]turbo\b/g, 'biturbo')
      .replace(/\bsupercharged\b/g, 'cu compresor')
      .replace(/\b[Rr]otary range extender\b/g, 'Generator rotativ pe benzină')
      .replace(/\brotary\b/g, 'rotativ')
      .replace(/\b(\d{4}) facelift\b/g, 'facelift $1')
      .replace(/\bolder diesels\b/g, 'diesel mai vechi')
      .replace(/\bpetrol\b/g, 'benzină')
      .replace(/\ball-wheel drive\b/g, 'tracțiune integrală')
      .replace(/\bRear-wheel drive\b/g, 'Tracțiune spate')
      .replace(/\brear-wheel drive\b/g, 'tracțiune spate')
      .replace(/\brange extender\b/gi, 'generator pe benzină')
      .replace(/\b[Hh]ydrogen fuel cell\b/g, 'Pilă de combustie cu hidrogen')
      .replace(/\bdual \/ quad motor\b/g, 'cu 2 / 4 motoare')
      .replace(/\bdual motor\b/g, 'cu 2 motoare')
      .replace(/\bsingle motor\b/g, 'cu un motor')
      .replace(/, to (~?\d{4})\b/g, ', până în $1')
      .replace(/ with /g, ' cu ')
      .replace(/ and /g, ' și ')
      .replace(/\balso\b/g, 'și')
      // NHTSA engine text ("2.5L 4-cyl") goes through here too.
      .replace(/\b(\d+)-cyl\b/g, '$1 cil.')
  );
}

/** Facts about a car on one line, starting with a capital: "Generația a 5-a · Benzină". Empty ones are left out. */
export function infoLine(...parts: (string | null | undefined | false)[]): string {
  const line = parts.filter(Boolean).join(' · ');
  return line.charAt(0).toUpperCase() + line.slice(1);
}

/** Picks the right plural form: plural(n, '{n} recall', '{n} recalls'). Romanian uses "de" from 20 up. */
export function plural(n: number, one: string, other: string, roOther20?: string): string {
  if (n === 1) return tr(one, { n });
  const shown = n >= 1000 ? formatNumber(n) : n; // "2,315 complaints"
  if (lang === 'ro' && roOther20 && (n === 0 || n % 100 === 0 || n % 100 >= 20)) return tr(roOther20, { n: shown });
  return tr(other, { n: shown });
}

/** Someone's words in the current language's quotes: “TMU” / „TMU”. */
export const quoted = (text: string): string => (lang === 'ro' ? `„${text}”` : `“${text}”`);

/** Printed quotes and apostrophes: the data files have typewriter ones ("don't"), the app's own texts don't. */
export function curlyQuotes(text: string): string {
  if (!/['"]/.test(text)) return text;
  return text
    .replace(/([\p{L}\d])'(?=\p{L})/gu, '$1’') // first, so that an apostrophe inside quotes doesn't end them
    .replace(/(^|[\s(])'(\p{L}[^']*[^'\s])'(?!\p{L})/gu, '$1‘$2’')
    .replace(/(^|[\s(/])"(?=\p{L})([^"]*[^"\s\d])"/gu, '$1“$2”');
}
