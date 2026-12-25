import { assertEquals } from 'jsr:@std/assert@1';

import { supabaseKey } from '../_shared/keys.ts';
import { makeRevenueCatCheck, passExpiresAt, premiumFromSubscriber } from '../_shared/premium.ts';
import { FREE_AI_CHECKS_PER_DAY, FREE_PER_MONTH, freeCeiling, makeQuota, PREMIUM_PER_DAY, type Check, type QuotaStore } from '../_shared/quota.ts';
import { handleQuota } from './handler.ts';

const auth = () => Promise.resolve('user-1');
const quiet = () => {};
const post = (body: unknown) => new Request('http://x/quota', { method: 'POST', body: JSON.stringify(body) });
const DAY = 86_400_000;
const NOW = Date.parse('2026-12-10T12:00:00Z');

/** In-memory store with the same rules as the SQL functions. */
function memoryStore(): QuotaStore & { free: number; today: number; deleted: string[] } {
  const s = {
    free: 0,
    today: 0,
    deleted: [] as string[],
    consume(_u: string, _d: string, check: Check, premium: boolean) {
      if (check !== 'photo_checks') return Promise.resolve('ok' as const);
      if (premium ? s.today >= PREMIUM_PER_DAY[check] : s.free >= FREE_PER_MONTH[check]) return Promise.resolve('limit' as const);
      s.today += 1;
      if (!premium) s.free += 1;
      return Promise.resolve('ok' as const);
    },
    refund(_u: string, _d: string, _c: Check, premium: boolean) {
      s.today -= 1;
      if (!premium) s.free -= 1;
      return Promise.resolve();
    },
    status: () => Promise.resolve({ photoChecksToday: s.today, freePhotoChecks: s.free, listingChecksToday: 0 }),
    deleteUser: (u: string) => (s.deleted.push(u), Promise.resolve()),
  };
  return s;
}

Deno.test('pass expiry: 30 days from purchase, stacked passes add up', () => {
  assertEquals(passExpiresAt(undefined), null);
  const d1 = '2026-12-01T00:00:00Z';
  assertEquals(passExpiresAt([{ purchase_date: d1 }]), Date.parse(d1) + 30 * DAY);
  // Second pass bought on day 20 of the first: ends 30 days after the first one ends.
  const d2 = new Date(Date.parse(d1) + 20 * DAY).toISOString();
  assertEquals(passExpiresAt([{ purchase_date: d2 }, { purchase_date: d1 }]), Date.parse(d1) + 60 * DAY);
});

Deno.test('premium: pass entitlement ends after 30 days; annual uses RevenueCat expiry', () => {
  const pass = 'car_hunt_pass_30d';
  const bought = (daysAgo: number) => new Date(NOW - daysAgo * DAY).toISOString();
  const passSub = (daysAgo: number) => ({
    entitlements: { premium: { product_identifier: pass, expires_date: null } },
    non_subscriptions: { [pass]: [{ purchase_date: bought(daysAgo) }] },
  });
  assertEquals(premiumFromSubscriber(passSub(10), 'premium', pass, NOW).active, true);
  assertEquals(premiumFromSubscriber(passSub(31), 'premium', pass, NOW).active, false);
  const annual = { entitlements: { premium: { product_identifier: 'pro_annual', expires_date: new Date(NOW + 100 * DAY).toISOString() } } };
  assertEquals(premiumFromSubscriber(annual, 'premium', pass, NOW), { active: true, passExpiresAt: null });
  const lapsed = { entitlements: { premium: { product_identifier: 'pro_annual', expires_date: new Date(NOW - DAY).toISOString() } } };
  assertEquals(premiumFromSubscriber(lapsed, 'premium', pass, NOW).active, false);
  assertEquals(premiumFromSubscriber(undefined, 'premium', pass, NOW).active, false);
});

Deno.test('premium: a yearly plan bought after a pass counts, although RevenueCat’s entitlement still names the pass', () => {
  const pass = 'car_hunt_pass_30d';
  const at = (days: number) => new Date(NOW + days * DAY).toISOString();
  const both = (annual: Record<string, unknown>) => ({
    entitlements: { premium: { product_identifier: pass, expires_date: null } },
    non_subscriptions: { [pass]: [{ purchase_date: at(-60) }] },
    subscriptions: { pro_annual: annual },
  });
  const active = (annual: Record<string, unknown>) => premiumFromSubscriber(both(annual), 'premium', pass, NOW).active;
  assertEquals(active({ expires_date: at(335), refunded_at: null }), true);
  assertEquals(active({ expires_date: at(-1), grace_period_expires_date: at(5), refunded_at: null }), true); // card declined: Apple's extra days
  assertEquals(active({ expires_date: at(-1), refunded_at: null }), false);
  assertEquals(active({ expires_date: at(335), refunded_at: at(-2) }), false);
});

Deno.test('premium: a refunded pass ends (RevenueCat takes it off the list)', () => {
  const refunded = { entitlements: {}, non_subscriptions: {}, subscriptions: {} };
  assertEquals(premiumFromSubscriber(refunded, 'premium', 'car_hunt_pass_30d', NOW), { active: false, passExpiresAt: null });
});

Deno.test('the ceiling for free checks: 0 switches them off, nonsense keeps the default', () => {
  assertEquals(freeCeiling('0'), 0);
  assertEquals(freeCeiling(' 250 '), 250);
  for (const bad of [undefined, '', 'lots', '-1', '1e9', '1.5']) assertEquals(freeCeiling(bad), FREE_AI_CHECKS_PER_DAY);
});

Deno.test('RevenueCat lookup: no key → not premium; HTTP error → null (fail open)', async () => {
  assertEquals(await makeRevenueCatCheck({ secretKey: undefined, entitlement: 'premium' })('u'), { active: false, passExpiresAt: null });
  const failing = makeRevenueCatCheck({
    secretKey: 'sk',
    entitlement: 'premium',
    fetchFn: () => Promise.resolve(new Response('', { status: 500 })),
  });
  assertEquals(await failing('u'), null);
});

Deno.test('status reports usage and pass expiry; free photo checks run out at 10', async () => {
  const store = memoryStore();
  const quota = makeQuota({ store, isPremium: () => Promise.resolve({ active: false, passExpiresAt: null }), log: quiet });
  for (let i = 0; i < FREE_PER_MONTH.photo_checks; i++) assertEquals((await quota.beginPhotoCheck('user-1', '2026-12-10')).allowed, true);
  assertEquals(await quota.beginPhotoCheck('user-1', '2026-12-10'), { allowed: false, reason: 'paywall' });
  const res = await handleQuota(post({ action: 'status', local_day: '2026-12-10' }), {
    authenticate: auth,
    quota,
    now: () => new Date(NOW),
    log: quiet,
  });
  assertEquals(await res.json(), {
    premium: false,
    pass_expires_at: null,
    day: '2026-12-10',
    free_photo_checks_used: 10,
    free_photo_checks_limit: 10,
    photo_checks_today: 10,
  });
});

Deno.test('premium check outage: gates stay open but status does not claim Premium', async () => {
  const quota = makeQuota({ store: memoryStore(), isPremium: () => Promise.resolve(null), log: quiet });
  assertEquals((await quota.beginListingCheck('user-1', '2026-12-10')).allowed, true);
  assertEquals((await quota.status('user-1', '2026-12-10')).premium, false);
});

Deno.test('premium check outage: counted under the ceiling of the free checks, and closed when the database is down too', async () => {
  const unsure: boolean[] = [];
  const as = (info: { active: boolean; passExpiresAt: null } | null, store: Partial<QuotaStore>) =>
    makeQuota({ store: { ...memoryStore(), ...store }, isPremium: () => Promise.resolve(info), log: quiet });
  const watch = {
    consume: (_u: string, _d: string, _c: Check, _p: boolean, maybe?: boolean) => (unsure.push(!!maybe), Promise.resolve('busy' as const)),
  };
  assertEquals(await as(null, watch).beginPhotoCheck('u', '2026-12-10'), { allowed: false, reason: 'busy' });
  await as({ active: true, passExpiresAt: null }, watch).beginPhotoCheck('u', '2026-12-10');
  assertEquals(unsure, [true, false]);
  const down = { consume: () => Promise.reject(new Error('down')) };
  assertEquals(await as(null, down).beginListingCheck('u', '2026-12-10'), { allowed: false, reason: 'busy' });
});

Deno.test('all free users together at the ceiling, or the database down: free waits, Premium goes on', async () => {
  const as = (premium: boolean, store: Partial<QuotaStore>) =>
    makeQuota({
      store: { ...memoryStore(), ...store },
      isPremium: () => Promise.resolve({ active: premium, passExpiresAt: null }),
      log: quiet,
    });
  const full = { consume: () => Promise.resolve('busy' as const) };
  assertEquals(await as(false, full).beginPhotoCheck('u', '2026-12-10'), { allowed: false, reason: 'busy' });
  assertEquals(await as(false, full).beginVinRead('u', '2026-12-10'), { allowed: false, reason: 'busy' });
  const down = { consume: () => Promise.reject(new Error('42501')) };
  assertEquals(await as(false, down).beginPhotoCheck('u', '2026-12-10'), { allowed: false, reason: 'busy' });
  assertEquals((await as(true, down).beginPhotoCheck('u', '2026-12-10')).allowed, true);
  assertEquals((await as(true, down).beginListingCheck('u', '2026-12-10')).allowed, true);
});

Deno.test('at the month’s end of free checks: photos offer Premium, VIN photos say to type it', async () => {
  const at = (premium: boolean) =>
    makeQuota({
      store: { ...memoryStore(), consume: () => Promise.resolve('limit' as const) },
      isPremium: () => Promise.resolve({ active: premium, passExpiresAt: null }),
      log: quiet,
    });
  assertEquals(await at(false).beginPhotoCheck('u', '2026-12-10'), { allowed: false, reason: 'paywall' });
  assertEquals(await at(false).beginVinRead('u', '2026-12-10'), { allowed: false, reason: 'monthly_limit' });
  assertEquals(await at(true).beginVinRead('u', '2026-12-10'), { allowed: false, reason: 'daily_limit' });
});

Deno.test('finds the project keys under the old and the new names', () => {
  const env = (vars: Record<string, string>) => (k: string) => vars[k];
  assertEquals(supabaseKey('secret', env({ SUPABASE_SERVICE_ROLE_KEY: 'old', SUPABASE_SECRET_KEYS: '{"default":"new"}' })), 'old');
  assertEquals(supabaseKey('secret', env({ SUPABASE_SECRET_KEYS: '{"default":"sb_secret_1"}' })), 'sb_secret_1');
  assertEquals(supabaseKey('public', env({ SUPABASE_PUBLISHABLE_KEYS: '{"web":"sb_publishable_1"}' })), 'sb_publishable_1');
  assertEquals(supabaseKey('secret', env({})), null);
  assertEquals(supabaseKey('secret', env({ SUPABASE_SECRET_KEYS: 'not json' })), null);
});

Deno.test('without the database: says so, and never claims the data was deleted', async () => {
  for (const action of ['status', 'delete_data'])
    assertEquals((await handleQuota(post({ action }), { authenticate: auth, quota: null, log: quiet })).status, 500);
});

Deno.test('delete_data deletes the user; bad requests rejected', async () => {
  const store = memoryStore();
  const quota = makeQuota({ store, isPremium: () => Promise.resolve(null), log: quiet });
  assertEquals((await handleQuota(post({ action: 'delete_data' }), { authenticate: auth, quota, log: quiet })).status, 200);
  assertEquals(store.deleted, ['user-1']);
  assertEquals((await handleQuota(post({ action: 'nope' }), { authenticate: auth, quota, log: quiet })).status, 400);
  assertEquals(
    (await handleQuota(post({ action: 'status' }), { authenticate: () => Promise.resolve(null), quota, log: quiet })).status,
    401,
  );
});
