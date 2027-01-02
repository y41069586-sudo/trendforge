-- Somebody the owner lets in by hand, without Stripe: for trying the whole way with real
-- money on our side before anything is sold. No customer and no web page can call this.
alter table plan_credits add column for_sale boolean not null default true;
comment on column plan_credits.for_sale is 'False: works for those who were let in by hand, nobody can buy it.';

create or replace function credit_plans() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('plan', c.plan, 'credits', c.credits, 'price_cents', c.price_cents,
    'active_games', l.active_games) order by c.price_cents), '[]')
  from public.plan_credits c left join public.plan_limits l on l.plan = c.plan where c.active and c.for_sale
$$;

-- The same as before. What nobody can buy gives nothing each month, so it is not shown.
create or replace function my_credits() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); rule public.credit_policy; mine public.plan_id := public.active_plan(me);
begin
  if me is null or not (public.credits_active(mine) or exists (select 1 from public.credit_grants where user_id = me)) then return null; end if;
  perform public.allocate(me);
  select * into rule from public.credit_policy;
  return jsonb_build_object(
    'available', public.credits_available(me),
    'held', (select coalesce(sum(held), 0) from public.credit_ledger where user_id = me),
    'monthly', (select credits from public.plan_credits where plan = mine and active and for_sale),
    -- What is left of this month alone. Bought credits last longer.
    'monthly_left', (select coalesce(sum(l.available), 0) from public.credit_ledger l join public.credit_grants g on g.id = l.grant_id
      where l.user_id = me and g.kind = 'subscription' and g.expires_at > now()),
    'monthly_until', (select min(g.expires_at) from public.credit_grants g where g.user_id = me and g.kind = 'subscription' and g.expires_at > now()),
    'least', rule.min_job_credits,
    'most', rule.max_job_credits,
    'cancel_charges', rule.charge_cancelled,
    'usual', jsonb_build_object('build', public.usual_cost(false), 'change', public.usual_cost(true)),
    'packs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'credits', credits, 'price_cents', price_cents) order by credits), '[]')
      from public.credit_packs where active),
    'history', (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc, x.last desc), '[]') from (
      select max(l.at) as at, max(l.id) as last,
        case when l.kind in ('release', 'charge') then 'settled' else l.kind end as kind,
        min(g.kind) as source, max(b.theme) as theme, max(j.outcome) as outcome,
        sum(l.available)::int as credits,
        (-coalesce(sum(l.held) filter (where l.kind = 'charge'), 0))::int as used,
        max(j.held) as allowed
      from public.credit_ledger l join public.credit_grants g on g.id = l.grant_id
      left join public.generations b on b.id = l.generation_id left join public.credit_jobs j on j.generation_id = l.generation_id
      -- A reservation that is settled is told once, by what it came to.
      where l.user_id = me and not (l.kind = 'hold' and j.outcome is not null)
      group by case when l.kind in ('release', 'charge') then 'settled' else l.kind end,
        coalesce(l.generation_id::text, l.id::text)
      order by 1 desc, 2 desc limit 40) x));
end $$;

-- p_usd is the most all builds together may cost in a day and in a month, and it replaces
-- what stood there. The same key gives its credits once, however often it is called.
create function open_test(p_email text, p_credits int, p_usd numeric, p_key text, p_days int default 30) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if p_credits not between 1 and 1000 or p_usd not between 0 and 10 or p_days not between 1 and 90 then
    raise exception 'out_of_range' using errcode = 'P0001';
  end if;
  -- On a site that sells, the limits below would be those of all customers.
  if exists (select 1 from public.plan_credits where active and for_sale) or exists (select 1 from public.credit_payments) then
    raise exception 'shop_is_open' using errcode = 'P0001';
  end if;
  select id into who from auth.users where lower(email) = lower(trim(p_email)) and email_confirmed_at is not null;
  if who is null or not exists (select 1 from public.profiles where id = who and adult_confirmed_at is not null) then
    raise exception 'no_such_account' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.subscriptions where user_id = who and stripe_subscription_id is not null) then
    raise exception 'is_a_customer' using errcode = 'P0001';
  end if;
  update public.plan_credits set active = true, for_sale = false where plan = 'starter';
  update public.credit_policy set day_max_micro = round(p_usd * 1000000), month_max_micro = round(p_usd * 1000000);
  insert into public.subscriptions (user_id, stripe_customer_id, plan, status, current_period_end)
  values (who, 'test_' || who, 'starter', 'trialing', now() + make_interval(days => p_days))
  on conflict (user_id) do update set plan = 'starter', status = 'trialing', current_period_end = excluded.current_period_end;
  perform public.give_promo(who, p_credits, 'test-' || p_key);
  return jsonb_build_object('user', who, 'credits', public.credits_available(who), 'usd', p_usd);
end $$;
revoke all on function open_test(text, int, numeric, text, int) from public, anon, authenticated;
grant execute on function open_test(text, int, numeric, text, int) to service_role;
