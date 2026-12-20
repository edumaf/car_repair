import type { Car } from '../types';
import { gearboxMetaKey, parseGearbox, parseStoredPartsCar, partsCarFromParams, partsCarFromSaved, partsCarToParams } from './params';
import type { PartsCar } from './parts';

const golf: PartsCar = {
  make: 'Volkswagen',
  model: 'Golf',
  generation: 'Mk6',
  year: 2011,
  powertrain: 'diesel',
  engine: '1.6 TDI (105 hp)',
  body: 'hatchback',
};

describe('parts car params', () => {
  it('round-trips through route params and stored JSON', () => {
    expect(partsCarFromParams(partsCarToParams(golf))).toEqual(golf);
    expect(parseStoredPartsCar(JSON.stringify(partsCarToParams(golf)))).toEqual(golf);
  });

  it('missing optional fields become null', () => {
    expect(partsCarFromParams({ make: 'Dacia', model: 'Logan', fuel: 'gas' })).toEqual({
      make: 'Dacia',
      model: 'Logan',
      generation: null,
      year: null,
      powertrain: 'gas',
      engine: null,
      body: null,
    });
  });

  it.each([
    [{ model: 'Logan', fuel: 'gas' }],
    [{ make: 'Dacia', fuel: 'gas' }],
    [{ make: 'Dacia', model: 'Logan' }],
    [{ make: 'Dacia', model: 'Logan', fuel: 'petrol' }],
  ])('rejects %p', (p) => {
    expect(partsCarFromParams(p)).toBeNull();
  });

  it('ignores a nonsense year and bad stored JSON', () => {
    expect(partsCarFromParams({ make: 'Dacia', model: 'Logan', fuel: 'gas', year: 'abc' })!.year).toBeNull();
    expect(parseStoredPartsCar('{oops')).toBeNull();
    expect(parseStoredPartsCar(null)).toBeNull();
  });

  it('from a saved car (no VIN in the result)', () => {
    const car = {
      id: 'c1',
      make: 'Ford',
      model: 'F-150',
      year: 2015,
      trim: 'XLT',
      body: null,
      powertrain: 'gas',
      engineDesc: '5.0L V8',
      vin: '1FTEW1EF0FFA00001',
    } as unknown as Car;
    const parts = partsCarFromSaved(car, 'pickup')!;
    expect(parts).toEqual({ make: 'Ford', model: 'F-150', generation: 'XLT', year: 2015, powertrain: 'gas', engine: '5.0L V8', body: 'pickup' });
    expect(JSON.stringify(parts)).not.toMatch(/1FTEW/);
    expect(partsCarFromSaved({ ...car, make: null } as Car)).toBeNull();
  });

  it('gearbox keys and values', () => {
    expect(gearboxMetaKey(golf, 'car-1')).toBe('parts_gearbox:car-1');
    expect(gearboxMetaKey(golf)).toBe('parts_gearbox:volkswagen|golf|2011|1.6 tdi (105 hp)');
    expect(parseGearbox('manual')).toBe('manual');
    expect(parseGearbox('stick')).toBeNull();
  });
});
