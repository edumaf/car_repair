/**
 * A price, mileage or year as people type it, in either style: "15,900", "15.900 €", "$15 900" and "15900" are all
 * 15900. A dot or comma before exactly three digits splits thousands; "8.5" stays 8.5. Empty or no digits → null.
 */
export function parseNumber(text: string): number | null {
  const digits = text.replace(/[^0-9.,]/g, '').replace(/[.,](?=\d{3}(?!\d))/g, '');
  const n = Number(digits.replace(',', '.').replace(/[.,]+$/, ''));
  return !/\d/.test(digits) || !Number.isFinite(n) ? null : n;
}

/** What a car costs: 0 is no price ("I don't know yet"), not a free car. */
export const parsePrice = (text: string): number | null => parseNumber(text) || null;
