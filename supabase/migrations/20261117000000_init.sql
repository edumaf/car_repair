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

-- What a free user has used of this month's free checks (month = its first day): 10 AI photos, 10 VIN photos.
create table if not exists public.free_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null,
  photo_checks int not null default 0,
  vin_reads int not null default 0,
  primary key (user_id, month)
);

-- No passes table: the 30-day pass's end is computed from RevenueCat's purchase dates (functions/_shared/premium.ts).

alter table public.vehicle_cache enable row level security;
alter table public.usage enable row level security;
alter table public.free_usage enable row level security;
alter table public.ai_totals enable row level security;

-- New Supabase projects give nobody access to new tables on their own, not even the service role.
revoke all on table public.vehicle_cache, public.usage, public.free_usage, public.ai_totals from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.vehicle_cache, public.usage, public.free_usage, public.ai_totals to service_role;

-- Counts one free AI check of today (UTC), unless all free users together have reached the ceiling.
create or replace function public.count_free_check(p_free_total int)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  insert into ai_totals as t (day, free_checks) select (now() at time zone 'utc')::date, 1 where p_free_total > 0
  on conflict (day) do update set free_checks = t.free_checks + 1
    where t.free_checks < p_free_total
  returning t.free_checks into n;
  return n is not null;
end $$;

-- One AI check: 'photo_checks', 'vin_reads' or 'listing_checks' (Premium only).
-- Premium: up to p_daily_limit a day (fair use); with p_free_total also under the ceiling (RevenueCat didn't say who paid). Free: up to p_month_limit a month, and p_free_total a day for all together.
-- Returns 'ok' (counted), 'limit' (this user is at the limit) or 'busy' (all free users together are).
create or replace function public.consume_check(
  p_user uuid, p_day date, p_field text, p_premium boolean, p_daily_limit int, p_month_limit int, p_free_total int
)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  n int;
  p_month date := date_trunc('month', p_day)::date;
begin
  if p_field not in ('photo_checks', 'vin_reads', 'listing_checks') or (p_field = 'listing_checks' and not p_premium) then
    raise exception 'unknown check %', p_field;
  end if;
  if p_premium then
    if p_free_total is not null then
      execute format('select %I from usage where user_id = $1 and day = $2', p_field) into n using p_user, p_day;
      if n >= p_daily_limit then return 'limit'; end if;
      if not count_free_check(p_free_total) then return 'busy'; end if;
    end if;
    execute format(
      'insert into usage as u (user_id, day, %1$I) values ($1, $2, 1)
       on conflict (user_id, day) do update set %1$I = u.%1$I + 1 where u.%1$I < $3
       returning u.%1$I', p_field) into n using p_user, p_day, p_daily_limit;
    return case when n is null then 'limit' else 'ok' end;
  end if;
  -- The user's own limit first, so someone who is out of free checks can't use up everybody's.
  execute format('select %I from free_usage where user_id = $1 and month = $2', p_field) into n using p_user, p_month;
  if n >= p_month_limit then return 'limit'; end if;
  if not count_free_check(p_free_total) then return 'busy'; end if;
  execute format(
    'insert into free_usage as f (user_id, month, %1$I) values ($1, $2, 1)
     on conflict (user_id, month) do update set %1$I = f.%1$I + 1 where f.%1$I < $3
     returning f.%1$I', p_field) into n using p_user, p_month, p_month_limit;
  if n is null then return 'limit'; end if;
  execute format(
    'insert into usage as u (user_id, day, %1$I) values ($1, $2, 1)
     on conflict (user_id, day) do update set %1$I = u.%1$I + 1', p_field) using p_user, p_day;
  return 'ok';
end $$;

-- Gives one check back (a photo nobody could read, or a model error). At most 5 a day, so it can't be looped.
create or replace function public.refund_check(p_user uuid, p_day date, p_field text, p_premium boolean)
returns void
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  if p_field not in ('photo_checks', 'vin_reads', 'listing_checks') then raise exception 'unknown check %', p_field; end if;
  execute format(
    'update usage set %1$I = %1$I - 1, refunds = refunds + 1
     where user_id = $1 and day = $2 and %1$I > 0 and refunds < 5', p_field) using p_user, p_day;
  get diagnostics n = row_count;
  if n > 0 and not p_premium then
    execute format('update free_usage set %1$I = greatest(%1$I - 1, 0) where user_id = $1 and month = $2', p_field)
      using p_user, date_trunc('month', p_day)::date;
  end if;
end $$;

create or replace function public.usage_status(p_user uuid, p_day date)
returns table (photo_checks_today int, free_photo_checks int, listing_checks_today int)
language sql security definer set search_path = public
as $$
  select
    coalesce((select u.photo_checks from usage u where u.user_id = p_user and u.day = p_day), 0),
    coalesce((select f.photo_checks from free_usage f where f.user_id = p_user and f.month = date_trunc('month', p_day)::date), 0),
    coalesce((select u.listing_checks from usage u where u.user_id = p_user and u.day = p_day), 0);
$$;

create or replace function public.delete_user_usage(p_user uuid)
returns void
language sql security definer set search_path = public
as $$
  delete from usage where user_id = p_user;
  delete from free_usage where user_id = p_user;
$$;

-- Car lookups are kept 7 days (privacy policy), and no more than 20,000 of them, so nobody can fill up the database.
-- Called whenever a new one is saved.
create or replace function public.prune_vehicle_cache()
returns void
language sql security definer set search_path = public
as $$
  delete from vehicle_cache where fetched_at < greatest(
    now() - interval '7 days',
    (select fetched_at from vehicle_cache order by fetched_at desc offset 20000 limit 1)
  );
$$;

-- App users can't call the helpers; only the service role (Edge Functions) can.
do $$
declare f text;
begin
  foreach f in array array[
    'count_free_check(int)',
    'consume_check(uuid, date, text, boolean, int, int, int)',
    'refund_check(uuid, date, text, boolean)',
    'usage_status(uuid, date)',
    'delete_user_usage(uuid)',
    'prune_vehicle_cache()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
