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
    // [name, fuel] for the whole model range, or [name, fuel, from, to] when the engine was fitted only those years
    // (to = null: until the model's last year).
    engines: z
      .array(
        z.union([
          z.tuple([z.string().min(1), z.enum(FUELS)]),
          z.tuple([z.string().min(1), z.enum(FUELS), z.number().int(), z.number().int().nullable()]),
        ]),
      )
      .min(1)
      .optional(),
    // First and last year of a break in sales between two generations (Fiat Tipo 1996-2014): not offered.
    not_sold: z.tuple([z.number().int(), z.number().int()]).optional(),
  })
  .strict()
  .refine((m) => m.years[1] === null || m.years[0] <= m.years[1], 'years must go forward')
  .refine(
    (m) =>
      (m.engines ?? []).every(
        (e) => e.length === 2 || (e[2] >= m.years[0] && (e[3] === null || (e[3] >= e[2] && (m.years[1] === null || e[3] <= m.years[1])))),
      ),
    'engine years must be inside the model years',
  );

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
  /** Engines as sold; `years` when fitted only part of the model's years (last = null: to the model's end). */
  engines: { name: string; fuel: Fuel; years?: [number, number | null] }[];
  /** A break in sales between two generations: these years aren't offered. */
  notSold?: [number, number];
  /** Only the years of a model that no model page covers (listed next to the model's pages). */
  partial?: boolean;
}
export const catalogModel = (m: CatalogMake['models'][number]): CatalogModel => ({
  name: m.name,
  bodies: m.body,
  years: m.years,
  engines: (m.engines ?? []).map((e) => (e.length === 4 ? { name: e[0], fuel: e[1], years: [e[2], e[3]] } : { name: e[0], fuel: e[1] })),
  ...(m.not_sold ? { notSold: m.not_sold } : {}),
});

export const rawCatalog: unknown = catalogJson;
export const CATALOG: readonly CatalogMake[] = (catalogJson as z.infer<typeof catalogFileSchema>).makes;
