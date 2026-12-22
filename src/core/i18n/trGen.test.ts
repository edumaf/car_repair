import { setRegion } from '../region';
import { infoLine, trGen } from './i18n';

describe('trGen (generation and engine names in Romanian)', () => {
  it.each([
    ['2nd gen', 'generația a 2-a'],
    ['1st gen (incl. MCV)', 'generația 1 (incl. MCV)'],
    ['3rd/4th gen', 'generațiile 3/4'],
    ['3rd / 4th gen (US)', 'generațiile 3 și 4 (SUA)'],
    ['2nd-4th gen', 'generațiile 2-4'],
    ['L550 (2019 update)', 'L550 (din 2019)'],
    ['2nd and 3rd gen', 'generațiile 2 și 3'],
    ['BK/BL (1st/2nd gen)', 'BK/BL (generațiile 1/2)'],
    ['9th gen (US)', 'generația a 9-a (SUA)'],
    ['13th gen', 'generația a 13-a'],
    ['', ''],
    // Engine names go through here too.
    ['320i-328i six-cylinder (150-193 hp)', '320i-328i cu 6 cilindri (150-193 CP)'],
    ['2.5 five-cylinder (US, 150-170 hp)', '2.5 cu 5 cilindri (SUA, 150-170 CP)'],
    ['1.0 (90-100 hp, also LPG)', '1.0 (90-100 CP, și GPL)'],
    ['1.6 plug-in hybrid (225 hp)', '1.6 hibrid plug-in (225 CP)'],
    ['1.6 hybrid (140 hp)', '1.6 hibrid (140 CP)'],
    ['hybrid / plug-in hybrid', 'hibrid / hibrid plug-in'],
    ['1.0 mild hybrid (125 hp)', '1.0 mild hybrid (125 CP)'],
    ['2.0 diesel (N47, to 2015)', '2.0 diesel (N47, până în 2015)'],
    ['electric, all-wheel drive (235 hp)', 'electric, tracțiune integrală (235 CP)'],
    ['2.0/2.5 turbo four (300-365 hp)', '2.0/2.5 turbo cu 4 cilindri (300-365 CP)'],
    ['3.0 twin-turbo V6', '3.0 biturbo V6'],
    ['C 200 D-C 250 TD (older diesels)', 'C 200 D-C 250 TD (diesel mai vechi)'],
    ['Mk6', 'Mk6'],
    ['six-cylinder (US)', '6 cilindri (SUA)'],
    ['Rotary range extender (170 hp)', 'Generator rotativ pe benzină (170 CP)'],
    ['(US, 2021 facelift)', '(SUA, facelift 2021)'],
    ['169 and 312/319', '169 și 312/319'],
    ['2.5L 4-cyl', '2.5L 4 cil.'],
  ])('%s → %s', (en, ro) => expect(trGen(en, 'ro')).toBe(ro));

  it('starts a line of car facts with a capital', () => {
    expect(infoLine(trGen('5th gen', 'ro'), null, 'Benzină')).toBe('Generația a 5-a · Benzină');
    expect(infoLine(null, undefined)).toBe('');
  });

  it('leaves English alone', () => expect(trGen('2nd gen', 'en')).toBe('2nd gen'));

  it('says "gas" in the US and "petrol" elsewhere', () => {
    setRegion('us');
    expect(trGen('3.0 petrol (360-400 hp)', 'en')).toBe('3.0 gas (360-400 hp)');
    setRegion('uk');
    expect(trGen('3.0 petrol (360-400 hp)', 'en')).toBe('3.0 petrol (360-400 hp)');
  });
});
