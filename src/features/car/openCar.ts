// Opens a car's inspection, verdict, selling plan or money with the car report underneath, so Back always lands on the report (with the
// car's year, engine, recalls and known problems) instead of the Garage. Owner, phone test 2026-11-25.
import { router } from '@/navigation';

const STEP = { inspect: '/car/[id]/inspect', verdict: '/car/[id]/verdict', sell: '/car/[id]/sell', money: '/car/[id]/money' } as const;

/** `quick`: carry on with the quick check instead of the full inspection. */
export function openCarStep(id: string, step: keyof typeof STEP, quick = false): void {
  router.push({ pathname: '/car/[id]', params: { id } });
  router.push({ pathname: STEP[step], params: quick ? { id, mode: 'quick' } : { id } });
}
