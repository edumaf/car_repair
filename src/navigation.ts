// Expo Router's `router`, minus double opens: a quick double tap on a button used to open the same screen twice, so
// Back had to be tapped twice too. Screens import `router` from here (a test checks that).
import { router as expoRouter, type Href } from 'expo-router';

const DOUBLE_TAP_MS = 700;
const openedAt = new Map<string, number>();

/** False when this same screen was opened a moment ago (the second tap of a double tap). */
export function firstOpen(href: Href, now = Date.now()): boolean {
  for (const [key, at] of openedAt) if (Math.abs(now - at) >= DOUBLE_TAP_MS) openedAt.delete(key);
  const key = JSON.stringify(href);
  if (openedAt.has(key)) return false;
  openedAt.set(key, now);
  return true;
}

/**
 * Everything else goes straight to Expo Router's own `router`, looked up at each call (it is this object's prototype).
 * Never copy it with `...expoRouter`: on the phone this file loads before the first screen is drawn, when each of its
 * functions only throws "The imperative router is unavailable", and a copy keeps throwing forever.
 */
export const router: typeof expoRouter = Object.assign(Object.create(expoRouter) as typeof expoRouter, {
  back: (...args: Parameters<typeof expoRouter.back>) => {
    openedAt.clear(); // gone back: opening it again is a new tap, however quick
    expoRouter.back(...args);
  },
  push: (...args: Parameters<typeof expoRouter.push>) => {
    if (firstOpen(args[0])) expoRouter.push(...args);
  },
});
