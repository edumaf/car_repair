import { REGIONS } from '../region';
import { SELLING_GUIDE, sellingSteps, validateSellingGuide } from './sellingGuide';

describe('selling guide (data/selling_guide.json)', () => {
  it('is valid', () => expect(validateSellingGuide(SELLING_GUIDE)).toEqual([]));

  it('says what is wrong with a broken file', () => {
    const copy = JSON.parse(JSON.stringify(SELLING_GUIDE));
    copy.steps[1].id = copy.steps[0].id;
    copy.steps = copy.steps.filter((s: { when: string; regions: string[] }) => !(s.when === 'after' && s.regions.includes('uk')));
    expect(validateSellingGuide(copy)).toEqual([expect.stringMatching(/^duplicate step id/), 'no "after" step for uk']);
    expect(validateSellingGuide({ ...SELLING_GUIDE, steps: [] }).length).toBeGreaterThan(0);
  });

  it.each(REGIONS.map((r) => r.value))('gives %s its steps in order: before, on the day, after', (region) => {
    const when = sellingSteps(region).map((s) => s.when);
    expect(when).toEqual([...when].sort((a, b) => ['before', 'sale', 'after'].indexOf(a) - ['before', 'sale', 'after'].indexOf(b)));
    expect(when.length).toBeGreaterThanOrEqual(6);
  });

  it('takes the money before anything is signed', () => {
    for (const r of ['ro', 'uk', 'us', 'eu', 'other'] as const)
      expect(sellingSteps(r).find((s) => s.when === 'sale')!.title).toMatch(/^Money first/);
  });

  // Official texts read on 2026-12-24: Codul de procedură fiscală art. 159 (5^2), (6); GOV.UK "permanent export".
  it('says that the buyer must owe nothing (Romania), and what to do with a log book that goes abroad (UK)', () => {
    const detail = (r: 'ro' | 'uk', id: string) => sellingSteps(r).find((s) => s.id === id)!.detail;
    expect(detail('ro', 'ro_buyer_debts')).toMatch(/void/);
    expect(detail('ro', 'ro_sign')).toMatch(/in lei/);
    expect(detail('uk', 'uk_abroad')).toMatch(/permanent export/);
  });

  it('keeps each country’s own papers apart', () => {
    const ids = (r: 'ro' | 'uk' | 'us') => sellingSteps(r).map((s) => s.id);
    expect(ids('ro')).toContain('ro_contract');
    expect(ids('uk')).not.toContain('ro_contract');
    expect(ids('us')).toContain('us_title');
    expect(ids('us').some((id) => /^(uk|ro|any)_/.test(id))).toBe(false);
  });
});
