// Names of all makes and models we offer when picking a car (data/catalog.json): so any car can be added, not just
// the ~200 generations with a full model page in data/models/*.json. Names only, no facts about the cars.
import { z } from 'zod';

import catalogJson from '../../../data/catalog.json';

export const catalogFileSchema = z.object({
  _meta: z.object({ version: z.number(), note: z.string() }),
  makes: z
    .array(z.object({ make: z.string().min(1), models: z.array(z.string().min(1)).min(1) }))
    .min(1),
});

export type CatalogMake = z.infer<typeof catalogFileSchema>['makes'][number];
export const rawCatalog: unknown = catalogJson;
export const CATALOG: readonly CatalogMake[] = (catalogJson as z.infer<typeof catalogFileSchema>).makes;
