// This month's free check, as kept on the phone (rules: core/limits.ts; the server counts the AI photos).
import { freeCheck, monthOf, type FreeChecks } from '@/core/limits';

import { getMeta, META, setMeta } from './appMeta';
import { safeJson } from './safeJson';
import type { SqlDb } from './sqlDb';

async function read(db: SqlDb): Promise<FreeChecks | null> {
  const saved = safeJson<Partial<FreeChecks> | null>(await getMeta(db, META.freeChecks), null);
  return saved && typeof saved.month === 'string' && Array.isArray(saved.cars) ? { month: saved.month, cars: saved.cars } : null;
}

/** An answer, a note or a photo: this car's check was really used. */
async function touched(db: SqlDb, carId: string): Promise<boolean> {
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT (SELECT COUNT(*) FROM answers WHERE car_id = ?) + (SELECT COUNT(*) FROM photo_checks WHERE car_id = ?) AS n',
    carId,
    carId,
  );
  return (row?.n ?? 0) > 0;
}

/**
 * Starts a car's check on the free plan. False: this month's went to another car (`last`). Opening the checklist and leaving
 * again isn't a check: until something is answered, the next car can still have it.
 */
export async function startFreeCheck(db: SqlDb, carId: string, now: Date): Promise<{ free: true } | { free: false; last: string }> {
  let used = await read(db);
  if (await touched(db, carId)) return { free: true }; // already going, also one from the time they had Premium
  const last = used?.cars.at(-1);
  if (used && last && last !== carId && !(await touched(db, last)) && (await exists(db, last))) used = without(used, last);
  const { free, takes } = freeCheck(used, carId, now);
  if (!free) return { free, last: last! };
  if (takes) await setMeta(db, META.freeChecks, JSON.stringify({ month: monthOf(now), cars: [...(used?.cars ?? []), carId] }));
  return { free };
}

/** Before a car is deleted: one added by mistake, with nothing answered, gives its free check back. */
export async function releaseFreeCheck(db: SqlDb, carId: string): Promise<void> {
  const used = await read(db);
  if (used?.cars.at(-1) === carId && !(await touched(db, carId))) await setMeta(db, META.freeChecks, JSON.stringify(without(used, carId)));
}

const without = (used: FreeChecks, carId: string): FreeChecks => ({ month: '', cars: used.cars.filter((c) => c !== carId) });
/** (A deleted car can't show whether it was used.) */
const exists = async (db: SqlDb, carId: string) => !!(await db.getFirstAsync('SELECT id FROM cars WHERE id = ?', carId));
