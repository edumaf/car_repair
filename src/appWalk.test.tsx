// The whole app in its iPhone version (real screens, real router, real database code), used the way a person does.
// The browser preview can't show phone-only mistakes (2026-12-22: every `router.replace` failed on the owner's phone
// and nowhere else); this can. Any error or console error on the way fails it. The camera, photos and sharing are the
// only parts left out: they need a real phone.
import { act, fireEvent, screen as shown } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import learn from '../content/learn.json';
import parts from '../data/parts.json';
import symptoms from '../data/symptoms.json';
import { setApiMode } from '@/core/api/mode';
import { tr } from '@/core/i18n/i18n';
import { createTestDb } from '@/db/__testutils__/nodeSqlDb';
import { router } from '@/navigation';

const mockSql = createTestDb({ migrated: false });
const mockDb = {
  ...mockSql,
  execSync: (sql: string) => void mockSql.execAsync(sql),
  withExclusiveTransactionAsync: (work: (txn: typeof mockSql) => Promise<void>) => work(mockSql),
  withTransactionAsync: (work: () => Promise<void>) => work(),
};
jest.mock('expo-sqlite', () => ({ openDatabaseSync: () => mockDb, openDatabaseAsync: async () => mockDb }));

const errors: string[] = [];
const alerts: { title: string; press: (button: string) => void }[] = [];

const settle = (ms = 400) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const at = () => (screen as unknown as { getPathname(): string }).getPathname();
const controls = () =>
  ['button', 'radio', 'switch'].flatMap((role) => shown.queryAllByRole(role).map((n) => `${role}: ${n.props.accessibilityLabel ?? '…'}`));
/** The control with this English name, in whatever language the app is in; the one on top if several. */
const find = (role: string, name: string | RegExp) => {
  const found = shown.queryAllByRole(role, { name: typeof name === 'string' ? tr(name) : name });
  if (!found.length) throw new Error(`No ${role} "${name}" on ${at()}. There: ${controls().join(', ')}`);
  return found[found.length - 1];
};
const tap = async (role: string, name: string | RegExp, ms?: number) => {
  const el = find(role, name);
  await act(async () => void fireEvent.press(el));
  await settle(ms);
};
const press = (name: string | RegExp, ms?: number) => tap('button', name, ms);
const pick = (name: string | RegExp, ms?: number) => tap('radio', name, ms);
const flip = async (name: string, on: boolean) => {
  const el = find('switch', name);
  await act(async () => void fireEvent(el, 'valueChange', on));
  await settle();
};
/** Types into the nth text field on the screen (negative: from the end). */
const type = async (nth: number, text: string) => {
  const field = shown.root!.queryAll((n) => n.type === 'TextInput').at(nth)!;
  await act(async () => void fireEvent.changeText(field, text));
  await settle();
};
const go = async (path: string) => {
  await act(async () => {
    if (router.canDismiss()) router.dismissAll();
  });
  await act(async () => router.navigate(path as '/'));
  await settle(1000);
  expect(at()).toBe(path.split('?')[0]);
};
const sees = (text: string | RegExp) => expect(shown.queryAllByText(typeof text === 'string' ? tr(text) : text).length).toBeGreaterThan(0);
/** Saving a car can be followed by the paywall. Returns the new car's id. */
const savedCar = async () => {
  if (at() === '/paywall') await press('Close', 1000);
  expect(at()).toMatch(/^\/car\/[^/]+$/);
  return at().split('/')[2];
};

beforeAll(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation((...a) => void errors.push(`${at()}: ${a.map(String).join(' ').slice(0, 700)}`));
  jest.spyOn(Alert, 'alert').mockImplementation((title, _message, buttons?: AlertButton[]) => {
    alerts.push({ title: String(title), press: (b) => buttons?.find((x) => x.text === tr(b))?.onPress?.() });
  });
});
// Each part opens the app again, like closing and reopening it: the cars must still be there.
beforeEach(async () => {
  setApiMode('mock'); // the sample cars, no internet
  await renderRouter('./src/app');
  await settle(1500);
});
afterEach(() => expect(errors.splice(0)).toEqual([]));

let golf = '';
let altima = '';

it('goes from the welcome questions to a verdict', async () => {
  await press('Get started');
  for (const answer of ['Found a car I like', 'Private seller', 'A little', 'Hidden problems']) await pick(answer, 900);
  await press('Not now', 1000);
  expect(at()).toBe('/check');

  // A car from our list, found by typing.
  await press('Pick make and model', 1000);
  await type(0, 'golf 6');
  await press(/^Volkswagen Golf, Mk6/);
  await press(/^2\.0 TDI/);
  await press('2011');
  await press('Save and see the report', 2500);
  golf = await savedCar();
  sees('Known problems');

  // A US car, by VIN.
  await go('/add/vin');
  await type(-1, '1N4AL3AP4DC900001');
  await press('Look it up', 2500);
  await press(/^Save/, 2500);
  altima = await savedCar();

  // The inspection, tapped quickly: every answer is kept.
  await press('Start the inspection', 1000);
  if (at() !== `/car/${altima}/inspect`) await go(`/car/${altima}/inspect`);
  for (let n = 0; n < 24; n++) {
    await pick(n === 7 ? 'Problem' : n === 9 ? 'Not sure' : 'Looks OK', 60);
    await press('Next item', 60);
  }
  await go(`/car/${altima}`);
  find('button', /Inspection: 24 of \d+ checks done/);
  await go(`/car/${altima}/verdict`);
  sees('Negotiation script');

  // A scam ad turns it into "Possible scam": nothing to negotiate or answer.
  await go(`/car/${altima}`);
  await press('Listing');
  await type(-1, 'Nissan Altima, $7,900. Car is in storage, payment by wire transfer.');
  await press('Check the listing', 1000);
  await go(`/car/${altima}/verdict`);
  sees('Possible scam');
  expect(shown.queryByText('Negotiation script')).toBeNull();
  await pick('Passed');

  // Serious problems on the other car: walk away, with a polite refusal.
  await go(`/car/${golf}/inspect`);
  for (let n = 0; n < 7; n++) {
    await pick('Problem', 60); // the first section, papers: "VIN matches everywhere" is one of them
    await press('Next item', 60);
  }
  await go(`/car/${golf}/verdict`);
  sees('Walk away');
  sees('How to say no');
}, 60_000);

it.each(['English', 'Română'])(
  'opens every page in %s',
  async (language) => {
    await go('/settings');
    await pick(language, 1500);
    await go('/settings');
    await flip('Simulate Premium', true);
    const cars = [golf, altima];
    for (const path of [
      ...['/', '/check', '/diagnose', '/learn', '/paywall?placement=premium_feature', '/dev/design'],
      ...['/add/scan', '/add/vin', '/add/ymm', '/add/model', `/add/model?carId=${golf}`, '/add/model?for=parts'],
      ...cars.flatMap((id) => ['', '/inspect', '/verdict', '/price', '/share'].map((x) => `/car/${id}${x}`)),
      ...['/car/nope', `/compare?ids=${cars.join(',')}`],
      ...['P0301', 'P0217', 'P1234', 'P0999'].map((x) => `/diagnose/code/${x}`),
      ...symptoms.symptoms.map((x) => `/diagnose/symptom/${x.id}`),
      ...learn.guides.map((x) => `/learn/${x.id}`),
      ...['/parts', `/parts?carId=${golf}`, ...parts.categories.map((x) => `/parts/${x.id}?carId=${golf}`)],
    ])
      await go(path);
  },
  90_000,
);

it('shows the welcome again and deletes everything', async () => {
  await go('/settings');
  await pick('English', 1500);
  await go('/settings');
  await press('Delete all my data');
  await act(async () => alerts.at(-1)!.press('Delete everything'));
  await settle(2500);
  expect(at()).toBe('/onboarding');
  expect(await mockSql.getAllAsync('SELECT id FROM cars')).toEqual([]);
}, 60_000);
