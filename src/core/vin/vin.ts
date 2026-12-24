// VIN helpers (CLAUDE.md §6.2): 17 characters, no I/O/Q, North American check digit in position 9.
// A failed check digit is a warning, not an error: some imports and older VINs don't use it.
import { tr } from '../i18n/i18n';

const TRANSLITERATION: Record<string, number> = {
  A: 1,
  B: 2,
  C: 3,
  D: 4,
  E: 5,
  F: 6,
  G: 7,
  H: 8,
  J: 1,
  K: 2,
  L: 3,
  M: 4,
  N: 5,
  P: 7,
  R: 9,
  S: 2,
  T: 3,
  U: 4,
  V: 5,
  W: 6,
  X: 7,
  Y: 8,
  Z: 9,
};
const WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

export const VIN_LENGTH = 17;

/** Uppercases and removes spaces, dashes and dots that people type or OCR picks up. */
export function normalizeVin(input: string): string {
  return input
    .toUpperCase()
    .replace(/^\s*(?:VIN|FIN|SERIE(?: SASIU| ȘASIU)?|CHASSIS)(?: ?(?:NO|NR|NUMBER))?\s*[:.#-]*\s+(?=\S)|^\s*(?:VIN|FIN)\s*[:#]/, '')
    .replace(/[\s\-.]/g, '');
}

/** The expected check digit ('0'–'9' or 'X') for a 17-character VIN, or null if it has invalid characters. */
export function computeCheckDigit(vin: string): string | null {
  if (vin.length !== VIN_LENGTH) return null;
  let sum = 0;
  for (let i = 0; i < VIN_LENGTH; i++) {
    const ch = vin[i];
    const value = /[0-9]/.test(ch) ? Number(ch) : TRANSLITERATION[ch];
    if (value === undefined) return null;
    sum += value * WEIGHTS[i];
  }
  const rem = sum % 11;
  return rem === 10 ? 'X' : String(rem);
}

export type VinProblem = 'empty' | 'unread_characters' | 'too_short' | 'too_long' | 'forbidden_letters' | 'invalid_characters';

export interface VinCheck {
  /** The cleaned-up VIN (uppercase, no separators). */
  vin: string;
  /** Hard problems: the VIN can't be used for a lookup until fixed. */
  problem: VinProblem | null;
  /** True when the position-9 check digit matches. Only meaningful when problem is null. */
  checkDigitOk: boolean;
}

export function checkVin(input: string): VinCheck {
  const vin = normalizeVin(input);
  const result = (problem: VinProblem | null, checkDigitOk = false): VinCheck => ({ vin, problem, checkDigitOk });
  if (vin.length === 0) return result('empty');
  if (vin.includes('?')) return result('unread_characters');
  if (/[IOQ]/.test(vin)) return result('forbidden_letters');
  if (/[^A-HJ-NPR-Z0-9]/.test(vin)) return result('invalid_characters');
  if (vin.length < VIN_LENGTH) return result('too_short');
  if (vin.length > VIN_LENGTH) return result('too_long');
  return result(null, computeCheckDigit(vin) === vin[8]);
}

/** Plain-English message for a VIN problem, for the VIN field. */
export function vinProblemMessage(check: VinCheck): string | null {
  switch (check.problem) {
    case 'empty':
      return null;
    case 'unread_characters':
      return tr('Replace each ? with the character on the sticker.');
    case 'too_short':
    case 'too_long':
      return tr('A VIN has 17 characters. This one has {n}.', { n: check.vin.length });
    case 'forbidden_letters':
      return tr('VINs never use the letters I, O or Q. Did you mean 1 or 0?');
    case 'invalid_characters':
      return tr('A VIN only has letters and numbers.');
    case null:
      return check.checkDigitOk
        ? null
        : tr("This VIN doesn't pass the standard check. Compare it with the door sticker; imported cars can be an exception.");
  }
}

/** Groups a VIN 3-6-8 for display (manufacturer · vehicle description · vehicle identifier). */
export function groupVin(vin: string): [string, string, string] {
  return [vin.slice(0, 3), vin.slice(3, 9), vin.slice(9)];
}

/** A VIN written somewhere in an ad's text. Without the check digit (European VINs) it needs letters and at least 5 digits. */
export function vinIn(text: string): string | null {
  const found = text.toUpperCase().match(/(?<![A-Z0-9])[A-HJ-NPR-Z0-9]{17}(?![A-Z0-9])/g) ?? [];
  const passes = (v: string) => computeCheckDigit(v) === v[8] && /[A-Z]/.test(v);
  return found.find(passes) ?? found.find((v) => /[A-Z]/.test(v) && (v.match(/\d/g) ?? []).length >= 5) ?? null;
}

/** Hides the serial part of a VIN, keeping make/model info: "1HGCM8263A••••••". */
export function maskVin(vin: string): string {
  return vin.length <= 11 ? vin : vin.slice(0, 11) + '•'.repeat(vin.length - 11);
}

/** Could a VIN read from a photo ("?" where a character wasn't clear) be this VIN? */
export function sameVin(read: string, vin: string): boolean {
  const [a, b] = [normalizeVin(read), normalizeVin(vin)];
  return a.length === b.length && [...a].every((ch, i) => ch === '?' || ch === b[i]);
}

/**
 * Recognizes a VIN inside barcode text. Door-jamb barcodes sometimes add a letter in front or more data after it, so
 * every 17 characters in a row are tried against the check digit. Without a check digit (European VINs) the barcode
 * must hold nothing but the VIN: a long web address in a QR code has 17 characters in a row too.
 */
export function vinFromBarcode(data: string): string | null {
  const cleaned = normalizeVin(data);
  const isLink = /^(HTTPS?|WWW)/.test(cleaned);
  for (const run of cleaned.match(/[A-HJ-NPR-Z0-9]{17,}/g) ?? []) {
    if (isLink && run.length > VIN_LENGTH) continue; // a random address part passes the check 1 time in 11
    for (let i = 0; i + VIN_LENGTH <= run.length; i++) {
      const vin = run.slice(i, i + VIN_LENGTH);
      if (computeCheckDigit(vin) === vin[8]) return vin;
    }
  }
  return cleaned.match(/^[I*]?([A-HJ-NPR-Z0-9]{17})\*?$/)?.[1] ?? null;
}
