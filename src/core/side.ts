// The two halves of the garage (owner, 2026-12-22, instead of questions at the start): cars you may buy, and cars that
// are yours. A dealer uses both: a car moves over once it's bought. Pure TS.
import { isMine } from './deal/deal';
import type { Car } from './types';

export const SIDES = ['buy', 'sell'] as const;
export type Side = (typeof SIDES)[number];

export const sideFrom = (saved: string | null | undefined): Side => SIDES.find((s) => s === saved) ?? 'buy';

/** Which half a car is in: bought, for sale or sold → "Selling"; anything else → "Buying". */
export const sideOf = (car: Pick<Car, 'status' | 'purpose' | 'soldPrice' | 'soldOn'>): Side => (isMine(car) ? 'sell' : 'buy');
