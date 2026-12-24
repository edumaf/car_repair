import { FIXTURE_REPORTS } from '@/core/api/mocks/mockClients';

import { setAnswer } from './answersRepository';
import { createCar, deleteCar } from './carsRepository';
import { releaseFreeCheck, startFreeCheck } from './freeChecks';
import { createTestDb } from './__testutils__/nodeSqlDb';

const dec = new Date(2026, 11, 24);
const jan = new Date(2027, 0, 2);
const input = { report: FIXTURE_REPORTS.civic_2018 };

describe('the free check of the month', () => {
  let db: ReturnType<typeof createTestDb>;
  let a: string;
  let b: string;
  beforeEach(async () => {
    db = createTestDb();
    a = await createCar(db, input);
    b = await createCar(db, input);
  });
  afterEach(() => db.close());
  const answer = (car: string) => setAnswer(db, car, 'vin_match', 'ok');

  it('goes to the first car that gets an answer, and that car stays free', async () => {
    expect(await startFreeCheck(db, a, dec)).toEqual({ free: true });
    await answer(a);
    expect(await startFreeCheck(db, b, dec)).toEqual({ free: false, last: a });
    expect(await startFreeCheck(db, a, dec)).toEqual({ free: true });
    expect(await startFreeCheck(db, b, jan)).toEqual({ free: true });
    await answer(b);
    expect(await startFreeCheck(db, a, jan)).toEqual({ free: true });
  });

  it('opening the checklist and answering nothing does not use it up', async () => {
    await startFreeCheck(db, a, dec);
    expect(await startFreeCheck(db, b, dec)).toEqual({ free: true });
    await answer(b);
    expect(await startFreeCheck(db, a, dec)).toEqual({ free: false, last: b });
  });

  it('a car added by mistake gives it back when it is deleted, a checked one does not', async () => {
    await startFreeCheck(db, a, dec);
    await releaseFreeCheck(db, a);
    await deleteCar(db, a);
    await startFreeCheck(db, b, dec);
    await answer(b);
    await releaseFreeCheck(db, b);
    await deleteCar(db, b);
    const c = await createCar(db, input);
    expect(await startFreeCheck(db, c, dec)).toEqual({ free: false, last: b });
  });

  it('a car checked with Premium can be finished after the pass ends, and does not use up the month', async () => {
    await answer(a);
    expect(await startFreeCheck(db, a, dec)).toEqual({ free: true });
    expect(await startFreeCheck(db, b, dec)).toEqual({ free: true });
  });
});
