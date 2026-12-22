// Supabase client with anonymous sign-in (CLAUDE.md §10). The session is kept in expo-secure-store.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import { secureStorage } from './secureStorage';
import { ApiError } from './types';

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new ApiError('not_configured', 'The backend isn’t set up yet.');
  client ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { storage: secureStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return client;
}

const offline = (e: { name: string } | null | undefined) => e?.name === 'AuthRetryableFetchError';
const NO_CONNECTION = 'No connection. Check your internet and try again.';

let pending: Promise<string> | null = null;

/**
 * Returns a valid access token, signing in anonymously on first use. `refused`: the server didn't take the current
 * one. One request at a time: two first calls together would create two accounts.
 */
export function getAccessToken(refused = false): Promise<string> {
  const next = pending ? pending.catch(() => undefined).then(() => fetchToken(refused)) : fetchToken(refused);
  pending = next;
  const done = () => {
    if (pending === next) pending = null;
  };
  next.then(done, done);
  return next;
}

async function fetchToken(refused: boolean): Promise<string> {
  const auth = getSupabase().auth;
  // The account id carries the free checks and the purchase, so a new account is the last resort: only when there is
  // none yet or the server says it no longer exists, never because the connection dropped.
  const current = await auth.getSession();
  if (offline(current.error)) throw new ApiError('network', NO_CONNECTION);
  if (current.data.session) {
    if (!refused) return current.data.session.access_token;
    const renewed = await auth.refreshSession();
    if (renewed.data.session) return renewed.data.session.access_token;
    if (offline(renewed.error)) throw new ApiError('network', NO_CONNECTION);
  }
  const { data, error } = await auth.signInAnonymously();
  if (error || !data.session) {
    // e.g. "Anonymous sign-ins are disabled" when the dashboard setting is off.
    const msg = error?.message ?? 'Could not sign in';
    throw new ApiError(/disabled|not allowed|not enabled/i.test(msg) ? 'not_configured' : 'network', msg);
  }
  return data.session.access_token;
}

/** Signs out locally (used by "Delete all my data" after the server account is deleted). */
export async function signOutLocal(): Promise<void> {
  if (!client) return;
  await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
}
