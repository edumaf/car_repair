// Price check against comparable listings the user entered (CLAUDE.md §6.7). Pure maths on the user's own
// numbers; never a price from the LLM.
//
// ≥ 3 comparables with mileage (and the car's mileage known): least-squares fit price ≈ a + b·mileage over the
// comparables (same model, ±1 year when years are known), predicted price at this car's mileage, and a fair range of
// ± max(residual standard deviation, 5% of the predicted price). Otherwise: min / median / max only.
import type { PricePosition } from '../types';

export interface Comparable {
  price: number;
  mileage: number | null;
  year: number | null;
}

export interface PriceCheckResult {
  position: PricePosition;
  /** With ≥ 3 usable comps: the fitted price at this car's mileage and a residual-based band around it. */
  predicted: number | null;
  fairRange: { low: number; high: number } | null;
  /** Always present when there's at least one comp. */
  stats: { min: number; median: number; max: number; count: number } | null;
  /** Why the result is limited, for the UI. */
  note: 'ok' | 'need_more_comps' | 'need_mileage' | 'too_different' | 'other_years' | 'no_comps';
  compsUsed: number;
  /** Prices so far from the others that they look like a typing mistake (78,000 for 7,800): left out. */
  leftOut: number[];
}

export const MIN_COMPS_FOR_FIT = 3;
const MIN_BAND_SHARE = 0.05;
/** A fitted price under this share of the cheapest listing is a guess far outside the listings. */
const MIN_PREDICTED_SHARE = 0.4;
/** A listing this many times above or below the middle price isn't the same car, or has a digit too many. */
const ODD_PRICE = 2.5;
/** A "fair range" wider than this share of the price says nothing. */
const MAX_BAND_SHARE = 0.35;

const round50 = (n: number) => Math.round(n / 50) * 50;

export function median(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Ordinary least squares y = a + b·x. Returns slope 0 when all x are equal. */
export function linearFit(points: readonly { x: number; y: number }[]): { a: number; b: number } {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
  }
  const b = sxx === 0 ? 0 : sxy / sxx;
  return { a: my - b * mx, b };
}

export function priceCheck(
  car: { askingPrice: number | null; mileage: number | null; year: number | null },
  comps: readonly Comparable[],
): PriceCheckResult {
  const priced = comps.filter((c) => Number.isFinite(c.price) && c.price > 0);
  const nothing = { position: 'unknown' as const, predicted: null, fairRange: null };
  if (priced.length === 0) return { ...nothing, stats: null, note: 'no_comps', compsUsed: 0, leftOut: [] };
  // With three or more, one that is far off shows. (Of two, nobody can say which one is wrong.)
  const middle = median(priced.map((c) => c.price));
  const odd = (c: Comparable) => priced.length >= 3 && (c.price > middle * ODD_PRICE || c.price * ODD_PRICE < middle);
  const valid = priced.filter((c) => !odd(c));
  const leftOut = priced.filter(odd).map((c) => c.price);

  // Same model ±1 year when both years are known.
  const sameYears = car.year == null ? valid : valid.filter((c) => c.year == null || Math.abs(c.year - car.year!) <= 1);
  const pool = sameYears.length ? sameYears : valid;
  const prices = pool.map((c) => c.price);
  const stats = { min: Math.min(...prices), median: median(prices), max: Math.max(...prices), count: pool.length };

  if (!sameYears.length) return { ...nothing, stats, note: 'other_years', compsUsed: pool.length, leftOut };
  const withMileage = pool.filter((c) => c.mileage != null && c.mileage >= 0) as (Comparable & { mileage: number })[];
  if (withMileage.length < MIN_COMPS_FOR_FIT || car.mileage == null) {
    return {
      ...nothing,
      stats,
      note: car.mileage == null && withMileage.length >= MIN_COMPS_FOR_FIT ? 'need_mileage' : 'need_more_comps',
      compsUsed: pool.length,
      leftOut,
    };
  }

  let { a, b } = linearFit(withMileage.map((c) => ({ x: c.mileage, y: c.price })));
  // More miles never make a car dearer: when a handful of listings suggests it (trim, condition), use their average.
  if (b > 0) [a, b] = [withMileage.reduce((s, c) => s + c.price, 0) / withMileage.length, 0];
  const predictedRaw = a + b * car.mileage;
  // The line runs below the ground: this car has far more miles than the listings, so they say nothing about it.
  if (predictedRaw < stats.min * MIN_PREDICTED_SHARE) return { ...nothing, stats, note: 'too_different', compsUsed: pool.length, leftOut };
  const residuals = withMileage.map((c) => c.price - (a + b * c.mileage));
  const dof = Math.max(1, withMileage.length - 2);
  const sd = Math.sqrt(residuals.reduce((s, r) => s + r * r, 0) / dof);
  const band = Math.max(sd, predictedRaw * MIN_BAND_SHARE);
  if (band > predictedRaw * MAX_BAND_SHARE) return { ...nothing, stats, note: 'too_different', compsUsed: pool.length, leftOut };
  const fairRange = { low: Math.max(0, round50(predictedRaw - band)), high: round50(predictedRaw + band) };

  let position: PricePosition = 'unknown';
  if (car.askingPrice != null && car.askingPrice > 0) {
    position = car.askingPrice > fairRange.high ? 'above' : car.askingPrice < fairRange.low ? 'below' : 'within';
  }
  return { position, predicted: round50(predictedRaw), fairRange, stats, note: 'ok', compsUsed: withMileage.length, leftOut };
}
