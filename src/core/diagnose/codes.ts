// OBD-II code lookup for the Diagnose tab (CLAUDE.md §20). Generic codes come from data/obd_codes.json;
// manufacturer-specific codes get an honest "look it up for your make" answer.
import { OBD_CODES, SYMPTOMS } from '../data/knowledge';
import { tr } from '../i18n/i18n';
import type { ObdCode, Symptom } from '../data/knowledgeSchema';

export const CODE_PATTERN = /^[PCBU][0-3][0-9A-F]{3}$/;

/** "p 0301" / "P0301 " → "P0301"; also accepts a missing leading letter for powertrain ("0301" → "P0301"). */
export function normalizeCode(input: string): string {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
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

/** Search by code prefix ("P03") or words in the title/system ("misfire", "oxygen"). */
export function searchCodes(query: string, codes: readonly ObdCode[] = OBD_CODES, limit = 30): ObdCode[] {
  const q = query.trim();
  if (!q) return [];
  const asCode = normalizeCode(q);
  if (/^[PCBU][0-9A-F]{0,4}$/.test(asCode)) {
    const byCode = codes.filter((c) => c.code.startsWith(asCode));
    if (byCode.length) return byCode.slice(0, limit);
  }
  // Words match the English text and, in Romanian, the translation too; accents don't matter ("rateu" = "rateu").
  const words = fold(q).split(/\s+/).filter(Boolean);
  const haystack = (c: ObdCode) => fold(`${c.title} ${c.system} ${tr(c.title)} ${tr(c.system)}`);
  return codes.filter((c) => words.every((w) => haystack(c).includes(w))).slice(0, limit);
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Everyday words for the same thing, folded (en + ro). A word that starts like one of a group finds the whole group. */
const SAME_THING: readonly (readonly string[])[] = [
  ['shak', 'vibrat', 'wobbl', 'judder', 'shudder', 'trembl', 'tremur', 'vibr', 'scutur', 'trepid'],
  [
    'nois',
    'sound',
    'squeal',
    'squeak',
    'grind',
    'rattl',
    'knock',
    'clunk',
    'hum',
    'zgomot',
    'sunet',
    'scartai',
    'bate',
    'batai',
    'bufn',
    'vajai',
    'tacan',
    'tiui',
  ],
  ['smell', 'odor', 'stink', 'miros', 'miroase', 'pute'],
  ['smok', 'fum'],
  ['leak', 'drip', 'fluid', 'puddle', 'curge', 'picur', 'scurg', 'lichid', 'balta'],
  ['overheat', 'hot', 'temperat', 'incalz', 'supraincalz', 'fierbe'],
  ['brak', 'fran'],
  ['steer', 'volan', 'directi'],
  ['gear', 'transmission', 'cuti', 'viteze'],
  ['clutch', 'ambreiaj'],
  ['start', 'crank', 'porn'],
  ['idle', 'ralanti', 'rough'],
  ['power', 'weak', 'slow', 'putere', 'limp', 'avarie'],
  ['consum', 'mpg', 'thirst'],
  ['light', 'lamp', 'warning', 'martor', 'bec'],
  ['conditioning', 'conditionat', 'clima', 'racest'],
];
/** The word as typed plus the ones that mean the same. */
const alike = (word: string): readonly string[] => {
  const group = SAME_THING.find((g) => g.some((x) => word.startsWith(x)));
  return group ? [word, ...group] : [word];
};

/**
 * Symptom flows whose title, category or outcomes contain every word ("shakes idle", "scartaie franare") or one
 * that means the same, in English and, in Romanian, the translation. The best title match first. Short words (≤ 2 letters) are ignored.
 */
export function searchSymptoms(query: string, symptoms: readonly Symptom[] = SYMPTOMS, limit = 5): Symptom[] {
  const words = fold(query)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
  if (!words.length) return [];
  const both = (texts: string[]) => fold([...texts, ...texts.map((x) => tr(x))].join(' '));
  const has = (text: string, w: string) => alike(w).some((x) => new RegExp(`\\b${x}`).test(text)) || (w.length > 3 && text.includes(w));
  return symptoms
    .map((s) => {
      const title = both([s.title]);
      const all = both([s.title, s.category, ...s.outcomes.map((o) => o.title)]);
      return { s, hit: words.every((w) => has(all, w)), inTitle: words.filter((w) => has(title, w)).length };
    })
    .filter((x) => x.hit)
    .sort((a, b) => b.inTitle - a.inTitle)
    .slice(0, limit)
    .map((x) => x.s);
}

const LIKELIHOOD_ORDER = { common: 0, possible: 1, rare: 2 } as const;
export const sortCauses = <T extends { likelihood: keyof typeof LIKELIHOOD_ORDER }>(causes: readonly T[]): T[] =>
  [...causes].sort((a, b) => LIKELIHOOD_ORDER[a.likelihood] - LIKELIHOOD_ORDER[b.likelihood]);
