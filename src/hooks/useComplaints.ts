// The owner complaints of a report load on their own: NHTSA needs up to half a minute for a popular car, and the rest
// of the report shouldn't wait for them. React Query keeps one request going from the "add a car" page to the car's page.
import { useQuery } from '@tanstack/react-query';

import { vehicleClient } from '@/core/api/clients';
import type { VehicleReport } from '@/core/vehicle/types';

export function useComplaints(report: VehicleReport | null | undefined) {
  const ask = report?.complaintsAsk;
  const { data, isError, refetch } = useQuery({
    queryKey: ['complaints', ask],
    queryFn: () => vehicleClient.getComplaints(ask!),
    enabled: !!ask,
    staleTime: 3_600_000,
  });
  return {
    /** The complaints, once they arrived. */
    complaints: ask ? (data ?? null) : null,
    loading: !!ask && !data && !isError,
    retry: ask && isError ? refetch : null,
  };
}

/** The report with its complaints in it: nothing left to ask for. */
export function withComplaints(report: VehicleReport, complaints: NonNullable<VehicleReport['complaints']>): VehicleReport {
  const { complaintsAsk: _, ...rest } = report;
  return { ...rest, complaints };
}
