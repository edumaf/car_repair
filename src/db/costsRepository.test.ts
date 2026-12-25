import { FIXTURE_REPORTS } from '@/core/api/mocks/mockClients';

import { createCar, deleteCar, getCar, updateCar } from './carsRepository';
import { addCost, costsByCar, deleteCost } from './costsRepository';
import { MIGRATIONS } from './migrations';
import { createTestDb } from './__testutils__/nodeSqlDb';

describe('money and selling, in the database', () => {
  it('keeps each car’s costs, in order, and deletes them with the car', async () => {
    const db = createTestDb();
    const a = await createCar(db, { report: FIXTURE_REPORTS.civic_2018 });
    const b = await createCar(db, { report: FIXTURE_REPORTS.civic_2018 });
    const pads = await addCost(db, a, { kind: 'parts', amount: 120.5, note: 'Brake pads' }, 1);
    await addCost(db, a, { kind: 'papers', amount: 80, note: null }, 1); // the same moment: still in order
    await addCost(db, b, { kind: 'repair', amount: 300, note: null }, 1);
    const all = await costsByCar(db);
    expect(all[a]).toEqual([
      { id: pads, kind: 'parts', amount: 120.5, note: 'Brake pads' },
      { id: expect.any(String), kind: 'papers', amount: 80, note: null },
    ]);
    await deleteCost(db, pads);
    expect((await costsByCar(db))[a]).toHaveLength(1);
    await deleteCar(db, a);
    expect(Object.keys(await costsByCar(db))).toEqual([b]);
    db.close();
  });

  it('saves whose car it is, its prices and days, and the ticked steps', async () => {
    const db = createTestDb();
    const id = await createCar(db, { report: FIXTURE_REPORTS.civic_2018, purpose: 'sell' });
    expect(await getCar(db, id)).toMatchObject({ purpose: 'sell', paidPrice: null, soldOn: null, ready: [] });
    await updateCar(db, id, { paidPrice: 5000, paidOn: '2026-12-01', targetPrice: 6900, goalProfit: 1000, ready: ['ro_itp', 'service'] });
    await updateCar(db, id, { soldPrice: 6500, soldOn: '2026-12-20' });
    expect(await getCar(db, id)).toMatchObject({
      paidPrice: 5000,
      paidOn: '2026-12-01',
      targetPrice: 6900,
      goalProfit: 1000,
      soldPrice: 6500,
      soldOn: '2026-12-20',
      ready: ['ro_itp', 'service'],
    });
    await updateCar(db, id, { soldPrice: null, soldOn: null });
    expect(await getCar(db, id)).toMatchObject({ soldPrice: null, soldOn: null });
    db.close();
  });

  it('a car added before this update is one to buy, with nothing written down', async () => {
    const db = createTestDb({ migrated: false });
    for (const m of MIGRATIONS.slice(0, 3)) await db.execAsync(m);
    await db.runAsync(
      "INSERT INTO cars (id, created_at, updated_at, status, powertrain, seller_type) VALUES ('old', 1, 1, 'bought', 'gas', 'private')",
    );
    await db.execAsync(MIGRATIONS[3]);
    expect(await getCar(db, 'old')).toMatchObject({ purpose: 'buy', status: 'bought', paidPrice: null, ready: [] });
    db.close();
  });
});
