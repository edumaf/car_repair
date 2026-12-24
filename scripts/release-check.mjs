// What is still missing before the app can go to the App Store: npm run release-check
// Expo's build server runs it too (package.json "eas-build-post-install") and stops a store build that isn't ready.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const env = { ...process.env };
if (existsSync('.env.local'))
  for (const [, k, v] of readFileSync('.env.local', 'utf8').matchAll(/^([A-Z0-9_]+)=(.*)$/gm))
    env[k] ??= v.trim().replace(/^["']|["']$/g, '');
const { expo } = JSON.parse(readFileSync('app.json', 'utf8'));
const { dependencies } = JSON.parse(readFileSync('package.json', 'utf8'));
const url = (v) => /^https:\/\/[^\s/]+\.[^\s]+$/.test(v ?? '');
const drafts = readdirSync('docs/legal').filter((f) => /\[(?!x\])[^\]\n]+\](?!\()|DRAFT/.test(readFileSync(`docs/legal/${f}`, 'utf8')));

const checks = [
  ['App name chosen (app.json, "name")', expo.name !== 'Used Car Check'],
  ['Bundle ID (app.json, ios.bundleIdentifier)', /^[\w-]+(\.[\w-]+)+$/.test(expo.ios?.bundleIdentifier ?? '')],
  ['Expo project linked (eas init)', !!expo.extra?.eas?.projectId],
  ['Server address (EXPO_PUBLIC_SUPABASE_URL)', url(env.EXPO_PUBLIC_SUPABASE_URL)],
  ['Server public key (EXPO_PUBLIC_SUPABASE_ANON_KEY)', /^(sb_publishable_|eyJ)/.test(env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '')],
  ['Privacy policy page (EXPO_PUBLIC_PRIVACY_URL)', url(env.EXPO_PUBLIC_PRIVACY_URL)],
  ['Terms of use page (EXPO_PUBLIC_TERMS_URL)', url(env.EXPO_PUBLIC_TERMS_URL)],
  ['Support email (EXPO_PUBLIC_SUPPORT_EMAIL)', /^\S+@\S+\.\S+$/.test(env.EXPO_PUBLIC_SUPPORT_EMAIL ?? '')],
  [`Legal texts filled in${drafts.length ? ` (docs/legal: ${drafts.join(', ')})` : ''}`, !drafts.length],
  ['Purchases: RevenueCat added', !!dependencies['react-native-purchases']],
  ['Purchases: RevenueCat public key (EXPO_PUBLIC_REVENUECAT_IOS_KEY)', /^appl_/.test(env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '')],
];
// A secret in a public setting would be readable in every copy of the app.
const leaked = Object.entries(env).filter(
  ([k, v]) => k.startsWith('EXPO_PUBLIC_') && /^(sb_secret_|sk-|sk_|AIza)|service_role/.test(v ?? ''),
);
for (const [k] of leaked) checks.push([`${k} holds a SECRET key: take it out, and make a new key`, false]);

const missing = checks.filter(([, ok]) => !ok);
for (const [what, ok] of checks) console.log(`${ok ? '✓' : '✗'} ${what}`);
console.log(missing.length ? `\n${missing.length} of ${checks.length} still to do.` : '\nReady for the store build.');
const store = process.env.EAS_BUILD_PROFILE === 'production';
if ((store || !process.env.EAS_BUILD) && missing.length) process.exit(1);
if (leaked.length) process.exit(1);
