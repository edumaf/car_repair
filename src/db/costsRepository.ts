// What was spent on a car besides its price (the `costs` table), for people who buy and sell.
import type { Cost, CostKind } from '@/core/deal/deal';

import { newId } from './ids';
import type { SqlDb } from './sqlDb';

interface CostRow {
  id: string;
  car_id: string;
  kind: CostKind;
  amount: number;
  note: string | null;
}

/** Every car's costs, in the order they were added. */
export async function costsByCar(db: SqlDb): Promise<Record<string, Cost[]>> {
  const rows = await db.getAllAsync<CostRow>('SELECT id, car_id, kind, amount, note FROM costs ORDER BY created_at, rowid');
  const out: Record<string, Cost[]> = {};
  for (const r of rows) (out[r.car_id] ??= []).push({ id: r.id, kind: r.kind, amount: r.amount, note: r.note });
  return out;
}

export async function addCost(db: SqlDb, carId: string, c: Omit<Cost, 'id'>, now = Date.now()): Promise<string> {
  const id = newId();
  await db.runAsync(
    'INSERT INTO costs (id, car_id, kind, amount, note, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    carId,
    c.kind,
    c.amount,
    c.note,
    now,
  );
  return id;
}

export async function deleteCost(db: SqlDb, id: string): Promise<void> {
  await db.runAsync('DELETE FROM costs WHERE id = ?', id);
}
