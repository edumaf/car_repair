// Facts the car specialists (critics 126-135, 2026-12-24) found wrong, each checked with two sources (named in
// scripts/catalog/critics_2026_12.py): a belt on a chain engine, gearboxes a car never had, parts an electric car can't have.
import { MODELS } from '../data/knowledge';
import { entryKey, findModelsByName, modelByEntryKey, modelGroupsForMake, modelOfCar, problemsFor as problemsOf } from './matchModels';

const page = (id: string) => MODELS.find((m) => m.id === id)!;
const problemsFor = (id: string, engine: string, year: number | null = null) => {
  if (!page(id).engines.some((e) => e.id === engine)) throw new Error(`${id} has no engine ${engine}`);
  return problemsOf(page(id), engine, year).relevant;
};
const faults = (id: string, engine: string, year?: number) => problemsFor(id, engine, year).map((p) => p.id);
const enginesOf = (id: string, fault: string) => page(id).problems.find((p) => p.id === fault)?.engines;

describe('timing belt or chain', () => {
  it.each([
    ['audi_q7_4l_c', 'e1'],
    ['vw_golf_mk4', 'v6'],
    ['vw_golf_mk4', 'v5'],
    ['vw_transporter_t4_c', 'e2'],
    ['opel_astra_j', 'turbo14'],
    ['renault_laguna_3', 'dci20'],
  ])('%s %s has a chain: no "timing belt due"', (id, engine) => {
    expect(problemsFor(id, engine).filter((p) => /timing belt/i.test(p.title))).toEqual([]);
  });

  it.each([
    ['opel_astra_j', 'cdti20'],
    ['opel_corsa_d', 'cdti17'],
    ['opel_mokka_1', 'ecotec16'],
    ['opel_zafira_c', 'cdti20'],
    ['renault_clio_2', 'dci15'],
    ['renault_laguna_2', 'dci19'],
    ['ford_kuga_1', 'tdci'],
    ['ford_kuga_2', 'eb15'],
    ['ford_mondeo_5', 'tdci20'],
    ['peugeot_206', 'hdi16'],
    ['honda_accord_9', 'v6'],
  ])('%s %s has a belt, and the page says so', (id, engine) => {
    expect(faults(id, engine)).toContain('timing_belt_due');
  });

  it('says which one when an engine choice holds both', () => {
    const title = (id: string, engine: string) => problemsFor(id, engine).find((p) => p.id === 'timing_belt_some')?.title;
    expect(title('ford_mondeo_4', 'duratec')).toBe('Timing belt replacement due (only the 1.6; the 2.0 and 2.3 have a chain)');
    expect(title('opel_astra_h', 'twinport')).toBe('Timing belt replacement due (only the 1.6; the 1.4 has a chain)');
  });
});

describe('gearboxes', () => {
  it('no 2.0, 2.5 or V6 has the dry 7-speed DSG (250 Nm at most)', () => {
    const wrong = MODELS.flatMap((m) =>
      m.problems
        .filter((p) => p.id === 'dsg7_dq200')
        .flatMap((p) => m.engines.filter((e) => p.engines.includes('all') || p.engines.includes(e.id)))
        .filter((e) => /^(1\.6\/)?2\.0|^2\.5|V6/.test(e.name))
        .map((e) => `${m.id} ${e.name}`),
    );
    expect(wrong).toEqual([]);
  });

  it('a hybrid C-Max has no PowerShift; a diesel Juke, Qashqai or Civic no CVT; the Accord V6 neither', () => {
    expect(faults('ford_focus_3', 'cmax_hybrid')).not.toContain('powershift_dct');
    for (const [id, engine] of [
      ['nissan_juke_f15', 'dci15'],
      ['nissan_qashqai_j10', 'dci15'],
      ['nissan_xtrail_t31', 'dci20'],
      ['honda_civic_10', 'dtec'],
      ['honda_accord_9', 'v6'],
      ['toyota_rav4_xa40', 'us25'],
    ]) {
      expect(faults(id, engine)).not.toContain('cvt_judder');
    }
    expect(faults('honda_crv_4', 'k24', 2013)).not.toContain('cvt_judder');
    expect(faults('honda_crv_4', 'k24', 2016)).toContain('cvt_judder');
  });
});

describe('recalls and years', () => {
  it('the Golf 7 is not in the EA189 recall, and the V6 diesels are not either', () => {
    expect(enginesOf('vw_golf_mk7', 'ea189_recall')).toBeUndefined();
    expect(enginesOf('audi_a6_c7', 'ea189_recall')).toEqual(['tdi20']);
  });

  it('the Fusion recall is about a shift cable, for 2013-2016 cars, and there is no "rotary shifter" one', () => {
    expect(faults('ford_mondeo_5', 'gas25', 2014)).toContain('fusion_shifter');
    expect(faults('ford_mondeo_5', 'gas25', 2019)).not.toContain('fusion_shifter');
    expect(JSON.stringify(MODELS)).not.toMatch(/Rotary gear shifter/);
  });

  it('a US 128i of 2012 is the coupe, not the F20 hatchback that was never sold there', () => {
    expect(findModelsByName('BMW', '128i', 2012).map((m) => m.id)).toContain('bmw_1_e87');
  });

  it.each([
    ['bmw_3_f30', 'n57', 2014, 'bmw_egr_recall'],
    ['mb_c_w203', 'v6', 2006, 'm272_balance_shaft'],
    ['jeep_grand_cherokee_wk2', 'v6', 2014, 'wk2_shifter'],
    ['hyundai_tucson_tl', 'nu20', 2018, 'hk_abs_fire'],
    ['ford_f150_12', 'eb35', 2013, 'f150_downshift'],
    ['nissan_leaf', 'ev', 2020, 'leaf_quick_charge'],
  ])('%s %s %i shows %s', (id, engine, year, fault) => {
    expect(faults(id, engine, year)).toContain(fault);
  });
});

describe('two generations of one name on a page', () => {
  it('the one you pick is the one you get', () => {
    for (const make of ['Audi', 'BMW']) {
      const keys = modelGroupsForMake(make).flatMap((g) => g.entries.map(entryKey));
      expect(new Set(keys).size).toBe(keys.length);
    }
    const rs4 = modelGroupsForMake('Audi').find((g) => g.name === 'RS4')!.entries;
    for (const e of rs4) if (e.kind === 'page') expect(modelByEntryKey('Audi', entryKey(e))?.years).toEqual(e.model.years);
  });

  it('a saved car keeps its own one, by its year', () => {
    const rs4 = (year: number | null) => modelOfCar({ modelId: 'audi_rs4_b7_c', make: 'Audi', model: 'RS4', year })?.generation;
    expect([rs4(2007), rs4(2013), rs4(null)]).toEqual(['B7', 'B8', 'B7']);
    const bmw = (year: number) => modelOfCar({ modelId: 'bmw_1_e87', make: 'BMW', model: '1 Series', year })?.generation;
    expect([bmw(2006), bmw(2012)]).toEqual(['E81/E87', 'E82/E88 coupé, cabrio']);
  });
});

describe('parts and words', () => {
  it('no electric car has a clutch, spark plugs, a belt or oil', () => {
    const wrong = MODELS.flatMap((m) =>
      m.engines
        .filter((e) => e.fuel === 'ev')
        .flatMap((e) => problemsFor(m.id, e.id))
        .filter((p) =>
          ['clutch', 'spark_plugs_coils', 'timing_belt', 'timing_chain', 'oil_consumption_repair', 'egr_valve'].includes(
            p.repair_cost_id ?? '',
          ),
        )
        .map((p) => `${m.id} ${p.id}`),
    );
    expect(wrong).toEqual([]);
  });

  it('no diesel has ignition coils', () => {
    const wrong = MODELS.flatMap((m) =>
      m.engines
        .filter((e) => e.fuel === 'diesel')
        .flatMap((e) => problemsFor(m.id, e.id))
        .filter((p) => /ignition coil|spark plug/i.test(p.title))
        .map((p) => `${m.id} ${p.id}`),
    );
    expect(wrong).toEqual([]);
  });

  it('never calls a car safe, never promises, and asks nobody to provoke a steering shake at speed', () => {
    const texts = MODELS.flatMap((m) => [...m.strengths, ...m.buying_tips]);
    expect(texts.filter((t) => /\bvery safe|\bsafest|\bsafer\b|, safe\b|^safe\b|very reliable|excellent reliability/i.test(t))).toEqual([]);
    expect(JSON.stringify(MODELS)).not.toMatch(/test drive at 70/);
  });
});
