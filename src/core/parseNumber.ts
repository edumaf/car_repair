/** The digits of Arabic, Persian and Hindi keyboards as 0-9 (their decimal and thousands signs too). */
export const latinDigits = (text: string): string =>
  text
    .replace(/[٠-٩۰-۹०-९]/g, (d) => String(d.charCodeAt(0) - (d < '۰' ? 0x660 : d < '०' ? 0x6f0 : 0x966)))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',');

/**
 * A price, mileage or year as people type it, in either style: "15,900", "15.900 €", "$15 900" and "15900" are all
 * 15900. A dot or comma before exactly three digits splits thousands; "8.5" stays 8.5. Empty or no digits → null.
 */
export function parseNumber(text: string): number | null {
  // "8.500 - 9.000" is the first one, not 8.5009. A space or an apostrophe belongs to the number only before three digits.
  const first = latinDigits(text).match(/[.,]?\d(?:[\d.,]|[\s'’](?=\d{3}(?!\d)))*/)?.[0] ?? '';
  const typed = first.replace(/[^0-9.,]/g, '');
  // India groups by two after the first three: "4,50,000" is 450,000, never 4.5.
  const digits = /^\d{1,3}(?:,\d{2})+,\d{3}(?:\.\d+)?$/.test(typed) ? typed.replace(/,/g, '') : typed.replace(/[.,](?=\d{3}(?!\d))/g, '');
  const n = Number(digits.replace(',', '.').replace(/[.,]+$/, ''));
  return !/\d/.test(digits) || !Number.isFinite(n) ? null : n;
}

/** What a car costs: 0 is no price ("I don't know yet"), not a free car. */
export const parsePrice = (text: string): number | null => parseNumber(text) || null;
