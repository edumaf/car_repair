import { missing } from '../../../scripts/i18n-extract';
import ro from './ro.json';
import { curlyQuotes, getLang, langFromLocale, plural, setLang, tr } from './i18n';

describe('i18n', () => {
  afterEach(() => setLang('en'));

  it('every visible string has a Romanian translation (run `npm run i18n` to list gaps)', () => {
    expect(missing(ro as Record<string, string>).map((m) => `${m.where}: ${m.key}`)).toEqual([]);
  });

  it('translations keep the same {placeholders}', () => {
    const ph = (s: string) => (s.replace(/:de\}/g, '}').match(/\{\w+\}/g) ?? []).sort().join(',');
    const bad = Object.entries(ro as Record<string, string>).filter(([k, v]) => ph(k) !== ph(v));
    expect(bad).toEqual([]);
  });

  it('falls back to English, keeps surrounding spaces and fills variables', () => {
    setLang('en');
    expect(tr('Compare {n} cars', { n: 2 })).toBe('Compare 2 cars');
    setLang('ro');
    expect(getLang()).toBe('ro');
    expect(tr('Compare {n} cars', { n: 2 })).toBe('Compară 2 mașini');
    expect(tr(' (matches)')).toBe(' (se potrivește)');
    expect(tr('Not a key at all')).toBe('Not a key at all');
  });

  it('Romanian plurals use "de" from 20', () => {
    setLang('ro');
    expect(tr('Not started · {total} checks', { total: 56 })).toBe('Neînceput · 56 de verificări');
    expect(tr('Not started · {total} checks', { total: 10 })).toBe('Neînceput · 10 verificări');
    expect(tr('Show all {n} recalls', { n: 112 })).toBe('Arată toate cele 112 rechemări');
    expect(tr('{checked} / {total} checks', { checked: 10, total: 100 })).toBe('10 / 100 de verificări');
    expect(plural(1, '{n} recall', '{n} recalls', '{n} de rechemări')).toBe('1 rechemare');
    expect(plural(3, '{n} recall', '{n} recalls', '{n} de rechemări')).toBe('3 rechemări');
    expect(plural(25, '{n} recall', '{n} recalls', '{n} de rechemări')).toBe('25 de rechemări');
    setLang('en');
    expect(plural(25, '{n} recall', '{n} recalls', '{n} de rechemări')).toBe('25 recalls');
  });

  it('groups thousands in counts and shows printed quotes', () => {
    setLang('en');
    expect(plural(2315, '{n} recall', '{n} recalls', '{n} de rechemări')).toBe('2,315 recalls');
    expect(curlyQuotes("VINs don't match")).toBe('VINs don’t match');
    expect(curlyQuotes('Chrysler 200 "look at the transmission".')).toBe('Chrysler 200 “look at the transmission”.');
    expect(curlyQuotes("a 'protection' service, the seller's 'easy fix'")).toBe('a ‘protection’ service, the seller’s ‘easy fix’');
    expect(curlyQuotes('17" or 18" wheels, under 2/32": worn')).toBe('17" or 18" wheels, under 2/32": worn');
    expect(curlyQuotes("No title ('it's coming in the mail')")).toBe('No title (‘it’s coming in the mail’)');
  });

  it('picks Romanian only for ro locales', () => {
    expect(langFromLocale('ro-RO')).toBe('ro');
    expect(langFromLocale('en-US')).toBe('en');
    expect(langFromLocale(undefined)).toBe('en');
  });
});
