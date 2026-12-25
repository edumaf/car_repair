// Comparables for a car and the price check result (CLAUDE.md §6.7).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { isMine, priceWanted } from '@/core/deal/deal';
import { priceCheck } from '@/core/price/priceCheck';
import { addComparable, deleteComparable, listComparables, type ComparableRecord } from '@/db/comparablesRepository';
import { getDb } from '@/db/db';

import { carKeys, useCar } from './useCars';

export const comparableKeys = { car: (carId: string) => ['comparables', carId] as const };

export function usePriceCheck(carId: string) {
  const qc = useQueryClient();
  const car = useCar(carId);
  const comps = useQuery({ queryKey: comparableKeys.car(carId), queryFn: () => listComparables(getDb(), carId) });
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: comparableKeys.car(carId) });
    qc.invalidateQueries({ queryKey: carKeys.all }); // garage and compare verdicts use the comparables too
  };
  const add = useMutation({ mutationFn: (c: Omit<ComparableRecord, 'id'>) => addComparable(getDb(), carId, c), onSuccess: invalidate });
  const remove = useMutation({ mutationFn: (id: string) => deleteComparable(getDb(), id), onSuccess: invalidate });
  // For the user's own car it's their price against the market; for the others, what the seller asks.
  const price = car.data ? ((isMine(car.data) ? priceWanted(car.data) : null) ?? car.data.askingPrice) : null;
  const result =
    car.data && comps.data ? priceCheck({ askingPrice: price, mileage: car.data.mileage, year: car.data.year }, comps.data) : null;
  return { car, comps, add, remove, result };
}
