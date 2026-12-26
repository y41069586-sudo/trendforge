-- Risebrick data model. Users read their own rows, every write goes through a
-- function below or the service role. Run by hand or with the Supabase CLI.

create type plan_id as enum ('solo', 'founding', 'studio');
create type generation_status as enum
  ('queued', 'running', 'done', 'failed', 'cancelled');
create type recommendation_action as enum ('update', 'keep', 'kill');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  language text not null default 'en' check (language in ('en', 'de')),
  -- Customers only, never players. Without it nothing can be built or bought.
  adult_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

-- A limit of null means the owner has not decided it. Nothing is unlimited by accident.
create table plan_limits (
  plan plan_id primary key,
  active_games int check (active_games > 0),
  monthly_builds int check (monthly_builds > 0)
);
insert into plan_limits values ('solo', 1, null), ('founding', null, null), ('studio', 5, null);

create table subscriptions (
  user_id uuid primary key references profiles on delete cascade,
  stripe_customer_id text not null unique,
  stripe_subscription_id text unique,
  plan plan_id,
  status text not null default 'incomplete',
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  -- Creation time of the newest Stripe event applied, so late ones are ignored.
  event_at timestamptz not null default 'epoch'
);
create table stripe_events (
  id text primary key,
  received_at timestamptz not null default now()
);

create table trend_games (
  universe_id bigint primary key,
  root_place_id bigint,
  name text not null,
  description text,
  genre text,
  subgenre text,
  creator text,
  icon_url text,
  thumbnail_urls text[] not null default '{}',
  has_preview_video boolean not null default false,
  roblox_created_at timestamptz,
  first_seen_at timestamptz not null default now()
);
create table trend_snapshots (
  universe_id bigint not null references trend_games on delete cascade,
  taken_at timestamptz not null,
  sort_name text not null,
  rank int,
  playing int not null check (playing >= 0),
  visits bigint not null check (visits >= 0),
  favorites bigint not null default 0,
  up_votes bigint,
  down_votes bigint,
  primary key (universe_id, sort_name, taken_at)
);
create index trend_snapshots_time on trend_snapshots (sort_name, taken_at desc);
create table mechanics (
  id uuid primary key default gen_random_uuid(),
  universe_id bigint not null unique references trend_games on delete cascade,
  mechanic_tag text not null,
  core_loop text not null,
  monetization text not null,
  analyzed_at timestamptz not null default now()
);

create table generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  mechanic_id uuid references mechanics on delete set null,
  prompt text not null check (char_length(prompt) between 8 and 4000),
  theme text not null,
  status generation_status not null default 'queued',
  stage text not null default 'queued',
  progress int not null default 0 check (progress between 0 and 100),
  request_key text not null check (request_key ~ '^[A-Za-z0-9_-]{8,128}$'),
  -- Path inside the private bucket "builds".
  rbxlx_path text,
  -- What the gates checked, in the words of the engine.
  report jsonb,
  spec_json jsonb,
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  published boolean not null default false,
  unique (user_id, request_key)
);
create index generations_queue on generations (created_at) where status in ('queued', 'running');
create index generations_owner on generations (user_id, created_at desc);
-- Never visible to customers.
create table generation_runs (
  generation_id uuid primary key references generations on delete cascade,
  worker text,
  lease_until timestamptz,
  attempts int not null default 0,
  usd numeric(12, 6) not null default 0 check (usd >= 0),
  unconfirmed_usd numeric(12, 6) not null default 0 check (unconfirmed_usd >= 0),
  tokens bigint not null default 0 check (tokens >= 0)
);

create table roblox_connections (
  user_id uuid primary key references profiles on delete cascade,
  roblox_user_id bigint not null,
  roblox_name text,
  access_token_enc text not null,
  refresh_token_enc text not null,
  expires_at timestamptz not null,
  scopes text[] not null default '{}',
  -- Resources the user granted. Refresh tokens work once, so a refresh is locked.
  universes bigint[] not null default '{}',
  refreshing_until timestamptz
);
create table user_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  universe_id bigint not null,
  place_id bigint not null,
  name text,
  generation_id uuid references generations on delete set null,
  version int,
  status text not null default 'live' check (status in ('live', 'paused')),
  published_at timestamptz not null default now(),
  unique (user_id, place_id)
);
create table game_snapshots (
  user_game_id uuid not null references user_games on delete cascade,
  taken_at timestamptz not null,
  playing int not null check (playing >= 0),
  visits bigint not null check (visits >= 0),
  primary key (user_game_id, taken_at)
);
create table recommendations (
  user_game_id uuid not null references user_games on delete cascade,
  week_start date not null,
  action recommendation_action not null,
  reasoning text not null,
  suggested_changes text[] not null default '{}',
  -- "rules" or "model", so nobody mistakes one for the other.
  source text not null default 'rules',
  emailed_at timestamptz,
  primary key (user_game_id, week_start)
);

-- Profile for every new account.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, language, adult_confirmed_at)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 60),
    case when new.raw_user_meta_data ->> 'language' = 'de' then 'de' else 'en' end,
    case when new.raw_user_meta_data ->> 'adult' = 'true' then now() end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create function active_plan(who uuid) returns public.plan_id
language sql stable security definer set search_path = '' as $$
  select plan from public.subscriptions
  where user_id = who and status in ('active', 'trialing')
    and current_period_end > now() - interval '3 days'
$$;
create function has_plan() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.active_plan(auth.uid()) is not null
$$;

-- Failed and cancelled builds cost nothing.
create function builds_used(who uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.generations
  where user_id = who and status in ('queued', 'running', 'done')
    and created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'
$$;

-- Everything the dashboard needs about the signed-in account.
create function my_account() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'display_name', p.display_name,
    'language', p.language,
    'adult', p.adult_confirmed_at is not null,
    'created_at', p.created_at,
    'plan', public.active_plan(p.id),
    'subscription_status', s.status,
    'period_end', s.current_period_end,
    'cancels', coalesce(s.cancel_at_period_end, false),
    'builds_used', public.builds_used(p.id),
    'builds_limit', l.monthly_builds,
    'games_limit', l.active_games,
    'games_live', (select count(*) from public.user_games g where g.user_id = p.id and g.status = 'live'),
    'roblox', (select jsonb_build_object('name', c.roblox_name, 'universes', c.universes)
               from public.roblox_connections c where c.user_id = p.id)
  )
  from public.profiles p
  left join public.subscriptions s on s.user_id = p.id
  left join public.plan_limits l on l.plan = public.active_plan(p.id)
  where p.id = auth.uid()
$$;

create function confirm_adult() returns void
language sql security definer set search_path = '' as $$
  update public.profiles set adult_confirmed_at = coalesce(adult_confirmed_at, now())
  where id = auth.uid()
$$;

-- Queues a build. The same key returns the same build, however often it is sent.
create function request_generation(p_key text, p_prompt text, p_theme text, p_mechanic uuid default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  prior public.generations;
  allowed int;
begin
  -- The lock makes the count below safe against parallel requests.
  perform 1 from public.profiles where id = me and adult_confirmed_at is not null for update;
  if not found then raise exception 'adult_required' using errcode = 'P0001'; end if;
  select * into prior from public.generations where user_id = me and request_key = p_key;
  if prior.id is not null then
    if prior.prompt is distinct from p_prompt or prior.mechanic_id is distinct from p_mechanic then
      raise exception 'key_reused' using errcode = 'P0001';
    end if;
    return prior.id;
  end if;
  if public.active_plan(me) is null then raise exception 'plan_required' using errcode = 'P0001'; end if;
  select monthly_builds into allowed from public.plan_limits where plan = public.active_plan(me);
  if allowed is null then raise exception 'limit_undecided' using errcode = 'P0001'; end if;
  if public.builds_used(me) >= allowed then raise exception 'limit_reached' using errcode = 'P0001'; end if;
  insert into public.generations (user_id, mechanic_id, prompt, theme, request_key)
  values (me, p_mechanic, p_prompt, left(p_theme, 80), p_key) returning * into prior;
  insert into public.generation_runs (generation_id) values (prior.id);
  return prior.id;
end $$;

create function cancel_generation(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.generations
  set status = 'cancelled', stage = 'cancelled', finished_at = now()
  where id = p_id and user_id = auth.uid() and status in ('queued', 'running');
  return found;
end $$;

-- Worker side. A lease keeps a crashed worker from blocking a build.
create function claim_generation(p_worker text, p_seconds int default 300) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare job public.generations;
begin
  update public.generations g set status = 'failed', stage = 'failed',
    error = 'The build stopped twice without a result.', finished_at = now()
  from public.generation_runs r
  where r.generation_id = g.id and g.status = 'running' and r.lease_until < now() and r.attempts >= 2;
  -- One build per customer at a time, oldest first.
  select g.* into job from public.generations g
  join public.generation_runs r on r.generation_id = g.id
  where (g.status = 'queued' or (g.status = 'running' and r.lease_until < now()))
    and not exists (
      select 1 from public.generations o join public.generation_runs q on q.generation_id = o.id
      where o.user_id = g.user_id and o.id <> g.id and o.status = 'running' and q.lease_until >= now())
  order by g.created_at limit 1 for update of g skip locked;
  if job.id is null then return null; end if;
  update public.generations set status = 'running', stage = 'starting', progress = 0 where id = job.id;
  update public.generation_runs set worker = p_worker, attempts = attempts + 1,
    lease_until = now() + make_interval(secs => p_seconds) where generation_id = job.id;
  return jsonb_build_object('id', job.id, 'prompt', job.prompt, 'theme', job.theme,
    'mechanic', (select jsonb_build_object('tag', m.mechanic_tag, 'core_loop', m.core_loop, 'universe_id', m.universe_id)
                 from public.mechanics m where m.id = job.mechanic_id));
end $$;

-- False tells the worker to stop: cancelled, or taken over by another worker.
create function report_generation(p_id uuid, p_worker text, p_stage text, p_progress int, p_seconds int default 300)
returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.generation_runs r set lease_until = now() + make_interval(secs => p_seconds)
  from public.generations g
  where g.id = p_id and r.generation_id = g.id and g.status = 'running' and r.worker = p_worker;
  if not found then return false; end if;
  update public.generations set stage = left(p_stage, 60), progress = least(99, greatest(progress, p_progress))
  where id = p_id;
  return true;
end $$;

-- Costs are kept even for failed builds.
create function finish_generation(p_id uuid, p_worker text, p_ok boolean, p_path text, p_report jsonb,
  p_error text, p_usd numeric, p_unconfirmed numeric, p_tokens bigint)
returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.generation_runs set usd = usd + p_usd, unconfirmed_usd = unconfirmed_usd + p_unconfirmed,
    tokens = tokens + p_tokens, lease_until = null
  where generation_id = p_id and worker = p_worker and lease_until is not null;
  if not found then return false; end if;
  if p_ok and p_path is null then raise exception 'A finished build needs its file'; end if;
  update public.generations set
    status = (case when p_ok then 'done' else 'failed' end)::public.generation_status,
    stage = case when p_ok then 'done' else 'failed' end,
    progress = case when p_ok then 100 else progress end,
    rbxlx_path = p_path, report = p_report, error = left(p_error, 500), finished_at = now()
  where id = p_id and status = 'running';
  return found;
end $$;

-- Applies a Stripe event once and never an older one over a newer one.
create function apply_subscription(p_event text, p_at timestamptz, p_user uuid, p_customer text,
  p_subscription text, p_plan public.plan_id, p_status text, p_period_end timestamptz, p_cancels boolean)
returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.stripe_events (id) values (p_event) on conflict do nothing;
  if not found then return false; end if;
  insert into public.subscriptions as s (user_id, stripe_customer_id, stripe_subscription_id, plan, status,
    current_period_end, cancel_at_period_end, event_at)
  values (p_user, p_customer, p_subscription, p_plan, p_status, p_period_end, p_cancels, p_at)
  on conflict (user_id) do update set
    stripe_customer_id = excluded.stripe_customer_id,
    stripe_subscription_id = excluded.stripe_subscription_id,
    plan = excluded.plan, status = excluded.status,
    current_period_end = excluded.current_period_end,
    cancel_at_period_end = excluded.cancel_at_period_end, event_at = excluded.event_at
  where s.event_at <= excluded.event_at
    -- An ended old subscription must not switch off a newer running one.
    and not (s.stripe_subscription_id is distinct from excluded.stripe_subscription_id
             and s.status in ('active', 'trialing') and excluded.status not in ('active', 'trialing'));
  return true;
end $$;

-- Takes a slot before anything is sent to Roblox.
create function reserve_game(p_user uuid, p_universe bigint, p_place bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare allowed int;
begin
  perform 1 from public.profiles where id = p_user for update;
  select active_games into allowed from public.plan_limits where plan = public.active_plan(p_user);
  if allowed is null then return false; end if;
  return exists (select 1 from public.user_games where user_id = p_user and place_id = p_place and status = 'live')
    or (select count(*) from public.user_games where user_id = p_user and status = 'live') < allowed;
end $$;

-- One refresh at a time, because Roblox invalidates a used refresh token.
create function lock_roblox_refresh(p_user uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.roblox_connections set refreshing_until = now() + interval '30 seconds'
  where user_id = p_user and (refreshing_until is null or refreshing_until < now());
  return found;
end $$;

-- Growth of the newest scan against 24 and 72 hours before, plus the rank jump.
create view trend_risers with (security_invoker = true) as
with newest as (select sort_name, max(taken_at) as at from trend_snapshots group by sort_name)
select n.sort_name, s.universe_id, s.rank, s.playing, s.taken_at,
  d.rank as rank_24h, t.rank as rank_72h,
  case when d.playing > 0 then s.playing::numeric / d.playing - 1 end as growth_24h,
  case when t.playing > 0 then s.playing::numeric / t.playing - 1 end as growth_72h,
  case when d.playing > 0 then round((
    0.6 * ln(greatest(s.playing, 1)::numeric / d.playing)
    + 0.4 * coalesce(ln(greatest(s.playing, 1)::numeric / nullif(t.playing, 0)), 0)
    + 0.02 * greatest(-20, least(20, coalesce(d.rank - s.rank, 0)))
  )::numeric, 4) end as score
from newest n
join trend_snapshots s on s.sort_name = n.sort_name and s.taken_at = n.at
left join lateral (select playing, rank from trend_snapshots x where x.universe_id = s.universe_id
  and x.sort_name = s.sort_name and x.taken_at between n.at - interval '27 hours' and n.at - interval '21 hours'
  order by abs(extract(epoch from x.taken_at - (n.at - interval '24 hours'))) limit 1) d on true
left join lateral (select playing, rank from trend_snapshots x where x.universe_id = s.universe_id
  and x.sort_name = s.sort_name and x.taken_at between n.at - interval '78 hours' and n.at - interval '66 hours'
  order by abs(extract(epoch from x.taken_at - (n.at - interval '72 hours'))) limit 1) t on true;

-- Access. Start from nothing, then open what the browser may read.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

grant select on profiles, generations, user_games, game_snapshots, recommendations,
  trend_games, trend_snapshots, mechanics, trend_risers to authenticated;
grant update (display_name, language) on profiles to authenticated;
grant execute on function has_plan(), my_account(), confirm_adult(),
  request_generation(text, text, text, uuid), cancel_generation(uuid) to authenticated;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

create policy own_profile on profiles for select to authenticated using (id = (select auth.uid()));
create policy rename_profile on profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy own_generations on generations for select to authenticated using (user_id = (select auth.uid()));
create policy own_games on user_games for select to authenticated using (user_id = (select auth.uid()));
create policy own_snapshots on game_snapshots for select to authenticated
  using (exists (select 1 from user_games g where g.id = user_game_id and g.user_id = (select auth.uid())));
create policy own_recommendations on recommendations for select to authenticated
  using (exists (select 1 from user_games g where g.id = user_game_id and g.user_id = (select auth.uid())));
create policy trends_with_plan on trend_games for select to authenticated using ((select has_plan()));
create policy snapshots_with_plan on trend_snapshots for select to authenticated using ((select has_plan()));
create policy mechanics_with_plan on mechanics for select to authenticated using ((select has_plan()));

-- Finished builds. No storage policy, so only signed links from the server open them.
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('builds', 'builds', false, 104857600) on conflict (id) do nothing;
  end if;
end $$;
