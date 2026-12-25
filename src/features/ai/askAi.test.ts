import { Alert } from 'react-native';

import { setFlags, getFlags } from '@/state/appFlags';

import { AI_COMPANY, askAi } from './askAi';

jest.mock('@/db/db', () => ({
  saveFlag: async (key: string, value: boolean) => jest.requireActual('@/state/appFlags').setFlags({ [key]: value }),
}));

const box = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
const press = (label: string) => box.mock.calls.at(-1)![2]!.find((b) => b.text === label)!.onPress!();

beforeEach(() => {
  box.mockClear();
  setFlags({ aiAllowed: null });
});

// App Store rule 5.1.2(i): name the company, and get a yes before the first picture leaves the phone.
it('names the AI company and waits for a yes', async () => {
  const asked = askAi();
  expect(box.mock.calls[0][1]).toContain(AI_COMPANY);
  press('Allow');
  await expect(asked).resolves.toBe(true);
  expect(getFlags().aiAllowed).toBe(true);
  // Asked once.
  await expect(askAi()).resolves.toBe(true);
  expect(box).toHaveBeenCalledTimes(1);
});

it('sends nothing after a no, and may ask again when they turn it on', async () => {
  const asked = askAi();
  press('Not now');
  await expect(asked).resolves.toBe(false);
  expect(getFlags().aiAllowed).toBe(false);
  const again = askAi();
  press('Allow');
  await expect(again).resolves.toBe(true);
});

it('the privacy policy names the same company', () => {
  const policy = jest.requireActual<typeof import('node:fs')>('node:fs').readFileSync('docs/legal/privacy-policy.md', 'utf8');
  expect(policy).toContain(AI_COMPANY);
});
