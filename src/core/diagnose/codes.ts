// OBD-II code lookup for the Diagnose tab (CLAUDE.md §20). Generic codes come from data/obd_codes.json;
// manufacturer-specific codes get an honest "look it up for your make" answer.
import { OBD_CODES, SYMPTOMS } from '../data/knowledge';
import { tr } from '../i18n/i18n';
import type { ObdCode, Symptom } from '../data/knowledgeSchema';
import { FILLER, SYMPTOM_WORDS } from './symptomWords';

export const CODE_PATTERN = /^[PCBU][0-3][0-9A-F]{3}$/;

/** "PO42O", "P0I71": letters read off a screen instead of digits. With fewer than two real digits it's a word. */
function misread(code: string): string {
  if (!/^[PCBU]?[0-3OIL][0-9A-FOIL]{3}$/.test(code)) return code;
  const read = code.replace(/[OIL]/g, (letter) => (letter === 'O' ? '0' : '1'));
  // ("PoAA6" has one digit, but is one of ours.)
  return code.replace(/\D/g, '').length >= 2 || OBD_CODES.some((c) => c.code === read) ? read : code;
}

/**
 * "p 0301" / "P0301 " → "P0301"; also accepts a missing leading letter for powertrain ("0301" → "P0301") and what some
 * readers add at the end ("P0420-00", the kind of failure).
 */
export function normalizeCode(input: string): string {
  const s = misread(
    input
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .replace(/^([PCBU][0-3][0-9A-F]{3})[0-9A-F]{2}$/, '$1'),
  );
  return /^[0-3][0-9A-F]{3}$/.test(s) ? `P${s}` : s;
}

const SYSTEM_BY_LETTER: Record<string, string> = {
  P: 'Powertrain (engine, gearbox, emissions)',
  C: 'Chassis (brakes, steering, suspension)',
  B: 'Body (airbags, comfort, lights)',
  U: 'Network (communication between modules)',
};

export type CodeLookup =
  | { kind: 'known'; code: ObdCode }
  | { kind: 'manufacturer'; code: string; system: string }
  | { kind: 'unknown_generic'; code: string; system: string }
  | { kind: 'invalid'; input: string };

export function lookupCode(input: string, codes: readonly ObdCode[] = OBD_CODES): CodeLookup {
  const code = normalizeCode(input);
  if (!CODE_PATTERN.test(code)) return { kind: 'invalid', input };
  const known = codes.find((c) => c.code === code);
  if (known) return { kind: 'known', code: known };
  const system = SYSTEM_BY_LETTER[code[0]];
  // Who gives the code its meaning under SAE J2012: the maker for P1, P30 to P33 and B/C/U with 1 or 2 (3 is reserved).
  const manufacturer = /^(P1|P3[0-3]|[BCU][1-3])/.test(code);
  return manufacturer ? { kind: 'manufacturer', code, system } : { kind: 'unknown_generic', code, system };
}

/** Every full code in what was typed: "P0420, P0171", "p0300p0171", "error p 0301 after service", "codes 0300 0171". */
export function codesIn(input: string): string[] {
  const text = input.toUpperCase().replace(/_/g, ' ');
  const found = [
    ...text.matchAll(/(?<![A-Z])([PCBU])[ -]?([0-3OIL][0-9A-FOIL]{3})(?:-?[0-9A-F]{2})?(?=$|[^A-Z0-9]|[PCBU][ -]?[0-3OIL])/g),
  ].map((m) => misread(m[1] + m[2]));
  // Without the letter only when nothing else was typed: "2015" is a year.
  const words = text
    .split(/[^A-Z0-9]+/)
    .filter((w) => w && !/^(CODES?|COD(UL|URI|URILE)?|ERRORS?|EROARE|ERORI|FAULTS?|DTC|OBD2?|AND|SI|ȘI)$/.test(w));
  if (words.length && words.every((w) => /^[PCBU]?[0-3][0-9A-F]{3}$/.test(w))) found.push(...words.map(normalizeCode));
  return [...new Set(found.filter((x) => CODE_PATTERN.test(x)))];
}

/** Search by code prefix ("P03") or words in the title/system ("misfire", "oxygen"). */
export function searchCodes(query: string, codes: readonly ObdCode[] = OBD_CODES, limit = 30): ObdCode[] {
  const q = query.trim();
  if (!q) return [];
  const several = codesIn(q);
  if (several.length) return several.flatMap((x) => codes.filter((c) => c.code === x));
  // "P420": the 0 left out.
  const asCode = normalizeCode(q).replace(/^([PCBU])([4-9]\d\d)$/, '$10$2');
  if (/^[PCBU][0-9A-F]{0,4}$/.test(asCode)) {
    const byCode = codes.filter((c) => c.code.startsWith(asCode));
    if (byCode.length) return byCode.slice(0, limit);
  }
  // Words match the English text and, in Romanian, the translation too; accents don't matter ("rateu" = "rateu").
  const words = fold(q).split(/\s+/).filter(Boolean).map(stem);
  const haystack = (c: ObdCode) => fold(`${c.title} ${c.system} ${tr(c.title)} ${tr(c.system)}`);
  // From the start of a word: "fire" isn't about a misfire. (Longer pieces may sit inside: "boost" in "overboost".)
  const has = (text: string, w: string) => (w.length < 5 ? new RegExp(`(^|[^a-z0-9])${w}`).test(text) : text.includes(w));
  const plain = words.map((w) => w.replace(/[^a-z0-9]/g, '')).filter(Boolean);
  return plain.length ? codes.filter((c) => plain.every((w) => has(haystack(c), w))).slice(0, limit) : [];
}

/** Without its ending: "catalizatorului", "catalizatorul" → catalizator; "sensors" → sensor. */
const stem = (w: string) => w.replace(/(?<=.{4})(ului|ilor|elor|urile|uri|ele|ul|ii|s)$/, '');

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** What was typed, word by word, folded; every way of saying no becomes "not" ("won't start", "nu porneste"). */
function saidWords(query: string): string[] {
  const s = fold(query)
    .replace(/[’‘`]/g, "'")
    .replace(/\ba\s?\/\s?c\b/g, 'ac')
    .replace(/\b(will|do|does|did|is|are|can|could|has|have)\s+not\b/g, 'not')
    .replace(/\b(won|don|doesn|didn|isn|aren|can|couldn|hasn|haven|wasn)'?t\b/g, 'not')
    .replace(/\b(cannot|no|nu|fara|without|n)\b/g, 'not');
  return [...new Set(s.split(/[^a-z0-9]+/).filter(Boolean))];
}
/** The phrases of a symptom, ready to compare: "bec* motor*" → starts with bec, starts with motor. */
const PHRASES: readonly [string, { word: string; open: boolean }[][]][] = Object.entries(SYMPTOM_WORDS).map(([id, text]) => [
  id,
  text.split(', ').map((phrase) => phrase.split(' ').map((w) => ({ word: w.replace('*', ''), open: w.endsWith('*') }))),
]);

const keyOf = (phrase: { word: string; open: boolean }[]) => phrase.map((w) => w.word + (w.open ? '*' : '')).join(' ');
/** How many symptoms have the same phrase. */
const SHARED = new Map<string, number>();
for (const [, phrases] of PHRASES) for (const key of new Set(phrases.map(keyOf))) SHARED.set(key, (SHARED.get(key) ?? 0) + 1);

/** How many words of the best phrase were typed (0 = none fits), with a little extra for every other word it explains. */
function saidScore(phrases: { word: string; open: boolean }[][], words: readonly string[]): number {
  const hit = (p: { word: string; open: boolean }) => words.find((w) => (p.open ? w.startsWith(p.word) : w === p.word));
  const all = phrases.map((phrase) => phrase.map(hit));
  const found = all.map((words) => words.every(Boolean));
  const fits = all.filter((_, i) => found[i]);
  if (!fits.length) return 0;
  // Two stars on one word ("schimb* schimb*") don't count twice.
  const longest = Math.max(...fits.map((f) => new Set(f).size));
  // Of "a noise in reverse", "reverse" says more than "noise", which five symptoms share.
  const rarest = Math.min(...phrases.filter((_, i) => found[i]).map((p) => SHARED.get(keyOf(p)) ?? 1));
  return longest + 0.5 / rarest + new Set(fits.flat()).size / 100;
}

/**
 * The symptoms that match how people describe a fault ("won't start", "scoate fum negru", "steering wheel shakes"), best
 * first. Everyday words in both languages first (see symptomWords.ts), then the words of the symptoms themselves.
 */
export function searchSymptoms(query: string, symptoms: readonly Symptom[] = SYMPTOMS, limit = 5): Symptom[] {
  const words = saidWords(query);
  const scored = PHRASES.flatMap(([id, phrases]) => {
    const symptom = symptoms.find((s) => s.id === id);
    const score = symptom ? saidScore(phrases, words) : 0;
    return symptom && score ? [{ symptom, score }] : [];
  }).sort((a, b) => b.score - a.score);
  if (scored.length) {
    const top = Math.floor(scored[0].score);
    // "Black smoke" isn't about every other smoke: only what fits as well (or nearly, for long descriptions).
    return scored
      .filter((x) => Math.floor(x.score) >= (top > 2 ? top - 1 : top))
      .slice(0, limit)
      .map((x) => x.symptom);
  }

  const told = words.filter((w) => w.length > 2 && w !== 'not' && !FILLER.has(w));
  if (!told.length) return [];
  const both = (texts: string[]) => fold([...texts, ...texts.map((x) => tr(x))].join(' '));
  return symptoms
    .map((symptom) => {
      const title = both([symptom.title]);
      const all = both([
        symptom.title,
        symptom.category,
        ...symptom.questions.flatMap((q) => q.options.map((o) => o.label)),
        ...symptom.outcomes.flatMap((o) => [o.title, ...o.causes.map((c) => c.text)]),
      ]);
      const has = (text: string, w: string) => new RegExp(`\\b${w}`).test(text);
      return { symptom, hit: told.every((w) => has(all, w)), inTitle: told.filter((w) => has(title, w)).length };
    })
    .filter((x) => x.hit)
    .sort((a, b) => b.inTitle - a.inTitle)
    .slice(0, limit)
    .map((x) => x.symptom);
}

/**
 * How urgent an outcome is for the driver. A car that won't start gets its own answer: "fine for short trips" makes no
 * sense when it isn't going anywhere.
 */
export const outcomeUrgency = (symptomId: string, urgency: Symptom['outcomes'][number]['urgency']) =>
  symptomId === 'wont_start' ? ('not_starting' as const) : urgency;

const LIKELIHOOD_ORDER = { common: 0, possible: 1, rare: 2 } as const;
export const sortCauses = <T extends { likelihood: keyof typeof LIKELIHOOD_ORDER }>(causes: readonly T[]): T[] =>
  [...causes].sort((a, b) => LIKELIHOOD_ORDER[a.likelihood] - LIKELIHOOD_ORDER[b.likelihood]);
