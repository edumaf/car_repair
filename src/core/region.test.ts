import { parseNumber } from './parseNumber';
import {
  currencyAffix,
  defaultMileageUnit,
  exampleAmount,
  formatDate,
  formatNumber,
  historyLinks,
  money,
  moneyRange,
  regionFromLocale,
  showRepairCosts,
  moneyExact,
} from './region';

describe('region', () => {
  it.each([
    ['en-US', 'us'],
    ['en-GB', 'uk'],
    ['ro-RO', 'ro'],
    ['de-DE', 'eu'],
    ['fr_FR', 'eu'],
    ['ja-JP', 'other'],
    ['en', 'other'],
    [undefined, 'other'],
  ])('%s → %s', (locale, region) => expect(regionFromLocale(locale as string)).toBe(region));

  it('shows US repair prices only in the US, and miles in the US/UK', () => {
    expect(showRepairCosts('us')).toBe(true);
    expect(showRepairCosts('ro')).toBe(false);
    expect(defaultMileageUnit('uk')).toBe('mi');
    expect(defaultMileageUnit('ro')).toBe('km');
  });

  it('links to an official history check for the UK only (owner: no RAR link)', () => {
    expect(historyLinks('uk')[0].url).toContain('gov.uk');
    expect(historyLinks('ro')).toEqual([]);
    expect(historyLinks('us')).toEqual([]);
  });
});

it('formats prices in the region currency', () => {
  expect(money(15900, 'us')).toBe('$15,900');
  expect(money(8500, 'uk')).toBe('£8,500');
  expect(money(8500, 'ro')).toBe('8.500\u00a0€');
  expect(money(12500, 'eu')).toBe('12.500\u00a0€');
  expect(money(8500, 'other')).toBe('8,500');
  expect(moneyRange(500, 1400, 'us')).toBe('$500–$1,400');
  expect(moneyRange(7900, 8750, 'ro')).toBe('7.900–8.750\u00a0€');
});

it('uses the currency of the phone’s country inside “Other Europe” and “Rest of world”', () => {
  expect(currencyAffix('eu', 'pl-PL')).toEqual({ suffix: 'zł' });
  expect(currencyAffix('eu', 'de-DE')).toEqual({ suffix: '€' });
  expect(currencyAffix('other', 'en-AU')).toEqual({ prefix: '$' });
  expect(currencyAffix('other', 'en-IN')).toEqual({ prefix: '₹' });
  // Unknown country: no symbol rather than a wrong one. Another region picked in Settings: that region's own.
  expect(currencyAffix('other', 'fj-FJ')).toEqual({});
  expect(currencyAffix('uk', 'pl-PL')).toEqual({ prefix: '£' });
  expect(currencyAffix('eu', 'en-AU')).toEqual({ suffix: '€' });
});

it('groups thousands the local way', () => {
  expect(formatNumber(118000, 'us')).toBe('118,000');
  expect(formatNumber(118000, 'ro')).toBe('118.000');
  expect(formatNumber(1234567, 'eu')).toBe('1.234.567');
  expect(formatNumber(950, 'ro')).toBe('950');
  expect(formatNumber(-1500, 'us')).toBe('-1,500');
});

it('writes dates the local way', () => {
  const day = new Date(2026, 11, 5, 12).toISOString();
  expect(formatDate(day, 'us')).toBe('12/05/2026');
  expect(formatDate(day, 'ro')).toBe('05.12.2026');
  expect(formatDate(day, 'uk')).toBe('05/12/2026');
});

it.each([
  ['eu', 'en-IE', '€9,500'],
  ['eu', 'nl-NL', '€ 9.500'],
  ['eu', 'de-DE', '9.500\u00a0€'],
  ['eu', 'fr-FR', '9\u00a0500\u00a0€'],
  ['eu', 'pl-PL', '9\u00a0500\u00a0zł'],
  ['eu', 'de-CH', 'CHF 9’500'],
  ['other', 'tr-TR', '9.500\u00a0TL'],
  ['other', 'pt-BR', 'R$ 9.500'],
  ['other', 'en-AU', '$9,500'],
  ['us', 'pl-PL', '$9,500'], // the US was picked in Settings
] as const)('writes a price the way people do in %s (%s): %s', (r, locale, price) => {
  expect(money(9500, r, locale)).toBe(price);
  expect(parseNumber(price)).toBe(9500); // and reads it back
});

it('keeps the cents of small amounts only', () => {
  expect(money(85.5, 'ro')).toBe('85,50\u00a0€');
  expect(money(85.5, 'us')).toBe('$85.50');
  expect(money(85.5, 'eu', 'de-CH')).toBe('CHF 85.50');
  expect(money(85, 'ro')).toBe('85\u00a0€');
  expect(money(8250.5, 'ro')).toBe('8.251\u00a0€');
  expect(money(-12.25, 'us')).toBe('$-12.25');
});

it('gives examples people there would believe', () => {
  expect(exampleAmount(9500, 'ro')).toBe('9.500');
  expect(exampleAmount(9500, 'eu', 'hu-HU')).toBe('3\u00a0800\u00a0000');
  expect(exampleAmount(9500, 'other', 'ja-JP')).toBe('1,400,000');
  expect(exampleAmount(9500, 'uk', 'hu-HU')).toBe('9,500');
});

it('a list of costs keeps its cents, so it adds up to its total', () => {
  expect(moneyExact(1250.5, 'ro', 'ro-RO')).toBe('1.250,50\u00a0€');
  expect(moneyExact(2599, 'ro', 'ro-RO')).toBe('2.599\u00a0€');
  expect(moneyExact(1250.5, 'us', 'en-US')).toBe('$1,250.50');
  expect(moneyExact(0.1 + 0.2, 'uk', 'en-GB')).toBe('£0.30');
  // A car's price stays round.
  expect(money(12345.67, 'us', 'en-US')).toBe('$12,346');
});
