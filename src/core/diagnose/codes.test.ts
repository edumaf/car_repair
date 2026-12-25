import { setLang } from '../i18n/i18n';
import { SYMPTOMS } from '../data/knowledge';
import { codesIn, lookupCode, normalizeCode, outcomeUrgency, searchCodes, searchSymptoms, sortCauses } from './codes';
import { SYMPTOM_WORDS } from './symptomWords';

describe('normalizeCode', () => {
  it.each([
    ['p0301', 'P0301'],
    [' P 0301 ', 'P0301'],
    ['0420', 'P0420'],
    ['u0100', 'U0100'],
    ['po420', 'P0420'],
    ['PO3O1', 'P0301'],
    ['pool', 'POOL'],
    ['PoAA6', 'P0AA6'],
    ['P0420-00', 'P0420'], // some readers add the kind of failure
  ])('%j → %s', (i, o) => expect(normalizeCode(i)).toBe(o));
});

describe('lookupCode', () => {
  it('finds a known generic code', () => {
    const r = lookupCode('p0301');
    expect(r.kind).toBe('known');
    if (r.kind === 'known') {
      expect(r.code.title).toMatch(/Cylinder 1 misfire/);
      expect(r.code.causes.length).toBeGreaterThan(1);
    }
  });

  it.each([
    ['P1234', 'manufacturer'],
    ['B1000', 'manufacturer'],
    ['C3100', 'manufacturer'],
    ['P0999', 'unknown_generic'],
    // SAE J2012: B, C and U with a 2, and P30 to P33, belong to the maker too.
    ['B2960', 'manufacturer'],
    ['C2100', 'manufacturer'],
    ['U2100', 'manufacturer'],
    ['P3000', 'manufacturer'],
    ['P3400', 'unknown_generic'],
    ['hello', 'invalid'],
    ['P03011', 'invalid'],
  ])('%s → %s', (input, kind) => expect(lookupCode(input).kind).toBe(kind));
});

describe('searchCodes', () => {
  it('searches by code prefix and by words', () => {
    expect(searchCodes('P030').map((c) => c.code)).toEqual(expect.arrayContaining(['P0300', 'P0301', 'P0308']));
    expect(searchCodes('catalytic').map((c) => c.code)).toEqual(expect.arrayContaining(['P0420', 'P0430']));
    expect(searchCodes('oil pressure').some((c) => c.code === 'P0524')).toBe(true);
    expect(searchCodes('')).toEqual([]);
  });

  it('in Romanian, also finds codes by Romanian words, with or without diacritics', () => {
    setLang('ro');
    try {
      expect(searchCodes('rateuri').some((c) => c.code === 'P0301')).toBe(true);
      expect(searchCodes('catalizatorului').map((c) => c.code)).toEqual(expect.arrayContaining(['P0420']));
      expect(searchCodes('presiunea uleiului').some((c) => c.code === 'P0524')).toBe(true);
      expect(searchCodes('supraincalzeste').some((c) => c.code === 'P0217')).toBe(true);
    } finally {
      setLang('en');
    }
  });
});

it('reads several codes typed together (a reader often shows more than one)', () => {
  expect(codesIn('P0420, p0171')).toEqual(['P0420', 'P0171']);
  expect(codesIn('eroare p 0301 si U0100')).toEqual(['P0301', 'U0100']);
  expect(codesIn('golf 1.9')).toEqual([]);
  expect(codesIn('check engine po420')).toEqual(['P0420']);
  expect(codesIn('car pulls, cold, call, bill')).toEqual([]);
  expect(searchCodes('P0420, P0171').map((c) => c.code)).toEqual(['P0420', 'P0171']);
  expect(searchCodes('error P0420').map((c) => c.code)).toEqual(['P0420']);
  // As people really type them.
  for (const both of ['p0300p0171', 'P0300_P0171', '0300 0171', 'P0300 0171', 'codes 0300 and 0171', 'P0300/P0171', 'P0300-00, P0171-00'])
    expect(codesIn(both)).toEqual(['P0300', 'P0171']);
  expect(searchCodes('P420').map((c) => c.code)).toEqual(['P0420']);
  for (const no of ['golf 2015', 'since 2020', 'P0999999']) expect(codesIn(no)).toEqual([]);
});

it('a word is not found in the middle of another: "fire" isn’t about a misfire', () => {
  expect(searchCodes('fire')).toEqual([]);
  expect(searchCodes('misfire').length).toBeGreaterThan(0);
  expect(searchCodes('boost').map((c) => c.code)).toContain('P0234');
});

it('shows both sides when it could be either', () => {
  const ids = (q: string) => searchSymptoms(q).map((x) => x.id);
  expect(ids('revs up but no speed')).toEqual(expect.arrayContaining(['gearbox_auto', 'clutch']));
  expect(ids('not charging')).toEqual(expect.arrayContaining(['battery_light', 'ev_charging']));
});

it('sorts causes by likelihood', () => {
  expect(
    sortCauses([{ likelihood: 'rare' as const }, { likelihood: 'common' as const }, { likelihood: 'possible' as const }]).map(
      (c) => c.likelihood,
    ),
  ).toEqual(['common', 'possible', 'rare']);
});

describe('searchSymptoms', () => {
  const ids = (q: string) => searchSymptoms(q).map((s) => s.id);
  it.each([
    ['battery dies overnight', 'wont_start'],
    ['bateria nu ține', 'wont_start'],
    ['coolant disappears', 'leak'],
    ['pată sub mașină', 'leak'],
    ['tyre keeps losing air', 'tpms_light'],
    ['hard to put in reverse', 'gear_manual'],
  ])('"%s" is about %s', (q, id) => expect(ids(q)).toEqual([id]));

  it('puts the rarer word first: a noise in reverse is about the gearbox before any other noise', () => {
    expect(ids('când bag în marșarier se aude un zgomot')[0]).toBe('gear_manual');
    expect(ids('strange noise')).toHaveLength(5);
  });

  it('has everyday words for every symptom, and only for symptoms that exist', () => {
    expect(Object.keys(SYMPTOM_WORDS).sort()).toEqual(SYMPTOMS.map((s) => s.id).sort());
  });

  it('finds nothing for codes, nothing and nonsense', () => {
    for (const q of ['P0', '', '  ', 'zebra', 'my car']) expect(ids(q)).toEqual([]);
  });

  // What people type → the symptom that must come first.
  it.each([
    ["won't start", 'wont_start'],
    ['won’t start', 'wont_start'],
    ['car wont start in the morning', 'wont_start'],
    ['does not start', 'wont_start'],
    ['click when starting', 'wont_start'],
    ['battery dead', 'wont_start'],
    ['engine light', 'check_engine_light'],
    ['check engine', 'check_engine_light'],
    ['black smoke', 'smoke'],
    ['burning oil', 'smoke'],
    ['burning smell', 'smell'],
    ['smells like gas', 'smell'],
    ['overheating', 'temp_high'],
    // Critics 61-75: words for emergencies that led nowhere, or to "OK for short trips".
    ['car on fire', 'fire'],
    ['smoke from dashboard', 'fire'],
    ['smoke inside the car', 'fire'],
    ['fum în habitaclu', 'fire'],
    ['a luat foc', 'fire'],
    ['martorul de motor clipește', 'check_engine_light'],
    ['martorul de ulei motor', 'oil_light'],
    ['am făcut pană', 'tpms_light'],
    ['tire blowout', 'tpms_light'],
    ['red brake light', 'other_light'],
    ['exclamation mark in circle', 'other_light'],
    ['brake lights not working', 'electrical'],
    ['nu merg stopurile', 'electrical'],
    ['accelerator stuck', 'accelerator'],
    ['accelerația blocată', 'accelerator'],
    ['put petrol in diesel', 'wrong_fuel'],
    ['am pus benzină în motorină', 'wrong_fuel'],
    ['turtle light', 'ev_charging'],
    ['service hybrid system', 'loss_of_power'],
    ['exhaust fumes in the car', 'smell'],
    ['loose wheel', 'shake_driving'],
    ['nu merge mașina din loc', 'gearbox_auto'],
    ['clutch pedal stuck down', 'clutch'],
    ['volanul nu se învârte', 'steering_feel'],
    ['running hot', 'temp_high'],
    ['loses power', 'loss_of_power'],
    ['no power', 'loss_of_power'],
    ['stalls at lights', 'stalls'],
    ['engine cuts out', 'stalls'],
    ['shakes idle', 'shakes_idle'],
    ['shakes at speed', 'shake_driving'],
    ['steering wheel shakes', 'steering_feel'],
    ['squeaking when I brake', 'noise_brakes'],
    ['squealing brakes', 'noise_brakes'],
    ['clicking when turning', 'noise_turning'],
    ['clunk over bumps', 'noise_bumps'],
    ['wheel bearing noise', 'noise_hum'],
    ['engine knocking', 'noise_engine'],
    ['a/c not cold', 'ac_not_cold'],
    ['no heat', 'heater_cold'],
    ['oil leak', 'leak'],
    ['puddle under car', 'leak'],
    ['clutch slipping', 'clutch'],
    ['gearbox slipping', 'gearbox_auto'],
    ['won’t go into gear', 'gear_manual'],
    ['brake pedal soft', 'brake_pedal'],
    ['spongy brakes', 'brake_pedal'],
    ['pulls to the right', 'pulls_side'],
    ['flat tyre', 'tpms_light'],
    ['tire pressure', 'tpms_light'],
    ['window not working', 'electrical'],
    ['bad mpg', 'high_fuel_use'],
    ['abs', 'abs_light'],
    // The 60 critics (2026-12-22)
    ['steam from the hood', 'temp_high'],
    ['steam under bonnet', 'temp_high'],
    ['smoke from under the hood', 'fire'],
    ['epc light', 'other_light'],
    ['yellow coil', 'other_light'],
    ['adblue', 'other_light'],
    ['oil change', 'other_light'],
    ['red light on dashboard', 'other_light'],
    ['key not detected', 'wont_start'],
    ['rpm goes up and down', 'shakes_idle'],
    ['revs up but no speed', 'gearbox_auto'],
    ['loud exhaust', 'noise_exhaust'],
    ['catalytic converter stolen', 'noise_exhaust'],
    ['wet carpet', 'water_inside'],
    ['foggy windows', 'water_inside'],
    ['water in the trunk', 'water_inside'],
    ['won’t charge at home', 'ev_charging'],
    ['ev range', 'ev_charging'],
    ['bluetooth not working', 'electrical'],
    ['iese abur de sub capota', 'temp_high'],
    ['fum de sub capota', 'fire'],
    ['turatia oscileaza', 'shakes_idle'],
    ['geamul nu urca', 'electrical'],
    ['toba sparta', 'noise_exhaust'],
    ['spirala galbena', 'other_light'],
    ['cheie franceza', 'other_light'],
    ['schimb ulei', 'other_light'],
    ['nu recunoaste cheia', 'wont_start'],
    ['apa in interior', 'water_inside'],
    ['mocheta uda', 'water_inside'],
    ['se aburesc geamurile', 'water_inside'],
    ['nu se incarca la priza', 'ev_charging'],
    ['autonomie mica', 'ev_charging'],
    // Romanian, without accents, whatever language the app is in
    ['nu porneste', 'wont_start'],
    ['masina nu porneste dimineata', 'wont_start'],
    ['nu mai pornește', 'wont_start'],
    ['s-a descarcat bateria', 'wont_start'],
    ['nu trage', 'loss_of_power'],
    ['nu are putere', 'loss_of_power'],
    ['trage dreapta', 'pulls_side'],
    ['scoate fum', 'smoke'],
    ['scoate fum negru', 'smoke'],
    ['consuma ulei', 'smoke'],
    ['becul de motor', 'check_engine_light'],
    ['martor motor aprins', 'check_engine_light'],
    ['tremura pe loc', 'shakes_idle'],
    ['volanul vibreaza', 'steering_feel'],
    ['vibreaza la franare', 'shake_driving'],
    ['scartaie la franare', 'noise_brakes'],
    ['bate la denivelari', 'noise_bumps'],
    ['bate in fata', 'noise_bumps'],
    ['huruie', 'noise_hum'],
    ['pierde ulei', 'leak'],
    ['pierde antigel', 'leak'],
    ['curge apa', 'leak'],
    ['se incalzeste motorul', 'temp_high'],
    ['consuma mult', 'high_fuel_use'],
    ['nu merge ac', 'ac_not_cold'],
    ['nu raceste clima', 'ac_not_cold'],
    ['nu da caldura', 'heater_cold'],
    ['nu intra in viteza', 'gear_manual'],
    ['patineaza ambreiajul', 'clutch'],
    ['se opreste in mers', 'stalls'],
    ['miroase a benzina', 'smell'],
    ['miroase a ars', 'smell'],
    ['geamul nu merge', 'electrical'],
    ['frana moale', 'brake_pedal'],
    ['presiune roti', 'tpms_light'],
    ['dpf infundat', 'loss_of_power'],
    ['intra in avarie', 'loss_of_power'],
  ])('"%s" → %s', (q, id) => expect(ids(q)[0]).toBe(id));

  it('shows only what fits: an engine light isn’t also about tires', () => {
    expect(ids('engine light')).toEqual(['check_engine_light']);
    expect(ids('nu trage')).toEqual(['loss_of_power']);
  });

  it('a word that several faults share lists them all', () => {
    expect(ids('vibrates')).toEqual(expect.arrayContaining(['shakes_idle', 'shake_driving']));
    expect(ids('tremură')).toEqual(expect.arrayContaining(['shakes_idle', 'shake_driving', 'steering_feel']));
    expect(ids('zgomot').length).toBeGreaterThan(3);
  });

  it('falls back to the words of the flows themselves', () => {
    expect(ids('refrigerant')).toContain('ac_not_cold');
    expect(ids('flywheel')).toContain('clutch');
  });
});

it('a car that won’t start is never told it’s fine for short trips', () => {
  for (const s of SYMPTOMS)
    for (const o of s.outcomes) expect(outcomeUrgency(s.id, o.urgency)).toBe(s.id === 'wont_start' ? 'not_starting' : o.urgency);
});
