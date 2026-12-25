// The real server code behind a pretend Supabase, on port 9999: accounts in memory, the AI is a stand-in, NHTSA is real.
// http://localhost:9999/ctl?mode=ok|down|slow|html|busy|noanon (&kill=1: every account is lost) changes how it behaves.
import { handleVehicle } from '../../supabase/functions/vehicle/handler.ts';
import { handleQuota } from '../../supabase/functions/quota/handler.ts';
import { handlePhotoCheck } from '../../supabase/functions/photo-check/handler.ts';
import { handleListingCheck } from '../../supabase/functions/listing-check/handler.ts';
import { makeQuota } from '../../supabase/functions/_shared/quota.ts';
let mode = 'ok';
let n = 0;
const users = new Map<string, string>();
const log: string[] = [];
const free = new Map<string, number>();
const cacheM = new Map<string, any>();
const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const session = (id: string) => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const t = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated', is_anonymous: true, n: n++ })}.sig`;
  users.set(t, id);
  return {
    access_token: t,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: exp,
    refresh_token: 'r_' + id,
    user: {
      id,
      aud: 'authenticated',
      role: 'authenticated',
      email: '',
      is_anonymous: true,
      app_metadata: {},
      user_metadata: {},
      identities: [],
      created_at: new Date().toISOString(),
    },
  };
};
const quota = makeQuota({
  store: {
    consume: (u, _d, check) => {
      if (mode === 'busy') return Promise.resolve('busy');
      if (check !== 'photo_checks') return Promise.resolve('ok');
      const k = (free.get(u) ?? 0) + 1;
      if (k > 10) return Promise.resolve('limit');
      free.set(u, k);
      return Promise.resolve('ok');
    },
    refund: () => Promise.resolve(),
    status: (u) => Promise.resolve({ photoChecksToday: 0, freePhotoChecks: free.get(u) ?? 0, listingChecksToday: 0 }),
    deleteUser: (u) => {
      for (const [t, x] of users) if (x === u) users.delete(t);
      log.push('deleted ' + u);
      return Promise.resolve();
    },
  },
  isPremium: () => Promise.resolve({ active: false, passExpiresAt: null }),
  log: () => {},
});
const authenticate = (r: Request) => Promise.resolve(users.get((r.headers.get('authorization') ?? '').replace(/^Bearer /, '')) ?? null);
const provider = {
  name: 'standin',
  model: 'x',
  generate: () =>
    Promise.resolve({
      text: JSON.stringify({ vin: '1N4AL3AP4DC900001' }),
      stopReason: 'end_turn',
      usage: { inputTokens: 1, outputTokens: 1, thinkingTokens: 0 },
    }),
};
const cache = {
  get: (k: string) => Promise.resolve(cacheM.get(k) ?? null),
  put: (k: string, p: unknown) => {
    cacheM.set(k, { payload: p, fetchedAt: Date.now() });
    return Promise.resolve();
  },
};
const J = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
async function route(r: Request): Promise<Response> {
  const u = new URL(r.url);
  if (u.pathname === '/ctl') {
    mode = u.searchParams.get('mode') ?? mode;
    if (u.searchParams.get('kill')) users.clear();
    return J(200, { mode, log });
  }
  log.push(`${r.method} ${u.pathname}`);
  if (mode === 'down') return J(503, { message: 'down' });
  if (mode === 'slow') await new Promise((x) => setTimeout(x, 6000));
  if (mode === 'html') return new Response('<html>gateway</html>', { status: 502 });
  if (u.pathname === '/auth/v1/signup')
    return mode === 'noanon'
      ? J(422, { code: 422, error_code: 'anonymous_provider_disabled', msg: 'Anonymous sign-ins are disabled' })
      : J(200, session(crypto.randomUUID()));
  if (u.pathname === '/auth/v1/token') {
    const b = await r.json();
    const id = String(b.refresh_token ?? '').slice(2);
    return [...users.values()].includes(id)
      ? J(200, session(id))
      : J(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
  }
  if (u.pathname === '/auth/v1/logout') return new Response(null, { status: 204 });
  const d = { authenticate, quota, provider, cache, log: () => {} } as never;
  if (u.pathname.endsWith('/vehicle')) return handleVehicle(r, d);
  if (u.pathname.endsWith('/quota')) return handleQuota(r, d);
  if (u.pathname.endsWith('/photo-check')) return handlePhotoCheck(r, d);
  if (u.pathname.endsWith('/listing-check')) return handleListingCheck(r, d);
  return J(404, { message: 'no route' });
}
Deno.serve({ port: 9999, onListen: () => console.log('live on 9999') }, async (r) => {
  const h = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*, authorization, apikey, content-type, x-client-info, x-supabase-api-version',
    'access-control-allow-methods': '*',
    'cross-origin-resource-policy': 'cross-origin',
  };
  if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  const x = await route(r).catch((e) => J(500, { e: String(e) }));
  for (const [k, v] of Object.entries(h)) x.headers.set(k, v);
  return x;
});
