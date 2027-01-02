-- What one customer may cost us, counted by the month of their plan.
--
-- Until now it was counted over the last 30 days, and every credit that was still
-- alive counted in full each time. A pack of credits that lasts a year so paid for
-- our failures anew every month (scripts/credits.test.mjs shows it).

-- Whatever is not known is null, and then nobody says what was left.
alter table credit_policy add column purchase_tax_ppm bigint check (purchase_tax_ppm >= 0);
comment on column credit_policy.purchase_tax_ppm is 'Tax on what we buy that nobody gives back. 0 where it is given back.';

-- The kinds of cost that were one number before.
alter table provider_calls add column cache_write_hour_tokens bigint not null default 0;
alter table provider_calls add column searches int not null default 0;
alter table provider_calls add column tools_micro bigint not null default 0;
alter table provider_calls add column pictures int not null default 0;
alter table provider_calls add column tries int not null default 0;
alter table provider_calls add column result text;
comment on column provider_calls.cache_write_hour_tokens is 'Part of cache_write_tokens: what was kept for an hour and cost more.';
comment on column provider_calls.tools_micro is 'Part of cost_micro: searches of the service.';
comment on column provider_calls.tries is 'How often the same question had been sent before.';

-- The month of the plan a moment lies in. A better plan in the middle of a month
-- does not start a new one. Without a plan: the last 30 days.
create function customer_month(p_user uuid, p_at timestamptz, out opens timestamptz, out closes timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare p public.credit_payments; k int;
begin
  select * into p from public.credit_payments where user_id = p_user and kind = 'plan' and starts_at <= p_at and ends_at > p_at
  order by (instead_of is not null), starts_at limit 1;
  if p.id is null then opens := p_at - interval '30 days'; return; end if;
  for k in 0 .. p.months - 1 loop
    exit when p.starts_at + make_interval(months => k) > p_at;
    opens := p.starts_at + make_interval(months => k);
    closes := case when k = p.months - 1 then p.ends_at else least(p.ends_at, p.starts_at + make_interval(months => k + 1)) end;
  end loop;
end $$;

-- What builds ordered in a stretch of time may still cost, in millionths of a dollar:
-- the credits that came in it with our reserve on top, older ones as far as they
-- were used in it or are still there, less everything that was spent. Credits we
-- gave back for a failure do not count: what the failure cost is gone.
create function room_between(p_user uuid, p_from timestamptz, p_to timestamptz) returns numeric
language sql stable security definer set search_path = '' as $$
  with builds as (
    select g.id from public.credit_jobs j join public.generations g on g.id = j.generation_id
    where j.user_id = p_user and g.created_at >= p_from and (p_to is null or g.created_at < p_to)),
  grants as (
    select c.id, c.credits, c.created_at >= p_from as own, c.expires_at is null or c.expires_at > now() as alive
    from public.credit_grants c
    where c.user_id = p_user and c.kind <> 'goodwill' and (p_to is null or c.created_at < p_to)),
  cover as (
    select coalesce(sum(case when g.own then g.credits + l.returned end), 0) as own,
      coalesce(sum(case when not g.own then l.used + case when p_to is null and g.alive then l.left_over else 0 end end), 0) as older
    from grants g cross join lateral (
      select coalesce(sum(x.available) filter (where x.kind in ('revoke', 'restore')), 0) as returned,
        coalesce(-sum(x.available) filter (where x.kind in ('hold', 'release', 'refund') and x.generation_id in (select id from builds)), 0) as used,
        coalesce(sum(x.available), 0) as left_over
      from public.credit_ledger x where x.grant_id = g.id) l)
  select (c.own + c.older + c.own * (select user_reserve_ppm from public.credit_policy) / 1000000.0) * public.micro_per_credit()
    - (select coalesce(sum(public.counted(p)), 0) from public.provider_calls p
       where not p.simulated and p.generation_id in (select id from builds))
  from cover c
$$;

-- What is left for a build ordered at that moment. Credits that came before its
-- month count too, but only once: whatever they already had to pay for since the
-- oldest of them came is taken off.
create function customer_room(p_user uuid, p_ordered timestamptz) returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare m record; oldest timestamptz; room numeric;
begin
  select * into m from public.customer_month(p_user, p_ordered);
  room := public.room_between(p_user, m.opens, case when m.closes <= now() then m.closes end);
  select min(g.created_at) into oldest from public.credit_grants g
  where g.user_id = p_user and g.kind <> 'goodwill' and g.created_at < m.opens and (g.expires_at is null or g.expires_at > now())
    and (select sum(available + held) from public.credit_ledger where grant_id = g.id) > 0;
  if oldest is not null then room := least(room, public.room_between(p_user, oldest, null)); end if;
  return room;
end $$;

-- The same as before, only the limit of one customer is another.
create or replace function open_call(p_id uuid, p_worker text, p_call text, p_role text, p_phase text, p_model text,
  p_max bigint, p_simulated boolean default false, p_escalated boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  rule public.credit_policy;
  run public.generation_runs;
  build public.generations;
  old public.provider_calls;
  most bigint; spent bigint; whole bigint; day bigint; month bigint;
begin
  -- One row for everybody: two builds cannot both take the last cent.
  select * into rule from public.credit_policy for update;
  select * into run from public.generation_runs where generation_id = p_id and worker = p_worker and lease_until >= now();
  select * into build from public.generations where id = p_id and status = 'running';
  if run.generation_id is null or build.id is null then return jsonb_build_object('ok', false, 'reason', 'not_yours'); end if;
  select * into old from public.provider_calls where id = p_call;
  if old.id is not null then
    -- The first answer got lost on the way. A used permission is not given again.
    return jsonb_build_object('ok', old.generation_id = p_id and old.status = 'open' and old.max_micro = p_max, 'reason', 'used');
  end if;
  if p_max is null or p_max <= 0 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if rule.stopped then return jsonb_build_object('ok', false, 'reason', 'stopped'); end if;
  select budget_micro into most from public.credit_jobs where generation_id = p_id;
  most := coalesce(most, rule.job_max_micro);
  select coalesce(sum(public.counted(c)) filter (where c.attempt = run.attempts), 0), coalesce(sum(public.counted(c)), 0)
    into spent, whole from public.provider_calls c where c.generation_id = p_id;
  if spent + p_max > most or whole + p_max > most + most * rule.retry_reserve_ppm / 1000000 then
    return jsonb_build_object('ok', false, 'reason', 'job_limit', 'left', greatest(0, most - spent));
  end if;
  -- A script costs nothing and must not use up the limits of real money.
  if not p_simulated then
    if exists (select 1 from public.credit_jobs where generation_id = p_id) then
      if public.customer_room(build.user_id, build.created_at) < p_max then
        return jsonb_build_object('ok', false, 'reason', 'user_limit');
      end if;
    end if;
    select coalesce(sum(public.counted(c)) filter (where c.at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'), 0),
      coalesce(sum(public.counted(c)), 0) into day, month
    from public.provider_calls c
    where not c.simulated and c.at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
    if day + p_max > rule.day_max_micro or month + p_max > rule.month_max_micro then
      return jsonb_build_object('ok', false, 'reason', 'global_limit');
    end if;
  end if;
  insert into public.provider_calls (id, generation_id, user_id, plan, attempt, role, phase, model, max_micro, simulated, escalated)
  values (p_call, p_id, build.user_id, public.active_plan(build.user_id), run.attempts, left(p_role, 60), left(p_phase, 30),
    left(p_model, 80), p_max, p_simulated, p_escalated);
  return jsonb_build_object('ok', true, 'left', most - spent - p_max);
end $$;

-- What came of it. The same answer twice changes nothing, and a bill that was
-- unclear may still become known, even after the build is over.
create or replace function close_call(p_id uuid, p_call text, p_status text, p_usage jsonb default '{}') returns boolean
language plpgsql security definer set search_path = '' as $$
declare n bigint := (p_usage ->> 'cost_micro')::bigint;
begin
  if p_status not in ('settled', 'rejected', 'unresolved') or (p_status = 'settled' and (n is null or n < 0)) then return false; end if;
  update public.provider_calls set status = p_status,
    cost_micro = case when p_status = 'settled' then n end,
    uncached_micro = (p_usage ->> 'uncached_micro')::bigint,
    input_tokens = coalesce((p_usage ->> 'input')::bigint, 0),
    cache_write_tokens = coalesce((p_usage ->> 'cache_write')::bigint, 0),
    cache_read_tokens = coalesce((p_usage ->> 'cache_read')::bigint, 0),
    cache_write_hour_tokens = coalesce((p_usage ->> 'cache_write_hour')::bigint, 0),
    searches = coalesce((p_usage ->> 'searches')::int, 0), tools_micro = coalesce((p_usage ->> 'tools_micro')::bigint, 0),
    pictures = coalesce((p_usage ->> 'pictures')::int, 0), tries = coalesce((p_usage ->> 'tries')::int, 0),
    result = left(p_usage ->> 'result', 40),
    output_tokens = coalesce((p_usage ->> 'output')::bigint, 0),
    cache_miss = left(p_usage ->> 'cache_miss', 40),
    ms = (p_usage ->> 'ms')::int, closed_at = now()
  where id = p_call and generation_id = p_id
    and (status = 'open' or (status = 'unresolved' and p_status <> 'unresolved'));
  return found;
end $$;

-- What is left of what came in, after the tax on what we bought. Income tax and
-- work are not in it.
create function money_kept(p_from timestamptz, p_to timestamptz) returns jsonb
language sql stable security definer set search_path = '' as $$
  select m || jsonb_build_object(
    'purchase_tax_eur', round((m ->> 'model_eur')::numeric * r.purchase_tax_ppm / 1000000, 2),
    'kept_eur', round((m ->> 'margin_eur')::numeric - (m ->> 'model_eur')::numeric * r.purchase_tax_ppm / 1000000, 2))
  from (select public.cost_report(p_from, p_to, false) -> 'money' as m) x, public.credit_policy r
$$;

revoke all on function customer_month(uuid, timestamptz), room_between(uuid, timestamptz, timestamptz), customer_room(uuid, timestamptz),
  money_kept(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
