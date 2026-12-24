// Dev-only "direct" vehicle client: the phone calls NHTSA itself with the shared lookup code. See mode.ts.
import { COMPLAINT_KEYWORD_GROUPS } from '../data/seed';
import {
  COMPLAINTS_TIMEOUT_MS,
  NhtsaError,
  getComplaints,
  getVehicleReport,
  listMakes,
  listModels,
  makeHttpGet,
  type HttpGet,
} from '../vehicle/nhtsa';
import { ApiError, type VehicleClient } from './types';

let http: HttpGet | null = null;
const getHttp = () => (http ??= makeHttpGet(fetch));

function mapError(e: unknown): never {
  if (e instanceof NhtsaError) throw new ApiError(e.code, e.message);
  throw new ApiError('network', 'No connection. Check your internet and try again.');
}

export const directVehicleClient: VehicleClient = {
  getReport: (lookup) =>
    getVehicleReport(getHttp(), 'vin' in lookup ? { vin: lookup.vin } : { ...lookup, powertrain: lookup.powertrainHint }).catch(mapError),
  getComplaints: (ask) => getComplaints(makeHttpGet(fetch, COMPLAINTS_TIMEOUT_MS), ask, COMPLAINT_KEYWORD_GROUPS).catch(mapError),
  listMakes: async (year) => (await listMakes(getHttp(), year).catch(mapError)).names,
  listModels: async (year, make) => (await listModels(getHttp(), year, make).catch(mapError)).names,
};
