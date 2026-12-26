-- Publishing to Roblox, the trend scanner, player counts and the Monday recommendation.
-- Everything here is for the server. Customers only read through the functions of the previous files.

alter table profiles add column weekly_email boolean not null default true;

create table publications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  generation_id uuid not null references generations on delete cascade,
  universe_id bigint not null,
  place_id bigint not null,
  name text not null,
  -- Path of the long-running upload at Roblox. Null until Roblox has the file.
  operation text,
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  created_at timestamptz not null default now()
);
-- Two uploads into the same place would overwrite each other in random order.
create unique index publications_busy on publications (place_id) where status = 'pending';
alter table publications enable row level security;
revoke all on publications from anon, authenticated;
grant all on publications to service_role;

create function begin_publication(p_user uuid, p_generation uuid, p_universe bigint, p_place bigint, p_name text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare made uuid;
begin
  -- An upload whose server died must not block the place forever. The clock closes all others.
  update public.publications set status = 'failed'
  where place_id = p_place and status = 'pending'
    and created_at < now() - case when operation is null then interval '15 minutes' else interval '1 day' end;
  if not exists (select 1 from public.generations where id = p_generation and user_id = p_user
      and status = 'done' and rbxlx_path is not null) then
    raise exception 'not_ready' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.roblox_connections where user_id = p_user and p_universe = any (universes)) then
    raise exception 'not_granted' using errcode = 'P0001';
  end if;
  if not public.reserve_game(p_user, p_universe, p_place) then
    raise exception 'no_slot' using errcode = 'P0001';
  end if;
  insert into public.publications (user_id, generation_id, universe_id, place_id, name)
  values (p_user, p_generation, p_universe, p_place, left(p_name, 100)) returning id into made;
  return made;
exception when unique_violation then
  raise exception 'busy' using errcode = 'P0001';
end $$;

create function finish_publication(p_id uuid, p_ok boolean, p_version int default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare p public.publications;
begin
  update public.publications set status = case when p_ok then 'done' else 'failed' end
  where id = p_id and status = 'pending' returning * into p;
  if p.id is null then return false; end if;
  if p_ok then
    insert into public.user_games as g (user_id, universe_id, place_id, name, generation_id, version)
    values (p.user_id, p.universe_id, p.place_id, p.name, p.generation_id, p_version)
    on conflict (user_id, place_id) do update set name = excluded.name, generation_id = excluded.generation_id,
      version = excluded.version, status = 'live';
    update public.generations set published = true where id = p.generation_id;
  end if;
  return true;
end $$;

-- Pausing frees the slot. The game itself stays online at Roblox.
create function set_game_live(p_id uuid, p_live boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare g public.user_games;
begin
  select * into g from public.user_games where id = p_id and user_id = auth.uid();
  if g.id is null then return false; end if;
  if p_live and not public.reserve_game(g.user_id, g.universe_id, g.place_id) then
    raise exception 'no_slot' using errcode = 'P0001';
  end if;
  update public.user_games set status = case when p_live then 'live' else 'paused' end where id = p_id;
  return true;
end $$;

-- One scan: {taken_at, games: [...], mechanics: [...], ranks: [{universe_id, sort_name, rank}]}
create function save_scan(p jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare written int;
begin
  insert into public.trend_games as t (universe_id, root_place_id, name, description, genre, subgenre, creator,
    icon_url, thumbnail_urls, has_preview_video, roblox_created_at)
  select universe_id, root_place_id, name, description, genre, subgenre, creator, icon_url,
    coalesce(thumbnail_urls, '{}'), coalesce(has_preview_video, false), roblox_created_at
  from jsonb_populate_recordset(null::public.trend_games, p -> 'games')
  on conflict (universe_id) do update set root_place_id = excluded.root_place_id, name = excluded.name,
    description = excluded.description, genre = excluded.genre, subgenre = excluded.subgenre, creator = excluded.creator,
    icon_url = coalesce(excluded.icon_url, t.icon_url),
    thumbnail_urls = case when excluded.thumbnail_urls = '{}' then t.thumbnail_urls else excluded.thumbnail_urls end;
  insert into public.mechanics (universe_id, mechanic_tag, core_loop, monetization, analyzed_at, german)
  select universe_id, mechanic_tag, core_loop, monetization, analyzed_at, german
  from jsonb_populate_recordset(null::public.mechanics, p -> 'mechanics') m
  where exists (select 1 from public.trend_games g where g.universe_id = m.universe_id)
  on conflict (universe_id) do nothing;
  insert into public.trend_snapshots (universe_id, taken_at, sort_name, rank, playing, visits, favorites, up_votes, down_votes)
  select r.universe_id, (p ->> 'taken_at')::timestamptz, r.sort_name, r.rank, g.playing, g.visits,
    coalesce(g.favorites, 0), g.up_votes, g.down_votes
  from jsonb_to_recordset(p -> 'ranks') as r(universe_id bigint, sort_name text, rank int)
  join jsonb_to_recordset(p -> 'games') as g(universe_id bigint, playing int, visits bigint, favorites bigint,
    up_votes bigint, down_votes bigint) using (universe_id)
  on conflict do nothing;
  get diagnostics written = row_count;
  delete from public.trend_snapshots where taken_at < now() - interval '60 days';
  return written;
end $$;

-- Universes to count, in pages. Several customers may name the same one.
create function tracked_universes(p_after bigint default 0, p_limit int default 50) returns bigint[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(u order by u), '{}') from (select distinct universe_id as u from public.user_games
    where status = 'live' and universe_id > p_after order by 1 limit p_limit) x
$$;

create function save_counts(p_at timestamptz, p jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare written int;
begin
  insert into public.game_snapshots (user_game_id, taken_at, playing, visits)
  select g.id, p_at, c.playing, c.visits
  from jsonb_to_recordset(p) as c(universe_id bigint, playing int, visits bigint)
  join public.user_games g on g.universe_id = c.universe_id and g.status = 'live'
  on conflict do nothing;
  get diagnostics written = row_count;
  return written;
end $$;

-- Average players and gained visits per day (UTC), oldest first.
create function game_days(p_game uuid, p_from timestamptz, p_to timestamptz default 'infinity') returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('user_game_id', p_game, 'taken_at', d.day,
    'playing', d.playing, 'visits', d.visits) order by d.day), '[]')
  from (select date_trunc('day', s.taken_at at time zone 'utc') at time zone 'utc' as day,
      round(avg(s.playing))::int as playing, max(s.visits) as visits
    from public.game_snapshots s where s.user_game_id = p_game and s.taken_at >= p_from and s.taken_at < p_to group by 1) d
$$;

-- The dashboard's list of published games.
create function my_games(p_lang text default 'en') returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'game', jsonb_build_object('id', g.id, 'user_id', g.user_id, 'universe_id', g.universe_id, 'place_id', g.place_id,
      'generation_id', g.generation_id, 'published_at', g.published_at),
    'generation', jsonb_build_object('id', b.id, 'theme', coalesce(g.name, b.theme, 'Roblox'),
      'status', coalesce(b.status, 'done'), 'created_at', coalesce(b.created_at, g.published_at)),
    'mechanic_tag', coalesce((select public.mechanic_text(m, p_lang) ->> 'mechanic_tag' from public.mechanics m where m.id = b.mechanic_id), ''),
    'status', g.status,
    'snapshots', public.game_days(g.id, now() - interval '14 days'),
    'recommendation', (select to_jsonb(r) - 'emailed_at' from public.recommendations r
      where r.user_game_id = g.id order by r.week_start desc limit 1)
  ) order by g.published_at desc), '[]')
  from public.user_games g left join public.generations b on b.id = g.generation_id
$$;

-- Games that still need a recommendation for this week.
create function monday_games(p_week date, p_limit int default 100) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
    select g.id, g.published_at, p.language, public.game_days(g.id, p_week::timestamp at time zone 'utc' - interval '14 days', p_week::timestamp at time zone 'utc') as days
    from public.user_games g join public.profiles p on p.id = g.user_id
    where g.status = 'live' and public.active_plan(g.user_id) is not null
      and not exists (select 1 from public.recommendations r where r.user_game_id = g.id and r.week_start = p_week)
    order by g.id limit p_limit) x
$$;

create function save_recommendations(p_week date, p jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.recommendations (user_game_id, week_start, action, reasoning, suggested_changes, source)
  select r.user_game_id, p_week, r.action, r.reasoning, r.suggested_changes, 'rules'
  from jsonb_populate_recordset(null::public.recommendations, p) r on conflict do nothing
$$;

-- One mail per customer with all games. Those who opted out are left alone.
create function monday_mails(p_week date, p_limit int default 20) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
    select u.id as user_id, u.email, p.language,
      jsonb_agg(jsonb_build_object('name', coalesce(g.name, 'Roblox'), 'action', r.action,
        'reasoning', r.reasoning) order by g.published_at) as games
    from public.recommendations r join public.user_games g on g.id = r.user_game_id
    join public.profiles p on p.id = g.user_id join auth.users u on u.id = p.id
    where r.week_start = p_week and r.emailed_at is null and p.weekly_email and u.email is not null
    group by u.id, u.email, p.language order by u.id limit p_limit) x
$$;

create function mark_emailed(p_user uuid, p_week date) returns void
language sql security definer set search_path = '' as $$
  update public.recommendations r set emailed_at = now() from public.user_games g
  where g.id = r.user_game_id and g.user_id = p_user and r.week_start = p_week
$$;

create function stop_weekly_email(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  update public.profiles set weekly_email = false where id = p_user
$$;

revoke all on function begin_publication(uuid, uuid, bigint, bigint, text), finish_publication(uuid, boolean, int),
  my_games(text), set_game_live(uuid, boolean), save_scan(jsonb), tracked_universes(bigint, int), save_counts(timestamptz, jsonb),
  game_days(uuid, timestamptz, timestamptz), monday_games(date, int), save_recommendations(date, jsonb), monday_mails(date, int),
  mark_emailed(uuid, date), stop_weekly_email(uuid) from public, anon, authenticated;
grant execute on function my_games(text), set_game_live(uuid, boolean), game_days(uuid, timestamptz, timestamptz) to authenticated;
grant execute on all functions in schema public to service_role;
