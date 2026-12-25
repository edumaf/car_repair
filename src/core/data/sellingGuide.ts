// Steps for selling your own car, by region (data/selling_guide.json, written from official pages). Pure TS.
import { z } from 'zod';

import guideJson from '../../../data/selling_guide.json';
import { REGIONS, type Region } from '../region';
import type { Powertrain } from '../types';

const text = z.string().min(1);
const region = z.enum(['us', 'uk', 'ro', 'eu', 'other']);

export const sellingGuideSchema = z.object({
  _meta: z.object({ version: z.number().int(), note: text, sources: z.partialRecord(region, z.array(text).min(1)) }),
  links: z.partialRecord(region, z.object({ label: text, url: z.string().startsWith('https://') })),
  steps: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9_]+$/),
        regions: z.array(region).min(1),
        /** before the ad, on the day of the sale, or after it. */
        when: z.enum(['before', 'sale', 'after']),
        title: text,
        detail: text,
      }),
    )
    .min(1),
  buyer_questions: z.array(text).min(3),
  safety: z.array(text).min(3),
});

export type SellingGuide = z.infer<typeof sellingGuideSchema>;
export type SellingStep = SellingGuide['steps'][number];

export const SELLING_GUIDE = guideJson as unknown as SellingGuide;

export const sellingSteps = (r: Region): SellingStep[] => {
  const order = { before: 0, sale: 1, after: 2 };
  return SELLING_GUIDE.steps.filter((s) => s.regions.includes(r)).sort((a, b) => order[a.when] - order[b.when]);
};

/** What buyers ask. An electric car has no oil to change. */
export const buyerQuestions = (powertrain: Powertrain): string[] =>
  SELLING_GUIDE.buyer_questions.map((q) =>
    powertrain === 'ev' && /oil change/.test(q) ? 'When was the last service, and is there an invoice?' : q,
  );

/** Problems in the file (empty = fine), for the tests. */
export function validateSellingGuide(raw: unknown): string[] {
  const p = sellingGuideSchema.safeParse(raw);
  if (!p.success) return p.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
  const out: string[] = [];
  const ids = p.data.steps.map((s) => s.id);
  for (const id of ids.filter((x, i) => ids.indexOf(x) !== i)) out.push(`duplicate step id: ${id}`);
  for (const { value } of REGIONS)
    for (const when of ['before', 'sale', 'after'] as const)
      if (!p.data.steps.some((s) => s.when === when && s.regions.includes(value))) out.push(`no "${when}" step for ${value}`);
  return out;
}
