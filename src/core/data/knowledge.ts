// Typed access to the knowledge files (CLAUDE.md §20): model database, OBD-II codes, symptom flows.
// Add new data/models/*.json files to MODEL_FILES (a test fails if one is missing).
import obdJson from '../../../data/obd_codes.json';
import symptomsJson from '../../../data/symptoms.json';
import asiaUs from '../../../data/models/asia_us.json';
import classic from '../../../data/models/classic.json';
import fordGerman from '../../../data/models/ford_german.json';
import frenchOpel from '../../../data/models/french_opel.json';
import vwGroup from '../../../data/models/vw_group.json';
import type { CarModel, ModelsFile, ObdCode, ObdFile, Symptom, SymptomsFile } from './knowledgeSchema';

/** File name (without .json) → contents. Keep in sync with data/models/. */
export const MODEL_FILES: Record<string, unknown> = {
  vw_group: vwGroup,
  french_opel: frenchOpel,
  ford_german: fordGerman,
  asia_us: asiaUs,
  classic,
};

const modelFiles = Object.values(MODEL_FILES) as ModelsFile[];

export const rawKnowledge = {
  models: { _meta: { version: 1, note: 'merged' }, models: modelFiles.flatMap((f) => f.models) } as unknown,
  obd: obdJson as unknown,
  symptoms: symptomsJson as unknown,
};

/** The model files were last updated in this year: a page that ends in it is still on sale. */
export const LISTED_UNTIL = 2026;

/**
 * Keeps cars that are still on sale up to date when the year changes: without it, every "2020–now" would stop at
 * 2026 on January 1 and an empty "2027" row would show up next to each page. A generation already replaced by a
 * newer page stays as it is (Clio 5, next to the Clio 6).
 */
export function keepYearsCurrent(models: readonly CarModel[], thisYear: number): readonly CarModel[] {
  if (thisYear <= LISTED_UNTIL) return models;
  const newest = new Map<string, number>();
  for (const m of models) newest.set(`${m.make}|${m.model}`, Math.max(m.years[0], newest.get(`${m.make}|${m.model}`) ?? 0));
  const roll = <T extends { years?: [number, number] }>(x: T): T =>
    x.years?.[1] === LISTED_UNTIL ? { ...x, years: [x.years[0], thisYear] } : x;
  return models.map((m) => {
    // Badge twins have their own years: the Suzuki Across is still sold, the RAV4 it comes from isn't.
    const names = m.names?.some((n) => n.years[1] === LISTED_UNTIL) ? { names: m.names.map(roll) } : {};
    const replaced = m.years[0] < LISTED_UNTIL && newest.get(`${m.make}|${m.model}`) === LISTED_UNTIL;
    if (m.years[1] !== LISTED_UNTIL || replaced) return names.names ? { ...m, ...names } : m;
    return { ...roll(m), engines: m.engines.map(roll), problems: m.problems.map(roll), ...names };
  });
}

export const MODELS: readonly CarModel[] = keepYearsCurrent(
  modelFiles.flatMap((f) => f.models),
  new Date().getFullYear(),
);
export const OBD_CODES: readonly ObdCode[] = (obdJson as unknown as ObdFile).codes;
export const SYMPTOMS: readonly Symptom[] = (symptomsJson as unknown as SymptomsFile).symptoms;

const modelsById = new Map(MODELS.map((m) => [m.id, m]));
const codesById = new Map(OBD_CODES.map((c) => [c.code, c]));
const symptomsById = new Map(SYMPTOMS.map((s) => [s.id, s]));

export const getModel = (id: string) => modelsById.get(id);
export const getObdCode = (code: string) => codesById.get(code.trim().toUpperCase());
export const getSymptom = (id: string) => symptomsById.get(id);
