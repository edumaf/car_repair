// Opening a car's inspection, quick (10 checks) or full, with the free plan's limit. Used by the car report and the
// selling plan.
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { track } from '@/analytics/analytics';
import { flattenChecklist, progress } from '@/core/checklist/buildChecklist';
import { quickEntries } from '@/core/checklist/quickCheck';
import { freeCheck, monthOf, type FreeChecks } from '@/core/limits';
import type { Answer } from '@/core/types';
import { checklistForCar, knowledgeOfCar } from '@/core/verdict/carVerdict';
import { confirmedAnswers, getAnswers } from '@/db/answersRepository';
import { META, getMeta, setMeta } from '@/db/appMeta';
import { carTitle, getCar, type CarRecord } from '@/db/carsRepository';
import { getDb, saveFlag } from '@/db/db';
import { inspectionKeys } from '@/hooks/useInspection';
import { usePremium } from '@/hooks/usePremium';
import { router } from '@/navigation';
import { getFlags } from '@/state/appFlags';

export type CheckMode = 'quick' | 'full';

export interface CheckProgress {
  answers: Record<string, Answer>;
  full: { checked: number; total: number };
  quick: { checked: number; total: number };
  /** The quick check is still worth offering: not finished, and nothing outside it answered yet. */
  offerQuick: boolean;
}

/** How far this car's checks are (null while the car or its answers load). */
export function useCheckProgress(car: CarRecord | null | undefined): CheckProgress | null {
  const id = car?.id ?? '';
  const saved = useQuery({ queryKey: inspectionKeys.answers(id), queryFn: () => getAnswers(getDb(), id), enabled: !!car });
  return useMemo(() => {
    if (!car || !saved.data) return null;
    const known = knowledgeOfCar(car);
    const sections = checklistForCar(car, known);
    const answers = confirmedAnswers(saved.data);
    const full = progress(flattenChecklist(sections), answers);
    const quick = progress(quickEntries(sections, car, known.topGroups), answers);
    return {
      answers,
      full: { checked: full.checked, total: full.total },
      quick: { checked: quick.checked, total: quick.total },
      offerQuick: quick.touched < quick.total && full.touched === quick.touched,
    };
  }, [car, saved.data]);
}

export function useStartInspection(car: CarRecord | null | undefined) {
  const premium = usePremium();
  return async (mode: CheckMode, checked: number) => {
    if (!car) return;
    if (!premium) {
      // Free: one car a month (core/limits.ts).
      const saved = await getMeta(getDb(), META.freeChecks);
      const used = saved ? (JSON.parse(saved) as FreeChecks) : null;
      const now = new Date();
      const { free, takes } = freeCheck(used, car.id, now);
      if (!free) {
        // Say which car had this month's, so the paywall isn't a surprise.
        const last = await getCar(getDb(), used!.cars[used!.cars.length - 1]);
        router.push({ pathname: '/paywall', params: { placement: 'second_inspection', freeCar: last ? carTitle(last) : '' } });
        return;
      }
      if (takes) await setMeta(getDb(), META.freeChecks, JSON.stringify({ month: monthOf(now), cars: [...(used?.cars ?? []), car.id] }));
    }
    if (checked === 0) {
      track(mode === 'quick' ? 'quick_check_started' : 'inspection_started', {});
      if (getFlags().quickFirst !== (mode === 'quick')) await saveFlag('quickFirst', mode === 'quick'); // first in line next time
    }
    router.push({ pathname: '/car/[id]/inspect', params: { id: car.id, mode } });
  };
}
