// What was spent on each car. One query for all of them: the garage adds them up, a car's page takes its own.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Cost } from '@/core/deal/deal';
import { addCost, costsByCar, deleteCost } from '@/db/costsRepository';
import { getDb } from '@/db/db';

import { carKeys } from './useCars';

const COSTS_KEY = [...carKeys.all, 'costs'] as const;

export const useAllCosts = () => useQuery({ queryKey: COSTS_KEY, queryFn: () => costsByCar(getDb()) });

export function useCosts(carId: string) {
  const qc = useQueryClient();
  const all = useAllCosts();
  const onSuccess = () => qc.invalidateQueries({ queryKey: COSTS_KEY });
  const add = useMutation({ mutationFn: (c: Omit<Cost, 'id'>) => addCost(getDb(), carId, c), onSuccess });
  const remove = useMutation({ mutationFn: (id: string) => deleteCost(getDb(), id), onSuccess });
  return { isPending: all.isPending, costs: all.data?.[carId] ?? [], add, remove };
}
