import { roleFrom, roleOfStage } from './role';

it('falls back to buyer', () => {
  expect(roleFrom(null)).toBe('buyer');
  expect(roleFrom('owner')).toBe('buyer');
  expect(roleFrom('dealer')).toBe('dealer');
});

it.each([
  ['found', 'buyer'],
  ['today', 'buyer'],
  ['browsing', 'buyer'],
  ['owner', 'buyer'],
  ['seller', 'seller'],
  ['dealer', 'dealer'],
  [undefined, 'buyer'],
])('welcome answer %s → %s', (stage, role) => expect(roleOfStage(stage)).toBe(role));
