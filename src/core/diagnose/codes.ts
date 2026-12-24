// OBD-II code lookup for the Diagnose tab (CLAUDE.md §20). Generic codes come from data/obd_codes.json;
// manufacturer-specific codes get an honest "look it up for your make" answer.
import { OBD_CODES, SYMPTOMS } from '../data/knowledge';
import { tr } from '../i18n/i18n';
import type { ObdCode, Symptom } from '../data/knowledgeSchema';
import { FILLER, SYMPTOM_WORDS } from './symptomWords';

export const CODE_PATTERN = /^[PCBU][0-3][0-9A-F]{3}$/;

/** "PO42O", "P0I71": letters read off a screen instead of digits. With fewer than two real digits it's a word. */
const misread = (code: string): string =>
  /^[PCBU]?[0-3OIL][0-9A-FOIL]{3}$/.test(code) && code.replace(/\D/g, '').length >= 2
    ? code[0].replace(/[OIL]/, digit) + code.slice(1).replace(/[OIL]/g, digit)
    : code;
const digit = (letter: string) => (letter === 'O' ? '0' : '1');

/** "p 0301" / "P0301 " → "P0301"; also accepts a missing leading letter for powertrain ("0301" → "P0301"). */
export function normalizeCode(input: string): string {
  const s = misread(input.toUpperCase().replace(/[^A-Z0-9]/g, ''));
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
  // Second character 1 (and 3 for B/C/U) means manufacturer-specific under SAE J2012.
  const manufacturer = code[1] === '1' || (code[1] === '3' && code[0] !== 'P');
  return manufacturer ? { kind: 'manufacturer', code, system } : { kind: 'unknown_generic', code, system };
}

/** Every full code in what was typed: "P0420, P0171", "error p 0301 after service". */
export function codesIn(input: string): string[] {
  const found = [...input.toUpperCase().matchAll(/\b([PCBU])[ -]?([0-3OIL][0-9A-FOIL]{3})\b/g)].map((m) => misread(m[1] + m[2]));
  return [...new Set(found.filter((x) => CODE_PATTERN.test(x)))];
}

/** Search by code prefix ("P03") or words in the title/system ("misfire", "oxygen"). */
export function searchCodes(query: string, codes: readonly ObdCode[] = OBD_CODES, limit = 30): ObdCode[] {
  const q = query.trim();
  if (!q) return [];
  const several = codesIn(q);
  if (several.length) return several.flatMap((x) => codes.filter((c) => c.code === x));
  const asCode = normalizeCode(q);
  if (/^[PCBU][0-9A-F]{0,4}$/.test(asCode)) {
    const byCode = codes.filter((c) => c.code.startsWith(asCode));
    if (byCode.length) return byCode.slice(0, limit);
  }
  // Words match the English text and, in Romanian, the translation too; accents don't matter ("rateu" = "rateu").
  const words = fold(q).split(/\s+/).filter(Boolean).map(stem);
  const haystack = (c: ObdCode) => fold(`${c.title} ${c.system} ${tr(c.title)} ${tr(c.system)}`);
  return codes.filter((c) => words.every((w) => haystack(c).includes(w))).slice(0, limit);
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
