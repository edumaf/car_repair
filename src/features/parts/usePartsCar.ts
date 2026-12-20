// The car the parts screens show: a saved car (carId) or one picked in the parts picker (route params).
// The Manual / Automatic answer is remembered per car in app_meta, shared by the parts home and category pages.
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getModel } from '@/core/data/knowledge';
import { gearboxMetaKey, LAST_PARTS_CAR_KEY, parseGearbox, parseStoredPartsCar, partsCarFromParams, partsCarFromSaved, partsCarToParams } from '@/core/parts/params';
import type { Gearbox, PartsCar } from '@/core/parts/parts';
import { getMeta, setMeta } from '@/db/appMeta';
import { getDb } from '@/db/db';
import { useCar } from '@/hooks/useCars';

export type PartsRouteParams = { carId?: string } & Record<string, string | undefined>;

export function usePartsCar(p: PartsRouteParams) {
  const saved = useCar(p.carId);
  const car: PartsCar | null = p.carId
    ? saved.data
      ? partsCarFromSaved(saved.data, saved.data.modelId ? getModel(saved.data.modelId)?.body[0] : null)
      : null
    : partsCarFromParams(p);
  const key = car ? gearboxMetaKey(car, p.carId) : null;
  const qc = useQueryClient();
  const stored = useQuery({ queryKey: ['meta', key], queryFn: async () => (await getMeta(getDb(), key!)) ?? '', enabled: !!key });
  const setGearbox = async (g: Gearbox) => {
    if (!key) return;
    qc.setQueryData(['meta', key], g ?? '');
    await setMeta(getDb(), key, g ?? '');
  };
  return {
    car,
    loading: !!p.carId && saved.isPending,
    gearbox: parseGearbox(stored.data),
    setGearbox,
  };
}

/** The last car picked in the parts picker, so "Parts for my car" opens straight to it next time. */
export function useLastPartsCar() {
  return useQuery({ queryKey: ['meta', LAST_PARTS_CAR_KEY], queryFn: async () => parseStoredPartsCar(await getMeta(getDb(), LAST_PARTS_CAR_KEY)) });
}

export async function saveLastPartsCar(car: PartsCar, qc: ReturnType<typeof useQueryClient>): Promise<void> {
  await setMeta(getDb(), LAST_PARTS_CAR_KEY, JSON.stringify(partsCarToParams(car)));
  qc.setQueryData(['meta', LAST_PARTS_CAR_KEY], car);
}
