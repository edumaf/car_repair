// Refreshing a car's report: a part NHTSA couldn't give this time keeps what we already had.
import type { VehicleReport } from './types';

export function mergeReport(saved: VehicleReport | null, fresh: VehicleReport): VehicleReport {
  if (!saved || fresh.coverage === 'none') return fresh;
  const { incomplete = [], ...rest } = fresh;
  // Without all of NHTSA's names for the car it may have found fewer recalls than last time.
  const keepRecalls =
    !fresh.recalls || (incomplete.includes('names') && !!saved.recalls && saved.recalls.length >= fresh.recalls.length);
  const left = incomplete.filter((part) =>
    part === 'safety' ? !saved.safety : !keepRecalls || !saved.recalls || !!saved.incomplete?.includes('names'),
  );
  return {
    ...rest,
    recalls: keepRecalls ? saved.recalls : fresh.recalls,
    complaints: fresh.complaints ?? saved.complaints,
    safety: fresh.safety ?? saved.safety,
    ...(left.length ? { incomplete: left } : {}),
  };
}
