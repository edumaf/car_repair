import { MODELS } from '../data/knowledge';
import { getChecklistItem } from '../data/seed';
import { sellingSteps } from '../data/sellingGuide';
import { manualReport } from '../models/manualReport';
import { AD_GOOD_TEXT, adEngine, adText, FIX_GROUPS, readySteps, sellPlan } from './sellPlan';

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
      airbag_light: 'problem',
      lights_work: 'problem',
      paint_match: 'problem',
      ac_heat: 'ok',
      keys_count: 'not_sure',
    });
    const groups = plan.fixes.map((f) => f.group);
    expect(groups).toEqual([...groups].sort((a, b) => FIX_GROUPS.indexOf(a) - FIX_GROUPS.indexOf(b)));
    expect(plan.fixes[0]).toMatchObject({ group: 'first', item: { id: 'airbag_light' } });
    expect(plan.unsure.map((i) => i.id)).toEqual(['keys_count']);
    expect(plan.checked).toBe(6);
    expect(plan.total).toBeGreaterThan(40);
  });

  it('never says to "sort" what only honesty puts right: mileage, VIN, title, flood, frame, lost papers', () => {
    const tell = [
      'odometer_plausible',
      'vin_match',
      'title_status',
      'flood_signs_exterior',
      'carpet_water',
      'frame_damage',
      'service_records',
    ];
    const { fixes } = sellPlan(car, Object.fromEntries([...tell, 'airbag_light'].map((id) => [id, 'problem' as const])));
    expect(Object.fromEntries(fixes.map((f) => [f.item.id, f.group]))).toEqual({
      ...Object.fromEntries(tell.map((id) => [id, 'tell'])),
      airbag_light: 'first',
    });
  });

  it('names the problems buyers read about, the common ones first', () => {
    const { known } = sellPlan(car, {});
    expect(known.length).toBeGreaterThan(0);
    expect(known.length).toBeLessThanOrEqual(4);
    const common = known.map((p) => p.frequency === 'common');
    expect(common).toEqual([...common].sort((a, b) => Number(b) - Number(a)));
  });

  it('counts only this region’s steps before the ad, whatever was ticked elsewhere', () => {
    expect(readySteps(['ro_itp', 'service', 'uk_v5c', 'gone'], 'ro')).toMatchObject({ done: 2 });
    expect(readySteps([], 'us').total).toBeGreaterThan(5);
    // Everything that can be done before the sale is done: that has to read as "all ready".
    const before = sellingSteps('us').filter((s) => s.when === 'before');
    expect(
      readySteps(
        before.map((s) => s.id),
        'us',
      ),
    ).toEqual({ done: before.length, total: before.length });
  });
});

describe('the ad', () => {
  const ad = (answers: Parameters<typeof sellPlan>[1], notes?: Record<string, string>) =>
    adText({
      title: '2011 Volkswagen Golf',
      spec: '2.0 TDI',
      mileage: '190,000 km',
      price: '€6,500',
      plan: sellPlan(car, answers),
      answers,
      notes,
    });

  it('only praises what exists as a check', () => expect(Object.keys(AD_GOOD_TEXT).filter((id) => !getChecklistItem(id))).toEqual([]));

  it('says what is good and what isn’t, from the answers', () => {
    const text = ad({ ac_heat: 'ok', tire_tread: 'problem', keys_count: 'not_sure' });
    expect(text).toContain('2011 Volkswagen Golf\n2.0 TDI\nMileage: 190,000 km\nPrice: €6,500');
    expect(text).toContain('What’s good (my own check, not a mechanic’s):\n- A/C and heating work');
    expect(text).toMatch(/What you should know:\n- [A-Z]/);
    expect(text).not.toContain('All the keys');
  });

  it('doesn’t praise what it takes back a few lines later', () => {
    const text = ad({ dash_lights_startup: 'ok', airbag_light: 'problem', carpet_water: 'ok', headliner_leaks: 'problem', ac_heat: 'ok' });
    expect(text).toContain('A/C and heating work');
    expect(text).not.toMatch(/No warning lights|Dry inside/);
    expect(ad({ dash_lights_startup: 'ok' })).toContain('No warning lights');
  });

  it('says nothing about a belt being changed: many engines have a chain', () => {
    expect(ad({ timing_belt_due: 'ok' })).toContain('Timing belt or chain: nothing overdue that I know of');
  });

  it('takes the owner’s own words about a problem along ("engine seized")', () => {
    expect(ad({ start_idle: 'problem' }, { start_idle: 'engine seized,\n sold for parts', ac_heat: 'not told' })).toContain(
      '- Hard starting or a rough idle: engine seized, sold for parts',
    );
  });

  it('names one engine or none, never a whole family', () => {
    for (const family of ['325i/328i/330i', '2.0/2.2 TDCi', 'C180/C200', '1.6 / 2.0']) expect(adEngine(family)).toBeNull();
    expect(adEngine('2.0 TDI (110-170 hp)')).toBe('2.0 TDI');
    expect(adEngine('2.5 TD/DI-D')).toBe('2.5 TD/DI-D');
    expect(adEngine(null)).toBeNull();
  });

  it('never promises anything about a car nobody checked', () => {
    const text = ad({});
    expect(text).not.toContain('What’s good');
    expect(text).not.toContain('What you should know');
  });
});
