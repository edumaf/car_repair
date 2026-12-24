// zod schemas for the knowledge files added on 2026-11-16 (CLAUDE.md §20): models.json, obd_codes.json,
// symptoms.json. Structural checks here; cross-file checks (repair costs, complaint groups, ids) in validateKnowledge.
import { z } from 'zod';

import { SEVERITIES } from '../types';

const id = z.string().regex(/^[a-z0-9_]+$/, 'ids are lowercase snake_case');
const yearRange = z.tuple([z.number().int().min(1960).max(2035), z.number().int().min(1960).max(2035)]);
const text = z.string().min(1);

export const FUELS = ['gas', 'diesel', 'hybrid', 'ev'] as const;
export const MARKETS = ['eu', 'us', 'uk', 'global'] as const;
export const LIKELIHOODS = ['common', 'possible', 'rare'] as const;

export const engineSchema = z.object({
  id,
  name: text,
  fuel: z.enum(FUELS),
  notes: z.string().optional(),
  /** Model years this engine was fitted, when not the whole generation (e.g. the 1.5 TSI from 2017). */
  years: yearRange.optional(),
});

export const modelProblemSchema = z.object({
  id,
  title: text,
  /** "all" or engine ids from the same model. */
  engines: z.array(z.string().min(1)).min(1),
  years: yearRange.optional(),
  /** On a page that covers several cars: the only ones this problem belongs to ("Tacoma", not the Hilux). */
  cars: z.array(text).min(1).optional(),
  frequency: z.enum(['common', 'occasional']),
  severity: z.enum(SEVERITIES),
  symptoms: z.array(text).min(1),
  what_to_check: z.array(text).min(1),
  complaint_group: id.nullable().optional(),
  repair_cost_id: id.nullable().optional(),
});

export const modelSchema = z
  .object({
    id,
    make: text,
    model: text,
    /** Empty when the car has no code or number worth showing (Volvo 850): the years say it all. */
    generation: z.string(),
    years: yearRange,
    markets: z.array(z.enum(MARKETS)).min(1),
    body: z.array(text).min(1),
    engines: z.array(engineSchema).min(1),
    strengths: z.array(text),
    problems: z.array(modelProblemSchema),
    buying_tips: z.array(text).default([]),
    /**
     * A generation on sale too briefly for problems to be known (owner, 2026-12-21): it can be picked and gets the
     * model-aware inspection, but lists no problems and no strengths. Never invent problems for it.
     */
    too_new: z.boolean().optional(),
    /**
     * Added so the generation can be picked (name, years, engines), but its problems aren't drafted yet: shown like a
     * car without a model page ("we don't have known problems for this model yet"). Mechanic review.
     */
    not_listed: z.boolean().optional(),
    /**
     * Every car this page covers, when it's more than one (VW up! / Skoda Citigo / Seat Mii; Mercedes A-Class / GLA):
     * its own make, name, generation code and years, spelled as in data/catalog.json; `engines` when only some apply.
     */
    names: z
      .array(z.object({ make: text, model: text, generation: z.string(), years: yearRange, engines: z.array(id).min(1).optional() }))
      .min(1)
      .optional(),
    /** Added or changed after the first data round: shown in the mechanic review list (e.g. "2026-12 sweep"). */
    review: z.string().optional(),
    vin: z
      .object({
        wmi: z.array(z.string().regex(/^[A-HJ-NPR-Z0-9]{3}$/)).min(1),
        model_codes: z.array(z.string().regex(/^[A-HJ-NPR-Z0-9]{2}$/)).optional(),
      })
      .optional(),
  })
  .refine((m) => (m.too_new || m.not_listed ? m.problems.length === 0 : m.problems.length > 0 && m.strengths.length > 0), {
    message: 'a model page lists problems and strengths, unless it is too_new or not_listed (then it lists no problems)',
  });

export const modelsFileSchema = z.object({
  _meta: z.object({ version: z.number().int(), note: z.string() }),
  models: z.array(modelSchema).min(1),
});

export const causeSchema = z.object({
  text,
  likelihood: z.enum(LIKELIHOODS),
  diy_check: z.string().optional(),
  repair_cost_id: id.nullable().optional(),
});

export const obdCodeSchema = z.object({
  code: z.string().regex(/^[PCBU][0-3][0-9A-F]{3}$/, 'OBD-II code like P0301'),
  title: text,
  system: text,
  severity: z.enum(SEVERITIES),
  /** ok = keep driving and get it checked; caution = short gentle trips only; stop = don't drive. */
  drive: z.enum(['ok', 'caution', 'stop']),
  /** Said instead of the usual line under "Drive gently…", where that line would be wrong (a soot filter wants a longer drive). */
  advice: text.optional(),
  causes: z.array(causeSchema).min(1),
  notes: z.string().optional(),
});

export const obdFileSchema = z.object({
  _meta: z.object({ version: z.number().int(), note: z.string() }),
  codes: z.array(obdCodeSchema).min(1),
});

export const symptomOptionSchema = z
  .object({ label: text, next: id.optional(), outcome: id.optional() })
  .refine((o) => !!o.next !== !!o.outcome, { message: 'an option needs exactly one of next / outcome' });

export const symptomSchema = z.object({
  id,
  title: text,
  category: text,
  /** Shown on the symptom card before any question (e.g. smoke from the hood → stop now). */
  urgency_hint: z.enum(['stop_now', 'soon', 'monitor']).optional(),
  questions: z.array(z.object({ id, text, options: z.array(symptomOptionSchema).min(2) })).min(1),
  outcomes: z
    .array(
      z.object({
        id,
        title: text,
        urgency: z.enum(['stop_now', 'soon', 'monitor']),
        /** Said instead of the usual line of that urgency. */
        advice: text.optional(),
        causes: z.array(causeSchema).min(1),
        /** What turns "you can still drive" into "stop at once". Never hidden among the reasons to see a mechanic. */
        stop_if: z.array(text).optional(),
        see_mechanic_if: z.array(text).default([]),
        /** Why a mechanic is needed whatever you find (used instead of "see a mechanic if…"). */
        see_mechanic: text.optional(),
      }),
    )
    .min(1),
});

export const symptomsFileSchema = z.object({
  _meta: z.object({ version: z.number().int(), note: z.string() }),
  symptoms: z.array(symptomSchema).min(1),
});

export type Engine = z.infer<typeof engineSchema>;
export type ModelProblem = z.infer<typeof modelProblemSchema>;
export type CarModel = z.infer<typeof modelSchema>;
export type ModelsFile = z.infer<typeof modelsFileSchema>;
export type Cause = z.infer<typeof causeSchema>;
export type ObdCode = z.infer<typeof obdCodeSchema>;
export type ObdFile = z.infer<typeof obdFileSchema>;
export type Symptom = z.infer<typeof symptomSchema>;
export type SymptomsFile = z.infer<typeof symptomsFileSchema>;

function dupes(ids: string[]): string[] {
  const seen = new Set<string>();
  const out = new Set<string>();
  for (const x of ids) (seen.has(x) ? out : seen).add(x);
  return [...out];
}

/**
 * Validates the knowledge files, including references into repair_costs.json and the complaint groups of
 * inspection_checklist.json. Returns human-readable problems (empty = valid).
 */
export function validateKnowledge(
  raw: { models: unknown; obd: unknown; symptoms: unknown },
  refs: { repairCostIds: ReadonlySet<string>; complaintGroups: ReadonlySet<string> },
): string[] {
  const problems: string[] = [];
  const parsed = {
    'models.json': modelsFileSchema.safeParse(raw.models),
    'obd_codes.json': obdFileSchema.safeParse(raw.obd),
    'symptoms.json': symptomsFileSchema.safeParse(raw.symptoms),
  };
  for (const [name, r] of Object.entries(parsed)) {
    if (!r.success) for (const issue of r.error.issues.slice(0, 20)) problems.push(`${name}: ${issue.path.join('.')}: ${issue.message}`);
  }
  const m = parsed['models.json'];
  const o = parsed['obd_codes.json'];
  const sy = parsed['symptoms.json'];
  const checkCost = (where: string, cost: string | null | undefined) => {
    if (cost && !refs.repairCostIds.has(cost)) problems.push(`${where}: repair_cost_id "${cost}" is missing from repair_costs.json`);
  };

  if (m.success) {
    for (const d of dupes(m.data.models.map((x) => x.id))) problems.push(`models.json: duplicate model id ${d}`);
    for (const model of m.data.models) {
      const where = `models.json ${model.id}`;
      if (model.years[0] > model.years[1]) problems.push(`${where}: years out of order`);
      const engineIds = new Set(model.engines.map((e) => e.id));
      for (const e of model.engines) {
        if (e.years && (e.years[0] > e.years[1] || e.years[0] < model.years[0] || e.years[1] > model.years[1])) {
          problems.push(`${where}.${e.id}: engine years outside the model's years`);
        }
      }
      for (const n of model.names ?? []) {
        if (n.years[0] > n.years[1]) problems.push(`${where}: ${n.make} ${n.model}: years out of order`);
        for (const e of n.engines ?? []) if (!engineIds.has(e)) problems.push(`${where}: ${n.make} ${n.model}: unknown engine "${e}"`);
      }
      for (const d of dupes(model.engines.map((e) => e.id))) problems.push(`${where}: duplicate engine id ${d}`);
      for (const d of dupes(model.problems.map((p) => p.id))) problems.push(`${where}: duplicate problem id ${d}`);
      for (const p of model.problems) {
        for (const c of p.cars ?? []) {
          if (!model.names?.some((n) => n.model === c)) problems.push(`${where}.${p.id}: "${c}" is not a car on this page`);
        }
        for (const e of p.engines) if (e !== 'all' && !engineIds.has(e)) problems.push(`${where}.${p.id}: unknown engine "${e}"`);
        if (p.engines.includes('all') && p.engines.length > 1)
          problems.push(`${where}.${p.id}: "all" must not be combined with engine ids`);
        // A page can cover a car that was sold later than its first one (the Audi 80 page and the Cabriolet).
        const spans = model.names?.map((n) => n.years) ?? [model.years];
        if (p.years && (p.years[0] > p.years[1] || !spans.some((y) => p.years![0] <= y[1] && p.years![1] >= y[0]))) {
          problems.push(`${where}.${p.id}: years outside the model's years`);
        }
        if (p.complaint_group && !refs.complaintGroups.has(p.complaint_group))
          problems.push(`${where}.${p.id}: unknown complaint_group "${p.complaint_group}"`);
        checkCost(`${where}.${p.id}`, p.repair_cost_id);
      }
    }
  }

  if (o.success) {
    for (const d of dupes(o.data.codes.map((c) => c.code))) problems.push(`obd_codes.json: duplicate code ${d}`);
    for (const c of o.data.codes) c.causes.forEach((cause) => checkCost(`obd_codes.json ${c.code}`, cause.repair_cost_id));
  }

  if (sy.success) {
    for (const d of dupes(sy.data.symptoms.map((x) => x.id))) problems.push(`symptoms.json: duplicate symptom id ${d}`);
    for (const s of sy.data.symptoms) {
      const where = `symptoms.json ${s.id}`;
      const qIds = new Set(s.questions.map((q) => q.id));
      const oIds = new Set(s.outcomes.map((x) => x.id));
      for (const q of s.questions) {
        for (const opt of q.options) {
          if (opt.next && !qIds.has(opt.next)) problems.push(`${where}.${q.id}: next "${opt.next}" is not a question`);
          if (opt.next === q.id) problems.push(`${where}.${q.id}: option loops to itself`);
          if (opt.outcome && !oIds.has(opt.outcome)) problems.push(`${where}.${q.id}: outcome "${opt.outcome}" is missing`);
        }
      }
      // Every outcome reachable, every question after the first reachable, no cycles.
      const reachedQ = new Set<string>([s.questions[0].id]);
      const reachedO = new Set<string>();
      const stack = [s.questions[0].id];
      const onPath = new Map<string, number>();
      const visit = (qid: string, depth: number) => {
        if (depth > 50) {
          problems.push(`${where}: question flow is too deep or loops`);
          return;
        }
        const q = s.questions.find((x) => x.id === qid);
        if (!q) return;
        onPath.set(qid, depth);
        for (const opt of q.options) {
          if (opt.outcome) reachedO.add(opt.outcome);
          if (opt.next) {
            if (onPath.has(opt.next)) problems.push(`${where}: loop at "${opt.next}"`);
            else {
              reachedQ.add(opt.next);
              visit(opt.next, depth + 1);
            }
          }
        }
        onPath.delete(qid);
      };
      visit(stack[0], 0);
      for (const q of s.questions) if (!reachedQ.has(q.id)) problems.push(`${where}: question "${q.id}" is unreachable`);
      for (const out of s.outcomes) {
        if (!reachedO.has(out.id)) problems.push(`${where}: outcome "${out.id}" is unreachable`);
        out.causes.forEach((c) => checkCost(`${where}.${out.id}`, c.repair_cost_id));
      }
    }
  }
  return problems;
}
