import { MODELS } from '../data/knowledge';
import { carsOnPageById, findModelsByName } from '../models/matchModels';
import { getRegion, setRegion } from '../region';
import type { Car } from '../types';
import type { VehicleReport } from '../vehicle/types';
import { crashFile, europeOfCar, inspectionLooksWorse, inspectionsFile, recallCountOf, recallsFile, usStars, type UsStars } from './europe';
import { INSPECTION_PART_LABEL, RECALL_PART_LABEL, RECALL_RISK_LABEL } from './labels';

type EuropeCar = Pick<Car, 'modelId' | 'make' | 'model' | 'year' | 'powertrain'>;
const golf6: EuropeCar = { modelId: 'vw_golf_mk6', make: 'Volkswagen', model: 'Golf', year: 2010, powertrain: 'diesel' };
const sandero2: EuropeCar = { modelId: 'dacia_logan_2', make: 'Dacia', model: 'Sandero', year: 2016, powertrain: 'diesel' };

const targets = (cars: Record<string, unknown>) => Object.entries(cars).filter(([, v]) => typeof v !== 'string');
const allNames = new Set(MODELS.flatMap((m) => (carsOnPageById(m.id) ?? []).map((c) => `${c.id}|${c.model}`)));

describe('data/europe files', () => {
  it.each([
    ['recalls', recallsFile().cars],
    ['inspections', inspectionsFile().cars],
    ['crash tests', crashFile().cars],
  ])('%s: every key is a car of ours, and every pointer leads to data', (_, cars) => {
    const file = cars as Record<string, unknown>;
    expect(Object.keys(file).filter((k) => !allNames.has(k))).toEqual([]);
    expect(Object.values(file).filter((v) => typeof v === 'string' && typeof file[v] !== 'object')).toEqual([]);
  });

  it('recalls: known parts and risks, sane years, real text, and every listed alert exists', () => {
    const { recalls, cars } = recallsFile();
    const bad = Object.entries(recalls).filter(
      ([, r]) =>
        !(r.part in RECALL_PART_LABEL) ||
        !(r.risk in RECALL_RISK_LABEL) ||
        (r.from !== null && r.from > r.to) ||
        r.last < r.to ||
        r.last > r.to + 1 ||
        r.published < 2005 ||
        r.en.length < 20 ||
        /null|<|&#/.test(r.en.slice(0, 12)),
    );
    expect(bad).toEqual([]);
    expect(targets(cars).flatMap(([, ids]) => (ids as string[]).filter((id) => !recalls[id]))).toEqual([]);
  });

  it('a recall is only on a generation built in those years', () => {
    const years = new Map(MODELS.map((m) => [m.id, m.names?.length ? null : m.years]));
    const { recalls, cars } = recallsFile();
    const wrong = targets(cars).flatMap(([key, ids]) => {
      const y = years.get(key.split('|')[0]);
      if (!y) return [];
      return (ids as string[]).filter((id) => recalls[id].to < y[0] || (recalls[id].from ?? 0) > y[1]).map((id) => `${key} ${id}`);
    });
    expect(wrong).toEqual([]);
  });

  it('inspections: known parts, enough tests, worse means worse', () => {
    const bad = targets(inspectionsFile().cars).flatMap(([key, byFuel]) =>
      Object.values(byFuel as Record<string, { tests: number; fail: number; avg: number; worse: [string, number, number][] }>)
        .filter((s) => s.tests < 500 || s.fail > 100 || s.worse.some(([p, here, avg]) => !(p in INSPECTION_PART_LABEL) || here <= avg))
        .map(() => key),
    );
    expect(bad).toEqual([]);
  });

  it('crash tests: 1–5 stars from the US, and never a Euro NCAP rating, only its page', () => {
    for (const [key, v] of targets(crashFile().cars)) {
      const c = v as { us?: UsStars; eu?: Record<string, unknown> };
      const stars = c.us ? [c.us.stars, c.us.front, c.us.side].filter((n) => n !== undefined) : [5];
      expect([key, stars.length > 0 && stars.every((n) => n >= 1 && n <= 5)]).toEqual([key, true]);
      // One overall rating exists from model year 2011.
      if (c.us) expect([key, (c.us.stars !== undefined) === c.us.year >= 2011]).toEqual([key, true]);
      if (c.eu) expect(Object.keys(c.eu).sort()).toEqual(['page', 'year']);
    }
  });
});

describe('europeOfCar', () => {
  it('finds the recalls, the yearly inspection and a crash test for a Golf 6', () => {
    const e = europeOfCar(golf6);
    expect(e.recalls!.length).toBeGreaterThan(2);
    expect(e.recalls!.some((r) => r.part.startsWith('airbag') && r.risk === 'fragments')).toBe(true);
    expect(e.inspection).toMatchObject({ fail: expect.any(Number), avg: expect.any(Number) });
  });

  it('a body version uses the same data as the car it is based on', () => {
    expect(europeOfCar({ ...golf6, model: 'Golf Variant' })).toEqual(europeOfCar(golf6));
  });

  it('only shows alerts for the build year and the fuel, one line per problem, newest first', () => {
    for (const car of [golf6, sandero2, { ...sandero2, year: 2020, powertrain: 'gas' as const }]) {
      const list = europeOfCar(car).recalls!;
      expect(list.every((r) => (r.from ?? 0) <= car.year! && car.year! <= r.to + 1)).toBe(true);
      expect(new Set(list.map((r) => `${r.part}|${r.risk}`)).size).toBe(list.length);
      expect(list.map((r) => r.published)).toEqual([...list.map((r) => r.published)].sort((a, b) => b - a));
    }
  });

  it('uses the numbers of the car’s own fuel, and says when a model does worse', () => {
    const diesel = europeOfCar(sandero2).inspection!;
    const gas = europeOfCar({ ...sandero2, powertrain: 'gas' }).inspection!;
    expect(diesel.tests).not.toBe(gas.tests);
    expect(diesel.worse.map(([p]) => p)).toContain('driveshafts');
    expect(inspectionLooksWorse(diesel)).toBe(true);
    expect(inspectionLooksWorse({ tests: 900, fail: 20, avg: 24, worse: [] })).toBe(false);
    // One weak part on a car that passes clearly more often than others is no reason for a yellow lamp.
    expect(inspectionLooksWorse({ tests: 900, fail: 19, avg: 25, worse: [['shocks', 2, 1]] })).toBe(false);
    expect(inspectionLooksWorse({ tests: 900, fail: 38, avg: 39, worse: [['springs', 6, 3]] })).toBe(true);
  });

  it('no US stars when America sold another car under the same name (Passat from 2011 on)', () => {
    expect(
      europeOfCar({ modelId: 'vw_passat_b7', make: 'Volkswagen', model: 'Passat', year: 2012, powertrain: 'diesel' }).crash?.us,
    ).toBeUndefined();
    expect(europeOfCar(golf6).crash?.us).toMatchObject({ front: 4, side: 5 });
  });

  it('older US tests have separate front and side stars: the icon shows the lower one', () => {
    expect(usStars({ front: 4, side: 5, year: 2008 })).toBe(4);
    expect(usStars({ front: 4, year: 1999 })).toBe(4);
    expect(usStars({ stars: 5, year: 2015 })).toBe(5);
  });

  it('a car without a page of ours: nothing to match, not "no recalls"', () => {
    expect(europeOfCar({ modelId: null, make: 'Chery', model: 'Tiggo 7', year: 2024, powertrain: 'gas' })).toEqual({
      recalls: null,
      inspection: null,
      crash: null,
    });
  });
});

describe('recallCountOf', () => {
  const before = getRegion();
  afterEach(() => setRegion(before));
  const report = (coverage: 'nhtsa' | 'none', recalls: unknown[] | null) => ({ coverage, recalls }) as unknown as VehicleReport;

  it('US data when NHTSA covers the car, the EU alerts otherwise', () => {
    setRegion('ro');
    expect(recallCountOf({ ...golf6, report: report('nhtsa', [1, 2]) })).toBe(2);
    expect(recallCountOf({ ...golf6, report: report('none', null) })).toBe(europeOfCar(golf6).recalls!.length);
    expect(recallCountOf({ ...golf6, modelId: null, report: report('none', null) })).toBeNull();
  });
  it('a US buyer without the VIN isn’t told about EU alerts', () => {
    setRegion('us');
    expect(recallCountOf({ ...golf6, report: report('none', null) })).toBeNull();
  });
});

// Critics 136-145 (2026-12-24), each checked against the official alert.
describe('recalls reach the cars they are for, and only those', () => {
  const ids = (name: [string, string], year: number, powertrain: 'gas' | 'diesel' | 'hybrid' | 'ev' = 'gas') => {
    const pages = findModelsByName(name[0], name[1], year);
    return pages.flatMap((p) =>
      (europeOfCar({ modelId: p.id, make: name[0], model: name[1], year, powertrain }).recalls ?? []).map((r) => r.id),
    );
  };

  it('a "2008" next to Peugeot is a car, not the year: a 2013 208 had 14 recalls of cars built later', () => {
    const old = ids(['Peugeot', '208'], 2013);
    expect(old).not.toContain('10098238'); // built 2023 to 2026
    expect(old.length).toBeLessThan(6);
    expect(ids(['Peugeot', '208'], 2024)).toContain('10098238');
    expect(ids(['Mazda', 'Mazda3'], 2010)).not.toContain('10011544'); // "3 - 6.04.2023"
  });

  it('a petrol car gets its airbag recall although the alert also lists a hybrid', () => {
    expect(recallsFile().recalls['10008410'].fuel).toBeUndefined(); // Takata, Audi A5 and Q5
    expect(recallsFile().recalls['203338'].fuel).toBeUndefined(); // Honda, driver's airbag
    // Only the newest alert per part is shown, so not this one, but a petrol A5 must see one about airbag fragments.
    const { recalls } = recallsFile();
    expect(ids(['Audi', 'A5'], 2010).some((id) => recalls[id].risk === 'fragments' && !recalls[id].fuel)).toBe(true);
  });

  it('a petrol car gets no diesel, plug-in or electric-car recall', () => {
    const { recalls } = recallsFile();
    expect(recalls['10091438'].fuel).toEqual(['diesel']); // "DV5R engine"
    expect(recalls['10010092'].fuel).toEqual(['diesel']); // urea injector
    expect(recalls['10092679'].fuel).toEqual(['hybrid']); // charging a TFSI e
    const words = /\burea\b|\bAdBlue\b|glow plug|diesel particulate/i;
    expect(
      Object.entries(recalls)
        .filter(([, r]) => words.test(r.en) && !r.fuel)
        .map(([id]) => id),
    ).toEqual([]);
  });

  it('an airbag that goes off is not "installed" in Romanian', () => {
    const wrong = Object.entries(recallsFile().recalls).filter(
      ([, r]) => /deploy/i.test(r.en) && !/install|fitted|mounted|spoiler/i.test(r.en) && /\binstalat|\bdesfășurat/.test(r.ro ?? ''),
    );
    expect(wrong.map(([id]) => id)).toEqual([]);
  });

  it('the yearly test of a Leaf is about all Leafs, not the few filed under "electric"', () => {
    const leaf = europeOfCar({ modelId: 'nissan_leaf', make: 'Nissan', model: 'Leaf', year: 2014, powertrain: 'ev' }).inspection!;
    expect(leaf.tests).toBeGreaterThan(40_000);
    expect(leaf.worse.map((w) => w[0])).toContain('arms');
  });
});
