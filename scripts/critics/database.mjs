// The database file on a real Postgres set up like a brand-new Supabase project: free limits per month, and an app user
// trying to get in. Every line with "!!!" is a hole. Needs @electric-sql/pglite (README.md).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const DIR = process.env.CRITICS_DIR || path.join(os.tmpdir(), 'critics');
const { PGlite } = createRequire(path.join(DIR, 'tools/'))('@electric-sql/pglite');
const db = new PGlite();
await db.exec(
  `create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users (id uuid primary key); insert into auth.users select ('00000000-0000-0000-0000-00000000000'||g)::uuid from generate_series(1,5) g;`,
);
const dir = new URL('../../supabase/migrations/', import.meta.url);
const sql = fs
  .readdirSync(dir)
  .sort()
  .map((f) => fs.readFileSync(new URL(f, dir), 'utf8'))
  .join('\n');
await db.exec(sql);
await db.exec(sql);
console.log('migration ok, twice');
const U = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const one = async (q, p) => Object.values((await db.query(q, p)).rows[0])[0];
await db.exec('set role service_role');
const use = (u, day, f, prem = false, tot = prem ? null : 1000) =>
  one('select consume_check($1,$2,$3,$4,$5,10,$6)', [U(u), day, f, prem, f === 'listing_checks' ? 30 : 60, tot]);
const times = async (n, ...a) => {
  const r = [];
  for (let i = 0; i < n; i++) r.push(await use(...a));
  return `${r.filter((x) => x === 'ok').length} ok, then ${r.at(-1)}`;
};
console.log('free photos Dec 24', await times(12, 1, '2026-12-24', 'photo_checks'));
console.log('free photos Dec 31', await use(1, '2026-12-31', 'photo_checks'));
console.log('free photos Jan 1 ', await times(12, 1, '2027-01-01', 'photo_checks'));
console.log('VIN photos Dec 24', await times(12, 1, '2026-12-24', 'vin_reads'), '| Jan 1', await use(1, '2027-01-01', 'vin_reads'));
console.log(
  'premium photos',
  await times(62, 2, '2026-12-24', 'photo_checks', true),
  '| screenshots',
  await times(32, 2, '2026-12-24', 'listing_checks', true),
);
console.log('all together at 10:', await use(3, '2026-12-24', 'photo_checks', false, 10));
console.log(
  'ceiling reached, Premium:',
  await use(3, '2026-12-24', 'photo_checks', true),
  '| maybe Premium (RevenueCat silent):',
  await use(3, '2026-12-24', 'photo_checks', true, 10),
);
await db.exec('delete from ai_totals');
console.log('ceiling 0, first of the day:', await use(3, '2026-12-24', 'photo_checks', false, 0));
await db.exec(
  `insert into vehicle_cache select 'k'||g, '{}', now() - g * interval '1 second' from generate_series(1,20050) g;
   insert into vehicle_cache values ('old', '{}', now() - interval '8 days')`,
);
await db.query('select prune_vehicle_cache()');
console.log('20,051 lookups kept:', await one('select count(*)::int from vehicle_cache'), '| newest there:', await one("select count(*)::int from vehicle_cache where key='k1'"));
const st = async (u, d) => JSON.stringify((await db.query('select * from usage_status($1,$2)', [U(u), d])).rows[0]);
await times(3, 4, '2026-12-24', 'photo_checks');
for (let i = 0; i < 2; i++) await db.query("select refund_check($1,'2026-12-24','photo_checks',false)", [U(4)]);
console.log('3 used, 2 given back:', await st(4, '2026-12-24'));
await times(9, 5, '2026-12-24', 'vin_reads');
for (let i = 0; i < 9; i++) await db.query("select refund_check($1,'2026-12-24','vin_reads',false)", [U(5)]);
console.log('9 VIN used, 9 refunds asked (max 5):', await one('select vin_reads from free_usage where user_id=$1', [U(5)]), 'left used');
for (const bad of [
  ["'day; drop table usage'", 'true'],
  ["'listing_checks'", 'false'],
])
  try {
    await db.query(`select consume_check('${U(1)}','2026-12-24',${bad[0]},${bad[1]},1,1,1)`);
    console.log('!!! OPEN', bad);
  } catch {
    console.log('refused', bad[0]);
  }
await db.query('select delete_user_usage($1)', [U(1)]);
console.log(
  'after delete',
  await one('select (select count(*) from usage where user_id=$1)+(select count(*) from free_usage where user_id=$1)', [U(1)]),
);
for (const role of ['anon', 'authenticated']) {
  await db.exec(`reset role; set role ${role}`);
  for (const q of [
    'select * from usage',
    'select * from free_usage',
    'select * from ai_totals',
    'select * from vehicle_cache',
    `select usage_status('${U(1)}','2026-12-24')`,
    `select consume_check('${U(1)}','2026-12-24','photo_checks',true,60,10,10)`,
    `select refund_check('${U(1)}','2026-12-24','photo_checks',true)`,
    'update free_usage set photo_checks=0',
  ]) {
    try {
      await db.query(q);
      console.log('!!! OPEN', role, q);
    } catch {
      process.stdout.write('blocked ');
    }
  }
}
console.log();
