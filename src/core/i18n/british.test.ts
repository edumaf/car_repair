import { setRegion, type Region } from '../region';
import { englishFor, WHOLE, WHOLE_US } from './british';
import { setLang, tr } from './i18n';
import roUi from './ro.json';
import roData from '../../../data/i18n/ro.json';

const all = [...new Set([...Object.keys(roUi), ...Object.keys(roData)])];
const AMERICAN =
  /\b(tires?|windshields?|hood|trunk|fenders?|turn signals?|rocker panels?|flashlight|colou?r(?<!colour)s?|gray|curb|mold|aluminum|muffler|gasoline|rotors|Lincoln|penny|lien|gas pedal|press the gas|backup camera|headliner|sway bar|oil pan|tie[- ]rods?|wire (?:money|transfers?)|\$20)\b/i;

const BRITISH =
  /\b(tyres?|bonnet|windscreen|petrol|gearbox(es)?|motorway|handbrake|number plate|grey|litres?|saloon|estate|aluminium|propshaft|handbook|sills|judder|spanner|torch|labour|behaviour|vapour|refuelling|\w+(?:all|van|bil|gn)is(?:ed|er|ing)|ageing|wheel nuts|bushes|misty|flat battery|going flat|full lock|put right|petrols|(?<!clutch )discs?|MPV|°C|boot (lid|floor)|(big|huge) boot|registration document)\b/i;

describe('English in every region', () => {
  it('has no British words left in any text shown in the US', () => {
    expect(all.map((x) => englishFor(x, 'us')).filter((x) => BRITISH.test(x))).toEqual([]);
  });

  it('speaks in miles in the US and the UK, in kilometres elsewhere', () => {
    const units = all.filter((x) => true);
    expect(units.flatMap((x) => [englishFor(x, 'us'), englishFor(x, 'uk')]).filter((x) => /\bkm\b/.test(x))).toEqual([]);
    expect(units.map((x) => englishFor(x, 'eu')).filter((x) => /\b(miles?|mi|mph)\b/.test(x))).toEqual([]);
  });

  it('still knows every text it has another version for', () => {
    expect([...Object.keys(WHOLE), ...Object.keys(WHOLE_US)].filter((x) => !all.includes(x))).toEqual([]);
  });

  it('never writes "a engine"', () => {
    const wrong = /\ba (engine|aluminium|estate|indicator|owner)\b|\ban (gas|gearbox|wagon|transmission|turn|torch|boot|bonnet)\b/i;
    for (const r of ['us', 'uk', 'eu'] as const) expect(all.map((x) => englishFor(x, r)).filter((x) => wrong.test(x))).toEqual([]);
  });

  it.each([
    ['Tire pressure light is on', 'uk', 'Tyre pressure light is on'],
    ['Smoke from under the hood', 'uk', 'Smoke from under the bonnet'],
    ['Good tire tread', 'ro', 'Good tyre tread'],
    ['Ask to see the title.', 'uk', 'Ask to see the V5C logbook.'],
    ['Ask to see the title.', 'eu', 'Ask to see the registration document.'],
    ['Insert a penny upside down into the tread (US).', 'uk', 'Put a 20p coin into the main tread grooves.'],
    ['Warped or worn brake discs (rotors)', 'uk', 'Warped or worn brake discs'],
    ['Highway speed check', 'uk', 'Motorway speed check'],
    ['Transmission fluid service', 'uk', 'Gearbox oil service'],
    ['Ask for gearbox oil changes', 'us', 'Ask for transmission fluid changes'],
    ['Big boot for the price', 'us', 'Big trunk for the price'],
    [
      'Look behind the front wheels for a torn rubber boot and grease spray',
      'us',
      'Look behind the front wheels for a torn rubber boot and grease spray',
    ],
    ['Ask for proof of DSG oil changes every ~60,000 km / 40,000 mi', 'us', 'Ask for proof of DSG oil changes every ~40,000 miles'],
    ['Ask for proof of DSG oil changes every ~60,000 km / 40,000 mi', 'ro', 'Ask for proof of DSG oil changes every ~60,000 km'],
    ['Brake firmly from ~30 mph on an empty road.', 'eu', 'Brake firmly from ~50 km/h on an empty road.'],
    ['Good tire tread', 'us', 'Good tire tread'],
  ] as [string, Region, string][])('"%s" in %s → "%s"', (text, region, said) => expect(englishFor(text, region)).toBe(said));

  it('has no American words left in any text shown outside the US', () => {
    // Texts only shown in the US (its own selling papers and the penny test).
    const usOnly = /DMV|lien release|Put a penny|Low compression from worn rotor/;
    const left = all.filter((x) => !usOnly.test(x) && AMERICAN.test(englishFor(x, 'uk'))).map((x) => englishFor(x, 'uk'));
    expect(left).toEqual([]);
  });

  it('keeps every {variable}', () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const text of all) expect(vars(englishFor(text, 'uk'))).toBe(vars(text));
  });

  it('is what tr() shows, and Romanian stays Romanian', () => {
    setRegion('uk');
    try {
      expect(tr('Good tire tread')).toBe('Good tyre tread');
      setLang('ro');
      expect(tr('Good tire tread')).not.toMatch(/tyre/);
    } finally {
      setLang('en');
      setRegion('us');
    }
  });
});
