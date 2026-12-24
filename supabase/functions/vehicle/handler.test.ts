import { assertEquals, assert } from 'jsr:@std/assert@1';

import { handleVehicle, type VehicleCache } from './handler.ts';

const auth =
  (ok = true) =>
  () =>
    Promise.resolve(ok ? 'user-1' : null);
const post = (body: unknown) => new Request('http://x/vehicle', { method: 'POST', body: JSON.stringify(body) });
const quiet = () => {};

function fakeHttp(routes: [RegExp, unknown][]) {
  const calls: string[] = [];
  return {
    calls,
    http: (url: string) => {
      calls.push(url);
      for (const [re, v] of routes) if (re.test(url)) return Promise.resolve(v);
      return Promise.resolve({ count: 0, results: [], Results: [] });
    },
  };
}

function memoryCache(): VehicleCache & { store: Map<string, { payload: unknown; fetchedAt: number }> } {
  const store = new Map<string, { payload: unknown; fetchedAt: number }>();
  return {
    store,
    get: (k) => Promise.resolve(store.get(k) ?? null),
    put: (k, p) => (store.set(k, { payload: p, fetchedAt: 1000 }), Promise.resolve()),
  };
}

const decode = { Results: [{ ModelYear: '2018', Make: 'HONDA', Model: 'Civic', FuelTypePrimary: 'Gasoline', ErrorCode: '0' }] };

Deno.test('rejects unauthenticated and bad requests', async () => {
  assertEquals((await handleVehicle(post({ vin: '2HGFC2F78JH900001' }), { authenticate: auth(false), log: quiet })).status, 401);
  assertEquals((await handleVehicle(post({ vin: 'BAD' }), { authenticate: auth(), log: quiet })).status, 400);
  assertEquals((await handleVehicle(new Request('http://x', { method: 'GET' }), { authenticate: auth(), log: quiet })).status, 405);
});

Deno.test('builds a report by VIN and caches it', async () => {
  const { http, calls } = fakeHttp([
    [/DecodeVinValues/, decode],
    [/recallsByVehicle/, { results: [{ NHTSACampaignNumber: '20V314000', Component: 'FUEL SYSTEM' }] }],
  ]);
  const cache = memoryCache();
  const res = await handleVehicle(post({ vin: '2HGFC2F78JH900001' }), { authenticate: auth(), http, cache, now: () => 2000, log: quiet });
  assertEquals(res.status, 200);
  const body = await res.json();
  assertEquals(body.decode.model, 'Civic');
  assertEquals(body.coverage, 'nhtsa');
  assert(cache.store.has('vin:2HGFC2F78JH900001'));
  const n = calls.length;
  const again = await handleVehicle(post({ vin: '2HGFC2F78JH900001' }), { authenticate: auth(), http, cache, now: () => 3000, log: quiet });
  assertEquals((await again.json()).decode.model, 'Civic');
  assertEquals(calls.length, n); // served from cache
});

Deno.test('a report with a part missing is not kept for a week', async () => {
  const cache = memoryCache();
  const http = (url: string) => {
    if (/DecodeVinValues/.test(url)) return Promise.resolve(decode);
    if (/recallsByVehicle/.test(url)) return Promise.reject(new Error('down'));
    return Promise.resolve({ count: 0, results: [], Results: [] });
  };
  const res = await handleVehicle(post({ vin: '2HGFC2F78JH900001' }), { authenticate: auth(), http, cache, now: () => 2000, log: quiet });
  const body = await res.json();
  assertEquals(body.recalls, null);
  assertEquals(cache.store.size, 0);
});

Deno.test('nothing with a part missing is kept: crash rating, names of the car, half a list', async () => {
  const cache = memoryCache();
  const ask = async (body: unknown, fails: RegExp) => {
    const http = (url: string) => {
      if (fails.test(url)) return Promise.reject(new Error('hiccup'));
      if (/DecodeVinValues/.test(url)) return Promise.resolve(decode);
      if (/330I/.test(url)) return Promise.resolve({ results: [{ odiNumber: 1, components: 'ENGINE', summary: 'x' }] });
      return Promise.resolve({ results: [{ make: 'HONDA', model: 'CIVIC' }] });
    };
    return (await handleVehicle(post(body), { authenticate: auth(), http, cache, now: () => 2000, log: quiet })).json();
  };
  const rating = await ask({ vin: '2HGFC2F78JH900001' }, /SafetyRatings/);
  assertEquals([rating.safety, rating.incomplete], [null, ['safety']]);
  const names = await ask({ vin: '2HGFC2F78JH900001' }, /products\/vehicle\/models.*issueType=c/);
  assertEquals([names.incomplete, names.complaintsAsk], [['names'], undefined]); // asked under the wrong name it would say "0 complaints"
  assertEquals(await ask({ action: 'makes', year: 2018 }, /issueType=c/), { makes: ['HONDA'] });
  assertEquals(await ask({ action: 'models', year: 2018, make: 'HONDA' }, /issueType=r/), { models: ['CIVIC'] });
  const half = await ask({ action: 'complaints', year: 2018, make: 'BMW', names: ['330I', '3 SERIES'] }, /3%20SERIES/);
  assertEquals([half.complaints.total, half.complaints.partial], [1, true]);
  assertEquals(cache.store.size, 0);
});

Deno.test('a made-up name can’t leave its "nothing found" where another car’s answer belongs', async () => {
  const cache = memoryCache();
  const http = (url: string) =>
    Promise.resolve({ results: /model=PRIUS(%20C)?&/.test(url) ? [{ odiNumber: url.length, components: 'ENGINE', summary: 'x' }] : [] });
  const total = async (make: string, names: string[]) => {
    const body = { action: 'complaints', year: 2016, make, names };
    return (await (await handleVehicle(post(body), { authenticate: auth(), http, cache, now: () => 2000, log: quiet })).json()).complaints.total;
  };
  assertEquals(await total('TOYOTA', ['PRIUS|PRIUS C']), 0);
  assertEquals(await total('TOYOTA', ['PRIUS', 'PRIUS C']), 2);
  assertEquals(await total('TOYOTA', ['PRİUS', 'PRıUS C']), 0);
  assertEquals(await total(' Toyota ', ['prius ', 'Prius C']), 2); // the same question: its answer is there already
  assertEquals(cache.store.size, 3);
});

Deno.test('expired cache entries are refreshed', async () => {
  const { http, calls } = fakeHttp([[/DecodeVinValues/, decode]]);
  const cache = memoryCache();
  cache.store.set('vin:2HGFC2F78JH900001', { payload: { stale: true }, fetchedAt: 0 });
  const res = await handleVehicle(post({ vin: '2HGFC2F78JH900001' }), {
    authenticate: auth(),
    http,
    cache,
    now: () => 8 * 24 * 3600_000,
    log: quiet,
  });
  assertEquals((await res.json()).decode.make, 'Honda');
  assert(calls.length > 0);
});

Deno.test('unknown VIN → 404; NHTSA down → 502; lists work', async () => {
  const { http } = fakeHttp([
    [/DecodeVinValues/, { Results: [{ Make: '', Model: '', ModelYear: '' }] }],
    [/makes/, { results: [{ make: 'HONDA' }] }],
  ]);
  assertEquals((await handleVehicle(post({ vin: 'WVWZZZ1KZBW123456' }), { authenticate: auth(), http, log: quiet })).status, 404);
  const makes = await handleVehicle(post({ action: 'makes', year: 2018 }), { authenticate: auth(), http, log: quiet });
  assertEquals((await makes.json()).makes, ['HONDA']);
  const down = await handleVehicle(post({ action: 'makes', year: 2018 }), {
    authenticate: auth(),
    http: () => Promise.reject(new Error('boom')),
    log: quiet,
  });
  assertEquals(down.status, 502);
});

Deno.test('complaints are asked on their own, kept, and go out with the next report of that model', async () => {
  const { http, calls } = fakeHttp([
    [/DecodeVinValues/, decode],
    [/complaintsByVehicle/, { results: [{ odiNumber: 1, components: 'STEERING', summary: 'Heavy.' }] }],
  ]);
  const deps = { authenticate: auth(), http, cache: memoryCache(), now: () => 2000, log: quiet };
  const first = await (await handleVehicle(post({ vin: '2HGFC2F78JH900001' }), deps)).json();
  assertEquals([first.complaints, first.complaintsAsk.names], [null, ['Civic']]);
  const asked = await (await handleVehicle(post({ action: 'complaints', ...first.complaintsAsk }), deps)).json();
  assertEquals(asked.complaints.total, 1);
  const n = calls.length;
  // The same car again, and another Civic of that year: nothing left to wait for.
  const again = await (await handleVehicle(post({ vin: '2HGFC2F78JH900001' }), deps)).json();
  assertEquals([again.complaints.total, again.complaintsAsk], [1, undefined]);
  assertEquals(calls.length, n);
  const other = await (await handleVehicle(post({ vin: '2HGFC2F78JH900002' }), deps)).json();
  assertEquals([other.complaints.total, other.complaintsAsk], [1, undefined]);
  assertEquals((await handleVehicle(post({ action: 'complaints', year: 2018, make: 'Honda', names: [] }), deps)).status, 400);
});
