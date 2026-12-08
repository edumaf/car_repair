// zod schema for data/parts.json ("Parts for each car", owner decision 2026-12-07): part categories split by
// purpose, with well-known aftermarket brands, what each is known for and a price tier. No prices, links or fitment
// in the data: fitment is checked in a parts shop's catalogue (core/parts/shops.ts), never by AI. Pure TS.
import { z } from 'zod';

import { POWERTRAINS } from '../types';

const id = z.string().regex(/^[a-z0-9_]+$/, 'ids are lowercase snake_case');
const text = z.string().min(1);

export const PART_TIERS = ['budget', 'mid', 'premium'] as const;
export type PartTier = (typeof PART_TIERS)[number];

/** Who should fit it: a mechanic (safety parts, CLAUDE.md §2.5), a pro (big job / special tools), or the owner. */
export const PART_FITTINGS = ['mechanic', 'pro', 'diy'] as const;
export type PartFitting = (typeof PART_FITTINGS)[number];

/** Where a brand is sold: us = US only, eu = Europe (incl. UK and Romania), ro = Romania only, global = everywhere. */
export const PART_MARKETS = ['us', 'eu', 'ro', 'global'] as const;
export type PartMarket = (typeof PART_MARKETS)[number];

/** Same values as core/region.ts `Region` (kept literal so this file stays free of app state). */
export const PART_REGIONS = ['us', 'uk', 'ro', 'eu', 'other'] as const;

/** Words we never use about parts (CLAUDE.md §2.1 spirit: no "best", "guaranteed", "certified", "safe", no %). */
export const BANNED_PART_WORDS = /\b(best|guaranteed?|certified|safe|perfect|fits all)\b|%/i;

const shopTerm = z.object({ en: text, ro: text }).strict();

const note = z
  .object({
    text,
    /** Only in these regions (e.g. the RAR rule in Romania). */
    regions: z.array(z.enum(PART_REGIONS)).min(1).optional(),
    /** Only for these powertrains. */
    fuels: z.array(z.enum(POWERTRAINS)).min(1).optional(),
  })
  .strict();

export const partBrandSchema = z
  .object({
    name: text,
    /** Product line(s), as the maker names them; never translated. */
    line: z.string().min(1).nullable(),
    /** One line on what it's known for (translated). */
    known_for: z.string().min(1).max(90),
    tier: z.enum(PART_TIERS),
    markets: z.enum(PART_MARKETS),
  })
  .strict();

export const partPurposeSchema = z
  .object({
    id,
    title: z.string().min(1).max(40),
    summary: z.string().min(1).max(120),
    /** Narrower than the category, e.g. engine oil isn't for EVs but the cabin filter is. */
    fuels: z.array(z.enum(POWERTRAINS)).min(1).optional(),
    fitting: z.enum(PART_FITTINGS).optional(),
    shop_term: shopTerm.optional(),
    notes: z.array(note).optional(),
    brands: z.array(partBrandSchema).min(1),
  })
  .strict();

export const partCategorySchema = z
  .object({
    id,
    title: z.string().min(1).max(32),
    blurb: z.string().min(1).max(40),
    /** Ionicons name (a test checks it exists). */
    icon: z.string().min(1),
    fuels: z.array(z.enum(POWERTRAINS)).min(1),
    /** Only cars with a manual gearbox (clutch). */
    manual_only: z.boolean().optional(),
    /** Hidden for cars older than this model year (AdBlue). */
    min_year: z.number().int().min(1990).max(2035).optional(),
    /** Shown as "Only if …" when the app can't know for sure (e.g. AdBlue on a diesel). */
    condition: z.string().min(1).optional(),
    fitting: z.enum(PART_FITTINGS),
    /** The shop search includes the engine (filters, plugs, timing, clutch). */
    by_engine: z.boolean(),
    /** false: the part doesn't depend on the car model (tires go by size), so the search has no car in it. */
    by_car: z.boolean().optional(),
    shop_term: shopTerm,
    notes: z.array(note),
    purposes: z.array(partPurposeSchema).min(1),
  })
  .strict();

export const partsFileSchema = z
  .object({
    _meta: z.object({ version: z.number().int(), ai_drafted: z.literal(true), note: text }).strict(),
    categories: z.array(partCategorySchema).min(1),
  })
  .strict();

export type PartsFile = z.infer<typeof partsFileSchema>;
export type PartCategory = PartsFile['categories'][number];
export type PartPurpose = PartCategory['purposes'][number];
export type PartBrand = PartPurpose['brands'][number];
export type PartNote = z.infer<typeof note>;

const duplicates = (xs: string[]) => [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))];

/** Every user-facing (translated) string in the parts data. Brand names and product lines are not translated. */
export function partsTexts(file: PartsFile): string[] {
  const notes = (ns: PartNote[] | undefined) => (ns ?? []).map((n) => n.text);
  return file.categories.flatMap((c) => [
    c.title,
    c.blurb,
    ...(c.condition ? [c.condition] : []),
    ...notes(c.notes),
    ...c.purposes.flatMap((p) => [p.title, p.summary, ...notes(p.notes), ...p.brands.map((b) => b.known_for)]),
  ]);
}

/** Problems in data/parts.json (empty = valid). Used by the Jest test and at startup in dev builds. */
export function validateParts(raw: unknown): string[] {
  const parsed = partsFileSchema.safeParse(raw);
  if (!parsed.success) return parsed.error.issues.map((i) => `parts.json: ${i.path.join('.')}: ${i.message}`);
  const problems: string[] = [];
  const { categories } = parsed.data;
  for (const d of duplicates(categories.map((c) => c.id))) problems.push(`parts.json: duplicate category id ${d}`);
  for (const c of categories) {
    for (const d of duplicates(c.purposes.map((p) => p.id))) problems.push(`parts.json: ${c.id}: duplicate purpose id ${d}`);
    for (const p of c.purposes) {
      const where = `${c.id}.${p.id}`;
      for (const d of duplicates(p.brands.map((b) => `${b.name}|${b.line ?? ''}`))) problems.push(`parts.json: ${where}: duplicate brand ${d}`);
      if (p.fuels && p.fuels.some((f) => !c.fuels.includes(f))) problems.push(`parts.json: ${where}: purpose fuels outside the category's`);
    }
  }
  for (const s of partsTexts(parsed.data)) {
    if (BANNED_PART_WORDS.test(s)) problems.push(`parts.json: banned wording in "${s}"`);
    if (/https?:|www\./i.test(s)) problems.push(`parts.json: no links in the data: "${s}"`);
  }
  // Safety parts are never "fit it yourself" (CLAUDE.md §2.5).
  for (const c of categories.filter((x) => ['brakes', 'suspension', 'steering'].includes(x.id))) {
    if (c.fitting !== 'mechanic' || c.purposes.some((p) => p.fitting && p.fitting !== 'mechanic'))
      problems.push(`parts.json: ${c.id} must say "have it fitted by a mechanic"`);
  }
  return problems;
}
