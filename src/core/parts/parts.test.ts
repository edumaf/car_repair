import type { Region } from '../region';
import type { Powertrain } from '../types';
import { asksGearbox, defaultGearbox, engineForSearch, partsCarTitle, partsForCar, type Gearbox } from './parts';

const ids = (p: Powertrain, opts: { year?: number | null; gearbox?: Gearbox; region?: Region } = {}) =>
  partsForCar({ powertrain: p, year: opts.year === undefined ? 2016 : opts.year }, opts.region ?? 'ro', opts.gearbox ?? null).map((c) => c.id);

const category = (p: Powertrain, id: string, opts: { year?: number; gearbox?: Gearbox; region?: Region } = {}) =>
  partsForCar({ powertrain: p, year: opts.year ?? 2016 }, opts.region ?? 'ro', opts.gearbox ?? null).find((c) => c.id === id);

describe('partsForCar: what applies to which car (owner rules 2026-12-07)', () => {
  it.each<[string, Powertrain, Gearbox, string[], string[]]>([
    // name, powertrain, gearbox, must show, must hide
    ['EV: no oil, filters, plugs, timing, clutch, AdBlue', 'ev', null, ['brakes', 'suspension', 'tires', 'battery', 'wipers', 'bulbs'], ['timing', 'clutch', 'spark_plugs', 'glow_plugs', 'adblue']],
    ['diesel: glow plugs and AdBlue, no spark plugs', 'diesel', null, ['glow_plugs', 'adblue', 'timing', 'clutch'], ['spark_plugs']],
    ['petrol: spark plugs, no glow plugs or AdBlue', 'gas', null, ['spark_plugs', 'timing', 'clutch'], ['glow_plugs', 'adblue']],
    ['petrol automatic: no clutch', 'gas', 'automatic', ['spark_plugs'], ['clutch']],
    ['diesel automatic: no clutch', 'diesel', 'automatic', ['glow_plugs'], ['clutch']],
    ['hybrid: automatic by default, no clutch', 'hybrid', null, ['spark_plugs', 'timing', 'oil_filters'], ['clutch', 'glow_plugs', 'adblue']],
    ['hybrid the user says is manual: clutch', 'hybrid', 'manual', ['clutch'], []],
  ])('%s', (_name, p, gearbox, show, hide) => {
    const shown = ids(p, { gearbox });
    for (const id of show) expect([id, shown.includes(id)]).toEqual([id, true]);
    for (const id of hide) expect([id, shown.includes(id)]).toEqual([id, false]);
  });

  it('EV sees only the cabin filter under oil & filters, and only the 12 V battery', () => {
    expect(category('ev', 'oil_filters')!.purposes.map((p) => p.id)).toEqual(['cabin']);
    expect(category('ev', 'battery')!.purposes.map((p) => p.id)).toEqual(['aux_12v']);
    // …so those tiles list the types shown instead of the full blurb ("Engine oil, filters, cabin filter").
    expect(category('ev', 'oil_filters')!.partial).toBe(true);
    expect(category('diesel', 'oil_filters')!.partial).toBe(false);
    expect(category('gas', 'battery')!.purposes.map((p) => p.id)).toEqual(['standard', 'efb', 'agm']);
  });

  it('AdBlue: hidden on old diesels, shown with the "only if" check when unsure', () => {
    expect(ids('diesel', { year: 2006 })).not.toContain('adblue');
    expect(ids('diesel', { year: null })).toContain('adblue');
    expect(category('diesel', 'adblue')!.condition).toMatch(/blue AdBlue filler cap/);
  });

  it('clutch: tagged "manual only" when the gearbox is unknown, not when the user says manual', () => {
    expect(category('gas', 'clutch')!.manualOnly).toBe(true);
    expect(category('gas', 'clutch', { gearbox: 'manual' })!.manualOnly).toBe(false);
  });

  it('safety parts say "have it fitted by a mechanic" (CLAUDE.md §2.5)', () => {
    for (const id of ['brakes', 'suspension', 'steering']) {
      const c = category('gas', id)!;
      expect(c.fitting).toBe('mechanic');
      expect(c.purposes.every((p) => p.fitting === 'mechanic')).toBe(true);
    }
  });

  it('Romania: RAR note on lowering springs and coilovers; not on comfort shocks; not in the US', () => {
    const ro = category('gas', 'suspension', { region: 'ro' })!;
    expect(ro.purposes.find((p) => p.id === 'sport')!.notes.join(' ')).toMatch(/RAR/);
    expect(ro.purposes.find((p) => p.id === 'coilovers')!.notes.join(' ')).toMatch(/RAR/);
    expect(ro.purposes.find((p) => p.id === 'comfort')!.notes).toEqual([]);
    const us = category('gas', 'suspension', { region: 'us' })!;
    expect(us.purposes.flatMap((p) => p.notes).join(' ')).not.toMatch(/RAR/);
  });

  it('brands follow the region: Rombat only in Romania, Interstate only in the US', () => {
    const brands = (r: Region) => category('gas', 'battery', { region: r })!.purposes.flatMap((p) => p.brands.map((b) => b.name));
    expect(brands('ro')).toContain('Rombat');
    expect(brands('eu')).not.toContain('Rombat');
    expect(brands('us')).toContain('Interstate');
    expect(brands('ro')).not.toContain('Interstate');
    expect(brands('other')).toEqual(expect.arrayContaining(['Interstate', 'Varta']));
    expect(brands('other')).not.toContain('Rombat');
  });

  it('a purpose with no brands for the region is left out (US-only winter wiper blades in Europe)', () => {
    expect(category('gas', 'wipers', { region: 'ro' })!.purposes.map((p) => p.id)).not.toContain('winter');
    expect(category('gas', 'wipers', { region: 'us' })!.purposes.map((p) => p.id)).toContain('winter');
  });

  it('notes for hybrids/EVs only show for them', () => {
    expect(category('ev', 'brakes')!.notes.join(' ')).toMatch(/rust/);
    expect(category('gas', 'brakes')!.notes.join(' ')).not.toMatch(/rust/);
  });

  it('every shown category has at least one purpose with brands, in every region and powertrain', () => {
    for (const r of ['us', 'uk', 'ro', 'eu', 'other'] as Region[]) {
      for (const p of ['gas', 'diesel', 'hybrid', 'ev'] as Powertrain[]) {
        for (const c of partsForCar({ powertrain: p, year: 2018 }, r, null)) {
          expect(c.purposes.length).toBeGreaterThan(0);
          for (const x of c.purposes) expect(x.brands.length).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('helpers', () => {
  it('gearbox defaults and question', () => {
    expect(defaultGearbox('hybrid')).toBe('automatic');
    expect(defaultGearbox('ev')).toBe('automatic');
    expect(defaultGearbox('diesel')).toBeNull();
    expect(asksGearbox('ev')).toBe(false);
    expect(asksGearbox('gas')).toBe(true);
  });

  it.each([
    ['1.6 TDI (105 hp)', '1.6 TDI'],
    ['1.4 T-Jet (135-180 hp)', '1.4 T-Jet'],
    ['Electric', null],
    ['  ', null],
    [null, null],
  ])('engineForSearch(%p) = %p', (input, expected) => {
    expect(engineForSearch(input)).toBe(expected);
  });

  it('title', () => {
    expect(partsCarTitle({ make: 'Volkswagen', model: 'Golf', year: 2011, powertrain: 'diesel', engine: null })).toBe('2011 Volkswagen Golf');
    expect(partsCarTitle({ make: 'Dacia', model: 'Logan', year: null, powertrain: 'gas', engine: null })).toBe('Dacia Logan');
  });
});
