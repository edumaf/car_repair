/**
 * The project's own keys, given to every function by Supabase: under the old names, or in the newer projects as a list
 * (SUPABASE_SECRET_KEYS = {"default":"sb_secret_…"}).
 */
export function supabaseKey(kind: 'secret' | 'public', env: (name: string) => string | undefined = (k) => Deno.env.get(k)): string | null {
  const old = env(kind === 'secret' ? 'SUPABASE_SERVICE_ROLE_KEY' : 'SUPABASE_ANON_KEY');
  if (old) return old;
  try {
    const list = JSON.parse(env(kind === 'secret' ? 'SUPABASE_SECRET_KEYS' : 'SUPABASE_PUBLISHABLE_KEYS') ?? '{}') as Record<
      string,
      string
    >;
    return list.default ?? Object.values(list)[0] ?? null;
  } catch {
    return null;
  }
}
