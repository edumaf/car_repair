import { MODELS } from './knowledge';
import { CATALOG, catalogFileSchema, rawCatalog } from './catalog';
import { listAllMakes, modelPagesForMake, otherModelsForMake } from '../models/matchModels';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const modelKey = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9+]/g, '');

describe('catalog of makes and models (pick any car)', () => {
  it('matches the schema', () => {
    expect(catalogFileSchema.safeParse(rawCatalog).success).toBe(true);
  });

  it('has no duplicate makes, and no duplicate models within a make', () => {
    const makes = CATALOG.map((c) => norm(c.make));
    expect(new Set(makes).size).toBe(makes.length);
    for (const c of CATALOG) {
      const models = c.models.map(modelKey);
      expect({ make: c.make, dupes: models.filter((m, i) => models.indexOf(m) !== i) }).toEqual({ make: c.make, dupes: [] });
    }
  });

  it('is broad: many makes, including the newer Chinese brands sold in Europe', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(80);
    const all = listAllMakes();
    for (const make of ['Chery', 'MG', 'BYD', 'Omoda', 'Leapmotor', 'Lada', 'Daewoo', 'Cupra', 'Mini', 'Land Rover']) expect(all).toContain(make);
    expect(CATALOG.find((c) => c.make === 'Chery')?.models).toEqual(expect.arrayContaining(['Tiggo 4', 'Tiggo 7', 'Tiggo 8']));
  });

  it('every make with full model pages is in the list, also grouped ones (Opel / Vauxhall, Hyundai / Kia)', () => {
    const all = listAllMakes().map(norm);
    for (const m of MODELS) for (const n of m.make.split('/').map(norm)) expect(all).toContain(n);
  });

  it('full pages first, then the other names without duplicates', () => {
    expect(modelPagesForMake('Kia').map((m) => m.make)).toEqual(expect.arrayContaining(['Hyundai / Kia', 'Kia']));
    expect(modelPagesForMake('Vauxhall').length).toBeGreaterThan(0); // the "Opel / Vauxhall" pages
    const vw = otherModelsForMake('Volkswagen');
    expect(vw).not.toContain('Golf'); // has full pages
    expect(vw).toEqual(expect.arrayContaining(['Arteon', 'ID.3', 'Scirocco']));
    expect(otherModelsForMake('Chery')).toEqual(expect.arrayContaining(['Tiggo 7 Pro']));
    expect(otherModelsForMake('Ford')).toEqual(expect.arrayContaining(['Ka', 'Ka+']));
  });
});
