// Names of all makes and models we offer when picking a car (data/catalog.json): so any car can be added, not just
// the ~200 generations with a full model page in data/models/*.json. Names only, no facts about the cars.
import { z } from 'zod';

import catalogJson from '../../../data/catalog.json';

/** Body types as sold (the same words as `body` in data/models/*.json). */
export const BODY_TYPES = ['hatchback', 'sedan', 'estate', 'suv', 'mpv', 'van', 'pickup', 'coupe', 'convertible'] as const;
export type BodyType = (typeof BODY_TYPES)[number];

export const FUELS = ['gas', 'diesel', 'hybrid', 'ev'] as const;
export type Fuel = (typeof FUELS)[number];

/** A model: name, body types as sold, production years (to = null: still sold), engines where filled in. */
const modelEntry = z
  .object({
    name: z.string().min(1),
    body: z.array(z.enum(BODY_TYPES)).min(1),
    years: z.tuple([z.number().int(), z.number().int().nullable()]),
    engines: z.array(z.tuple([z.string().min(1), z.enum(FUELS)])).min(1).optional(),
  })
  .strict()
  .refine((m) => m.years[1] === null || m.years[0] <= m.years[1], 'years must go forward');

export const catalogFileSchema = z.object({
  _meta: z.object({ version: z.number(), note: z.string() }),
  makes: z.array(z.object({ make: z.string().min(1), models: z.array(modelEntry).min(1) })).min(1),
});

export type CatalogMake = z.infer<typeof catalogFileSchema>['makes'][number];
export interface CatalogModel {
  name: string;
  bodies: BodyType[];
  /** First and last model year; last = null while still sold. */
  years: [number, number | null];
  /** Engines as sold; empty when not filled in yet (the app then asks fuel + engine size). */
  engines: { name: string; fuel: Fuel }[];
}
export const catalogModel = (m: CatalogMake['models'][number]): CatalogModel => ({
  name: m.name,
  bodies: m.body,
  years: m.years,
  engines: (m.engines ?? []).map(([name, fuel]) => ({ name, fuel })),
});

export const rawCatalog: unknown = catalogJson;
export const CATALOG: readonly CatalogMake[] = (catalogJson as z.infer<typeof catalogFileSchema>).makes;
