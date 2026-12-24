-- Used Car Check backend tables (CLAUDE.md §5.3, §9, §10). Safe to run more than once.
-- Run once: Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
--
-- Only the Edge Functions (service role) read and write these tables. Row Level Security is on with no policies
-- for app users, and the helper functions can't be called by app users, so nobody can change their own counters.

-- NHTSA responses, normalized, cached 7 days (key: "vin:<VIN>", "ymm:<year>:<make>:<model>", "makes:<year>", …).
create table if not exists public.vehicle_cache (
  key text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now()
);
create index if not exists vehicle_cache_fetched_at on public.vehicle_cache (fetched_at);

-- Daily counters (premium fair use, VIN photo reads, listing screenshots).
create table if not exists public.usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  photo_checks int not null default 0,
  listing_checks int not null default 0,
  vin_reads int not null default 0,
  refunds int not null default 0,
  primary key (user_id, day)
);
alter table public.usage add column if not exists refunds int not null default 0;

-- All free AI checks of a day together: a ceiling for the bill if someone makes accounts by the thousand.
create table if not exists public.ai_totals (
  day date primary key,
  free_checks int not null default 0
);

-- Lifetime counters for the free tier: AI photo checks on the one free inspection.
create table if not exists public.lifetime_usage (
  user_id uuid primary key references auth.users (id) on delete cascade,
  free_photo_checks int not null default 0
);

-- No passes table: the 30-day pass's end is computed from RevenueCat's purchase dates (functions/_shared/premium.ts).

alter table public.vehicle_cache enable row level security;
alter table public.usage enable row level security;
alter table public.lifetime_usage enable row level security;
alter table public.ai_totals enable row level security;

-- New Supabase projects give nobody access to new tables on their own, not even the service role.
revoke all on table public.vehicle_cache, public.usage, public.lifetime_usage, public.ai_totals from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.vehicle_cache, public.usage, public.lifetime_usage, public.ai_totals to service_role;

-- Counts one free AI check of today (UTC), unless all free users together have reached the ceiling.
create or replace function public.count_free_check(p_free_total int)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  insert into ai_totals as t (day, free_checks) values ((now() at time zone 'utc')::date, 1)
  on conflict (day) do update set free_checks = t.free_checks + 1
    where t.free_checks < p_free_total
  returning t.free_checks into n;
  return n is not null;
end $$;

-- One AI photo check. Premium: up to p_daily_limit a day (fair use). Free: up to p_free_limit in total.
-- Returns 'ok' (counted), 'limit' (this user is at the limit) or 'busy' (all free users together are).
create or replace function public.consume_photo_check(
  p_user uuid, p_day date, p_premium boolean, p_daily_limit int, p_free_limit int, p_free_total int
)
returns text
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  if p_premium then
    insert into usage as u (user_id, day, photo_checks) values (p_user, p_day, 1)
    on conflict (user_id, day) do update set photo_checks = u.photo_checks + 1
      where u.photo_checks < p_daily_limit
    returning u.photo_checks into n;
    return case when n is null then 'limit' else 'ok' end;
  end if;
  -- The user's own limit first, so someone who is out of free checks can't use up everybody's.
  if (select l.free_photo_checks from lifetime_usage l where l.user_id = p_user) >= p_free_limit then return 'limit'; end if;
  if not count_free_check(p_free_total) then return 'busy'; end if;
  insert into lifetime_usage as l (user_id, free_photo_checks) values (p_user, 1)
  on conflict (user_id) do update set free_photo_checks = l.free_photo_checks + 1
    where l.free_photo_checks < p_free_limit
  returning l.free_photo_checks into n;
  if n is null then return 'limit'; end if;
  insert into usage as u (user_id, day, photo_checks) values (p_user, p_day, 1)
  on conflict (user_id, day) do update set photo_checks = u.photo_checks + 1;
  return 'ok';
end $$;

-- Gives one photo check back (unusable photo or model error). At most 5 refunds a day so it can't be looped.
create or replace function public.refund_photo_check(p_user uuid, p_day date, p_premium boolean)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update usage set photo_checks = photo_checks - 1, refunds = refunds + 1
    where user_id = p_user and day = p_day and photo_checks > 0 and refunds < 5;
  if found and not p_premium then
    update lifetime_usage set free_photo_checks = greatest(free_photo_checks - 1, 0) where user_id = p_user;
  end if;
end $$;

-- Daily counter with a limit. p_free_total: also count it under the ceiling of all free users (null = Premium).
-- Returns 'ok' (counted), 'limit' or 'busy'.
create or replace function public.consume_daily(p_user uuid, p_day date, p_field text, p_limit int, p_free_total int)
returns text
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  if p_field = 'listing_checks' then
    insert into usage as u (user_id, day, listing_checks) values (p_user, p_day, 1)
    on conflict (user_id, day) do update set listing_checks = u.listing_checks + 1
      where u.listing_checks < p_limit
    returning u.listing_checks into n;
  elsif p_field = 'vin_reads' then
    insert into usage as u (user_id, day, vin_reads) values (p_user, p_day, 1)
    on conflict (user_id, day) do update set vin_reads = u.vin_reads + 1
      where u.vin_reads < p_limit
    returning u.vin_reads into n;
  else
    raise exception 'unknown usage field %', p_field;
  end if;
  if n is null then return 'limit'; end if;
  if p_free_total is not null and not count_free_check(p_free_total) then return 'busy'; end if;
  return 'ok';
end $$;

create or replace function public.usage_status(p_user uuid, p_day date)
returns table (photo_checks_today int, free_photo_checks int, listing_checks_today int)
language sql security definer set search_path = public
as $$
  select
    coalesce((select u.photo_checks from usage u where u.user_id = p_user and u.day = p_day), 0),
    coalesce((select l.free_photo_checks from lifetime_usage l where l.user_id = p_user), 0),
    coalesce((select u.listing_checks from usage u where u.user_id = p_user and u.day = p_day), 0);
$$;

create or replace function public.delete_user_usage(p_user uuid)
returns void
language sql security definer set search_path = public
as $$
  delete from usage where user_id = p_user;
  delete from lifetime_usage where user_id = p_user;
$$;

-- Car lookups are kept 7 days (privacy policy). Called whenever a new one is saved.
create or replace function public.prune_vehicle_cache()
returns void
language sql security definer set search_path = public
as $$
  delete from vehicle_cache where fetched_at < now() - interval '7 days';
$$;

-- App users can't call the helpers; only the service role (Edge Functions) can.
do $$
declare f text;
begin
  foreach f in array array[
    'count_free_check(int)',
    'consume_photo_check(uuid, date, boolean, int, int, int)',
    'refund_photo_check(uuid, date, boolean)',
    'consume_daily(uuid, date, text, int, int)',
    'usage_status(uuid, date)',
    'delete_user_usage(uuid)',
    'prune_vehicle_cache()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
