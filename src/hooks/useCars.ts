// React Query hooks over the local cars table. Reads are cached; every write invalidates the car lists.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type CarPatch, createCar, deleteCar, getCar, listCars, type NewCar, updateCar } from '@/db/carsRepository';
import { photosOfCar } from '@/db/answersRepository';
import { getDb, saveSide } from '@/db/db';
import { deletePhotoFile } from '@/media/photos';
import { sideOf } from '@/core/side';
import { getListingDraft, setListingDraft } from '@/state/listingDraft';

export const carKeys = {
  all: ['cars'] as const,
  one: (id: string) => ['cars', id] as const,
};

/** What moves a car between the two halves of the garage. */
const MOVES = ['status', 'purpose', 'soldPrice', 'soldOn'] as const;

export function useCars() {
  return useQuery({ queryKey: carKeys.all, queryFn: () => listCars(getDb()) });
}

export function useCar(id: string | undefined) {
  return useQuery({ queryKey: carKeys.one(id ?? ''), queryFn: () => getCar(getDb(), id as string), enabled: !!id });
}

export function useCreateCar() {
  const qc = useQueryClient();
  return useMutation({
    // An ad checked just before adding the car goes with it.
    mutationFn: (input: NewCar) => createCar(getDb(), { listingText: getListingDraft()?.text ?? null, ...input }),
    onSuccess: async (_, input) => {
      setListingDraft(null);
      await saveSide(input.purpose === 'sell' ? 'sell' : 'buy'); // the garage opens where the new car is
      return qc.invalidateQueries({ queryKey: carKeys.all });
    },
  });
}

export function useUpdateCar(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: CarPatch) => updateCar(getDb(), id, patch),
    onSuccess: async (_, patch) => {
      // Bought, sold or put back: the garage opens on the half where the car is now.
      if (MOVES.some((k) => patch[k] !== undefined)) {
        const car = await getCar(getDb(), id);
        if (car) await saveSide(sideOf(car));
      }
      return qc.invalidateQueries({ queryKey: carKeys.all });
    },
  });
}

export function useDeleteCar() {
  const qc = useQueryClient();
  return useMutation({
    // The car's photos are files next to the database: they go with it.
    mutationFn: async (id: string) => {
      const own = (await getCar(getDb(), id))?.photoUri;
      const photos = [...(await photosOfCar(getDb(), id)), ...(own ? [own] : [])];
      await deleteCar(getDb(), id);
      photos.forEach(deletePhotoFile);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: carKeys.all }),
  });
}
