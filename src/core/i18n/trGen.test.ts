import { trGen } from './i18n';

describe('trGen (generation names in Romanian)', () => {
  it.each([
    ['2nd gen', 'generația a 2-a'],
    ['1st gen (incl. MCV)', 'generația 1 (incl. MCV)'],
    ['3rd/4th gen', 'generațiile 3/4'],
    ['2nd and 3rd gen', 'generațiile 2 și 3'],
    ['BK/BL (1st/2nd gen)', 'BK/BL (generațiile 1/2)'],
    ['9th gen (US)', 'generația a 9-a (SUA)'],
    ['13th gen (aluminium body)', 'generația a 13-a (caroserie din aluminiu)'],
    ['electric', 'electrică'],
    ['Mk6', 'Mk6'],
    ['169 and 312/319', '169 și 312/319'],
    ['2.5L 4-cyl', '2.5L 4 cil.'],
  ])('%s → %s', (en, ro) => expect(trGen(en, 'ro')).toBe(ro));

  it('leaves English alone', () => expect(trGen('2nd gen', 'en')).toBe('2nd gen'));
});
