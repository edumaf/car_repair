import { readFileSync } from 'node:fs';

import { canRunPhotoCheck, FREE_PHOTO_CHECKS_PER_MONTH, freeCheck, monthOf, nextFreeDay, paywallHeadline } from './limits';

describe('free tier', () => {
  const dec = new Date(2026, 11, 24);
  const jan = new Date(2027, 0, 1);
  it('one new car a month is free, and a car that had its check stays free', () => {
    expect(freeCheck(null, 'a', dec)).toEqual({ free: true, takes: true });
    const used = { month: monthOf(dec), cars: ['a'] };
    expect(used.month).toBe('2026-12');
    expect(freeCheck(used, 'a', dec)).toEqual({ free: true, takes: false });
    expect(freeCheck(used, 'b', dec).free).toBe(false);
    // The next month: another car, and still the first one without using it up.
    expect(freeCheck(used, 'b', jan)).toEqual({ free: true, takes: true });
    expect(freeCheck(used, 'a', jan)).toEqual({ free: true, takes: false });
  });

  it('starts again on the first of the month, also after December', () => {
    expect(nextFreeDay(dec)).toEqual(jan);
    expect(nextFreeDay(new Date(2027, 0, 31, 23, 59))).toEqual(new Date(2027, 1, 1));
  });

  it('allows 10 AI photos a month, unlimited with Premium', () => {
    expect(canRunPhotoCheck(false, FREE_PHOTO_CHECKS_PER_MONTH - 1)).toBe(true);
    expect(canRunPhotoCheck(false, FREE_PHOTO_CHECKS_PER_MONTH)).toBe(false);
    expect(canRunPhotoCheck(true, 500)).toBe(true);
  });

  it('is the same number as on the server', () => {
    const server = readFileSync('supabase/functions/_shared/quota.ts', 'utf8');
    expect(server).toContain(`photo_checks: ${FREE_PHOTO_CHECKS_PER_MONTH}, vin_reads: 10,`);
  });

  it('personalises the headline', () => {
    expect(paywallHeadline('buy')).toMatch(/hand over the money/);
    expect(paywallHeadline('sell')).toBe('Know your car before the buyer does');
  });
});
