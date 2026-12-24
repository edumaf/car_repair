// People who break things (critics 91-105, 2026-12-24), on the real screens, router and database code: nervous double taps, a
// full phone, a locked or damaged database, the app closed halfway, photos the AI never saw.
import { act, fireEvent, screen as shown } from '@testing-library/react-native';
import { QueryClient } from '@tanstack/react-query';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Alert, AppState } from 'react-native';

import { FIXTURE_REPORTS } from '@/core/api/mocks/mockClients';
import { setApiMode } from '@/core/api/mode';
import { createTestDb } from '@/db/__testutils__/nodeSqlDb';
import { addPhoto, getAnswers, listPhotoChecks, setAnswer } from '@/db/answersRepository';
import { setMeta } from '@/db/appMeta';
import { createCar, getCar } from '@/db/carsRepository';
import { router } from '@/navigation';

const mockSql = createTestDb({ migrated: false });
const mockBroken = { writes: false, reads: false };
const mockDb = {
  ...mockSql,
  runAsync: async (sql: string, ...p: never[]) => {
    if (mockBroken.writes) throw new Error('database or disk is full');
    return mockSql.runAsync(sql, ...p);
  },
  getAllAsync: async (sql: string, ...p: never[]) => {
    if (mockBroken.reads) throw new Error('database is locked');
    return mockSql.getAllAsync(sql, ...p);
  },
  execSync: (sql: string) => void mockSql.execAsync(sql),
  withExclusiveTransactionAsync: (work: (txn: typeof mockSql) => Promise<void>) => work(mockSql),
  withTransactionAsync: (work: () => Promise<void>) => work(),
};
jest.mock('expo-sqlite', () => ({ openDatabaseSync: () => mockDb, openDatabaseAsync: async () => mockDb }));

const alerts: string[] = [];
const toBackground: ((state: string) => void)[] = [];
const settle = (ms = 400) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const at = () => (screen as unknown as { getPathname(): string }).getPathname();
const find = (role: string, name: string | RegExp) => shown.queryAllByRole(role, { name }).at(-1)!;
const tap = async (role: string, name: string | RegExp, ms?: number) => {
  const el = find(role, name);
  if (!el) throw new Error(`No ${role} "${name}" on ${at()}`);
  await act(async () => void fireEvent.press(el));
  await settle(ms);
};
const inputs = () => shown.root!.queryAll((n) => n.type === 'TextInput');
const type = async (nth: number, text: string) => {
  await act(async () => void fireEvent.changeText(inputs().at(nth)!, text));
  await settle(100);
};
const go = async (path: string) => {
  await act(async () => {
    if (router.canDismiss()) router.dismissAll();
  });
  await act(async () => router.navigate(path as '/'));
  await settle(1000);
};
const clients = new Set<QueryClient>();
const mount = QueryClient.prototype.mount;
QueryClient.prototype.mount = function (this: QueryClient) {
  clients.add(this);
  return mount.call(this);
};
/** Closed and opened again: nothing remembered but the database. */
const start = async () => {
  clients.forEach((c) => c.clear());
  setApiMode('mock');
  await renderRouter('./src/app');
  await settle(1500);
};
const sees = (text: string | RegExp) => shown.queryAllByText(text).length > 0;

beforeAll(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(Alert, 'alert').mockImplementation((title) => void alerts.push(String(title)));
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, run: (s: string) => void) => {
    toBackground.push(run);
    return { remove: () => toBackground.splice(toBackground.indexOf(run), 1) };
  }) as never);
});
let id = '';
beforeEach(async () => {
  await start();
  for (const key of ['onboarding_done', 'first_paywall_shown', 'ai_allowed']) await setMeta(mockSql, key as never, '1');
  await mockSql.execAsync('DELETE FROM cars');
  id = await createCar(mockSql, { report: FIXTURE_REPORTS.civic_2018, askingPrice: 9000, mileage: 90000 });
  await start();
  alerts.length = 0;
});
afterEach(() => Object.assign(mockBroken, { writes: false, reads: false }));

it('a double tap on an answer keeps it; a later tap still clears it', async () => {
  await go(`/car/${id}/inspect`);
  await tap('radio', 'Problem', 150);
  await tap('radio', 'Problem', 600);
  const answers = () => getAnswers(mockSql, id).then((a) => Object.values(a).map((x) => x.answer));
  expect(await answers()).toEqual(['problem']);
  await tap('radio', 'Problem', 600);
  expect(await answers()).toEqual([null]);
});

it('says so when a save fails, once, instead of closing the form in silence', async () => {
  await go(`/car/${id}/inspect`);
  mockBroken.writes = true;
  await tap('radio', 'Problem');
  expect(alerts).toEqual(['Couldn’t save']);
  await go(`/car/${id}/money`);
  await settle(4000);
  await tap('button', 'I bought it');
  await tap('button', 'Save');
  expect((await getCar(mockSql, id))!.status).toBe('considering');
  expect(alerts).toEqual(['Couldn’t save', 'Couldn’t save']);
});

it('a failed read is not an empty garage', async () => {
  mockBroken.reads = true;
  await start();
  expect(sees('Couldn’t open your cars')).toBe(true);
  expect(sees('Check your first car')).toBe(false);
  mockBroken.reads = false;
  await tap('button', 'Try again', 800);
  expect(sees(/Honda Civic/)).toBe(true);
});

it('a note and a price still being typed are saved when the phone is locked', async () => {
  await go(`/car/${id}/inspect`);
  await tap('button', 'Add a note');
  await type(-1, 'left front tire is low');
  await act(async () => toBackground.forEach((run) => run('background')));
  await settle();
  expect(Object.values(await getAnswers(mockSql, id)).map((a) => a.note)).toEqual(['left front tire is low']);
});

it('"I sold it" starts from the price just typed, and a price that can’t be read never clears the saved one', async () => {
  await mockSql.runAsync("UPDATE cars SET purpose = 'sell' WHERE id = ?", id);
  await start();
  await go(`/car/${id}/money`);
  const field = () => inputs().findIndex((x) => x.props.value === '9000' || x.props.value === '12.5.6');
  await type(field(), '12.5.6');
  await act(async () => void fireEvent(inputs().at(field())!, 'blur'));
  await settle();
  expect((await getCar(mockSql, id))!.askingPrice).toBe(9000);
  await type(field(), '8000');
  await tap('button', 'I sold it');
  expect(inputs().at(-1)!.props.value).toBe('8000');
});

it('a photo the AI never saw says so, and can still be checked', async () => {
  await setAnswer(mockSql, id, 'timing_belt_due', 'ok'); // the first check on this car; the VIN is next
  await addPhoto(mockSql, id, 'vin_match', 'file:///photos/a.jpg');
  await addPhoto(mockSql, id, 'vin_match', 'file:///photos/b.jpg');
  await go(`/car/${id}/inspect`);
  expect(sees('The AI hasn’t looked at 2 of these photos yet.')).toBe(true);
  await tap('button', 'Check with AI now', 6000);
  await settle(6000);
  expect((await listPhotoChecks(mockSql, id)).map((c) => c.photoUri).sort()).toEqual(['file:///photos/a.jpg', 'file:///photos/b.jpg']);
  expect(sees(/The AI hasn’t looked at/)).toBe(false);
});

it('a page of a car that is gone has a way on', async () => {
  await go('/car/gone/money');
  expect(sees('Car not found')).toBe(true);
  await tap('button', 'Go to the garage', 1000);
  expect(at()).toBe('/');
});
