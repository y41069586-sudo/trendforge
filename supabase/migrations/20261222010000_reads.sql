-- One function per screen, so the website never builds queries itself.
-- Those without "security definer" run as the caller and row level security applies.

-- The columns of "mechanics" are English. This holds the same three texts in German.
alter table mechanics add column german jsonb;

create function mechanic_text(m public.mechanics, p_lang text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'universe_id', m.universe_id, 'mechanic_tag', m.mechanic_tag,
    'core_loop', m.core_loop, 'monetization', m.monetization, 'analyzed_at', m.analyzed_at)
    || case when p_lang = 'de' then coalesce(m.german, '{}') else '{}' end
$$;

-- One chart with growth and three days of history, in chart order.
create function trend_list(p_sort text, p_lang text default 'en') returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'game', to_jsonb(g), 'sort', r.sort_name, 'score', r.score, 'growth_24h', r.growth_24h,
    'growth_72h', r.growth_72h, 'rank_now', r.rank, 'rank_72h_ago', r.rank_72h,
    'mechanic', (select public.mechanic_text(m, p_lang) from public.mechanics m where m.universe_id = r.universe_id),
    'snapshots', (select jsonb_agg(to_jsonb(s) order by s.taken_at) from public.trend_snapshots s
      where s.universe_id = r.universe_id and s.sort_name = r.sort_name and s.taken_at >= r.taken_at - interval '72 hours')
  ) order by r.rank), '[]')
  from public.trend_risers r join public.trend_games g using (universe_id)
  where r.sort_name = p_sort
$$;

create function my_games(p_lang text default 'en') returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'game', jsonb_build_object('id', g.id, 'user_id', g.user_id, 'universe_id', g.universe_id, 'place_id', g.place_id,
      'generation_id', g.generation_id, 'published_at', g.published_at),
    'generation', jsonb_build_object('id', b.id, 'theme', coalesce(g.name, b.theme, 'Roblox'),
      'status', coalesce(b.status, 'done'), 'created_at', coalesce(b.created_at, g.published_at)),
    'mechanic_tag', coalesce((select public.mechanic_text(m, p_lang) ->> 'mechanic_tag' from public.mechanics m where m.id = b.mechanic_id), ''),
    'status', g.status,
    'snapshots', coalesce((select jsonb_agg(to_jsonb(s) order by s.taken_at) from public.game_snapshots s
      where s.user_game_id = g.id and s.taken_at >= now() - interval '14 days'), '[]'),
    'recommendation', (select to_jsonb(r) - 'emailed_at' from public.recommendations r
      where r.user_game_id = g.id order by r.week_start desc limit 1)
  ) order by g.published_at desc), '[]')
  from public.user_games g left join public.generations b on b.id = g.generation_id
$$;

create function my_builds(p_id uuid default null) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at desc), '[]') from (
    select g.id, g.theme, g.prompt, g.status, g.stage, g.progress, g.error, g.report, g.created_at, g.finished_at,
      g.rbxlx_path is not null as has_file,
      exists (select 1 from public.user_games u where u.generation_id = g.id) as published
    from public.generations g where p_id is null or g.id = p_id
    order by g.created_at desc limit 30) b
$$;

-- Where a worker may put its file. Null once the build is no longer its own.
create function build_path(p_id uuid, p_worker text) returns text
language sql stable security definer set search_path = '' as $$
  select g.user_id || '/' || g.id || '/game.rbxlx'
  from public.generations g join public.generation_runs r on r.generation_id = g.id
  where g.id = p_id and g.status = 'running' and r.worker = p_worker and r.lease_until >= now()
$$;

-- Money spent on models. Server only, the page behind it checks for admins.
create function admin_costs() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'months', (select coalesce(jsonb_agg(to_jsonb(x) order by x.month desc), '[]') from (
      select to_char(g.created_at at time zone 'utc', 'YYYY-MM') as month, count(*) as builds,
        count(*) filter (where g.status = 'done') as done, count(*) filter (where g.status = 'failed') as failed,
        sum(r.usd) as usd, sum(r.unconfirmed_usd) as unconfirmed_usd, sum(r.tokens) as tokens
      from public.generations g join public.generation_runs r on r.generation_id = g.id group by 1 limit 12) x),
    'builds', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]') from (
      select g.id, g.theme, g.status, g.created_at, r.usd, r.unconfirmed_usd, r.tokens, r.attempts,
        left(g.user_id::text, 8) as account
      from public.generations g join public.generation_runs r on r.generation_id = g.id
      order by g.created_at desc limit 50) x))
$$;

revoke all on function mechanic_text(public.mechanics, text), trend_list(text, text), my_games(text),
  my_builds(uuid), build_path(uuid, text), admin_costs() from public, anon, authenticated;
grant execute on function mechanic_text(public.mechanics, text), trend_list(text, text), my_games(text),
  my_builds(uuid) to authenticated;
grant execute on all functions in schema public to service_role;
