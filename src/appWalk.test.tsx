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
import { getListingDraft } from '@/state/listingDraft';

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
/** Two quick taps on the same button, the second before the screen could react to the first. */
const pressTwice = async (name: string | RegExp, ms?: number) => {
  const el = find('button', name);
  const event = { stopPropagation: () => {}, nativeEvent: {} };
  await act(async () => {
    el.props.onClick(event);
    el.props.onClick(event);
  });
  await settle(ms);
};
const count = async (table: 'cars' | 'costs' | 'comparables') =>
  (await mockSql.getAllAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`))[0].n;
const pick = (name: string | RegExp, ms?: number) => tap('radio', name, ms);
/** The switch on top of the garage and of "Add a car". */
const side = (name: 'Buying' | 'Selling') => tap('tab', new RegExp(`^${tr(name)}`));
const chosen = (role: string, name: string | RegExp) => {
  const s = find(role, name).props.accessibilityState;
  return !!(s?.checked ?? s?.selected);
};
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
/** Types, then leaves the field (that's when a price is saved). */
const fill = async (nth: number, text: string) => {
  await type(nth, text);
  const field = shown.root!.queryAll((n) => n.type === 'TextInput').at(nth)!;
  await act(async () => void fireEvent(field, 'blur'));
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
let mine = '';

it('goes from the welcome to a verdict', async () => {
  await press('Get started', 1000);
  expect(at()).toBe('/'); // no questions: the garage, on "Buying"
  expect(chosen('tab', 'Buying')).toBe(true);
  sees('Check your first car');
  await side('Selling');
  sees('Sell your car without surprises');
  await side('Buying');
  await press('Check a car', 1000);
  expect(at()).toBe('/check');

  // A car from our list, found by typing.
  await press('Pick make and model', 1000);
  await type(0, 'golf 6');
  await press(/^Volkswagen Golf, Mk6/);
  await press(/^2\.0 TDI/);
  await press('2011');
  expect(chosen('radio', 'Not sure')).toBe(true); // never guessed for a car they may buy
  await pick('Private seller');
  await press('Save and see the report', 700);
  sees('Known problems');
  // Into the inspection before the first paywall is due: it waits for the report, never on top of a check.
  await press('Full check', 2000);
  expect(at()).toMatch(/inspect$/);
  await pick('Looks OK'); // one answer: now this car has had the free check of the month
  await act(async () => router.back());
  await settle(2000);
  expect(at()).toBe('/paywall');
  golf = await savedCar();

  // A US car, by VIN.
  await go('/add/vin');
  await type(-1, '1N4AL3AP4DC900001');
  await press('Look it up', 2500);
  await press(/^Save/, 2500);
  altima = await savedCar();
  // The owner complaints came after the rest, and are kept with the car.
  const { report } = (await mockSql.getFirstAsync<{ report: string }>(
    'SELECT vehicle_report_json AS report FROM cars WHERE id = ?',
    altima,
  ))!;
  expect(JSON.parse(report)).toMatchObject({ complaints: { total: expect.any(Number) }, recalls: expect.any(Array) });
  expect(JSON.parse(report).complaintsAsk).toBeUndefined();

  // The inspection, tapped quickly: every answer is kept.
  // One car a month is free: this is the second one, so it waits for the next month or Premium.
  await press('Full check', 1000);
  expect(at()).toBe('/paywall');
  shown.getByText(/^Free again on .*This month’s check: .*Golf\.$/);
  await press('Close', 1000);
  const today = Date.now();
  jest.setSystemTime(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1, 9));
  await press('Full check', 1000);
  expect(at()).toBe(`/car/${altima}/inspect`);
  jest.setSystemTime(today);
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

it('follows a dealer’s car from the offer to the profit', async () => {
  await go('/settings');
  await flip('Simulate Premium', true);
  await go('/add/model');
  await type(0, 'octavia 2015');
  await press(/^Skoda Octavia/);
  await press(/TDI/);
  await press('2015');
  await fill(0, '8000');
  const before = await count('cars');
  await pressTwice('Save and see the report', 2500);
  expect(await count('cars')).toBe(before + 1); // tapped twice, one car
  const octavia = await savedCar();

  // The quick check: ten checks, then the problems it found.
  await press('Quick check', 1000);
  expect(at()).toBe(`/car/${octavia}/inspect`);
  sees('1 of 10');
  for (let n = 0; n < 10; n++) {
    await pick(n === 3 ? 'Problem' : 'Looks OK', 60);
    if (n < 9) await press('Next item', 60);
  }
  await press('See the verdict', 1000);
  sees('Quick check done: 1 problem found');
  sees('Negotiation script');

  // What it may cost, what it did cost, and what is left.
  await go(`/car/${octavia}`);
  await press(/^Buying it to resell\?/, 1000);
  expect(at()).toBe(`/car/${octavia}/money`);
  await fill(-2, '9500');
  sees(/At this price you earn nothing/); // never "the price fits" before the profit is known
  await fill(-1, '1000');
  await press('Add a cost');
  await type(-2, '300');
  await pressTwice('Add');
  expect(await count('costs')).toBe(1);
  sees(/The asking price fits/);
  // The ad turns out to be a scam: the money page knows it too, without opening the verdict first. And back.
  const listing = async (text: string) => {
    await go(`/car/${octavia}`);
    await press('Listing');
    if (shown.queryByRole('button', { name: 'Edit the listing text' })) await press('Edit the listing text');
    await type(-1, text);
    await press('Check the listing', 1000);
    await go(`/car/${octavia}/money`);
  };
  await listing('Skoda Octavia, 8000. Car is in storage, payment by wire transfer.');
  expect(shown.queryByText(/The asking price fits/)).toBeNull();
  sees(/the verdict is “Walk away”/);
  await listing('Skoda Octavia 2015, one owner, service book, 8000, can be seen in town any day.');
  sees(/The asking price fits/);
  await press('I bought it');
  await type(-1, '7500');
  await press('Save');
  sees(/\+.*1,700/);
  // A slip: put back as not bought, then bought again.
  await press('Not bought after all');
  alerts.at(-1)!.press('Not bought');
  await settle();
  sees('Before you buy');
  expect(await mockSql.getAllAsync('SELECT status, paid_price, paid_on FROM cars WHERE id = ?', octavia)).toEqual([
    { status: 'considering', paid_price: null, paid_on: null },
  ]);
  await press('I bought it');
  await type(-1, '7500');
  await press('Save');
  sees(/\+.*1,700/);
  // "I paid" takes the place of "I can sell it for" on the page: it must show its own number.
  expect(shown.root!.queryAll((n) => n.type === 'TextInput').map((n) => n.props.value)).toEqual(expect.arrayContaining(['7500', '9500']));
  // Bought: it moved to "Selling" by itself, with the money on its card.
  await go('/');
  expect(chosen('tab', /^Selling/)).toBe(true);
  sees('Your cars');
  sees(/\+.*1,700/);
  // Its selling plan is about their price; who sold it to them and for how much is history.
  await go(`/car/${octavia}/sell`);
  find('button', /9,500/);
  expect(shown.queryByRole('button', { name: /8,000|Add seller/ })).toBeNull();
  await go('/');
  // The next car they check at a seller isn't theirs, whatever the garage shows.
  await press('Check a car', 1000);
  expect(chosen('tab', 'Buying')).toBe(true);
  await go('/');
  expect(chosen('tab', /^Selling/)).toBe(true);
  await go(`/car/${octavia}/money`);
  await press('I sold it');
  await type(-1, '9300');
  await press('Save');
  sees(/\+.*1,500/);
  // The buyer brings it back while a new price is still being typed: that price must not sell it again.
  await type(-1, '9100');
  await press('Not sold after all');
  alerts.at(-1)!.press('Back in stock');
  await settle(1000);
  expect(await mockSql.getAllAsync('SELECT sold_price, sold_on FROM cars WHERE id = ?', octavia)).toEqual([
    { sold_price: null, sold_on: null },
  ]);
  await press('I sold it');
  await type(-1, '9300');
  await press('Save');
  sees(/\+.*1,500/);
  await go('/');
  sees(/\+.*1,500/);
  // The cars they're looking at are on the other half.
  await side('Buying');
  sees('Your list');
  expect(shown.queryByText(/Octavia/)).toBeNull();
  sees(/2011 Volkswagen Golf/);
  expect(await mockSql.getAllAsync('SELECT kind, amount FROM costs')).toEqual([{ kind: 'repair', amount: 300 }]);
}, 60_000);

it('plans the sale of your own car', async () => {
  await go('/');
  await side('Selling');
  await press('Add another car', 1000);
  sees('Add your car');
  await go('/add/model');
  await type(0, 'golf 6');
  await press(/^Volkswagen Golf, Mk6/);
  await press(/^2\.0 TDI/);
  await press('2010');
  expect(chosen('radio', 'Me')).toBe(true);
  await fill(0, '5500');
  await press('Save and see the report', 2500);
  mine = await savedCar();
  expect(shown.queryByText('Listing check')).toBeNull(); // no buyer's advice about your own car

  await press('Get it ready to sell', 1000);
  await press('Quick check', 1000);
  await pick('Problem', 60);
  await press('Plan', 1000).catch(() => press('See the plan', 1000));
  expect(at()).toBe(`/car/${mine}/sell`);
  sees('Tell every buyer, in writing'); // the first check on your own car: the service papers
  sees(/2010 Volkswagen Golf[\s\S]*5,500[\s\S]*What you should know/);
  await act(async () => void fireEvent.press(shown.getAllByRole('checkbox')[0]));
  await settle();
  await press('I sold it', 1000);
  sees('Still to do');
  // A slip on "Not sold after all" asks first: the day and the price would be gone.
  await press('Not sold after all');
  expect(alerts.at(-1)!.title).toBe('Back in stock?');
  sees('Still to do');
  await go('/');
  sees('Sold');
  find('button', 'After the sale');
}, 60_000);

it('checks an ad on its own, then takes it along when the car is added', async () => {
  await go('/check');
  await side('Buying');
  await press(/^Check an ad/, 1000);
  expect(at()).toBe('/listing');
  await type(0, 'https://example.com/ad/123');
  sees(/This is only a link/);
  await type(0, 'Golf 6 2.0 TDI, salvage title, no test drive. $7,900, 121,000 miles');
  await press('Check the ad');
  sees('Ask questions');
  sees('Serious warning');
  sees(/7,900/);
  // Going back before adding: the ad doesn't end up on the next car.
  await press('Add this car', 1000);
  expect(at()).toBe('/add/model');
  await act(async () => router.back());
  await settle(1000);
  expect(getListingDraft()).toBeNull();
  await press('Add this car', 1000);
  await type(0, 'golf 6');
  await press(/^Volkswagen Golf, Mk6/);
  await press(/^2\.0 TDI/);
  await press('2011');
  await press('Save and see the report', 2500);
  const id = await savedCar();
  const car = await mockSql.getFirstAsync<{ listing_text: string; asking_price: number; mileage: number }>(
    'SELECT listing_text, asking_price, mileage FROM cars WHERE id = ?',
    id,
  );
  expect(car).toEqual({ listing_text: expect.stringContaining('salvage title'), asking_price: 7900, mileage: 121000 });
  expect(getListingDraft()).toBeNull();
  await go(`/car/${id}/verdict`);
  sees('Walk away');
  // Removed from the garage: asked first, then gone, and back where they came from.
  const before = await count('cars');
  await go('/');
  await go(`/car/${id}`);
  await press('Remove from garage');
  expect(await count('cars')).toBe(before);
  await act(async () => alerts.at(-1)!.press('Remove'));
  await settle(1000);
  expect(await count('cars')).toBe(before - 1);
  expect(at()).toBe('/');
}, 60_000);

it('goes back from the save page of a car with one engine (an electric car) to its years, not to an empty page', async () => {
  await go('/add/model');
  await type(0, 'nissan leaf');
  await press(/^Nissan Leaf/);
  await press('2019');
  await press('Change');
  sees('Which year?');
  await press('2018');
  await press('Save and see the report', 2500);
  expect(at()).toMatch(/^\/car\//);
  await mockSql.runAsync('DELETE FROM cars WHERE id = ?', await savedCar());
  // The same car from "Look up a model".
  await go('/add/model?for=look');
  await type(0, 'nissan leaf');
  await press(/^Nissan Leaf/, 1000);
  await press('Check a car like this', 1000);
  sees('Which year?');
}, 60_000);

it('opens the garage for a link it doesn’t know', async () => {
  await act(async () => router.push('/not/a-page' as never));
  await settle(800);
  expect(at()).toBe('/');
});

it('looks up a model without adding a car', async () => {
  const cars = await mockSql.getAllAsync('SELECT id FROM cars');
  await go('/check');
  await press('Look up a model', 1000);
  if (at() === '/add/ymm') {
    await press(/^20\d\d$/);
    await go('/add/model?for=look');
  }
  await type(0, 'bmw e46');
  await press(/^BMW 3 Series, E46/, 1000);
  expect(at()).toBe('/look');
  sees('Known problems');
  await press('Check a car like this', 1000);
  expect(at()).toBe('/add/model');
  sees('Which engine?');
  expect(await mockSql.getAllAsync('SELECT id FROM cars')).toEqual(cars);
}, 60_000);

it.each(['English', 'Română'])(
  'opens every page in %s',
  async (language) => {
    await go('/settings');
    await pick(language, 1500);
    await go('/settings');
    await flip('Simulate Premium', true);
    const cars = [golf, altima, mine];
    for (const path of [
      ...['/', '/check', '/listing', '/diagnose', '/learn', '/paywall?placement=premium_feature', '/dev/design'],
      ...['/add/scan', '/add/vin', '/add/ymm', '/add/model', `/add/model?carId=${golf}`, '/add/model?for=parts'],
      ...['/add/model?for=look', '/add/ymm?for=look', '/look?make=BMW&entry=bmw_3_e46:3 Series', '/look?make=BMW&entry=nope'],
      ...['/look?year=2018&make=Honda&model=Civic&powertrain=gas', '/look?make=Skoda&entry=nope'],
      ...cars.flatMap((id) =>
        ['', '/inspect', '/inspect?mode=quick', '/verdict', '/price', '/share', '/money', '/sell'].map((x) => `/car/${id}${x}`),
      ),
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
