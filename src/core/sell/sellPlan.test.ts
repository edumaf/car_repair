import { MODELS } from '../data/knowledge';
import { getChecklistItem } from '../data/seed';
import { manualReport } from '../models/manualReport';
import { AD_GOOD_TEXT, adText, FIX_GROUPS, readySteps, sellPlan } from './sellPlan';

const golf = MODELS.find((m) => m.id === 'vw_golf_mk6')!;
const car = {
  ...manualReport({ model: golf, engine: null, year: 2011, vin: null }).decode,
  modelId: golf.id,
  engineId: null,
  askingPrice: 6500,
  mileage: 190000,
  listingText: null,
  report: manualReport({ model: golf, engine: null, year: 2011, vin: null }),
};

describe('selling plan', () => {
  it('puts serious problems first, then the cheap ones, then those to price or say', () => {
    const plan = sellPlan(car, {
      tire_tread: 'problem',
      frame_damage: 'problem',
      lights_work: 'problem',
      paint_match: 'problem',
      ac_heat: 'ok',
      keys_count: 'not_sure',
    });
    const groups = plan.fixes.map((f) => f.group);
    expect(groups).toEqual([...groups].sort((a, b) => FIX_GROUPS.indexOf(a) - FIX_GROUPS.indexOf(b)));
    expect(plan.fixes[0]).toMatchObject({ group: 'first', item: { id: 'frame_damage' } });
    expect(plan.unsure.map((i) => i.id)).toEqual(['keys_count']);
    expect(plan.checked).toBe(6);
    expect(plan.total).toBeGreaterThan(40);
  });

  it('never says to "sort" a mileage or VIN that doesn’t add up: only to tell buyers', () => {
    const { fixes } = sellPlan(car, {
      odometer_plausible: 'problem',
      vin_match: 'problem',
      title_status: 'problem',
      brakes_drive: 'problem',
    });
    const group = Object.fromEntries(fixes.map((f) => [f.item.id, f.group]));
    expect(group).toMatchObject({ odometer_plausible: 'tell', vin_match: 'tell', title_status: 'first' });
  });

  it('names the problems buyers read about, the common ones first', () => {
    const { known } = sellPlan(car, {});
    expect(known.length).toBeGreaterThan(0);
    expect(known.length).toBeLessThanOrEqual(4);
    const common = known.map((p) => p.frequency === 'common');
    expect(common).toEqual([...common].sort((a, b) => Number(b) - Number(a)));
  });

  it('counts only this region’s steps, whatever was ticked elsewhere', () => {
    expect(readySteps(['ro_itp', 'service', 'uk_v5c', 'gone'], 'ro')).toMatchObject({ done: 2 });
    expect(readySteps([], 'us').total).toBeGreaterThan(5);
  });
});

describe('the ad', () => {
  const ad = (answers: Parameters<typeof sellPlan>[1]) =>
    adText({
      title: '2011 Volkswagen Golf',
      spec: '2.0 TDI',
      mileage: '190,000 km',
      price: '€6,500',
      plan: sellPlan(car, answers),
      answers,
    });

  it('only praises what exists as a check', () => expect(Object.keys(AD_GOOD_TEXT).filter((id) => !getChecklistItem(id))).toEqual([]));

  it('says what is good and what isn’t, from the answers', () => {
    const text = ad({ ac_heat: 'ok', tire_tread: 'problem', keys_count: 'not_sure' });
    expect(text).toContain('2011 Volkswagen Golf\n2.0 TDI\nMileage: 190,000 km\nPrice: €6,500');
    expect(text).toContain('What’s good:\n- A/C and heating work');
    expect(text).toMatch(/What you should know:\n- [A-Z]/);
    expect(text).not.toContain('All the keys');
  });

  it('never promises anything about a car nobody checked', () => {
    const text = ad({});
    expect(text).not.toContain('What’s good');
    expect(text).not.toContain('What you should know');
  });
});
