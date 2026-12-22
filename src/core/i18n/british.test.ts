import { setRegion, type Region } from '../region';
import { englishFor } from './british';
import { setLang, tr } from './i18n';
import roUi from './ro.json';
import roData from '../../../data/i18n/ro.json';

const all = [...new Set([...Object.keys(roUi), ...Object.keys(roData)])];
const AMERICAN =
  /\b(tires?|windshields?|hood|trunk|fenders?|turn signals?|rocker panels?|flashlight|colou?r(?<!colour)s?|gray|curb|mold|aluminum|muffler|gasoline|rotors|Lincoln|penny|lien)\b/i;

describe('English outside the US', () => {
  it('leaves American English alone in the US', () => {
    for (const text of all) expect(englishFor(text, 'us')).toBe(text);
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
  ] as [string, Region, string][])('"%s" in %s → "%s"', (text, region, said) => expect(englishFor(text, region)).toBe(said));

  it('has no American words left in any text shown outside the US', () => {
    // Texts only shown in the US (its own selling papers and the penny test).
    const usOnly = /DMV|lien release|US: put a penny|Low compression from worn rotor/;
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
