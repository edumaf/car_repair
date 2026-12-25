import { sideFrom, sideOf } from './side';

const car = { status: 'considering', purpose: 'buy', soldPrice: null, soldOn: null } as const;

it('starts with buying', () => {
  expect(sideFrom(null)).toBe('buy');
  expect(sideFrom('dealer')).toBe('buy');
  expect(sideFrom('sell')).toBe('sell');
});

it.each([
  ['a car you’re looking at', {}, 'buy'],
  ['one you passed on', { status: 'passed' }, 'buy'],
  ['one you bought', { status: 'bought' }, 'sell'],
  ['your own, for sale', { purpose: 'sell' }, 'sell'],
  ['sold', { status: 'bought', soldOn: '2026-12-01' }, 'sell'],
] as const)('%s', (_name, patch, side) => expect(sideOf({ ...car, ...patch })).toBe(side));
