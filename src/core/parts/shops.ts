// One parts shop per region for "Check it fits your car" (owner decision 2026-12-07). The shop's own catalogue
// decides fitment; we only open it with the car (and part) filled in. No affiliate links: plain URLs, we earn
// nothing. Pure TS. Change a shop here only (tests in shops.test.ts).
//
// URL formats (checked 2026-12-08):
// - RockAuto: /en/catalog/<make>,<year>,<model> opens that car's catalogue (checked live: "2015 FORD F-150",
//   "volkswagen,2011,golf"); the user then picks the engine and the part there. Used in the US and elsewhere.
// - eMAG (Romania's biggest online shop, large car-parts section): /search/<words>. The site blocks automated
//   checks, so the owner confirms it on the phone. NOTE: autodoc.ro is NOT Autodoc (it redirects to an unrelated
//   garage), so Romania doesn't use Autodoc.
// - Autodoc (UK: autodoc.co.uk; rest of Europe: the English EU shop auto-doc.ie): /search?keyword=<words>, the
//   format of all Autodoc shops. Also blocks automated checks → confirmed on the phone.
import type { Region } from '../region';
import { engineForSearch, type PartsCar } from './parts';

export interface Shop {
  id: 'rockauto' | 'emag' | 'autodoc_uk' | 'autodoc_eu';
  name: string;
  /** Language of the search words (the shop's own language). */
  lang: 'en' | 'ro';
  /** How the link works, shown under the button. */
  how: 'car_catalog' | 'search';
}

const SHOPS: Record<Shop['id'], Shop> = {
  rockauto: { id: 'rockauto', name: 'RockAuto', lang: 'en', how: 'car_catalog' },
  emag: { id: 'emag', name: 'eMAG', lang: 'ro', how: 'search' },
  autodoc_uk: { id: 'autodoc_uk', name: 'Autodoc', lang: 'en', how: 'search' },
  autodoc_eu: { id: 'autodoc_eu', name: 'Autodoc', lang: 'en', how: 'search' },
};

const SHOP_FOR: Record<Region, Shop['id']> = { us: 'rockauto', other: 'rockauto', ro: 'emag', uk: 'autodoc_uk', eu: 'autodoc_eu' };

export const shopFor = (region: Region): Shop => SHOPS[SHOP_FOR[region]];

/** "Mercedes-Benz" → "mercedes-benz", "Land Rover" → "land+rover", "Škoda" → "skoda" (RockAuto's path style). */
function rockAutoSegment(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(' / ')[0]
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map(encodeURIComponent)
    .join('+');
}

/** The words we search for: part, then the car (make, model, year, engine where it matters). */
export function searchWords(car: PartsCar, part: { term: { en: string; ro: string }; byCar: boolean; byEngine: boolean }, shop: Shop): string {
  const words = [part.term[shop.lang]];
  if (part.byCar) {
    words.push(car.make.split(' / ')[0], car.model);
    if (car.year) words.push(String(car.year));
    if (part.byEngine) {
      const engine = engineForSearch(car.engine);
      if (engine) words.push(engine);
    }
  }
  return words.join(' ').replace(/\s+/g, ' ').trim();
}

/** The "Check it fits your car" link for a category (and purpose) in the user's region. */
export function shopLink(
  car: PartsCar,
  part: { term: { en: string; ro: string }; byCar: boolean; byEngine: boolean },
  region: Region,
): { shop: Shop; url: string } {
  const shop = shopFor(region);
  if (shop.id === 'rockauto') {
    const make = rockAutoSegment(car.make);
    const url = car.year
      ? `https://www.rockauto.com/en/catalog/${make},${car.year},${rockAutoSegment(car.model)}`
      : `https://www.rockauto.com/en/catalog/${make}`;
    return { shop, url };
  }
  const q = encodeURIComponent(searchWords(car, part, shop));
  if (shop.id === 'emag') return { shop, url: `https://www.emag.ro/search/${q}` };
  if (shop.id === 'autodoc_uk') return { shop, url: `https://www.autodoc.co.uk/search?keyword=${q}` };
  return { shop, url: `https://www.auto-doc.ie/search?keyword=${q}` };
}
