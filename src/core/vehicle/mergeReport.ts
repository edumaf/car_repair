// Refreshing a car's report: a part NHTSA couldn't give this time keeps what we already had.
import type { VehicleReport } from './types';

export function mergeReport(saved: VehicleReport | null, fresh: VehicleReport): VehicleReport {
  if (!saved || fresh.coverage === 'none') return fresh;
  return {
    ...fresh,
    recalls: fresh.recalls ?? saved.recalls,
    complaints: fresh.complaints ?? saved.complaints,
    safety: fresh.safety ?? saved.safety,
  };
}
