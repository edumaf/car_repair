import { listingOverall, matchListingFlags } from './matchListingFlags';

const ids = (text: string) => matchListingFlags(text).map((m) => m.flag.id);

describe('matchListingFlags', () => {
  it('flags "wire transfer, car in storage" as a possible scam, offline (M4 acceptance)', () => {
    const m = matchListingFlags('Great car. Payment by Wire Transfer only, car in storage.');
    expect(m[0].flag.id).toBe('wire_or_gift_cards');
    expect(m[0].matched).toEqual(['Wire Transfer']);
    expect(listingOverall(m)).toBe('possible_scam');
  });

  it('quotes the ad in its own words, accents and capitals included', () => {
    const words = (text: string) => matchListingFlags(text).flatMap((m) => m.matched);
    expect(words('Mașina e în  depozit, plata prin Western Union.')).toEqual(['Western Union', 'Mașina e în depozit']);
    expect(words('Never flooded. The basement and the car Flooded in 2021')).toEqual(['Flooded']);
    expect(words('Sold as‑is')).toEqual(['as‑is']);
  });

  it.each([
    ['Clean car, one owner, runs great.', []],
    ['REBUILT TITLE, runs and drives', ['salvage_rebuilt']],
    ['Sold as-is. TMU.', ['tmu', 'as_is']],
    ['Sold as‑is', ['as_is']], // non-breaking hyphen
    ['transmission slips a little when cold', ['transmission_hint']],
    ['Has issues with the radio', []], // "as is" must not match inside "has issues"
    ['Flooded basement? no, never flooded car', ['flood_hint']],
  ])('%j → %j', (text, expected) => {
    expect(ids(text).sort()).toEqual([...expected].sort());
  });

  // How Romanian ads really say it (first-visit check, 2026-12-22): these all came out as "Looks normal".
  it.each<[string, string[]]>([
    ['Rezerv mașina doar cu avans 500 euro în cont, o aduc la comandă din Germania.', ['deposit_first']],
    ['Nu necesită investiții, numere roșii, fiscal pe loc, contract pe firmă străină.', ['contract_other_name', 'temporary_plates']],
    ['Avans înainte de vizionare', ['wire_or_gift_cards']],
    ['$300 Zelle deposit holds it', ['deposit_first']],
    ['Open title, never registered in my name', ['contract_other_name']],
    // Ordinary ads stay quiet.
    ['Vând Golf 6 2.0 TDI 2011, 198.000 km reali, unic proprietar, adus din Germania, fără accident. Accept orice test.', []],
    ['Înmatriculată în România, RCA și ITP valabile, contract pe loc.', []],
    ['Nu cer avans, nu este neînmatriculată.', []],
    ['No deposit required. Clean title in hand.', []],
  ])('Romanian and US wording: %j', (text, expected) => expect(ids(text).sort()).toEqual(expected));

  it.each([
    'No accidents, never flooded, no water damage.',
    'Not salvage. Never overheats, no rust on frame.',
    'Has never had frame damage',
    'Nu are rugină, nu a fost accidentată, fără daună totală',
    'nu a fost niciodata inundata, nu pierde antigel',
    'Niciun martor aprins? Nu are martor aprins.',
    '3.0 Hurricane engine, LED flood lights',
  ])('a denied warning sign is no warning sign: %j', (text) => expect(ids(text)).toEqual([]));

  it.each<[string, string]>([
    ['No lowballers. Salvage title', 'salvage_rebuilt'],
    ['No accidents\nSalvage title', 'salvage_rebuilt'], // another line, another sentence
    ['I accept nothing but wire transfer, no cash', 'wire_or_gift_cards'],
    ['Do not ask, only wire transfer', 'wire_or_gift_cards'],
    ['Payment by wire\ntransfer', 'wire_or_gift_cards'], // a line break from a screenshot
    ['No title', 'no_title'],
    ['Nu porneste', 'needs_work'],
    ['Never flooded, but water damage inside', 'flood_hint'],
  ])('still sees it in %j', (text, id) => expect(ids(text)).toContain(id));

  it('delivery alone is a question, not a scam (dealers deliver too)', () => {
    expect(listingOverall(matchListingFlags('Dealer. Livrare la domiciliu.'))).toBe('ask_questions');
    expect(listingOverall(matchListingFlags('Shipping included'))).toBe('ask_questions');
    expect(listingOverall(matchListingFlags('Mașina e în depozit, livrare la domiciliu.'))).toBe('possible_scam');
  });

  it('sorts by severity and summarizes', () => {
    const m = matchListingFlags('as is, salvage, western union');
    expect(m.map((x) => x.flag.severity)).toEqual(['scam', 'critical', 'caution']);
    expect(listingOverall(matchListingFlags('as is'))).toBe('ask_questions');
    expect(listingOverall([])).toBe('looks_normal');
  });
});

describe('Romanian listings (OLX / Autovit)', () => {
  it('flags advance payment by courier as a possible scam, with or without diacritics', () => {
    for (const text of ['Plată în avans, livrare prin curier, sunt plecat în străinătate.', 'plata in avans, livrare prin curier']) {
      const m = matchListingFlags(text);
      expect(listingOverall(m)).toBe('possible_scam');
    }
  });

  it('finds title and mileage warnings', () => {
    const ids = matchListingFlags('Mașina e fără acte, km necunoscuți, nu fac probă.').map((m) => m.flag.id);
    expect(ids).toEqual(expect.arrayContaining(['no_title', 'tmu', 'no_test_drive']));
  });

  it('does not match inside longer words', () => {
    expect(matchListingFlags('Proprietar, mașina e inundatabila? nu')).toEqual([]);
  });
});

describe('German listings (mobile.de / AutoScout24)', () => {
  const ids = (text: string) => matchListingFlags(text).map((m) => m.flag.id);

  it('finds a broken engine, crash damage and missing papers, with or without umlauts', () => {
    expect(ids('VW Golf 6, Motorschaden, Bastlerfahrzeug, nicht fahrbereit. Nur für Export.')).toEqual(['needs_work', 'trade_only']);
    expect(ids('Unfallwagen, Frontschaden repariert, TÜV abgelaufen, ohne Papiere.')).toEqual([
      'no_title',
      'accident_hint',
      'inspection_expired',
    ]);
    expect(ids('Ausschluss jeglicher Gewahrleistung')).toEqual(['as_is']);
    expect(ids('Tachostand nicht verbindlich, Verkauf nur an Händler')).toEqual(['tmu', 'trade_only']);
  });

  it('paying before seeing a car abroad is a possible scam', () => {
    const m = matchListingFlags('Fahrzeug steht im Ausland, Anzahlung per Überweisung, Lieferung nach Zahlung');
    expect(listingOverall(m)).toBe('possible_scam');
    expect(m.flatMap((x) => x.matched)).toContain('Anzahlung per Überweisung');
  });

  it('a clean ad stays clean', () => {
    expect(ids('Unfallfrei, kein Unfallwagen, keine Vorschäden, ohne Rost, Scheckheft gepflegt, 1. Hand, TÜV neu.')).toEqual([]);
    expect(ids('Finanzierung möglich: Anzahlung 2.000 €, Monatsrate 149 €. Mit Garantie.')).toEqual([]);
  });
});

it('an expired inspection is worth a question', () => {
  for (const text of ['Vând fără ITP', 'ITP expirat', 'MOT expired in May', 'ohne TÜV'])
    expect(matchListingFlags(text).map((m) => m.flag.id)).toEqual(['inspection_expired']);
  expect(matchListingFlags('ITP valabil 2 ani. No MOT advisories. TÜV neu.')).toEqual([]);
});

it('no service papers and a car just brought into the country are worth a question; the good versions are not', () => {
  const ids = (t: string) => matchListingFlags(t).map((m) => m.flag.id);
  expect(ids('Golf 6, nu are carte service, merge perfect')).toContain('no_service_history');
  expect(ids('No service history, runs well')).toContain('no_service_history');
  expect(ids('Scheckheft fehlt')).toContain('no_service_history');
  expect(ids('Carte service la zi, fără istoric de accidente')).not.toContain('no_service_history');
  expect(ids('Full service history, no history of accidents')).not.toContain('no_service_history');
  expect(ids('Adus recent din Germania, unic proprietar în țară')).toContain('fresh_import');
  expect(ids('Adusă recent la service pentru revizie')).not.toContain('fresh_import');
});

describe('British listings (Auto Trader, Gumtree, Facebook)', () => {
  const ids = (text: string) => matchListingFlags(text).map((m) => m.flag.id);
  it.each([
    ['Ford Focus 1.6, no V5, MOT expired, quick sale needed, deposit secures, text only', 'no_title'],
    ['Corsa D, V5C applied for', 'no_title'],
    ['Cat S repaired to a high standard', 'salvage_rebuilt'],
    ['Previously a CAT N, all repaired', 'salvage_rebuilt'],
    ['Spares or repair, engine management light on', 'needs_work'],
    ['Small deposit secures the car', 'deposit_first'],
    ['Text only please, no calls', 'no_calls'],
    ['Selling on behalf of my neighbour', 'curbstoner'],
  ])('"%s" → %s', (text, id) => expect(ids(text)).toContain(id));

  it('finds every warning sign in one ad', () => {
    expect(ids('Focus, no V5, MOT expired, quick sale needed, deposit secures, text only').sort()).toEqual(
      ['deposit_first', 'inspection_expired', 'no_calls', 'no_title', 'too_cheap_story'].sort(),
    );
  });

  it('a clean ad stays clean', () => {
    expect(ids('Full V5C in my name, 12 months MOT, no MOT advisories, never written off, not Cat S or Cat N, headlights fine.')).toEqual(
      [],
    );
  });
});

it('notices "as far as I know", also after "no accidents", and "trade or export only"', () => {
  expect(ids('Unfallfrei laut Vorbesitzer, TÜV neu.')).toEqual(['not_sure_accident']);
  expect(ids('No accidents to my knowledge.')).toEqual(['not_sure_accident']);
  expect(ids('Fără accidente din câte știu.')).toEqual(['not_sure_accident']);
  expect(ids('Verkauf nur für Export oder nur an Händler.')).toEqual(['trade_only']);
});
