// One car's verdict from everything we know about it: its answers, its listing and its price against similar ones.
// Every screen that shows a verdict (verdict, garage, compare, share card) works it out here from the current data,
// so they always agree. The verdict saved with the car only says the user has seen one. Pure TS.
import { buildChecklist, flattenChecklist, type ChecklistSection } from '../checklist/buildChecklist';
import type { CarModel, ModelProblem } from '../data/knowledgeSchema';
import { recallCountOf } from '../europe/europe';
import { listingFlagsForCar } from '../listing/fieldFlags';
import type { ListingFlagMatch } from '../listing/matchListingFlags';
import { engineOfCar, modelComplaintGroups, modelOfCar, problemsFor } from '../models/matchModels';
import { priceCheck, type Comparable, type PriceCheckResult } from '../price/priceCheck';
import type { Answer, Car, Verdict } from '../types';
import { topComplaintGroups } from '../vehicle/normalize';
import type { VehicleReport } from '../vehicle/types';
import { computeVerdict, type VerdictResult } from './verdict';

export type AssessedCar = Pick<
  Car,
  'make' | 'model' | 'year' | 'powertrain' | 'engineDesc' | 'modelId' | 'engineId' | 'askingPrice' | 'mileage' | 'listingText'
> &
  Partial<Pick<Car, 'purpose'>> & { report: VehicleReport | null };

export interface CarKnowledge {
  model: CarModel | undefined;
  /** The model page's problems for this car's engine and year. */
  problems: ModelProblem[];
  /** The areas owners complain about most (NHTSA). */
  reported: string[];
  /** Known problem areas: the ones owners report, then the ones the model page lists. */
  topGroups: string[];
}

export function knowledgeOfCar(car: AssessedCar): CarKnowledge {
  const model = modelOfCar(car);
  const engineId = engineOfCar(car, model)?.id ?? null;
  const reported = topComplaintGroups(car.report?.complaints ?? null);
  return {
    model,
    problems: model ? problemsFor(model, engineId, car.year, car.powertrain).relevant : [],
    reported,
    topGroups: [...new Set([...reported, ...modelComplaintGroups(model, engineId, car.year, car.powertrain)])],
  };
}

export const checklistForCar = (
  car: AssessedCar,
  known: Pick<CarKnowledge, 'reported' | 'problems'> = knowledgeOfCar(car),
): ChecklistSection[] => buildChecklist(car, known.reported, known.problems);

export interface CarAssessment {
  result: VerdictResult;
  price: PriceCheckResult;
  listing: ListingFlagMatch[];
}

export function assessCar(
  car: AssessedCar,
  answers: Readonly<Record<string, Answer | undefined>>,
  comps: readonly Comparable[],
): CarAssessment {
  const known = knowledgeOfCar(car);
  const price = priceCheck({ askingPrice: car.askingPrice, mileage: car.mileage, year: car.year }, comps);
  const listing = listingFlagsForCar(car, price);
  const result = computeVerdict({
    items: flattenChecklist(checklistForCar(car, known)).map((e) => e.item),
    answers,
    openRecallCount: recallCountOf(car) ?? 0,
    topComplaintGroups: known.topGroups,
    listingFlags: listing.map((m) => m.flag),
    pricePosition: price.position,
  });
  return { result, price, listing };
}

/**
 * Is the verdict the next thing to look at in the garage? Once the user has seen a real verdict, or has done every
 * check; until then the garage offers to continue the inspection.
 */
export function verdictIsNext(savedVerdict: string | null, now: Verdict, progress: { checked: number; total: number }): boolean {
  if (now === 'INCOMPLETE') return false;
  return (!!savedVerdict && savedVerdict !== 'INCOMPLETE') || (progress.total > 0 && progress.checked === progress.total);
}
