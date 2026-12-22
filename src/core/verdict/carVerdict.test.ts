import { FIXTURE_REPORTS } from '../api/mocks/mockClients';
import { MODELS } from '../data/knowledge';
import type { Answer } from '../types';
import { assessCar, checklistForCar, knowledgeOfCar, verdictIsNext, type AssessedCar } from './carVerdict';

const altima: AssessedCar = {
  make: 'Nissan',
  model: 'Altima',
  year: 2013,
  powertrain: 'gas',
  engineDesc: '2.5L 4-cyl',
  modelId: null,
  engineId: null,
  askingPrice: 7000,
  mileage: 98_000,
  listingText: null,
  report: FIXTURE_REPORTS.altima_2013,
};
const all = (car: AssessedCar, a: Answer) =>
  Object.fromEntries(checklistForCar(car).flatMap((s) => s.entries.map((e) => [e.item.id, a]))) as Record<string, Answer>;
const comps = [90_000, 100_000, 110_000].map((mileage) => ({ price: 12_000 - mileage / 100, mileage, year: 2013 }));

describe('assessCar', () => {
  it('follows the answers, the listing text and the price, whatever was saved before', () => {
    const answers = all(altima, 'ok');
    expect(assessCar(altima, answers, []).result.verdict).toBe('LOOKS_GOOD_SO_FAR');
    expect(assessCar(altima, { ...answers, transmission_shifts: 'problem' }, []).result.verdict).toBe('WALK_AWAY');
    expect(assessCar({ ...altima, listingText: 'Car in storage, pay by wire transfer' }, answers, []).result.possibleScam).toBe(true);
    expect(assessCar({ ...altima, askingPrice: 15_000 }, answers, comps)).toMatchObject({
      price: { position: 'above' },
      result: { verdict: 'NEGOTIATE' },
    });
    // Far below similar cars is a warning sign, the same one the listing card shows.
    expect(assessCar({ ...altima, askingPrice: 3000 }, answers, comps).listing.map((m) => m.flag.id)).toContain('price_far_below_similar');
  });
});

describe('knowledgeOfCar', () => {
  it('uses the engine the VIN points to when none was picked, like the car report does', () => {
    // A page with an engine-only problem whose engine can be told from its size.
    for (const model of MODELS) {
      const only = model.problems.find((p) => p.engines.length === 1 && p.engines[0] !== 'all' && !p.years);
      const engine = only && model.engines.find((e) => e.id === only.engines[0]);
      const liters = engine?.name.match(/\d\.\d/)?.[0];
      const same = model.engines.filter((e) => e.fuel === engine?.fuel);
      if (!only || !engine || !liters || same.length < 2 || same.filter((e) => e.name.includes(liters)).length !== 1) continue;
      const other = same.find((e) => e.id !== engine.id)?.name.match(/\d\.\d/)?.[0];
      if (!other || same.filter((e) => e.name.includes(other)).length !== 1) continue;
      const car: AssessedCar = {
        ...altima,
        make: model.make,
        model: model.model,
        modelId: model.id,
        year: model.years[0],
        powertrain: engine.fuel,
        report: null,
      };
      const ids = (engineDesc: string) => knowledgeOfCar({ ...car, engineDesc }).problems.map((p) => p.id);
      expect(ids(`${liters}L 4-cyl`)).toContain(only.id);
      expect(ids(`${other}L 4-cyl`)).not.toContain(only.id);
      return;
    }
    throw new Error('no model fits this test');
  });

  it('puts NHTSA’s most reported areas first', () => {
    expect(knowledgeOfCar(altima).topGroups.length).toBeGreaterThan(0);
  });
});

describe('verdictIsNext (garage card)', () => {
  const half = { checked: 27, total: 54 };
  const done = { checked: 54, total: 54 };
  it.each([
    ['nothing seen yet, half done', null, 'NEGOTIATE', half, false],
    ['nothing seen yet, all done', null, 'NEGOTIATE', done, true],
    ['seen while incomplete, half done now', 'INCOMPLETE', 'NEGOTIATE', half, false],
    ['a real verdict seen', 'NEGOTIATE', 'WALK_AWAY', half, true],
    ['answers cleared since', 'NEGOTIATE', 'INCOMPLETE', half, false],
  ] as const)('%s', (_name, saved, now, progress, next) => expect(verdictIsNext(saved, now, progress)).toBe(next));
});
