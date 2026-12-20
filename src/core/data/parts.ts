// Typed access to data/parts.json (validated by partsSchema.ts in Jest and at dev startup).
import partsJson from '../../../data/parts.json';
import type { PartCategory, PartsFile } from './partsSchema';

export const rawParts: unknown = partsJson;
export const PART_CATEGORIES: readonly PartCategory[] = (partsJson as unknown as PartsFile).categories;

const byId = new Map(PART_CATEGORIES.map((c) => [c.id, c]));
export const getPartCategory = (id: string): PartCategory | undefined => byId.get(id);
