-- What builds cost, for the owner and for scripts. Every number is computed from
-- the usage the service reported and our own price list. It is no invoice of the
-- provider, and what a script stood in for is counted apart.
create function cost_group(p_calls provider_calls[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'calls', count(*),
    'usd', coalesce(sum(c.cost_micro), 0) / 1000000.0,
    'unresolved', count(*) filter (where c.status in ('open', 'unresolved')),
    'unresolved_usd', coalesce(sum(c.max_micro) filter (where c.status in ('open', 'unresolved')), 0) / 1000000.0,
    'rejected', count(*) filter (where c.status = 'rejected'),
    'uncached_usd', coalesce(sum(c.uncached_micro) filter (where c.status = 'settled'), 0) / 1000000.0,
    'input', coalesce(sum(c.input_tokens), 0), 'cache_write', coalesce(sum(c.cache_write_tokens), 0),
    'cache_read', coalesce(sum(c.cache_read_tokens), 0), 'output', coalesce(sum(c.output_tokens), 0),
    'cache_hit', round(100.0 * sum(c.cache_read_tokens) / nullif(sum(c.input_tokens + c.cache_write_tokens + c.cache_read_tokens), 0)),
    'escalated', count(*) filter (where c.escalated),
    'ms', coalesce(sum(c.ms), 0))
  from unnest(p_calls) c
$$;

create function cost_report(p_from timestamptz default now() - interval '30 days', p_to timestamptz default now(),
  p_simulated boolean default false) returns jsonb
language sql stable security definer set search_path = '' as $$
  with calls as materialized (
    select c as row, c.*, g.status as build_status, g.error, g.based_on is not null as change
    from public.provider_calls c left join public.generations g on g.id = c.generation_id
    where c.at >= p_from and c.at < p_to and c.simulated = p_simulated),
  builds as (
    select g.id, g.status, g.based_on is not null as change, coalesce(sum(c.cost_micro), 0) / 1000000.0 as usd
    from public.generations g left join public.provider_calls c on c.generation_id = g.id and c.simulated = p_simulated
    where g.created_at >= p_from and g.created_at < p_to and g.status in ('done', 'failed', 'cancelled')
      and exists (select 1 from public.provider_calls x where x.generation_id = g.id and x.simulated = p_simulated)
    group by g.id),
  paid as (
    select p.kind, p.plan, p.currency, p.net_cents * public.kept_ppm(p.id) / 1000000 as net_cents, p.months,
      public.kept_ppm(p.id) < 1000000 as returned
    from public.credit_payments p where p.created_at >= p_from and p.created_at < p_to),
  sums as (select (select coalesce(sum(cost_micro), 0) / 1000000.0 from calls) as usd,
    (select coalesce(sum(net_cents), 0) from paid where currency = 'eur') as net_cents,
    (select count(*) from paid) as payments)
  select jsonb_build_object(
    'from', p_from, 'to', p_to,
    'source', case when p_simulated then 'simulated, no real money' else 'reported usage times our price list, no invoice of the provider' end,
    'total', (select public.cost_group(array_agg(row)) from calls),
    'by', jsonb_build_object(
      'plan', (select coalesce(jsonb_object_agg(k, v), '{}') from (select coalesce(plan::text, 'none') k, public.cost_group(array_agg(row)) v from calls group by 1) x),
      'model', (select coalesce(jsonb_object_agg(k, v), '{}') from (select model k, public.cost_group(array_agg(row)) v from calls group by 1) x),
      'phase', (select coalesce(jsonb_object_agg(k, v), '{}') from (select phase k, public.cost_group(array_agg(row)) v from calls group by 1) x),
      'role', (select coalesce(jsonb_object_agg(k, v), '{}') from (select role k, public.cost_group(array_agg(row)) v from calls group by 1) x),
      'outcome', (select coalesce(jsonb_object_agg(k, v), '{}') from (select coalesce(build_status::text, 'deleted') k, public.cost_group(array_agg(row)) v from calls group by 1) x),
      'error', (select coalesce(jsonb_object_agg(k, v), '{}') from (select left(error, 80) k, public.cost_group(array_agg(row)) v from calls where build_status = 'failed' and error is not null group by 1) x),
      'attempt', (select coalesce(jsonb_object_agg(k, v), '{}') from (select attempt::text k, public.cost_group(array_agg(row)) v from calls group by 1) x),
      'cache_miss', (select coalesce(jsonb_object_agg(k, v), '{}') from (select cache_miss k, public.cost_group(array_agg(row)) v from calls where cache_miss is not null group by 1) x),
      'account', (select coalesce(jsonb_object_agg(k, v), '{}') from (select coalesce(left(user_id::text, 8), 'deleted') k, public.cost_group(array_agg(row)) v
        from calls group by 1 order by sum(cost_micro) desc nulls last limit 30) x)),
    -- Failures are in here. A mean without them would be a wish.
    'builds', (select coalesce(jsonb_object_agg(k, v), '{}') from (
      select case when change then 'change' else 'new' end || ' ' || status k, jsonb_build_object('n', count(*), 'mean', avg(usd),
        'median', percentile_cont(0.5) within group (order by usd), 'p90', percentile_cont(0.9) within group (order by usd),
        'p95', percentile_cont(0.95) within group (order by usd), 'max', max(usd)) v
      from builds group by 1, change, status) x),
    -- Everything that was spent, also on failures, for one that was delivered.
    'usd_per_game', (select sum(usd) / nullif(count(*) filter (where status = 'done'), 0) from builds where not change),
    'usd_per_change', (select sum(usd) / nullif(count(*) filter (where status = 'done'), 0) from builds where change),
    'completion', (select round(100.0 * count(*) filter (where status = 'done') / nullif(count(*), 0)) from builds),
    -- Whoever has no plan pays nothing, so this is what finding customers costs.
    'free_usd', (select coalesce(sum(cost_micro), 0) / 1000000.0 from calls where plan is null),
    'credits', (select coalesce(jsonb_object_agg(kind, n), '{}') from (
      select kind, sum(case when kind = 'charge' then -held when kind in ('hold', 'release') then held else available end)::bigint n
      from public.credit_ledger where at >= p_from and at < p_to group by kind) x),
    'money', (select jsonb_build_object(
      'net_eur', s.net_cents / 100.0, 'payments', s.payments,
      'returned', (select count(*) from paid where returned),
      'model_eur', round(s.usd * r.eur_per_usd_ppm / 1000000, 2),
      -- Null while the owner has not said what payments and machines cost.
      'fees_eur', round((s.net_cents * r.payment_fee_ppm / 1000000.0 + s.payments * r.payment_fee_cents) / 100.0, 2),
      'infra_eur', round(r.infra_month_cents / 100.0 * extract(epoch from p_to - p_from) / 2629800, 2),
      'margin_eur', round((s.net_cents - (s.net_cents * r.payment_fee_ppm / 1000000.0 + s.payments * r.payment_fee_cents)
        - r.infra_month_cents * extract(epoch from p_to - p_from) / 2629800) / 100.0 - s.usd * r.eur_per_usd_ppm / 1000000, 2))
      from sums s, public.credit_policy r),
    'limits', (select jsonb_build_object('stopped', stopped, 'day_usd', day_max_micro / 1000000.0, 'month_usd', month_max_micro / 1000000.0,
      'job_usd', job_max_micro / 1000000.0,
      'today_usd', (select coalesce(sum(public.counted(c)), 0) / 1000000.0 from public.provider_calls c
        where not c.simulated and c.at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc')) from public.credit_policy))
$$;

-- Requests whose bill nobody knows, for comparing them with the provider's own list.
create function unresolved_calls() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('call', id, 'build', generation_id, 'at', at, 'model', model, 'role', role,
    'max_usd', max_micro / 1000000.0) order by at desc), '[]') from (
    select * from public.provider_calls where status = 'unresolved' and not simulated order by at desc limit 200) x
$$;
revoke all on function cost_group(provider_calls[]), cost_report(timestamptz, timestamptz, boolean), unresolved_calls() from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
