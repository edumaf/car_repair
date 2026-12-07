// Names of all makes and models we offer when picking a car (data/catalog.json): so any car can be added, not just
// the ~200 generations with a full model page in data/models/*.json. Names only, no facts about the cars.
import { z } from 'zod';

import catalogJson from '../../../data/catalog.json';

/** Body types as sold (the same words as `body` in data/models/*.json). */
export const BODY_TYPES = ['hatchback', 'sedan', 'estate', 'suv', 'mpv', 'van', 'pickup', 'coupe', 'convertible'] as const;
export type BodyType = (typeof BODY_TYPES)[number];

/** A model: its name, then the body types it was sold with ("Passat", "sedan", "estate"). */
const modelEntry = z
  .tuple([z.string().min(1)])
  .rest(z.enum(BODY_TYPES))
  .refine((m) => m.length >= 2, 'needs at least one body type');

export const catalogFileSchema = z.object({
  _meta: z.object({ version: z.number(), note: z.string() }),
  makes: z.array(z.object({ make: z.string().min(1), models: z.array(modelEntry).min(1) })).min(1),
});

export type CatalogMake = z.infer<typeof catalogFileSchema>['makes'][number];
export interface CatalogModel {
  name: string;
  bodies: BodyType[];
}
export const catalogModel = (entry: CatalogMake['models'][number]): CatalogModel => ({
  name: entry[0],
  bodies: entry.slice(1) as BodyType[],
});
export const rawCatalog: unknown = catalogJson;
export const CATALOG: readonly CatalogMake[] = (catalogJson as z.infer<typeof catalogFileSchema>).makes;
