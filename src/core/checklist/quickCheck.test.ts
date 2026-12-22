import { getChecklistItem } from '../data/seed';
import { MODELS } from '../data/knowledge';
import type { ModelProblem } from '../data/knowledgeSchema';
import seed from '../../../data/inspection_checklist.json';
import { modelComplaintGroups } from '../models/matchModels';
import { POWERTRAINS } from '../types';
import { buildChecklist, flattenChecklist } from './buildChecklist';
import { inQuickCheck, QUICK_AREAS, QUICK_IDS, QUICK_SIZE, quickEntries } from './quickCheck';

const quick = (powertrain: (typeof POWERTRAINS)[number], groups: string[] = []) =>
  quickEntries(buildChecklist({ powertrain }, groups), { powertrain }, groups).map((e) => e.item.id);

describe('quick check', () => {
  it('only names checks and problem areas that exist', () => {
    expect(QUICK_IDS.filter((id) => !getChecklistItem(id))).toEqual([]);
    expect(QUICK_AREAS.filter((g) => !(g in seed._meta.complaint_keyword_groups))).toEqual([]);
  });

  it.each(POWERTRAINS)('is always 10 checks for %s, whatever the model is known for', (p) => {
    expect(quick(p)).toHaveLength(QUICK_SIZE);
    for (const g of QUICK_AREAS) expect(quick(p, [g])).toHaveLength(QUICK_SIZE);
    expect(quick(p, [...QUICK_AREAS])).toHaveLength(QUICK_SIZE);
  });

  it('is 10 checks for every model page', () => {
    for (const m of MODELS)
      for (const e of m.engines) expect(quick(e.fuel, modelComplaintGroups(m, e.id, null, e.fuel)).length).toBe(QUICK_SIZE);
  });

  it('always covers papers, mileage, accident signs and warning lights', () => {
    for (const p of POWERTRAINS)
      expect(quick(p)).toEqual(
        expect.arrayContaining(['vin_match', 'title_status', 'odometer_plausible', 'frame_damage', 'dash_lights_startup']),
      );
  });

  it('asks about the gearbox and overheating on an engine, about the battery on an EV', () => {
    expect(quick('diesel')).toEqual(expect.arrayContaining(['transmission_shifts', 'temp_gauge']));
    expect(quick('ev')).toEqual(expect.arrayContaining(['ev_battery_health', 'ev_charging']));
    expect(quick('ev')).not.toContain('temp_gauge');
  });

  it('adds what this model is known for, first problem area first', () => {
    expect(quick('diesel', ['structure', 'electrical'])).toEqual(expect.arrayContaining(['body_rust', 'electronics']));
    expect(quick('diesel', ['structure', 'electrical'])).not.toContain('oil_cap_sludge');
    expect(quick('gas')).toContain('oil_cap_sludge');
  });

  it('keeps the order of the full inspection', () => {
    const full = flattenChecklist(buildChecklist({ powertrain: 'gas' }, ['brakes'])).map((e) => e.item.id);
    const ids = quick('gas', ['brakes']);
    expect(ids).toEqual(full.filter((id) => ids.includes(id)));
  });

  it('on your own car, checks what buyers look at first', () => {
    for (const p of POWERTRAINS) {
      const own = { powertrain: p, purpose: 'sell' as const };
      const ids = quickEntries(buildChecklist(own, []), own, []).map((e) => e.item.id);
      expect(ids).toHaveLength(QUICK_SIZE);
      expect(ids).toEqual(expect.arrayContaining(['service_records', 'lights_work', 'tire_tread', 'dash_lights_startup']));
      expect(ids).not.toContain('title_status');
    }
  });

  it('picks the check that fits the model’s own problem', () => {
    const egr = [{ title: 'EGR valve and DPF clogging', complaint_group: 'engine' } as ModelProblem];
    const ids = quickEntries(buildChecklist({ powertrain: 'diesel' }, [], egr), { powertrain: 'diesel' }, ['engine']).map((e) => e.item.id);
    expect(ids).toContain('diesel_smoke_dpf');
  });

  it('knows when someone is in the middle of it', () => {
    const entries = quickEntries(buildChecklist({ powertrain: 'gas' }, []), { powertrain: 'gas' }, []);
    expect(inQuickCheck(entries, {})).toBe(false);
    expect(inQuickCheck(entries, { vin_match: 'ok' })).toBe(true);
    expect(inQuickCheck(entries, { vin_match: 'ok', keys_count: 'ok' })).toBe(false);
    expect(inQuickCheck(entries, Object.fromEntries(entries.map((e) => [e.item.id, 'ok'])))).toBe(false);
  });
});
