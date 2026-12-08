// A PartsCar travels between screens as plain route params (nothing is saved to the garage), and the last one
// picked is remembered in app_meta as JSON. Pure TS.
import { POWERTRAINS, type Car, type Powertrain } from '../types';
import type { Gearbox, PartsCar } from './parts';

export type PartsParams = {
  make: string;
  model: string;
  gen?: string;
  year?: string;
  fuel: Powertrain;
  engine?: string;
  body?: string;
};

export function partsCarToParams(car: PartsCar): PartsParams {
  return {
    make: car.make,
    model: car.model,
    fuel: car.powertrain,
    ...(car.generation ? { gen: car.generation } : {}),
    ...(car.year ? { year: String(car.year) } : {}),
    ...(car.engine ? { engine: car.engine } : {}),
    ...(car.body ? { body: car.body } : {}),
  };
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Route params (or stored JSON) → PartsCar; null when make, model or fuel is missing or wrong. */
export function partsCarFromParams(p: Record<string, unknown>): PartsCar | null {
  const make = str(p.make);
  const model = str(p.model);
  const fuel = str(p.fuel);
  if (!make || !model || !fuel || !(POWERTRAINS as readonly string[]).includes(fuel)) return null;
  const year = Number(str(p.year));
  return {
    make,
    model,
    generation: str(p.gen),
    year: Number.isInteger(year) && year >= 1950 && year <= 2100 ? year : null,
    powertrain: fuel as Powertrain,
    engine: str(p.engine),
    body: str(p.body),
  };
}

/** A saved car → PartsCar (needs make and model). `modelBody`: the body from our model page, if linked. */
export function partsCarFromSaved(car: Car, modelBody?: string | null): PartsCar | null {
  if (!car.make || !car.model) return null;
  return {
    make: car.make,
    model: car.model,
    generation: car.trim,
    year: car.year,
    powertrain: car.powertrain,
    engine: car.engineDesc,
    body: car.body ?? modelBody ?? null,
  };
}

/** app_meta key for the gearbox answer, per saved car or per picked car. */
export function gearboxMetaKey(car: PartsCar, carId?: string | null): string {
  return `parts_gearbox:${carId ?? [car.make, car.model, car.year ?? '', car.engine ?? ''].join('|').toLowerCase()}`;
}

export const parseGearbox = (v: unknown): Gearbox => (v === 'manual' || v === 'automatic' ? v : null);

export const LAST_PARTS_CAR_KEY = 'parts_last_car';

export function parseStoredPartsCar(json: string | null): PartsCar | null {
  if (!json) return null;
  try {
    return partsCarFromParams(JSON.parse(json) as Record<string, unknown>);
  } catch {
    return null;
  }
}
