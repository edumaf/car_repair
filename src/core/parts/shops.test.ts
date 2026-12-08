import type { PartsCar } from './parts';
import { searchWords, shopFor, shopLink } from './shops';

const golf: PartsCar = { make: 'Volkswagen', model: 'Golf', year: 2011, powertrain: 'diesel', engine: '1.6 TDI (105 hp)' };
const brakes = { term: { en: 'brake pads', ro: 'placute frana' }, byCar: true, byEngine: false };
const timing = { term: { en: 'timing belt kit', ro: 'kit distributie' }, byCar: true, byEngine: true };
const tires = { term: { en: 'winter tires', ro: 'anvelope iarna' }, byCar: false, byEngine: false };

describe('one parts shop per region', () => {
  it.each([
    ['us', 'RockAuto'],
    ['other', 'RockAuto'],
    ['ro', 'eMAG'],
    ['uk', 'Autodoc'],
    ['eu', 'Autodoc'],
  ] as const)('%s → %s', (region, name) => {
    expect(shopFor(region).name).toBe(name);
  });
});

describe('shopLink', () => {
  it('US: RockAuto catalogue of the car (make, year, model)', () => {
    expect(shopLink({ ...golf, powertrain: 'gas' }, brakes, 'us').url).toBe('https://www.rockauto.com/en/catalog/volkswagen,2011,golf');
    expect(shopLink({ make: 'FORD', model: 'F-150', year: 2015, powertrain: 'gas', engine: null }, brakes, 'us').url).toBe(
      'https://www.rockauto.com/en/catalog/ford,2015,f-150',
    );
  });

  it('RockAuto: spaces become +, accents dropped, "A / B" makes use the first name, no year → make page', () => {
    expect(shopLink({ make: 'Land Rover', model: 'Range Rover Sport', year: 2014, powertrain: 'diesel', engine: null }, brakes, 'us').url).toBe(
      'https://www.rockauto.com/en/catalog/land+rover,2014,range+rover+sport',
    );
    expect(shopLink({ make: 'Škoda', model: 'Octavia', year: null, powertrain: 'gas', engine: null }, brakes, 'other').url).toBe(
      'https://www.rockauto.com/en/catalog/skoda',
    );
    expect(shopLink({ make: 'KGM / SsangYong', model: 'Korando', year: 2012, powertrain: 'diesel', engine: null }, brakes, 'us').url).toBe(
      'https://www.rockauto.com/en/catalog/kgm,2012,korando',
    );
  });

  it('Romania: eMAG search in Romanian with the car', () => {
    expect(shopLink(golf, brakes, 'ro').url).toBe('https://www.emag.ro/search/placute%20frana%20Volkswagen%20Golf%202011');
  });

  it('engine-dependent parts add the short engine name', () => {
    expect(searchWords(golf, timing, shopFor('ro'))).toBe('kit distributie Volkswagen Golf 2011 1.6 TDI');
    expect(shopLink(golf, timing, 'uk').url).toBe('https://www.autodoc.co.uk/search?keyword=timing%20belt%20kit%20Volkswagen%20Golf%202011%201.6%20TDI');
  });

  it('tires go by size, not by car: the search is just the tire type', () => {
    expect(searchWords(golf, tires, shopFor('eu'))).toBe('winter tires');
    expect(shopLink(golf, tires, 'eu').url).toBe('https://www.auto-doc.ie/search?keyword=winter%20tires');
  });

  it('never puts a VIN in the link (privacy, CLAUDE.md §2.7)', () => {
    const car = { ...golf, vin: 'WVWZZZ1KZBW123456' } as PartsCar;
    for (const r of ['us', 'uk', 'ro', 'eu', 'other'] as const) expect(shopLink(car, timing, r).url).not.toMatch(/WVWZZZ/);
  });
});
