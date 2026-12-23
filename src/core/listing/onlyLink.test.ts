import { cantCheck, isOnlyLink } from './onlyLink';

describe('isOnlyLink', () => {
  it.each([
    'https://www.autovit.ro/autoturisme/anunt/volkswagen-golf-ID7Hxyz.html',
    '  www.olx.ro/d/oferta/golf-6-IDabc.html ',
    'facebook.com/marketplace/item/123456',
    'Volkswagen Golf 2.0 TDI 2011 https://www.autovit.ro/anunt/ID7H.html', // what a share sheet copies
  ])('a link alone has no text to check: %j', (text) => expect(isOnlyLink(text)).toBe(true));

  it.each([
    '',
    null,
    'Golf 6',
    'Vand Golf 6, 6.200 euro',
    'Motor 2.0/diesel, consum 5.5/100, pret 6.200/negociabil',
    'Vand Golf 6 2.0 TDI 2011, 198.000 km, unic proprietar, accept orice test. https://www.autovit.ro/anunt/ID7H.html',
  ])('text we can check: %j', (text) => expect(isOnlyLink(text)).toBe(false));
});

describe('cantCheck', () => {
  it.each([
    ['hi', 'short'],
    ['golf 6', 'short'],
    ['www.olx.ro/d/oferta/golf-6-IDabc.html', 'link'],
    ['salvage title', null], // short, but it says a lot
    ['Vand Golf 6, 6.200 euro, 198.000 km', null],
    ['', null],
    [null, null],
  ])('%j → %s', (text, why) => expect(cantCheck(text)).toBe(why));
});
