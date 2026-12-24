import type { CarModel } from '../data/knowledgeSchema';
import { CATALOG } from '../data/catalog';
import { getModel, keepYearsCurrent, LISTED_UNTIL, MODELS, rawKnowledge } from '../data/knowledge';
import { computeCheckDigit } from '../vin/vin';
import {
  modelPagesForMake,
  engineChangesProblems,
  engineFromDecode,
  enginesForPowertrain,
  findModelsByName,
  findModelsByVin,
  listMakes,
  modelComplaintGroups,
  modelsForMake,
  modelYearFromVin,
  problemsFor,
  listAllMakes,
  modelGroupsForMake,
  otherModelsForMake,
  carsOnPage,
  modelOfCar,
  modelOfUsCar,
  adviceFor,
} from './matchModels';
import { searchAllMakes, searchCars, searchGroups, searchHelp, searchMakes, shorten, typedCar } from './searchCars';

describe('modelYearFromVin', () => {
  it.each([
    ['WVWZZZ1KZAW123456', 2010],
    ['WVWZZZ1KZ8W123456', 2008],
    ['1HGCM82633A004352', 2003],
    ['5YJ3E1EA5KF900001', 2019],
    ['2HGFC2F78JH900001', 2018],
    ['WVWZZZ1KZ0W123456', null], // 0 is never a year code
  ])('%s → %s', (vin, year) => expect(modelYearFromVin(vin, 2026)).toBe(year));

  it('picks the latest cycle that is not in the future', () => {
    expect(modelYearFromVin('XXXXXXXXXAX', 2026)).toBe(2010);
    expect(modelYearFromVin('XXXXXXXXXYX', 2026)).toBe(2000);
    expect(modelYearFromVin('XXXXXXXXXTX', 2026)).toBe(2026);
  });
});

describe('findModelsByVin', () => {
  it.each([
    ['5YJ3E1EA5KF123456', ['tesla_model_3']],
    ['5YJSA1E26HF123456', ['tesla_model_s']],
    ['5YJXCBE24KF123456', ['tesla_model_x_2015_c']],
    ['LRWYGCEK5NC123456', ['tesla_model_y']],
    ['LRW3E7EK5RC123456', ['tesla_model3_highland']],
  ])('a Tesla’s 4th character tells the model: %s', (vin, ids) =>
    expect(findModelsByVin(vin, MODELS, 2026).candidates.map((m) => m.id)).toEqual(ids),
  );

  it('recognises a European VW Golf 6 from the model code and year', () => {
    const r = findModelsByVin('WVWZZZ1KZBW123456', MODELS, 2026);
    expect(r.make).toBe('Volkswagen');
    expect(r.year).toBe(2011);
    expect(r.candidates.map((m) => m.id)).toEqual(['vw_golf_mk6']);
  });

  it('a Golf 5 VIN (same "1K" code, 2005) gives the Mk5', () => {
    expect(findModelsByVin('WVWZZZ1KZ5W123456', MODELS, 2026).candidates.map((m) => m.id)).toEqual(['vw_golf_mk5']);
  });

  it('names only the make when the VIN says no more: a guess would bring another car’s problems', () => {
    // Every Dacia used to come out as "Logan 1st gen", a Kia as a Hyundai, a Focus of 2007 as "Mk4, probably 2025".
    for (const [vin, make] of [
      ['UU1HSDACN45123456', 'Dacia'],
      ['VF1JZ1GB642123456', 'Renault'],
      ['WF0SXXGCDS7A12345', 'Ford'],
      ['U5YHN516AAL123456', 'Kia'],
      ['WBAVC31000A123456', 'BMW'],
    ])
      expect(findModelsByVin(vin, MODELS, 2026)).toMatchObject({ make, year: null, candidates: [] });
  });

  // Built for Europe: the series in characters 4 to 6, and a 1 or 2 where others write the year ("2001").
  it.each([
    ['WDD2040021A123456', 'C-Class', 'W204'],
    ['WDD2049022F123456', 'GLK', 'X204'],
    ['WDD2050041R123456', 'C-Class', 'W205'],
    ['WDB2110061A123456', 'E-Class', 'W211'],
    ['WDB1240221B123456', 'E-Class', 'W124'],
    ['WDD2452081J123456', 'B-Class', 'W245'],
    ['WDC1641221A123456', 'M-Class', 'W164'],
    ['WDD2210221A123456', 'S-Class', 'W221'],
  ])('a European Mercedes: %s is a %s %s', (vin, model, generation) => {
    const r = findModelsByVin(vin, MODELS, 2026);
    expect(r.year).toBeNull();
    expect(r.candidates.map((m) => [m.model, m.generation])).toEqual([[model, generation]]);
  });

  it('returns nothing for an unknown manufacturer', () => {
    expect(findModelsByVin('ZZZ00000000000000', MODELS, 2026)).toMatchObject({ make: null, candidates: [] });
  });

  it('works with the real check digit layout (US VINs)', () => {
    const draft = '5YJ3E1EA0KF900001';
    const vin = draft.slice(0, 8) + computeCheckDigit(draft) + draft.slice(9);
    expect(findModelsByVin(vin, MODELS, 2026).candidates.map((m) => m.id)).toContain('tesla_model_3');
  });
});

describe('findModelsByName', () => {
  it.each([
    ['HONDA', 'CR-V', 2015, 'honda_crv_4'],
    ['Honda', 'Civic', 2018, 'honda_civic_10'],
    ['TOYOTA', 'Prius', 2017, 'toyota_prius_xw50'],
    ['Vauxhall', 'Astra', 2012, 'opel_astra_j'],
    ['KIA', 'Sportage', 2017, 'hyundai_tucson_tl'],
    ['FORD', 'F-150', 2015, 'ford_f150_13'],
    ['Ford', 'Fusion', 2016, 'ford_mondeo_5'],
  ])('%s %s %s → %s', (make, model, year, id) => {
    expect(findModelsByName(make, model, year).map((m) => m.id)).toContain(id);
  });

  it('returns nothing without a make or model', () => {
    expect(findModelsByName(null, 'Golf', 2010)).toEqual([]);
  });
});

describe('problems and engines', () => {
  const golf6 = getModel('vw_golf_mk6')!;

  it('splits problems by engine', () => {
    const tsi = problemsFor(golf6, 'tsi14', 2010);
    expect(tsi.relevant.map((p) => p.id)).toContain('timing_chain_tsi');
    expect(tsi.relevant.map((p) => p.id)).not.toContain('egr_dpf');
    expect(tsi.other.map((p) => p.id)).toContain('egr_dpf');
    const all = problemsFor(golf6, null, null);
    expect(all.other).toEqual([]);
  });

  it('leaves out the other fuel’s problems when only the fuel is known', () => {
    const diesel = problemsFor(golf6, null, 2010, 'diesel');
    expect(diesel.relevant.map((p) => p.id)).toContain('egr_dpf');
    expect(diesel.relevant.map((p) => p.id)).not.toContain('timing_chain_tsi');
    expect(diesel.other.map((p) => p.id)).toContain('timing_chain_tsi');
  });

  it('puts serious problems first, then common before occasional', () => {
    const all = problemsFor(golf6, null, null).relevant;
    const serious = all.map((p) => p.severity === 'critical');
    expect(serious).toEqual([...serious].sort((a, b) => Number(b) - Number(a)));
    const relevant = all.filter((p) => p.severity !== 'critical');
    const freqs = relevant.map((p) => p.frequency);
    expect(freqs.indexOf('occasional') === -1 || freqs.lastIndexOf('common') < freqs.indexOf('occasional')).toBe(true);
  });

  it('gives the complaint groups to prioritise in the inspection', () => {
    expect(modelComplaintGroups(golf6, 'tsi14', 2010)).toEqual(expect.arrayContaining(['engine', 'transmission']));
    expect(modelComplaintGroups(null, null, null)).toEqual([]);
  });

  it('filters engines by powertrain and lists makes/models', () => {
    expect(enginesForPowertrain(golf6, 'diesel').map((e) => e.id)).toEqual(['tdi16', 'tdi20']);
    expect(listMakes()).toEqual(expect.arrayContaining(['Dacia', 'Volkswagen', 'Toyota', 'Tesla']));
    expect(modelsForMake('Dacia').length).toBeGreaterThanOrEqual(5);
  });
});

describe('engineFromDecode', () => {
  const altima = getModel('nissan_altima_l33')!;
  it('picks the engine whose size matches the VIN decode', () => {
    expect(engineFromDecode(altima, 'gas', '2.5L 4-cyl')?.id).toBe('qr25');
    expect(engineFromDecode(altima, 'gas', '3.5L 6-cyl')?.id).toBe('v6');
  });
  it('returns null when the size is unknown or fits nothing', () => {
    expect(engineFromDecode(altima, 'gas', null)).toBeNull();
    expect(engineFromDecode(altima, 'gas', '1.8L 4-cyl')).toBeNull();
  });
  it('picks the only engine for the fuel without needing a size', () => {
    const withEv = MODELS.find((m) => m.engines.filter((e) => e.fuel === 'ev').length === 1)!;
    expect(engineFromDecode(withEv, 'ev', 'Electric motor')?.fuel).toBe('ev');
  });
  it('matches any size listed in a shared engine name ("1.4/1.6 …")', () => {
    const shared = MODELS.find((m) => m.engines.some((e) => /^1\.4\/1\.6/.test(e.name)))!;
    const engine = shared.engines.find((e) => /^1\.4\/1\.6/.test(e.name))!;
    const sameFuelSameSize = shared.engines.filter(
      (e) => e.fuel === engine.fuel && (e.name.match(/\d\.\d+/g) ?? []).some((x) => Math.abs(Number(x) - 1.6) < 0.06),
    );
    const picked = engineFromDecode(shared, engine.fuel, '1.6L 4-cyl');
    expect(picked?.id ?? null).toBe(sameFuelSameSize.length === 1 ? engine.id : null);
  });
});

describe('engineChangesProblems', () => {
  it('is false when every problem applies to all engines (2013 Altima)', () => {
    expect(engineChangesProblems(getModel('nissan_altima_l33')!)).toBe(false);
  });
  it('is true for the Golf Mk6 (TSI chain, DSG, diesel problems differ)', () => {
    expect(engineChangesProblems(getModel('vw_golf_mk6')!)).toBe(true);
  });
});

describe('findModelsByName with short model names (Mercedes GL vs GLE/GLC/GLK)', () => {
  it('does not take a GLE, GLC or GLK for the GL / GLS page', () => {
    for (const model of ['GLE-Class', 'GLC-Class', 'GLK-Class'])
      expect(findModelsByName('Mercedes-Benz', model, 2017).map((m) => m.id)).not.toContain('mb_gl_x166');
  });
  it('still finds the GL, the CLA and a Silverado 1500', () => {
    expect(findModelsByName('Mercedes-Benz', 'GL-Class', 2014).map((m) => m.id)).toEqual(['mb_gl_x166']);
    expect(findModelsByName('Mercedes-Benz', 'CLA-Class', 2016).map((m) => m.id)).toEqual(['mb_a_w176']);
    expect(findModelsByName('Chevrolet', 'Silverado 1500', 2017).length).toBeGreaterThan(0);
  });
});

describe('findModelsByName: models of their own are not the shorter-named car', () => {
  it.each([
    ['TOYOTA', 'Corolla Cross', 2023, 'toyota_corolla_e210'],
    ['CHEVROLET', 'Equinox EV', 2025, 'chevrolet_equinox_4'],
    ['NISSAN', 'Rogue Sport', 2019, 'nissan_rogue_t32'],
    ['MITSUBISHI', 'Outlander Sport', 2018, 'mitsubishi_outlander_3'],
  ])('%s %s %i is not %s', (make, model, year, id) => expect(findModelsByName(make, model, year).map((m) => m.id)).not.toContain(id));

  it.each([
    ['NISSAN', 'Rogue Sport', 2019, 'nissan_qashqai_j11'],
    ['SUBARU', 'Crosstrek', 2020, 'subaru_impreza_gt'],
    ['GMC', 'Sierra 1500', 2022, 'chevrolet_silverado_t1'],
    ['BUICK', 'Encore', 2016, 'opel_mokka_1'],
    ['TOYOTA', 'Corolla', 2022, 'toyota_corolla_e210'],
  ])('%s %s %i finds %s', (make, model, year, id) => expect(findModelsByName(make, model, year).map((m) => m.id)).toContain(id));
});

describe('the model picker: every model once, then its generations', () => {
  const bmw = modelGroupsForMake('BMW');
  const codes = (make: string, q: string) =>
    searchGroups(modelGroupsForMake(make), q).map((e) => (e.kind === 'page' ? `${e.model.model} ${e.model.generation}` : e.name.name));

  it('lists the 3 Series once, newest generation first, back to the E36', () => {
    expect(bmw.filter((g) => g.name === '3 Series')).toHaveLength(1);
    const g = bmw.find((x) => x.name === '3 Series')!;
    expect(g.years).toEqual([1990, null]);
    expect(g.entries[g.entries.length - 1]).toMatchObject({ kind: 'page', model: { generation: 'E36' } });
  });

  it('never shows a model name twice, for any make', () => {
    for (const make of listAllMakes()) {
      const names = modelGroupsForMake(make).map((g) => g.name.toLowerCase());
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('never lists the same car of the same years twice', () => {
    const twice = listAllMakes().flatMap((make) =>
      modelGroupsForMake(make).flatMap((g) =>
        g.entries.flatMap((a, i) =>
          g.entries.slice(i + 1).flatMap((b) => {
            if (a.kind !== 'page' || b.kind !== 'page' || a.model.generation !== b.model.generation) return [];
            const shared = Math.min(a.model.years[1], b.model.years[1]) - Math.max(a.model.years[0], b.model.years[0]);
            return shared >= 2 ? [`${make} ${g.name}: ${a.model.id}, ${b.model.id}`] : [];
          }),
        ),
      ),
    );
    expect(twice).toEqual([]);
  });

  it('finds cars the way people type them', () => {
    expect(codes('BMW', 'e36')).toContain('3 Series E36');
    expect(codes('Volkswagen', 'golf 6')).toEqual(['Golf Mk6', 'Golf Variant Mk6']);
    expect(codes('Mercedes-Benz', 'w124')).toEqual(['E-Class W124']);
    expect(codes('Mercedes-Benz', 'cclass')).toEqual(expect.arrayContaining(['C-Class W202', 'C-Class W203']));
    expect(codes('Skoda', 'octavia 2001')).toEqual(['Octavia 1st gen (1U)']);
    expect(codes('Dacia', '1310')).toHaveLength(1);
    expect(codes('BMW', 'xyz')).toEqual([]);
  });

  it('finds a car before the make is picked', () => {
    const find = (q: string) =>
      searchAllMakes(q).map(
        (x) => `${x.make} ${x.entry.kind === 'page' ? `${x.entry.model.model} ${x.entry.model.generation}` : x.entry.name.name}`,
      );
    expect(find('golf 6')[0]).toBe('Volkswagen Golf Mk6');
    expect(find('bmw e36')).toContain('BMW 3 Series E36');
    expect(find('e36')).toContain('BMW 3 Series E36');
    expect(find('vw polo').every((x) => x.startsWith('Volkswagen Polo'))).toBe(true);
    expect(find('duster')[0]).toMatch(/^Dacia Duster/);
    expect(find('merc w124')).toEqual(['Mercedes-Benz E-Class W124']);
    expect(find('ferrari f430')).toEqual(['Ferrari F430']);
    expect(find('seria 3 e46')[0]).toBe('BMW 3 Series E46');
    expect(find('mercedes clasa c w203')).toEqual(['Mercedes-Benz C-Class W203']);
    expect(find('bmw')).toEqual([]); // the make's own row is enough
    expect(find('zzzz')).toEqual([]);
    expect(searchAllMakes('a4').length).toBeLessThanOrEqual(30);
  });

  it('finds makes the way people type them', () => {
    expect(searchMakes('vw')).toEqual(['Volkswagen']);
    expect(searchMakes('mercedes benz')).toEqual(['Mercedes-Benz']);
    expect(searchMakes('mer')).toEqual(['Mercedes-Benz', 'Mercury']);
    expect(searchMakes('rover')).toEqual(['Rover', 'Land Rover']);
    expect(searchMakes('citroen')).toEqual(['Citroën']);
    expect(searchMakes('chevy', ['ACURA', 'CHEVROLET'])).toEqual(['CHEVROLET']); // the US list, from NHTSA
    expect(searchMakes('golf')).toEqual([]);
    expect(searchMakes(' ')).toEqual(listAllMakes());
  });

  describe('understands how people write a car', () => {
    const names = (q: string, uk = false) =>
      searchAllMakes(q, 30, uk, 2026).map(
        (x) => `${x.make} ${x.entry.kind === 'page' ? `${x.entry.model.model} ${x.entry.model.generation}` : x.entry.name.name}`,
      );
    // Typed → the car that must come first.
    it.each([
      ['golf 5 gti', 'Volkswagen Golf Mk5'],
      ['golf 5 1.9 tdi', 'Volkswagen Golf Mk5'],
      ['golf 5 1,9tdi', 'Volkswagen Golf Mk5'],
      ['golf4', 'Volkswagen Golf Mk4'],
      ['golf iv', 'Volkswagen Golf Mk4'],
      ['Vând VW Golf 6 1.6 TDI 2011 euro 5', 'Volkswagen Golf Mk6'],
      ['c220 cdi 2010', 'Mercedes-Benz C-Class W204'],
      ['mercedes clasa c 2012', 'Mercedes-Benz C-Class W204'],
      ['mercedes clasa e w211', 'Mercedes-Benz E-Class W211'],
      ['320d 2008', 'BMW 3 Series E90/E91/E92/E93'],
      ['bmw 520d 2012', 'BMW 5 Series F10/F11'],
      ['audi a4 b7 avant', 'Audi A4 B7'],
      ['skoda fabia 2 1.2', 'Skoda Fabia 2nd gen (5J)'],
      ['ford focus 2 1.6 tdci', 'Ford Focus Mk2'],
      ['opel corsa d 1.3 cdti', 'Opel Corsa D'],
      ['vw passat b6 2.0 tdi 2007', 'Volkswagen Passat B6'],
      ['ford f-150 2015', 'Ford F-150 13th gen'],
      ['corola 2010', 'Toyota Corolla E150'],
      ['wolkswagen pasat b6', 'Volkswagen Passat B6'],
      ['scoda octavia 2', 'Skoda Octavia 2nd gen (1Z)'],
      ['mini cooper s r56', 'Mini Cooper (Hatch) R56'],
      ['trabant 601', 'Trabant 601'],
    ])('"%s" → %s', (q, first) => expect(names(q)[0]).toBe(first));

    it('puts the generations with the typed engine first, and only shows what was asked', () => {
      expect(names('bmw 320d').every((x) => x.startsWith('BMW 3 Series'))).toBe(true);
      expect(names('octavia rs combi').every((x) => x.startsWith('Skoda Octavia'))).toBe(true);
      expect(names('mercedes e class').every((x) => /E-Class/.test(x))).toBe(true);
      expect(names('toyota corolla hybrid')[0]).toBe('Toyota Corolla E210');
      expect(names('golf 6')).toEqual(['Volkswagen Golf Mk6', 'Volkswagen Golf Variant Mk6']);
    });

    it('shows a car sold under two makes once, with the make of the country', () => {
      expect(names('astra j')).toEqual(['Opel Astra J']);
      expect(names('astra j', true)).toEqual(['Vauxhall Astra J']);
      expect(names('vauxhall astra j')).toEqual(['Vauxhall Astra J']);
    });

    it('forgives a slip in the make', () => {
      expect(searchMakes('wolkswagen')).toEqual(['Volkswagen']);
      expect(searchMakes('mercedez')).toEqual(['Mercedes-Benz']);
      expect(searchMakes('hiundai')).toEqual(['Hyundai']);
      expect(searchMakes('zzzzz')).toEqual([]);
    });

    // The 60 critics (2026-12-22): what else people type into this box.
    const first = (q: string) => {
      const r = searchCars(q, 30, false, 2026);
      const x = r.cars[0];
      return x ? `${x.make} ${x.entry.kind === 'page' ? x.entry.model.model : x.entry.name.name}` : (r.makes[0] ?? r.help);
    };
    it.each([
      ['yamaha', 'other_vehicle'],
      ['cbr 600', 'other_vehicle'],
      ['r1200gs', 'other_vehicle'],
      ['tractor', 'other_vehicle'],
      ['scooter', 'other_vehicle'],
      ['camion', 'other_vehicle'],
      ['AB12 CDE', 'plate'],
      ['B 123 ABC', 'plate'],
      ['cj-12-abc', 'plate'],
      ['suv', 'words'],
      ['mașină de familie', 'words'],
      ['7 locuri', 'words'],
      ['diesel automat', 'words'],
      ['🚗', 'words'],
      ['4x4', 'Lada 4x4'],
      ['supra', 'Toyota Supra'],
      ['cupra', 'Cupra'],
      ['beetle', 'Volkswagen Beetle'],
      ['broscuta', 'Volkswagen Beetle'],
      ['miata', 'Mazda MX-5'],
      ['evo 8', 'Mitsubishi Lancer Evolution'],
      ['golf!!!', 'Volkswagen Golf'],
      ['up!', 'Volkswagen up!'],
      ['cr v', 'Honda CR-V'],
      ['landrover discovery', 'Land Rover Discovery'],
      ['лада', 'Lada'],
      ['бмв 320', 'BMW 3 Series'],
      ['golf 1', 'Volkswagen Golf Mk1'],
      ['w123', 'Mercedes-Benz W123 (200-300)'],
      ['holden commodore', 'Holden Commodore'],
      ['tata nexon', 'Tata Nexon'],
      ['tank 300', 'Great Wall Tank 300'],
      ['swift', 'Suzuki Swift'],
      ['duster 7 locuri', 'Dacia Duster'],
      ['kia ev 6', 'Kia EV6'],
    ])('"%s" → %s', (q, answer) => expect(first(q)).toBe(answer));

    // The 100 critics (2026-12-23): other names, spaces in codes, versions, and words around the car.
    const found = (q: string) => {
      const x = searchCars(q, 30, false, 2026).cars[0];
      return x
        ? `${x.make} ${x.entry.kind === 'page' ? `${x.entry.model.model} ${x.entry.model.generation}` : x.entry.name.name}`.trim()
        : null;
    };
    it.each([
      ['fiat egea', 'Fiat Tipo'],
      ['toyota aristo', 'Lexus GS'],
      ['mitsubishi rvr', 'Mitsubishi ASX'],
      ['ae86', 'Toyota Corolla'],
      ['911 carrera 4s', 'Porsche 911 992'],
      ['bmw e 90', 'BMW 3 Series E90/E91/E92/E93'],
      ['mercedes 204', 'Mercedes-Benz C-Class W204'],
      ['e 220 d w213', 'Mercedes-Benz E-Class W213'],
      ['e 220 d', 'Mercedes-Benz E-Class W214'],
      ['c220 s204', 'Mercedes-Benz C-Class W204'],
      ['clk 200 w209', 'Mercedes-Benz CLK C209'],
      ['ml w164', 'Mercedes-Benz M-Class W164'],
      ['e 63 amg w211', 'Mercedes-Benz E-Class W211'],
      ['x5 e70 30d', 'BMW X5 E70'],
      ['x3 f25 20d', 'BMW X3 F25'],
      ['x1 e84 18d', 'BMW X1 E84'],
      ['smart 451', 'Smart Fortwo C451'],
      ['mazda 6 gh', 'Mazda Mazda6 GH'],
      ['hellcat', 'Dodge Challenger'],
      ['raptor', 'Ford F-150'],
      ['sti', 'Subaru'],
      ['corsa opc', 'Opel Corsa'],
      ['golf 5 euro 4', 'Volkswagen Golf Mk5'],
      ['golf 7 ulez compliant', 'Volkswagen Golf Mk7'],
    ])('"%s" finds %s', (q, answer) => expect(found(q)?.startsWith(answer) ? answer : found(q)).toBe(answer));

    it('shows only what was typed exactly when something is', () => {
      expect(searchCars('supra').makes).toEqual([]);
      expect(searchCars('cupra').cars).toEqual([]);
      expect(searchCars('').makes).toEqual(listAllMakes());
    });

    it('never takes a car on the list for a plate, a motorbike or a wish', () => {
      const wrong = listAllMakes().flatMap((make) =>
        modelGroupsForMake(make)
          .map((g) => `${make} ${g.name}`)
          .filter((name) => searchCars(name, 1).help !== null),
      );
      expect(wrong).toEqual([]);
      expect(searchHelp('')).toBeNull();
      expect(searchHelp('golf 5')).toBeNull();
    });

    it('fills in “my car isn’t listed” from what was typed', () => {
      expect(typedCar('vw brasilia 1975')).toEqual({ make: 'Volkswagen', model: 'Brasilia', year: '1975' });
      expect(typedCar('land rover x 2020')).toEqual({ make: 'Land Rover', model: 'X', year: '2020' });
      expect(typedCar('bristol fighter')).toEqual({ make: 'Bristol', model: 'Fighter', year: '' });
      expect(typedCar('AB12 CDE')).toEqual({ make: '', model: '', year: '' });
    });

    it('cuts a pasted text before repeating it', () => {
      expect(shorten('  golf   6 ')).toBe('golf 6');
      expect(shorten('x'.repeat(200))).toHaveLength(41);
    });

    it('finds every car on the list by its own name', () => {
      const lost: string[] = [];
      for (const make of listAllMakes())
        for (const g of modelGroupsForMake(make))
          if (!searchGroups(modelGroupsForMake(make), g.name).length) lost.push(`${make} ${g.name}`);
      expect(lost).toEqual([]);
    });
  });

  it('only offers model pages when linking a saved car', () => {
    expect(modelGroupsForMake('BMW', true).every((g) => g.entries.every((e) => e.kind === 'page'))).toBe(true);
  });
});

describe('cars that share a page keep their own engines and faults', () => {
  const pick = (modelId: string, make: string, model: string) => modelOfCar({ modelId, make, model })!;
  const ids = (m: CarModel) => m.engines.map((e) => e.id);
  const faults = (m: CarModel) => m.problems.map((p) => p.id);

  it('never offers a Citigo the e-up! or an engine from after it ended', () => {
    const citigo = pick('vw_up', 'Skoda', 'Citigo');
    expect(ids(citigo)).toEqual(['mpi10', 'citigo_ev']);
    expect(citigo.engines[1].years).toEqual([2019, 2020]);
    expect(ids(pick('vw_up', 'Volkswagen', 'e-up!'))).toEqual(['eup']);
  });

  it('keeps the Tacoma recall off the Hilux, and diesels off the Tacoma', () => {
    const [hilux, tacoma] = [pick('toyota_hilux_7', 'Toyota', 'Hilux'), pick('toyota_hilux_7', 'Toyota', 'Tacoma')];
    expect(faults(hilux)).not.toContain('frame_rust_tacoma');
    expect(faults(tacoma)).toEqual(['frame_rust_tacoma']);
    expect(tacoma.engines.every((e) => e.fuel === 'gas')).toBe(true);
  });

  it('gives every car on every page at least one engine, and problems only for engines it has', () => {
    const emptyCars: string[] = [];
    for (const car of MODELS.flatMap(carsOnPage)) {
      expect([car.make, car.model, car.engines.length > 0]).toEqual([car.make, car.model, true]);
      if (!car.too_new && !car.not_listed && !car.problems.length) emptyCars.push(`${car.make} ${car.model} ${car.generation}`);
    }
    expect(emptyCars).toEqual([]);
  });

  it('shows no gearbox or engine faults of the petrol car on an electric one', () => {
    for (const car of MODELS.flatMap(carsOnPage)) {
      if (!car.engines.some((e) => e.fuel !== 'ev')) continue;
      for (const e of car.engines.filter((x) => x.fuel === 'ev')) {
        const wrong = problemsFor(car, e.id, null).relevant.filter((p) => ['engine', 'transmission'].includes(p.complaint_group ?? ''));
        expect([car.model, e.id, wrong.map((p) => p.id)]).toEqual([car.model, e.id, []]);
      }
    }
  });

  it('shows no fault from years this car was not sold (the 2006-2011 Ducato gearbox judder on a 2021 Movano)', () => {
    const movano = MODELS.flatMap(carsOnPage).find((c) => c.make === 'Opel' && c.model === 'Movano' && c.years[0] === 2021);
    expect(movano?.problems.map((p) => p.id)).not.toContain('ducato_reverse');
    for (const c of MODELS.flatMap(carsOnPage))
      for (const p of c.problems) if (p.years) expect(p.years[0] <= c.years[1] && p.years[1] >= c.years[0]).toBe(true);
  });
});

describe('every generation since 1992 (owner, 2026-12-21)', () => {
  const generations = (make: string, model: string) =>
    modelGroupsForMake(make, false, 2026)
      .find((g) => g.name === model)
      ?.entries.map((e) => (e.kind === 'page' ? e.model.years[0] : 'no page'));

  it.each([
    ['BMW', '7 Series', [2022, 2015, 2008, 2001, 1994, 1986]],
    ['BMW', '3 Series', [2019, 2011, 2005, 1998, 1990]],
    ['Mercedes-Benz', 'S-Class', [2020, 2013, 2005, 1998, 1991]],
    ['Land Rover', 'Range Rover', [2021, 2012, 2002, 1994, 1970]],
    ['Ford', 'Mustang', [2023, 2015, 2004, 1993, 1978]],
    ['Mini', 'Countryman', [2023, 2017, 2010]],
  ])('%s %s', (make, model, years) => expect(generations(make, model)).toEqual(years));

  it('keeps the two Ford Fusions apart, and gives badge twins only their own engines', () => {
    expect(generations('Ford', 'Fusion')).toEqual([2013, 2005, 2002]);
    const across = MODELS.flatMap(carsOnPage).find((c) => c.model === 'Across');
    expect(across?.engines.map((e) => e.fuel)).toEqual(['hybrid']);
    expect(across?.problems.map((p) => p.id)).not.toContain('rav4_fuel_tank'); // US cars only
  });

  it('leaves no year since 1992 without a page on a model that has one', () => {
    const gaps = listAllMakes().flatMap((make) =>
      modelGroupsForMake(make, false, 2026)
        .filter((g) => g.entries.some((e) => e.kind === 'page') && g.entries.some((e) => e.kind === 'name'))
        .map((g) => `${make} ${g.name}`),
    );
    expect(gaps).toEqual([]);
  });

  // The 100 critics (2026-12-23): on January 1 every "2020-now" would have ended at 2026, with 558 empty "2027" rows.
  it.each([2026, 2027, 2028])('cars still on sale stay up to date in %s', (year) => {
    const models = keepYearsCurrent((rawKnowledge.models as { models: CarModel[] }).models, year);
    const golf8 = models.find((m) => m.id === 'vw_golf_mk8')!;
    expect(golf8.years[1]).toBeGreaterThanOrEqual(year);
    const thisYearOnly = CATALOG.flatMap((c) =>
      otherModelsForMake(c.make, CATALOG, models, year).filter((m) => m.partial && m.years[0] > LISTED_UNTIL),
    );
    expect(thisYearOnly.map((m) => m.name)).toEqual([]);
    // Replaced generations stay ended.
    expect(models.find((m) => m.id === 'renault_clio_5')!.years[1]).toBe(2026);
  });
});

it('finds a car by a generation number we don’t use, and by its later name', () => {
  const names = (q: string) =>
    searchCars(q, 30, false, 2026).cars.map(({ entry }) => (entry.kind === 'page' ? entry.model.model : entry.name.name));
  expect(names('yaris 2')[0]).toBe('Yaris');
  expect(names('yaris 2')).not.toContain('Carisma');
  expect(names('demio 2012')).toEqual(['Mazda2']);
  expect(names('demio')).toEqual(['Demio']);
});

// The specialists (2026-12-24): common engines that couldn't be picked, only "Not sure".
it.each([
  ['golf 4 1.4', 'Golf Mk4'],
  ['golf 5 1.4 tsi 2008', 'Golf Mk5'],
  ['passat b5 1.6', 'Passat B5/B5.5'],
  ['polo 6r 1.4', 'Polo 6R/6C'],
  ['octavia 1 1.4', 'Octavia 1st gen (1U)'],
  ['fabia 2 1.6', 'Fabia 2nd gen (5J)'],
  ['a4 b6 1.6', 'A4 B6'],
  ['a4 b7 1.8t', 'A4 B7'],
  ['astra h 1.3 cdti', 'Astra H'],
  ['insignia a 1.6 cdti', 'Insignia A'],
  ['megane 2 2.0 dci', 'Megane 2nd gen'],
  ['peugeot 206 1.6 hdi', '206 206 / 206+'],
  ['peugeot 307 2.0 benzina', '307 307'],
  ['focus 3 2.3', 'Focus Mk3'],
  ['mondeo mk4 1.6 tdci', 'Mondeo Mk4'],
  ['touran 1.6 mpi', 'Touran 1T'],
])('"%s" is a car with that engine', (q, car) => {
  const { entry } = searchCars(q, 30, false, 2026).cars[0];
  expect(entry.kind === 'page' ? `${entry.model.model} ${entry.model.generation}`.trim() : entry.name.name).toBe(car);
});

describe('adviceFor (strengths and tips for this engine only)', () => {
  const gas = { id: 'a', name: '1.2-1.4 TSI (85-140 hp)', fuel: 'gas' } as const;
  const diesel = { id: 'b', name: '1.6 TDI (90-105 hp)', fuel: 'diesel' } as const;
  const texts = [
    'Comfortable',
    '1.9 TDI is famously durable',
    '2.5 (US) is simple and durable',
    'Durable diesels',
    'Avoid the 1.3 TSI',
    'Reliable petrol',
  ];

  it('keeps what is about this engine or the whole car', () => {
    expect(adviceFor(texts, gas, null)).toEqual(['Comfortable', 'Avoid the 1.3 TSI', 'Reliable petrol']);
    expect(adviceFor(texts, diesel, null)).toEqual(['Comfortable', 'Durable diesels']);
  });
  it('uses the fuel when the engine is not known, and keeps everything when neither is', () => {
    expect(adviceFor(texts, null, 'diesel')).toEqual([
      'Comfortable',
      '1.9 TDI is famously durable',
      '2.5 (US) is simple and durable',
      'Durable diesels',
    ]);
    expect(adviceFor(texts, null, 'diesel', [gas, diesel])).not.toContain('2.5 (US) is simple and durable');
    expect(adviceFor(texts, null, null)).toEqual(texts);
    expect(adviceFor(texts, null, 'hybrid')).toContain('Reliable petrol');
  });
});

describe('findModelsByName: NHTSA’s own names find our page (a scanned US BMW found none)', () => {
  it.each([
    ['BMW', '328i', 2012, 'bmw_3_e90'],
    ['BMW', 'M340i', 2016, 'bmw_3_f30'],
    ['BMW', 'M3', 2016, 'bmw_m3_f80_c'],
    ['BMW', '750i, B7', 2018, 'bmw_7_series_g11_g12_c'],
    ['MINI', 'Cooper', 2010, 'mini_cooper_hatch_r56_c'],
    ['MINI', 'Cooper Countryman', 2014, 'mini_cooper_hatch_r56_c'],
    ['Ford', 'F-250', 2005, 'ford_f_250_super_duty_1st_2nd_gen_c'],
    ['Chrysler', 'Town and Country', 2010, 'chrysler_town_country_5th_gen_c'],
    ['Dodge', 'Ram', 2005, 'dodge_ram_1500_2nd_3rd_gen_c'],
    ['Toyota', 'Scion tC', 2009, 'scion_tc_1st_gen_c'],
    ['Volvo', 'V60CC', 2017, 'volvo_xc60_1'],
    ['Infiniti', 'M35', 2008, 'infiniti_m_y50_c'],
    ['Jaguar', 'XK', 2015, 'jaguar_xk_x150_c'], // the last US model year, built in 2014
  ] as const)('%s %s %i', (make, model, year, id) => {
    expect(findModelsByName(make, model, year).map((m) => m.id)).toContain(id);
  });

  it('never takes one car for another with a shorter name', () => {
    expect(findModelsByName('BMW', 'M340i', 2021).map((m) => m.model)).not.toContain('M3');
    expect(findModelsByName('BMW', 'M550i', 2019).map((m) => m.model)).not.toContain('M5');
    expect(findModelsByName('BMW', 'X9', 2020)).toEqual([]);
  });
});

it('a car whose name says its body has only that one', () => {
  const variants = modelPagesForMake('Volkswagen').filter((m) => m.model === 'Golf Variant');
  expect(variants.length).toBeGreaterThan(3);
  for (const m of variants) expect(m.body).toEqual(['estate']);
  const one = (make: string, model: string) => modelPagesForMake(make).find((m) => m.model === model)!.body;
  expect(one('BMW', '2 Series Gran Coupe')).toEqual(['sedan']);
  expect(one('Mini', 'Cooper Convertible')).toEqual(['convertible']);
  expect(one('Volkswagen', 'Golf').length).toBeGreaterThan(0);
});

describe('critics 1-25: cars that were not found, or found as another one', () => {
  const first = (q: string) => {
    const { entry, make } = searchCars(q, 30, false, 2026).cars[0] ?? {};
    return entry ? `${make} ${entry.kind === 'page' ? `${entry.model.model} ${entry.model.generation}` : entry.name.name}` : null;
  };
  it.each([
    ['f150 xlt', /^Ford F-150/], // was "a license plate"
    ['zoe r110', /^Renault Zoe/],
    ['odyssey ex-l', /^Honda Odyssey/],
    ['cr-v ex-l 2015', /^Honda CR-V 4th gen/],
    ['bmw e30', /^BMW 3 Series E30/],
    ['bmw 3 series 1988', /^BMW 3 Series E30/],
    ['w124 300e', /^Mercedes-Benz E-Class W124/],
    ['mercedes 300 e 1989', /^Mercedes-Benz E-Class W124/],
    ['mercedes c300e 2020', /^Mercedes-Benz C-Class W205/],
    ['lc200', /^Toyota Land Cruiser J200/],
    ['land cruiser 150', /^Toyota Land Cruiser J150/],
    ['bmw320d', /^BMW 3 Series/],
    ['passatb6', /^Volkswagen Passat B6/],
    ['ls 460', /^Lexus LS/],
  ])('%s', (q, car) => expect(first(q)).toMatch(car));

  it.each(['ab12 cde', 'cj 12 abc', 'b 123 abc', 'M-AB 1234'])('%s is still a number plate', (q) =>
    expect(searchCars(q, 30, false, 2026).help).toBe('plate'),
  );

  it('a pasted ad is searched by its first words, and never fills in "My car isn’t listed"', () => {
    const ad = `Volkswagen Golf 7 ${'very good car, bring your own mechanic, serious buyers only please. '.repeat(60)}`;
    expect(first(ad)).toMatch(/^Volkswagen Golf/);
    expect(typedCar(ad)).toEqual({ make: '', model: '', year: '' });
  });

  const us = (make: string, model: string, year: number, engineDesc: string, powertrain: 'gas' | 'hybrid' = 'gas') => {
    const m = modelOfUsCar({ make, model, year, engineDesc, powertrain });
    return m && `${m.model} ${m.generation}`;
  };
  it('a US car that fits two pages: by name, by market, by engine, or not at all', () => {
    expect(us('TOYOTA', 'Prius', 2013, '1.8L', 'hybrid')).toMatch(/^Prius .*30/); // not the Prius v
    expect(us('TOYOTA', 'Prius v', 2015, '1.8L', 'hybrid')).toMatch(/Prius v/);
    expect(us('FORD', 'Fusion', 2008, '2.3L')).toBe('Fusion 1st gen (US)'); // Europe had another car of that name
    expect(us('HONDA', 'CR-V', 2017, '1.5L')).toBe('CR-V 5th gen');
    // Both generations had this engine that year: better ask than guess.
    expect(us('HONDA', 'CR-V', 2017, '2.4L')).toBeNull();
  });
});
