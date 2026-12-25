import { MODELS } from '../data/knowledge';
import type { ModelProblem } from '../data/knowledgeSchema';
import { CHECKLIST_ITEMS } from '../data/seed';
import { appliesTo, buildChecklist, checklistProgress, flattenChecklist, progress, sectionsNotChecked } from './buildChecklist';
import { problemsAbout, RULE_IDS } from './problemsAbout';

const ids = (pt: 'gas' | 'diesel' | 'hybrid' | 'ev') => flattenChecklist(buildChecklist({ powertrain: pt }, [])).map((e) => e.item.id);

describe('buildChecklist', () => {
  it('filters by powertrain: "all" items always apply', () => {
    const gas = ids('gas');
    const ev = ids('ev');
    expect(gas).toContain('oil_level_condition');
    expect(gas).not.toContain('ev_battery_health');
    expect(gas).not.toContain('hybrid_battery_health');
    expect(gas).not.toContain('diesel_smoke_dpf');
    expect(ev).toContain('ev_battery_health');
    expect(ev).toContain('ev_charging');
    expect(ev).not.toContain('oil_level_condition');
    expect(ev).not.toContain('transmission_shifts');
    expect(ids('hybrid')).toEqual(expect.arrayContaining(['hybrid_battery_health', 'ev_charging', 'oil_level_condition']));
    expect(ids('diesel')).toEqual(expect.arrayContaining(['diesel_smoke_dpf', 'clutch_feel']));
    for (const pt of ['gas', 'diesel', 'hybrid', 'ev'] as const) {
      for (const item of CHECKLIST_ITEMS.filter((i) => i.powertrain.includes('all'))) expect(ids(pt)).toContain(item.id);
    }
  });

  it('keeps sections in order and drops empty ones', () => {
    const gas = buildChecklist({ powertrain: 'gas' }, []);
    const orders = gas.map((s) => s.section.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(gas.map((s) => s.section.id)).not.toContain('hybrid_ev');
    expect(buildChecklist({ powertrain: 'ev' }, []).map((s) => s.section.id)).toContain('hybrid_ev');
  });

  it('puts known problem areas first within a section and flags them; other items keep data order', () => {
    const plain = buildChecklist({ powertrain: 'gas' }, []).find((s) => s.section.id === 'test_drive')!;
    const flagged = buildChecklist({ powertrain: 'gas' }, ['transmission', 'brakes']).find((s) => s.section.id === 'test_drive')!;
    expect(plain.entries.every((e) => !e.knownProblemArea)).toBe(true);
    const order = flagged.entries.map((e) => e.item.id);
    expect(order.slice(0, 3)).toEqual(['transmission_shifts', 'clutch_feel', 'brakes_drive']);
    expect(flagged.entries.slice(0, 3).every((e) => e.knownProblemArea)).toBe(true);
    const rest = flagged.entries.slice(3).map((e) => e.item.id);
    expect(rest).toEqual(plain.entries.map((e) => e.item.id).filter((id) => !order.slice(0, 3).includes(id)));
  });

  it('never flags items without a complaint group', () => {
    const docs = buildChecklist({ powertrain: 'gas' }, ['engine']).find((s) => s.section.id === 'documents')!;
    expect(docs.entries.find((e) => e.item.id === 'vin_match')?.knownProblemArea).toBe(false);
    expect(docs.entries[0].item.id).toBe('timing_belt_due');
  });
});

describe('your own car, before selling it', () => {
  const own = flattenChecklist(buildChecklist({ powertrain: 'diesel', purpose: 'sell' }, [])).map((e) => e.item);
  it('skips the questions about a stranger’s car', () => {
    for (const id of ['vin_match', 'title_status', 'odometer_plausible', 'engine_cold_start'])
      expect(own.map((i) => i.id)).not.toContain(id);
    expect(checklistProgress({ powertrain: 'diesel', purpose: 'sell' }, {}).total).toBe(own.length);
  });
  it('never tells the owner to ask the seller', () => {
    const texts = CHECKLIST_ITEMS.filter((i) =>
      appliesTo(i, { powertrain: i.powertrain[0] === 'all' ? 'gas' : (i.powertrain[0] as 'gas'), purpose: 'sell' }),
    )
      .map((i) => ({ ...i, ...i.own_car }))
      .flatMap((i) => [i.title, ...i.how_to_check, ...i.bad_signs]);
    expect(texts.length).toBeGreaterThan(100);
    expect(texts.filter((x) => /seller|listing|^ask /i.test(x))).toEqual([]);
  });
});

describe('only parts this car has (car specialists, 2026-12-24)', () => {
  const items = (powertrain: 'gas' | 'diesel' | 'hybrid' | 'ev', engineDesc?: string) =>
    flattenChecklist(buildChecklist({ powertrain, engineDesc }, [])).map((e) => e.item);
  const item = (powertrain: 'gas' | 'diesel' | 'hybrid' | 'ev', id: string) => items(powertrain).find((i) => i.id === id);

  it('an electric car has no engine oil, belts, slow cranking or readiness monitors', () => {
    const texts = items('ev').flatMap((i) => [i.title, ...i.how_to_check, ...i.bad_signs, i.ask_seller]);
    expect(texts.filter((t) => /\bengine (running|overheat)|burning oil|cranking|readiness|drive belt|spark/i.test(t))).toEqual([]);
    expect(item('ev', 'coolant_level')!.ask_seller).not.toMatch(/engine/);
    expect(items('ev').map((i) => i.repair_cost_id)).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^(oil_leak_major|water_pump|fluid_service_bundle|spark_plugs_coils)$/)]),
    );
  });

  it('a rough diesel is not priced with spark plugs', () => {
    expect(item('diesel', 'start_idle')!.repair_cost_id).toBeNull();
    expect(item('gas', 'start_idle')!.repair_cost_id).toBe('spark_plugs_coils');
  });

  it('a hybrid without a plug is not asked to charge; one that may have a plug is told how to tell', () => {
    const charging = (engine?: string) => items('hybrid', engine).find((i) => i.id === 'ev_charging');
    for (const e of ['1.8 hybrid (122 hp)', '2.0 e:HEV hybrid (184 hp)', '1.5 e-Power (190 hp)', 'E-Tech hybrid (145 hp)'])
      expect(charging(e)).toBeUndefined();
    for (const e of [
      '1.4 TSI e-Hybrid',
      '330e plug-in',
      'GTE plug-in hybrid',
      'Electric with range extender (170 hp)',
      '4 cylinders, 1.8 L',
      undefined,
    ])
      expect(charging(e)!.how_to_check[0]).toMatch(/^No charge port\?/);
  });

  it('a bulge or a cracked wheel is its own, serious check that stops the test drive', () => {
    const c = item('gas', 'tire_wheel_danger')!;
    expect(c.severity).toBe('major');
    expect(c.how_to_check.join(' ')).toMatch(/Don't take the test drive/);
    expect(items('gas').findIndex((i) => i.id === 'tire_wheel_danger')).toBeLessThan(
      items('gas').findIndex((i) => i.section === 'test_drive'),
    );
  });

  it('small findings are not priced like the worst case', () => {
    const price = (id: string, pt: 'gas' | 'ev' = 'gas') => item(pt, id)!.repair_cost_id;
    for (const id of ['carpet_water', 'oil_cap_sludge', 'temp_gauge', 'engine_power', 'belts_hoses', 'brake_fluid', 'interior_smell'])
      expect(price(id)).toBeNull();
    expect(price('ev_battery_health', 'ev')).toBeNull();
    expect(price('coolant_level')).toBe('coolant_leak_minor');
    expect(price('ac_heat')).toBe('ac_recharge');
    expect(price('exhaust_condition')).toBe('exhaust_leak');
  });
});

describe('known problems on the right check', () => {
  const flagged = (p: ModelProblem[]) =>
    flattenChecklist(buildChecklist({ powertrain: 'diesel' }, [], p))
      .filter((e) => e.knownProblemArea)
      .map((e) => e.item.id);
  const problem = (title: string, complaint_group: string) => ({ title, complaint_group }) as ModelProblem;

  it('has rules only for checks that exist', () => {
    expect(RULE_IDS.filter((id) => !CHECKLIST_ITEMS.some((i) => i.id === id))).toEqual([]);
  });
  it('a clogged EGR valve is not about the timing belt', () => {
    const ids = flagged([problem('EGR valve and DPF (soot filter) clogging, worse with short trips', 'engine')]);
    expect(ids).toEqual(expect.arrayContaining(['engine_power', 'diesel_smoke_dpf']));
    expect(ids).not.toContain('timing_belt_due');
    expect(flagged([problem('Timing belt replacement overdue', 'engine')])).toContain('timing_belt_due');
  });
  it('a clutch check is about the clutch pedal, not a dual-clutch automatic', () => {
    const dsg = flagged([problem('7-speed DSG (dry clutch) faults', 'transmission')]);
    expect(dsg).toContain('transmission_shifts');
    expect(dsg).not.toContain('clutch_feel');
    expect(flagged([problem('Dual-mass flywheel wear (manual diesel)', 'transmission')])).toContain('clutch_feel');
  });
  it('nearly every known problem of the model pages has a check that finds it', () => {
    const all = [...new Map(MODELS.flatMap((m) => m.problems).map((p) => [p.title, p])).values()].filter((p) => p.complaint_group);
    const lost = all.filter((p) => !CHECKLIST_ITEMS.some((i) => problemsAbout(i, [p]).length));
    expect(lost.length / all.length).toBeLessThan(0.05);
  });
});

describe('progress', () => {
  it('counts ok/problem/not_sure as checked; skip only as touched', () => {
    const entries = flattenChecklist(buildChecklist({ powertrain: 'ev' }, []));
    const [a, b, c, d] = entries.map((e) => e.item.id);
    expect(progress(entries, { [a]: 'ok', [b]: 'problem', [c]: 'skip', [d]: 'not_sure' })).toEqual({
      checked: 3,
      touched: 4,
      total: entries.length,
    });
  });
});

describe('checklistProgress', () => {
  it('counts checked items that apply to the powertrain, like progress()', () => {
    const ev = checklistProgress({ powertrain: 'ev' }, {});
    const gas = checklistProgress({ powertrain: 'gas' }, {});
    expect(ev.total).toBeGreaterThan(0);
    expect(ev.total).not.toBe(gas.total);
    const sections = buildChecklist({ powertrain: 'gas' }, []);
    const entries = flattenChecklist(sections);
    const answers = {
      [entries[0].item.id]: 'ok' as const,
      [entries[1].item.id]: 'skip' as const,
      [entries[2].item.id]: 'problem' as const,
    };
    expect(checklistProgress({ powertrain: 'gas' }, answers)).toEqual({ checked: 2, total: entries.length });
    expect(progress(entries, answers).checked).toBe(2);
  });
});

it('says which parts of the car nobody checked; skipping one is not checking it', () => {
  const sections = buildChecklist({ powertrain: 'gas' }, []);
  const all = sections.map((s) => s.section.id);
  expect(sectionsNotChecked(sections, {}).map((s) => s.id)).toEqual(all);
  const first = Object.fromEntries(sections.slice(0, 3).map((s) => [s.entries[0].item.id, 'ok' as const]));
  const skipped = { [sections[3].entries[0].item.id]: 'skip' as const };
  expect(sectionsNotChecked(sections, { ...first, ...skipped }).map((s) => s.id)).toEqual(all.slice(3));
});
