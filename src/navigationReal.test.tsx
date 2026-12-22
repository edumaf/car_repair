// The real Expo Router as it runs on a phone: its `router` only starts working once the first screen is drawn, and
// screens import ours before that. Every call must reach the live one (a phone showed "The imperative router is
// unavailable before the first render has finished" on leaving the welcome questions).
import { act } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { router } from './navigation';

const Page = () => <Text>Page</Text>;

it('opens, replaces and goes back once the app is drawn', async () => {
  await renderRouter({ index: Page, check: Page, learn: Page }, { initialUrl: '/' });
  await act(async () => router.push('/check'));
  expect(screen).toHavePathname('/check');
  await act(async () => router.replace('/learn'));
  expect(screen).toHavePathname('/learn');
  expect(router.canGoBack()).toBe(true);
  await act(async () => router.back());
  expect(screen).toHavePathname('/');
  await act(async () => router.navigate('/check'));
  expect(screen).toHavePathname('/check');
  await act(async () => router.dismissTo('/'));
  expect(screen).toHavePathname('/');
  await act(async () => router.push('/learn'));
  expect(router.canDismiss()).toBe(true);
  await act(async () => router.dismissAll());
  expect(screen).toHavePathname('/');
});
