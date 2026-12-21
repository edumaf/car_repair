// A vehicle report for cars outside NHTSA's coverage: the decode comes from what the user confirmed in our model
// database (or typed), and recall/complaint sections are marked "not available for this market".
import type { CarModel, Engine } from '../data/knowledgeSchema';
import type { Powertrain } from '../types';
import type { VehicleReport } from '../vehicle/types';
import { isFuelOnlyEngine } from './matchModels';

export function manualReport(
  input:
    | {
        model: CarModel;
        engine: Engine | null;
        year: number | null;
        vin: string | null;
        body?: string | null;
        /** Fuel the user picked when the engine is "Not sure" and the model's engines use different fuels. */
        powertrain?: Powertrain | null;
        /** For pages that cover several names ("Hyundai / Kia", "3008 / 5008"): the ones the user picked. */
        makeName?: string | null;
        modelName?: string | null;
      }
    | {
        make: string;
        modelName: string;
        year: number | null;
        powertrain: Powertrain;
        vin: string | null;
        body?: string | null;
        engineDesc?: string | null;
      },
  now: number = Date.now(),
): VehicleReport {
  const fromDb = 'model' in input;
  return {
    decode: {
      vin: input.vin,
      year: input.year,
      make: fromDb ? (input.makeName ?? input.model.make) : input.make,
      model: fromDb ? (input.modelName ?? input.model.model) : input.modelName,
      trim: fromDb ? input.model.generation || null : null,
      // The body the user picked when the model came in several; else the model page's first (or none).
      body: input.body ?? (fromDb ? input.model.body[0] : null),
      powertrain: fromDb ? (input.engine?.fuel ?? input.powertrain ?? input.model.engines[0].fuel) : input.powertrain,
      // A fuel-only choice ("Diesel") isn't an engine: the fuel is saved as the powertrain.
      engineDesc: fromDb ? (input.engine && !isFuelOnlyEngine(input.engine.name) ? input.engine.name : null) : (input.engineDesc ?? null),
      drive: null,
      plantCountry: null,
      decodeWarnings: [],
    },
    recalls: null,
    complaints: null,
    safety: null,
    coverage: 'none',
    fetchedAt: now,
  };
}
