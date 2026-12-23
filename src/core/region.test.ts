import {
  currencyAffix,
  defaultMileageUnit,
  formatDate,
  formatNumber,
  historyLinks,
  money,
  moneyRange,
  regionFromLocale,
  showRepairCosts,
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
  expect(money(8500, 'ro')).toBe('8.500 €');
  expect(money(12500, 'eu')).toBe('12.500 €');
  expect(money(8500, 'other')).toBe('8,500');
  expect(moneyRange(500, 1400, 'us')).toBe('$500–$1,400');
  expect(moneyRange(7900, 8750, 'ro')).toBe('7.900–8.750 €');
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
