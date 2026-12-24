/**
 * A price, mileage or year as people type it, in either style: "15,900", "15.900 €", "$15 900" and "15900" are all
 * 15900. A dot or comma before exactly three digits splits thousands; "8.5" stays 8.5. Empty or no digits → null.
 */
export function parseNumber(text: string): number | null {
  const typed = text.replace(/[^0-9.,]/g, '');
  // India groups by two after the first three: "4,50,000" is 450,000, never 4.5.
  const digits = /^\d{1,3}(?:,\d{2})+,\d{3}(?:\.\d+)?$/.test(typed) ? typed.replace(/,/g, '') : typed.replace(/[.,](?=\d{3}(?!\d))/g, '');
  const n = Number(digits.replace(',', '.').replace(/[.,]+$/, ''));
  return !/\d/.test(digits) || !Number.isFinite(n) ? null : n;
}

/** What a car costs: 0 is no price ("I don't know yet"), not a free car. */
export const parsePrice = (text: string): number | null => parseNumber(text) || null;
