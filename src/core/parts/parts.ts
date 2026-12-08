// "Parts for each car": which part categories, purposes and brands apply to a car (data/parts.json). Fitment is
// never decided here (or by AI): each category links to a parts shop's catalogue (shops.ts). Pure TS.
import { PART_CATEGORIES } from '../data/parts';
import type { PartBrand, PartCategory, PartFitting, PartMarket, PartNote } from '../data/partsSchema';
import type { Region } from '../region';
import type { Powertrain } from '../types';

/** The car we show parts for: a saved car, or one picked make → model → engine → year (nothing is saved). */
export interface PartsCar {
  make: string;
  model: string;
  /** Generation, e.g. "Mk6" (shown only). */
  generation?: string | null;
  year: number | null;
  powertrain: Powertrain;
  /** Engine name as picked or decoded, e.g. "1.6 TDI (105 hp)". */
  engine: string | null;
  body?: string | null;
}

/** null = not sure (the clutch is then shown with a "Manual gearbox only" tag). */
export type Gearbox = 'manual' | 'automatic' | null;

export interface ShownPurpose {
  id: string;
  title: string;
  summary: string;
  fitting: PartFitting;
  notes: string[];
  brands: PartBrand[];
  shopTerm: { en: string; ro: string };
}

export interface ShownCategory {
  id: string;
  title: string;
  blurb: string;
  icon: string;
  /** Strictest fitting advice among its purposes (mechanic > pro > diy), for the tile. */
  fitting: PartFitting;
  /** "Only if …" text when we can't know for sure (AdBlue). */
  condition: string | null;
  /** Clutch shown because the gearbox isn't known: tag it "Manual gearbox only". */
  manualOnly: boolean;
  byEngine: boolean;
  byCar: boolean;
  notes: string[];
  purposes: ShownPurpose[];
  /** Some of the category's types were left out (fuel or region), so its blurb would promise too much: show the
   *  remaining types' titles instead (an EV's "Oil & filters" is just the cabin filter). */
  partial: boolean;
}

/** Which brand markets each region sees. "Other" sees everything except Romania-only brands. */
const MARKETS_FOR: Record<Region, readonly PartMarket[]> = {
  us: ['us', 'global'],
  uk: ['eu', 'global'],
  ro: ['ro', 'eu', 'global'],
  eu: ['eu', 'global'],
  other: ['us', 'eu', 'global'],
};

const FITTING_RANK: Record<PartFitting, number> = { mechanic: 3, pro: 2, diy: 1 };

/** Hybrids and EVs are (almost always) automatic; for petrol/diesel we ask. */
export const defaultGearbox = (p: Powertrain): Gearbox => (p === 'hybrid' || p === 'ev' ? 'automatic' : null);

/** The Manual / Automatic question only makes sense for cars that can have a clutch. */
export const asksGearbox = (p: Powertrain): boolean => p !== 'ev';

const noteApplies = (n: PartNote, region: Region, p: Powertrain) =>
  (!n.regions || n.regions.includes(region)) && (!n.fuels || n.fuels.includes(p));

/** Is this category for this car at all (fuel, gearbox, year)? `null` gearbox = not sure. */
export function categoryApplies(c: PartCategory, car: Pick<PartsCar, 'powertrain' | 'year'>, gearbox: Gearbox): boolean {
  if (!c.fuels.includes(car.powertrain)) return false;
  if (c.manual_only && (gearbox ?? defaultGearbox(car.powertrain)) === 'automatic') return false;
  if (c.min_year != null && car.year != null && car.year < c.min_year) return false;
  return true;
}

/** Categories, purposes and brands for this car in this region. Empty purposes/categories are left out. */
export function partsForCar(
  car: Pick<PartsCar, 'powertrain' | 'year'>,
  region: Region,
  gearbox: Gearbox,
  categories: readonly PartCategory[] = PART_CATEGORIES,
): ShownCategory[] {
  const markets = MARKETS_FOR[region];
  return categories
    .filter((c) => categoryApplies(c, car, gearbox))
    .map((c): ShownCategory => {
      const purposes = c.purposes
        .filter((p) => !p.fuels || p.fuels.includes(car.powertrain))
        .map(
          (p): ShownPurpose => ({
            id: p.id,
            title: p.title,
            summary: p.summary,
            fitting: p.fitting ?? c.fitting,
            notes: (p.notes ?? []).filter((n) => noteApplies(n, region, car.powertrain)).map((n) => n.text),
            brands: p.brands.filter((b) => markets.includes(b.markets)),
            shopTerm: p.shop_term ?? c.shop_term,
          }),
        )
        .filter((p) => p.brands.length > 0);
      const fitting = purposes.reduce<PartFitting>((f, p) => (FITTING_RANK[p.fitting] > FITTING_RANK[f] ? p.fitting : f), 'diy');
      return {
        id: c.id,
        title: c.title,
        blurb: c.blurb,
        icon: c.icon,
        fitting,
        condition: c.condition ?? null,
        manualOnly: !!c.manual_only && (gearbox ?? defaultGearbox(car.powertrain)) !== 'manual',
        byEngine: c.by_engine,
        byCar: c.by_car ?? true,
        notes: c.notes.filter((n) => noteApplies(n, region, car.powertrain)).map((n) => n.text),
        purposes,
        partial: purposes.length < c.purposes.length,
      };
    })
    .filter((c) => c.purposes.length > 0);
}

/** "1.6 TDI (105 hp)" → "1.6 TDI"; "Electric" / unknown → null (not useful in a shop search). */
export function engineForSearch(engine: string | null | undefined): string | null {
  const short = (engine ?? '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
  if (!short || /^(electric|not sure)$/i.test(short)) return null;
  return short;
}

/** "2011 Volkswagen Golf" (+ generation) for headers. */
export function partsCarTitle(car: PartsCar): string {
  return [car.year, car.make, car.model].filter((x) => x != null && x !== '').join(' ');
}

export const TIER_LEVEL: Record<PartBrand['tier'], 1 | 2 | 3> = { budget: 1, mid: 2, premium: 3 };
