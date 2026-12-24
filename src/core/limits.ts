// The free plan (owner, 2026-12-24): every calendar month one car's full check, with 10 AI photo checks. A car that had its
// free check stays free. The server counts what costs money (AI photos); this only decides what the app offers.
import type { Side } from './side';

export const FREE_PHOTO_CHECKS_PER_MONTH = 10;

export type PaywallPlacement = 'first_report' | 'second_inspection' | 'photo_limit' | 'premium_feature';

/** Kept in app_meta. */
export interface FreeChecks {
  /** "2026-12": the month the last car took its free check in. */
  month: string;
  /** Every car that had one, the last one at the end. */
  cars: string[];
}

export const monthOf = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
/** When the free checks start again: the first of next month. */
export const nextFreeDay = (now: Date): Date => new Date(now.getFullYear(), now.getMonth() + 1, 1);

/** Can this car be checked for free? `takes`: it uses up this month's free check. */
export function freeCheck(used: FreeChecks | null, carId: string, now: Date): { free: boolean; takes: boolean } {
  if (used?.cars.includes(carId)) return { free: true, takes: false };
  const free = used?.month !== monthOf(now);
  return { free, takes: free };
}

/** `usedThisMonth`: AI photo checks of all cars since the first of the month. */
export function canRunPhotoCheck(premium: boolean, usedThisMonth: number): boolean {
  return premium || usedThisMonth < FREE_PHOTO_CHECKS_PER_MONTH;
}

/** Paywall headline for what the person is doing: buying, or selling their own car. */
export const paywallHeadline = (side: Side): string =>
  side === 'sell' ? 'Know your car before the buyer does' : 'Check every car before you hand over the money';
