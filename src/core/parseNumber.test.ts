import { parseNumber } from './parseNumber';

describe('parseNumber', () => {
  it.each([
    ['15900', 15900],
    ['15,900', 15900],
    ['7.900', 7900],
    ['7.900 €', 7900],
    ['$15 900', 15900],
    ['1.234.567', 1234567],
    ['1,234,567', 1234567],
    ['180 000 km', 180000],
    ['8.5', 8.5],
    ['8,5', 8.5],
    ['1,234.56', 1234.56],
    ['1.234,56', 1234.56],
    ['2019', 2019],
    ['7900.', 7900],
  ])('%s is %d', (text, n) => expect(parseNumber(text)).toBe(n));

  it.each(['', '  ', 'abc', '€', '.', '1.2.3'])('"%s" is no number', (text) => expect(parseNumber(text)).toBeNull());
});
