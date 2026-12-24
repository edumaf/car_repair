// How people really write ads (critics 1-25, 2026-12-24). Before, 40 of these 46 honest sentences came out as a warning, and a
// "no rust" hid the salvage title after it.
import { isUnreadable } from './adLanguage';
import { mentionsMileage } from './fieldFlags';
import { listingFacts } from './listingFacts';
import { listingOverall, matchListingFlags } from './matchListingFlags';

const ids = (text: string) => matchListingFlags(text).map((m) => m.flag.id);

const HONEST = [
  'Vând Golf 7, preț 9.500 euro, se acceptă plata prin transfer bancar la semnarea actelor, mașina se vede în Cluj',
  'Golf for sale. Payment by bank transfer or cash on collection.',
  'Cash only. No checks, wire transfer or Zelle.',
  'Cash only, no checks, no wire transfer, no gift cards.',
  "I don't accept Western Union or gift cards.",
  'I will not accept checks, Western Union, or MoneyGram. Meet at your bank.',
  'No trades, no payments, no wire transfer',
  'No accidents, flood damage or salvage title.',
  'No accidents, leaks or water damage.',
  'Never been wrecked, flooded or salvaged.',
  'It has never been wrecked, flooded, or in a flood. Clean title.',
  'Not a salvage/rebuilt title. Clean!',
  'No title issues, ready to transfer.',
  'No title problems or liens.',
  'Clean title, no title loans on it',
  'Salvage title? NO. Clean title in hand.',
  'Accidents: none. Flood damage: none. Salvage: no.',
  'Great for small business, tax write off!',
  'Section 179 write-off for your business',
  'Airbag light is not on, all lights work',
  'No check engine light, airbag light or ABS light.',
  'Odometer replaced? No, original.',
  'Head gasket replaced in 2022 with receipts',
  'New head gasket and timing belt done last year, receipts',
  'Free carfax, not a copart car',
  'Test drive only with licensed driver and insurance',
  'Nu a fost lovita sau inundata.',
  'Nu a fost accidentata, inundata sau vopsita.',
  'Nu a fost niciodată accidentată sau inundată.',
  'Masina nu a fost niciodata implicata in accidente, inundata etc.',
  'Am facturi pentru piese si manopera.',
  'Factura si garantie pentru piese, 12 luni',
  'Am cheltuit 800 euro pentru piese noi: ambreiaj, discuri',
  'Nu are daune, nu este dauna totala sau reconstruita',
  'Avariată: Nu. Daună totală: Nu.',
  'Unfallwagen: Nein. Wasserschaden: Nein.',
  'Kein Unfall-, Hagel- oder Wasserschaden.',
  'Kein Unfall, Motorschaden oder Hagelschaden.',
  'Keine Unfälle, Vorschäden oder Nachlackierungen, nie Wasserschaden',
  'Zahlung bar bei Abholung, keine Vorkasse, keine Anzahlung per Überweisung',
  'Mit Werksgarantie, HU neu, Bastler bitte nicht melden',
  'No Cat S or Cat N, HPI clear',
  'HPI clear, not recorded as stolen, scrapped, written off or cat S/N',
  'HPI clear - no finance, never stolen, scrapped or written off',
  'Never had any accidents or been written off',
  'Motorhome, can be driven on category C licence',
  'Vând Golf, nu răspund la mesaje, doar telefon',
  'Clutch, flywheel and head gasket all fine',
];
it.each(HONEST)('an honest seller raises nothing: %j', (text) => expect(ids(text)).toEqual([]));

it.each<[string, string]>([
  // No commas: a "no" only covers the word it belongs to.
  ['runs and drives no issues salvage title $3500', 'salvage_rebuilt'],
  ['no rust salvage title 118k miles', 'salvage_rebuilt'],
  ['no accidents rebuilt title', 'salvage_rebuilt'],
  ['No trades, salvage title', 'salvage_rebuilt'],
  ['nu are probleme dauna totala reparata', 'salvage_rebuilt'],
  ['fara rugina km necunoscuti', 'tmu'],
  ['kein Rost Unfallwagen', 'accident_hint'],
  ['never had problems airbag light on', 'airbag_light'],
  ['No refunds wire transfer', 'wire_or_gift_cards'],
  ['Salvage title: no issues at all', 'salvage_rebuilt'],
  ['No title', 'no_title'],
  // Common words that were missed.
  ['title status: rebuilt', 'salvage_rebuilt'],
  ['title status: missing', 'no_title'],
  ['title status: lien', 'money_owed'],
  ['Still on finance, will settle from the sale', 'money_owed'],
  ['Lost the title years ago', 'no_title'],
  ['rebuilt status in Ontario', 'salvage_rebuilt'],
  ['CAT-S repaired', 'salvage_rebuilt'],
  ['Vând mașina avariată', 'accident_hint'],
  ['mașina a fost lovită', 'accident_hint'],
  ['km nereali', 'tmu'],
  ['speedo not working', 'tmu'],
  ['selling for parts, blown engine', 'needs_work'],
  ['consumă ulei', 'needs_work'],
  ['transmission slipping', 'transmission_hint'],
  ['am nevoie de avans', 'deposit_first'],
  ['I am getting deployed, the car will be delivered to you, handled by eBay', 'escrow_shipping'],
  ['jumătate acum, restul la livrare', 'wire_or_gift_cards'],
])('sees the warning in %j', (text, id) => expect(ids(text)).toContain(id));

it('quotes the longest words once, not three times', () => {
  expect(matchListingFlags('Check engine light on').flatMap((m) => m.matched)).toEqual(['Check engine light on']);
});

it.each([
  '98,000 original miles',
  'Km: 189.000',
  'mileage is 98,000',
  '98xxx miles',
  'Kilometer: 142.000',
  'przebieg 189 000',
  'rulaj real 189.000',
])('the mileage is in the ad: %j', (text) => expect(mentionsMileage(text)).toBe(true));
it('reads "98,000 original miles" as the mileage', () => {
  expect(listingFacts('2008 F-150, 98,000 original miles, $6,500', '$')).toEqual({ price: 6500, mileage: 98000, mileageUnit: 'mi' });
});

describe('ads in a language the app has no words for', () => {
  it.each([
    'Moteur HS, accidenté',
    'Coche accidentado, sin ITV, para piezas',
    'Vendo macchina, motore fuso, prezzo trattabile',
    'Sprzedam auto uszkodzone, bez dokumentów',
    'Продам автомобиль, двигатель не работает',
    'Te koop: Opel Corsa in goede staat',
  ])('never "Looks normal": %j', (text) => expect(isUnreadable(text)).toBe(true));

  const READABLE = [
    'Opel Astra H 1.6 benzina 105 cp, an 2006, 189.000 km. Unic proprietar din 2012, revizie facuta la zi (ulei, filtre, placute frana). ITP pana in 09.2027, RCA valabil. Nu are probleme mecanice, nu are rugina la praguri. Fara accidente. Pret 1.500 euro usor negociabil la fata locului. Tel in anunt.',
    'Vand Astra H 1.7 CDTI 2005, 1.300 euro. Masina are un mic accident pe partea stanga, a fost vopsita aripa si usa. Consuma putin ulei. Martorul de motor e aprins din cauza unui senzor. ITP expira luna asta.',
    'BMW 320d 2016, 6.900 euro. Masina se afla in Italia, eu lucrez acolo. Va pot trimite masina prin firma de transport, platiti jumatate acum si restul la livrare. Aveti 5 zile sa o testati. Contact doar pe email.',
    'Skoda Octavia 3 2.0 TDI 150 CP, 2017, 164.523 km certificati prin CarVertical. Istoric complet la reprezentanta, fara daune, fara interventii in vopsea. Garantie 12 luni inclusa. Posibilitate finantare cu avans 0%. TVA deductibil. Accept orice test la reprezentanta. 12.490 €',
    'Passat B7 2.0 TDI 2012. Kilometrajul afisat este 178.000, dar nu garantez kilometrii. Volanta bate putin la rece. Turbina refacuta. Climatronicul nu functioneaza, se rezolva cu o incarcare de freon. 5.900 euro fix',
    'Vând Dacia Logan 1.4 MPI 2009, 112.000 km reali, cumpărată nouă din reprezentanță, condusă de tata. Nu a fost lovită niciodată. Motivul vânzării: am luat alta. Mică zgârietură pe bara spate. 2.600 euro',
    'Renault Megane 2 1.5 dci, motor batut, se vinde pentru dezmembrare sau reparatie. Actele sunt radiate. 500 euro',
    "2014 Nissan Altima 2.5 S - $5,900. 118k miles. Clean title in hand, never been in an accident, no leaks, no check engine light, no warning lights. New tires and brakes. Non smoker. Test drives welcome, bring your mechanic. Cash or cashier's check at your bank.",
    '2013 Altima $3,200 obo. Runs and drives, CVT whines a little and hesitates when hot. Check engine light comes on sometimes, just an O2 sensor. AC needs a recharge. Sold as is, no refunds.',
    "2015 Honda CR-V EX, 62k miles, only $4,800. I'm in the Army and getting deployed next week. The car is already at the shipping company and will be delivered to you, you get 5 days to inspect it. Payment is handled by eBay. Email me at my wife's address.",
    '2016 Toyota Camry LE $11,500, 88,400 miles. Not a salvage, not a rebuild, title is clean and in my name. Carfax available, zero accidents. No deposit needed, no scams, serious buyers only.',
    '04 Civic runs great! Lost the title but you can get a duplicate at DMV. Tags expired. 190k. $1500 firm',
    "2012 Ford Escape $4,500. Title is signed by previous owner, never transferred it. Selling for my brother in law. Don't have time for calls, message only.",
    '2015 Ford Fiesta 1.0 EcoBoost Zetec 5dr, 48,200 miles, FSH, 12 months MOT with no advisories, 2 former keepers, HPI clear, never been written off, cambelt done at 45,000. Two keys. Insurance group 11. £6,495',
    "Fiesta ST 2016 Cat S (light damage to nearside wing, no structural damage), repaired and MOT'd. V5 present. 55k. £5,200 ono",
    'Audi A3 2017 £4,000. I moved to Spain for work and car is with me, no longer needed here. I can ship it to your door, you pay via Royal Mail escrow after I send tracking. £500 bank transfer to reserve.',
    'Corsa 1.2 2011, starts drives, needs clutch soon, EML comes on now and then, small oil leak. MOT till Jan. Bargain £900 no timewasters, no offers, first to see will buy',
    'VW Passat Variant 2.0 TDI Comfortline, EZ 06/2016, 142.000 km, 1. Hand, unfallfrei, scheckheftgepflegt, Nichtraucher, TÜV/AU neu, 8-fach bereift. Keine Mängel bekannt. Kein Unfall, kein Rost, nicht nachlackiert. VB 12.900 €',
    'VW Passat B8 2.0 TDI, 178.000 km, 9.900 €. Verkauf im Kundenauftrag, ohne Gewährleistung und Garantie. Fahrzeug hatte einen reparierten Seitenschaden. Gelegentlich leuchtet die Motorkontrollleuchte. HU fällig.',
    'Golf 7 GTI 2015, 7.500 €. Ich bin beruflich in England, das Fahrzeug wird durch eine Spedition geliefert. Zahlung über Treuhand, Sie haben 7 Tage Rückgaberecht. Bitte nur E-Mail.',
    '2017 Honda Pilot EX-L, 94,000 mi, one owner, never flooded, no water damage, garage kept, all records. Family is growing, need a minivan. $19,900 OBO',
    'Tesla Model 3 2019 $15k, 70k miles. Can hold it for you if you Venmo me $500 first, lots of interest. No in person viewing until deposit.',
    'Toyota Yaris 2010, 145000 km, nu bate, nu troncane, nu fumega. Nu necesita nicio investitie. Nu este adusa din import, nu a fost inundata, nu are daune, acte in regula, fiscal pe loc. 4.200 euro neg.',
    '2017 Honda Odyssey EX-L. Clean Carfax, no accidents reported, 91,210 miles. Dealer doc fee $499. Financing available, $1,500 down, bad credit OK. Extended warranty available. We deliver! Stock #4412. $17,995',
    '2008 F-250 6.4 deleted and tuned, runs strong, small coolant leak, 212k. No title issues. $12,500',
    'Nissan Leaf 24kWh 2014, 3 battery bars lost, 60 miles range. No cable. £3,200. Sold as seen no returns',
    'Honda Civic adus din SUA, titlu salvage, reparat, 98.000 mile, inmatriculat RO. 9.900 euro',
    'Golf 7 1.6 TDI, 2014, 203.000 km. Nu am avut accidente majore, nu are elemente revopsite. Nu are martori aprinsi in bord. Se accepta orice verificare. 8.200 euro',
    "Honda Jazz 2012 72,000 miles. No warning lights on, no engine management light, no rust, no head gasket issues, doesn't overheat. Not been in any accidents. £4,250",
    '2011 Prius, 143,000 miles, no hybrid battery issues, no head gasket problems, no salvage or rebuilt title, no flood damage. Clean title. $5,800',
    'Clean title. No accidents, leaks, rust or flood damage. No smoking, pets, or salvage history. 99,500 miles $8,000',
    'Kein Wasserschaden, kein Motorschaden, kein Hagelschaden, keinerlei Unfallschäden. Getriebe schaltet einwandfrei. 120.000 km 8.900 €',
  ];
  it('reads English, Romanian and German ads, and a bare list of facts', () => {
    const wrong = [...READABLE, ...HONEST, 'VW Golf VII 2.0 TDI 150 cp, automat, navi, 2016, 165000 km, 12500 euro'].filter(isUnreadable);
    expect(wrong).toEqual([]);
  });
});

it('an honest cash seller isn’t a scam', () => {
  expect(listingOverall(matchListingFlags('Cash only. No checks, wire transfer or Zelle.'))).toBe('looks_normal');
});

it('money first and a car nobody can see is a scam, also without the word "wire" (critic 150)', () => {
  for (const ad of [
    'Vand Golf 7, plata prin transfer bancar in avans, masina se afla in depozit',
    'VW Golf 7 for sale, payment by bank transfer in advance',
  ])
    expect(listingOverall(matchListingFlags(ad))).toBe('possible_scam');
});
