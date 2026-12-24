// The app with the screen off (critic 83, 2026-12-24): what VoiceOver reads out, on the real screens. On the iPhone a group or
// a button reads only its own label, and everything inside it is silent.
import { act, fireEvent, screen as shown } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { AccessibilityInfo } from 'react-native';

import { FIXTURE_REPORTS } from '@/core/api/mocks/mockClients';
import { setApiMode } from '@/core/api/mode';
import { createTestDb } from '@/db/__testutils__/nodeSqlDb';
import { setAnswer } from '@/db/answersRepository';
import { setMeta } from '@/db/appMeta';
import { createCar } from '@/db/carsRepository';
import { router } from '@/navigation';

const mockSql = createTestDb({ migrated: false });
const mockDb = {
  ...mockSql,
  execSync: (sql: string) => void mockSql.execAsync(sql),
  withExclusiveTransactionAsync: (work: (txn: typeof mockSql) => Promise<void>) => work(mockSql),
  withTransactionAsync: (work: () => Promise<void>) => work(),
};
jest.mock('expo-sqlite', () => ({ openDatabaseSync: () => mockDb, openDatabaseAsync: async () => mockDb }));

type Node = NonNullable<typeof shown.root>;
const said: string[] = [];
const settle = (ms = 400) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const go = async (path: string) => {
  await act(async () => {
    if (router.canDismiss()) router.dismissAll();
  });
  await act(async () => router.navigate(path as '/'));
  await settle(1000);
};
const tap = async (role: string, name: string | RegExp) => {
  const el = shown.queryAllByRole(role, { name }).at(-1)!;
  await act(async () => void fireEvent.press(el));
  await settle();
};
const parents = (n: Node) => {
  const all: Node[] = [];
  for (let p = n.parent; p; p = p.parent) all.push(p);
  return all;
};
/** Can VoiceOver get to it? Not inside another element it stops at, and not on a hidden page. */
const reachable = (n: Node) => !parents(n).some((p) => p.props.accessible === true || p.props.accessibilityElementsHidden === true);
const labels = (role: string) => shown.queryAllByRole(role).map((n) => String(n.props.accessibilityLabel));

let id = '';
beforeAll(async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation((text) => void said.push(text));
  setApiMode('mock');
  await renderRouter('./src/app');
  await settle(1500);
  for (const key of ['onboarding_done', 'first_paywall_shown', 'ai_allowed']) await setMeta(mockSql, key as never, '1');
  id = await createCar(mockSql, { report: FIXTURE_REPORTS.civic_2018, askingPrice: 9000, mileage: 90000, modelId: 'honda_civic_10' });
});
beforeEach(async () => {
  setApiMode('mock');
  await renderRouter('./src/app');
  await settle(1500);
  said.length = 0;
});

it('both switches in Settings can be reached', async () => {
  await go('/settings');
  const switches = shown.queryAllByRole('switch').filter((s) => /AI photo checks|usage stats/.test(s.props.accessibilityLabel));
  expect(switches).toHaveLength(2);
  expect(switches.every(reachable)).toBe(true);
});

it('a recall and a known problem read their warnings, and their details once opened', async () => {
  await go(`/car/${id}`);
  expect(labels('button').filter((l) => /^Recall: /.test(l)).length).toBeGreaterThan(0);
  const problem = labels('button').find((l) => /\. (Common|Occasional), (Serious|Major|Minor|Good to know)$/.test(l))!;
  expect(problem).toBeTruthy();
  await tap('button', problem);
  const signs = shown.queryAllByText('What to check').at(-1)!;
  expect(reachable(signs)).toBe(true);
});

it('only the check in front can be reached, and the next one is announced', async () => {
  await go(`/car/${id}/inspect`);
  const titles = () =>
    shown
      .queryAllByRole('header', { includeHiddenElements: true })
      .filter((h) => parents(h).some((p) => 'accessibilityElementsHidden' in p.props))
      .filter(reachable);
  const first = titles().map((h) => h.children.join(''));
  expect(first).toHaveLength(1);
  await tap('button', /^Next/);
  expect(said).toHaveLength(1);
  expect(first).not.toEqual(said);
  // (The list here has no size, so the next page isn't drawn; the one before must be out of reach at once.)
  expect(titles().map((h) => h.children.join(''))).not.toEqual(first);
});

it('the garage says which car each button is about, and what is known of it', async () => {
  await setAnswer(mockSql, id, 'frame_damage', 'problem');
  await go('/');
  await settle(1000);
  const all = labels('button');
  expect(all.some((l) => /^2018 Honda Civic.*\$9,000.*90,000 mi/.test(l))).toBe(true);
  expect(all.filter((l) => /^(See the verdict|Continue|Start the inspection|Money)$/.test(l))).toEqual([]);
});

it('a wrong VIN and the next question are said aloud', async () => {
  await go('/add/vin');
  const field = shown.root!.queryAll((n) => n.type === 'TextInput').at(-1)!;
  await act(async () => void fireEvent.changeText(field, '1HGCM82633A004353'));
  await settle();
  expect(said.join()).toMatch(/check digit|typo|VIN/i);
  said.length = 0;
  await go('/diagnose/symptom/clutch');
  const option = shown
    .queryAllByRole('button')
    .filter((b) => parents(b).length > 0 && !/Back|tab/.test(String(b.props.accessibilityLabel)))[0];
  await act(async () => void fireEvent.press(option));
  await settle();
  expect(said).toHaveLength(1);
});
