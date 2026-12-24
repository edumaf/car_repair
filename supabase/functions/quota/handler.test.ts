import { assertEquals } from 'jsr:@std/assert@1';

import { supabaseKey } from '../_shared/keys.ts';
import { makeRevenueCatCheck, passExpiresAt, premiumFromSubscriber } from '../_shared/premium.ts';
import { FREE_PER_MONTH, makeQuota, PREMIUM_PER_DAY, type Check, type QuotaStore } from '../_shared/quota.ts';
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
