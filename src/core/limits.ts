// Free tier (CLAUDE.md §9). Enforced locally for now; the server (/quota) becomes the source of truth for anything
// that costs money (photo checks, screenshots) once the backend exists.
import type { Side } from './side';

export const FREE_PHOTO_CHECKS_PER_INSPECTION = 10;

export type PaywallPlacement = 'first_report' | 'second_inspection' | 'photo_limit' | 'premium_feature';

/** Can this car be inspected for free? Only the first inspected car is free (lifetime). */
export function canInspectFree(freeCarId: string | null, carId: string): boolean {
  return freeCarId === null || freeCarId === carId;
}

export function canRunPhotoCheck(premium: boolean, photoChecksForCar: number): boolean {
  return premium || photoChecksForCar < FREE_PHOTO_CHECKS_PER_INSPECTION;
}

/** Paywall headline for what the person is doing: buying, or selling their own car. */
export const paywallHeadline = (side: Side): string =>
  side === 'sell' ? 'Know your car before the buyer does' : 'Check every car before you hand over the money';
