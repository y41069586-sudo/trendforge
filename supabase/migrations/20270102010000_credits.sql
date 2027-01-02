-- Credits. What a customer may spend, what a build may cost and what it did cost.
--
-- Three things are kept apart and never share a column:
--   credits          whole numbers, what the customer has (credit_ledger)
--   provider money   millionths of a dollar, what a model costs (provider_calls)
--   our own reserve  what failures and unclear bills may cost us (credit_policy)
-- Nothing here is a floating point number. Every balance is the sum of the ledger,
-- nothing is stored a second time, so nothing can drift apart.

-- Every number the owner may change. One row, no code has to change with it.
create table credit_policy (
  id boolean primary key default true check (id),
  -- 100 credits stand for 1 euro of budgeted model cost.
  micro_eur_per_credit bigint not null default 10000 check (micro_eur_per_credit > 0),
  -- Assumption, not a live rate: how many millionths of a euro one dollar costs us.
  eur_per_usd_ppm bigint not null default 950000 check (eur_per_usd_ppm > 0),
  -- Air for exchange rates and price changes, on top of the price of the model.
  margin_ppm bigint not null default 50000 check (margin_ppm >= 0),
  -- Most all builds together may cost, in millionths of a dollar. Zero: no paid
  -- request leaves the house until the owner has put a number here.
  day_max_micro bigint not null default 0 check (day_max_micro >= 0),
  month_max_micro bigint not null default 0 check (month_max_micro >= 0),
  -- Pulls the plug on everything at once.
  stopped boolean not null default false,
  -- A build of a plan without credits. Zero: none may cost anything.
  job_max_micro bigint not null default 0 check (job_max_micro >= 0),
  -- What a second attempt after a crash may cost us on top of what is authorised.
  retry_reserve_ppm bigint not null default 500000 check (retry_reserve_ppm >= 0),
  -- What failures of one customer may cost us in 30 days on top of their credits.
  user_reserve_ppm bigint not null default 500000 check (user_reserve_ppm >= 0),
  min_job_credits int not null default 100 check (min_job_credits > 0),
  max_job_credits int check (max_job_credits >= min_job_credits),
  -- Whoever cancels a running build pays what was used until then.
  charge_cancelled boolean not null default true,
  subscription_keep_months int not null default 0 check (subscription_keep_months >= 0),
  purchased_months int not null default 12 check (purchased_months > 0),
  promo_days int not null default 30 check (promo_days > 0),
  goodwill_days int not null default 30 check (goodwill_days > 0),
  -- Below this many finished builds nobody is told what one usually costs.
  estimate_from int not null default 10 check (estimate_from > 0),
  -- For the margin in the report. Null: unknown, and the report says so.
  payment_fee_ppm bigint,
  payment_fee_cents int,
  infra_month_cents int,
  updated_at timestamptz not null default now()
);
insert into credit_policy default values;

-- The proposal of 31.12.2026. Not active: the prices on the website are still
-- the ones of 14.12., the owner switches when both say the same.
create table plan_credits (
  plan plan_id primary key,
  credits int not null check (credits > 0),
  price_cents int not null check (price_cents > 0),
  active boolean not null default false
);
insert into plan_credits (plan, credits, price_cents) values
  ('starter', 1000, 2900), ('creator', 2000, 4900), ('studio', 3500, 7900);
insert into plan_limits values ('starter', 1, null), ('creator', null, null);

create table credit_packs (
  id text primary key check (id ~ '^[a-z0-9-]{2,30}$'),
  credits int not null check (credits > 0),
  price_cents int not null check (price_cents > 0),
  active boolean not null default false
);

-- One row for each thing somebody paid. The invoice names it, so it exists once.
create table credit_payments (
  id text primary key,
  invoice text not null,
  user_id uuid references profiles on delete cascade,
  kind text not null check (kind in ('plan', 'pack')),
  plan plan_id,
  -- As agreed on the day of the payment. Later changes of the plan do not touch it.
  credits int not null check (credits >= 0),
  -- After a change of plan: what the old one gave for the same time.
  instead_of int check (instead_of >= 0),
  months int not null default 1 check (months between 1 and 12),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  total_cents bigint not null check (total_cents >= 0),
  net_cents bigint not null check (net_cents >= 0),
  currency text not null,
  created_at timestamptz not null default now()
);
create index credit_payments_user on credit_payments (user_id);
create index credit_payments_invoice on credit_payments (invoice);
-- Money that went back. On its own, because Stripe may tell this before the payment.
create table payment_returns (
  invoice text primary key,
  refunded_cents bigint not null default 0,
  disputed boolean not null default false
);

create table credit_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  kind text not null check (kind in ('subscription', 'purchase', 'promo', 'goodwill')),
  credits int not null check (credits > 0),
  payment_id text references credit_payments on delete cascade,
  -- Names the reason. The same reason never gives twice.
  source text not null unique,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index credit_grants_user on credit_grants (user_id);

create table credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles on delete cascade,
  grant_id uuid not null references credit_grants on delete cascade,
  generation_id uuid references generations on delete cascade,
  kind text not null check (kind in ('grant', 'hold', 'charge', 'release', 'refund', 'expire', 'revoke', 'restore')),
  available int not null,
  held int not null,
  -- The same booking never happens twice.
  key text not null unique,
  at timestamptz not null default now(),
  check (case kind
    when 'grant' then available > 0 and held = 0
    when 'hold' then available < 0 and held = -available
    when 'release' then available >= 0 and held < 0 and available <= -held
    when 'charge' then available = 0 and held < 0
    when 'refund' then available > 0 and held = 0
    when 'restore' then available > 0 and held = 0
    else available < 0 and held = 0 end)
);
create index credit_ledger_user on credit_ledger (user_id, id desc);
create index credit_ledger_grant on credit_ledger (grant_id);
create index credit_ledger_generation on credit_ledger (generation_id);

-- Rows are written once. Only deleting the whole account takes them along.
create function never_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;
  raise exception '% is append only', tg_table_name;
end $$;
create trigger ledger_stays before update or delete on credit_ledger for each row execute function never_change();
create trigger grants_stay before update or delete on credit_grants for each row execute function never_change();
create trigger ledger_whole before truncate on credit_ledger for each statement execute function never_change();
-- The functions below never overdraw. This stops whoever writes the next one.
create function never_below_zero() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.credit_ledger where grant_id = new.grant_id having sum(available) < 0 or sum(held) < 0) then
    raise exception 'credits below zero';
  end if;
  return null;
end $$;
create trigger ledger_positive after insert on credit_ledger for each row execute function never_below_zero();

-- What a customer allowed one build to cost, and what became of it.
create table credit_jobs (
  generation_id uuid primary key references generations on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  held int not null check (held > 0),
  -- Fixed at the order. A new exchange rate does not change a running build.
  micro_per_credit numeric not null check (micro_per_credit > 0),
  budget_micro bigint not null check (budget_micro > 0),
  charged int check (charged between 0 and held),
  -- Why nothing or less was charged, in one word.
  outcome text check (outcome in ('delivered', 'cancelled', 'failed', 'paused')),
  settled_at timestamptz
);
create index credit_jobs_open on credit_jobs (generation_id) where settled_at is null;

-- Every request to a model: written before it leaves, closed when the bill is known.
create table provider_calls (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{8,80}$'),
  generation_id uuid references generations on delete set null,
  user_id uuid references profiles on delete set null,
  plan plan_id,
  attempt int not null default 1,
  role text not null,
  phase text not null default 'other',
  model text not null,
  -- open: on its way. unresolved: nobody knows the bill, so the most counts.
  status text not null default 'open' check (status in ('open', 'settled', 'rejected', 'unresolved')),
  max_micro bigint not null check (max_micro > 0),
  cost_micro bigint check (cost_micro >= 0),
  -- What it would have cost if nothing had been read from the cache.
  uncached_micro bigint check (uncached_micro >= 0),
  input_tokens bigint not null default 0,
  cache_write_tokens bigint not null default 0,
  cache_read_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  -- Why the cache did not help, when it could have.
  cache_miss text,
  escalated boolean not null default false,
  -- A script instead of a model. Never part of a real sum.
  simulated boolean not null default false,
  ms int,
  at timestamptz not null default now(),
  closed_at timestamptz,
  check ((status = 'settled') = (cost_micro is not null))
);
create index provider_calls_generation on provider_calls (generation_id);
create index provider_calls_user on provider_calls (user_id, at);
create index provider_calls_at on provider_calls (at);
-- Counts against every limit. Unknown is the most it can have been.
create function counted(c provider_calls) returns bigint
language sql immutable set search_path = '' as $$
  select case c.status when 'settled' then c.cost_micro when 'rejected' then 0 else c.max_micro end
$$;

alter table generations add column resumable boolean not null default false;
-- What the engine said it cost. Differs from the calls when one was not reported.
alter table generation_runs add column reported_usd numeric(12, 6) not null default 0;

create function credits_active(p_plan plan_id) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select active from public.plan_credits where plan = p_plan), false)
$$;
-- How many millionths of a dollar of model cost one credit pays for.
create function micro_per_credit() returns numeric
language sql stable security definer set search_path = '' as $$
  select micro_eur_per_credit::numeric * 1000000 * 1000000 / (eur_per_usd_ppm * (1000000 + margin_ppm)) from public.credit_policy
$$;

create function give(p_user uuid, p_kind text, p_credits int, p_source text, p_expires timestamptz, p_payment text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare made uuid;
begin
  if p_credits <= 0 then return null; end if;
  insert into public.credit_grants (user_id, kind, credits, source, expires_at, payment_id)
  values (p_user, p_kind, p_credits, p_source, p_expires, p_payment)
  on conflict (source) do nothing returning id into made;
  if made is not null then
    insert into public.credit_ledger (user_id, grant_id, kind, available, held, key)
    values (p_user, made, 'grant', p_credits, 0, 'grant:' || made);
  end if;
  return made;
end $$;

-- Share of a payment that stayed with us, in millionths.
create function kept_ppm(p_payment text) returns bigint
language sql stable security definer set search_path = '' as $$
  select case when r.disputed then 0
    when r.refunded_cents is null or r.refunded_cents <= 0 then 1000000
    when t.total = 0 or r.refunded_cents >= t.total then 0
    else ((t.total - r.refunded_cents) * 1000000) / t.total end
  from public.credit_payments p
  cross join lateral (select sum(total_cents)::bigint as total from public.credit_payments where invoice = p.invoice) t
  left join public.payment_returns r on r.invoice = p.invoice
  where p.id = p_payment
$$;

-- Gives what is due and writes off what has expired. May run as often as it likes,
-- so nothing depends on a clock job: every order and every look at the page calls it.
create function allocate(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p public.credit_payments;
  rule public.credit_policy;
  k int; opens timestamptz; closes timestamptz; amount bigint;
begin
  perform 1 from public.profiles where id = p_user for update;
  select * into rule from public.credit_policy;
  for p in select * from public.credit_payments where user_id = p_user and kind = 'plan' and ends_at > now() loop
    for k in 0 .. p.months - 1 loop
      opens := p.starts_at + make_interval(months => k);
      exit when opens > now() or opens >= p.ends_at;
      closes := case when k = p.months - 1 then p.ends_at else least(p.ends_at, p.starts_at + make_interval(months => k + 1)) end;
      -- A month of a year that is over would expire on the spot.
      continue when closes <= now();
      amount := p.credits;
      if p.instead_of is not null then
        amount := floor(greatest(0, p.credits - p.instead_of)
          * least(1, extract(epoch from closes - opens) / extract(epoch from (opens + interval '1 month') - opens)));
      end if;
      amount := amount * public.kept_ppm(p.id) / 1000000;
      perform public.give(p_user, 'subscription', amount::int, 'payment:' || p.id || ':' || k,
        closes + make_interval(months => rule.subscription_keep_months), p.id);
    end loop;
  end loop;
  insert into public.credit_ledger (user_id, grant_id, kind, available, held, key)
  select p_user, g.id, 'expire', -sum(l.available)::int, 0, 'expire:' || g.id || ':' || max(l.id)
  from public.credit_grants g join public.credit_ledger l on l.grant_id = g.id
  where g.user_id = p_user and g.expires_at <= now()
  group by g.id having sum(l.available) > 0
  on conflict (key) do nothing;
end $$;

create function credits_available(p_user uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(l.available), 0)::int from public.credit_ledger l join public.credit_grants g on g.id = l.grant_id
  where l.user_id = p_user and (g.expires_at is null or g.expires_at > now())
$$;

-- What expires first is used first, what was bought last.
create function hold_credits(p_user uuid, p_generation uuid, p_credits int) returns void
language plpgsql security definer set search_path = '' as $$
declare g record; need int := p_credits; take int;
begin
  for g in select c.id, sum(l.available)::int as has
    from public.credit_grants c join public.credit_ledger l on l.grant_id = c.id
    where c.user_id = p_user and (c.expires_at is null or c.expires_at > now())
    group by c.id having sum(l.available) > 0
    order by (c.kind = 'purchase'), c.expires_at nulls last, c.created_at loop
    take := least(need, g.has);
    insert into public.credit_ledger (user_id, grant_id, generation_id, kind, available, held, key)
    values (p_user, g.id, p_generation, 'hold', -take, take, 'hold:' || p_generation || ':' || g.id);
    need := need - take;
    exit when need = 0;
  end loop;
  if need > 0 then raise exception 'credits_short' using errcode = 'P0001'; end if;
end $$;

-- Gives credits back that were held or charged. Those that have expired in the
-- meantime come back as new ones, a customer does not lose them through us.
create function give_back(p_user uuid, p_generation uuid, p_grant uuid, p_credits int, p_kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare late boolean; rule public.credit_policy;
begin
  if p_credits <= 0 then return; end if;
  select * into rule from public.credit_policy;
  select coalesce(expires_at <= now(), false) into late from public.credit_grants where id = p_grant;
  if p_kind = 'release' then
    insert into public.credit_ledger (user_id, grant_id, generation_id, kind, available, held, key)
    values (p_user, p_grant, p_generation, 'release', case when late then 0 else p_credits end, -p_credits, 'release:' || p_generation || ':' || p_grant);
  elsif not late then
    insert into public.credit_ledger (user_id, grant_id, generation_id, kind, available, held, key)
    values (p_user, p_grant, p_generation, 'refund', p_credits, 0, 'refund:' || p_generation || ':' || p_grant);
  end if;
  if late then
    perform public.give(p_user, 'goodwill', p_credits, p_kind || ':' || p_generation || ':' || p_grant,
      now() + make_interval(days => rule.goodwill_days));
  end if;
end $$;

-- Closes the credits of a build exactly once. Only confirmed cost of the last
-- attempt is charged: a crash and an unclear bill are our problem.
create function settle_job(p_generation uuid, p_outcome text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  job public.credit_jobs;
  rule public.credit_policy;
  h record; cost bigint; charge int := 0; take int;
begin
  select * into job from public.credit_jobs where generation_id = p_generation for update;
  if job.generation_id is null or job.settled_at is not null then return; end if;
  perform 1 from public.profiles where id = job.user_id for update;
  select * into rule from public.credit_policy;
  -- Paused: what they agreed to is used up and the work is kept for them. A
  -- failure of ours is free, whatever it cost us.
  if p_outcome in ('delivered', 'paused') or (p_outcome = 'cancelled' and rule.charge_cancelled) then
    select coalesce(sum(c.cost_micro), 0) into cost from public.provider_calls c
    where c.generation_id = p_generation and c.status = 'settled'
      and c.attempt = (select attempts from public.generation_runs where generation_id = p_generation);
    charge := least(job.held, ceil(cost / job.micro_per_credit));
  end if;
  update public.credit_jobs set charged = charge, outcome = p_outcome, settled_at = now() where generation_id = p_generation;
  for h in select l.grant_id, l.held from public.credit_ledger l join public.credit_grants g on g.id = l.grant_id
    where l.generation_id = p_generation and l.kind = 'hold'
    order by (g.kind = 'purchase'), g.expires_at nulls last, g.created_at loop
    take := least(charge, h.held);
    if take > 0 then
      insert into public.credit_ledger (user_id, grant_id, generation_id, kind, available, held, key)
      values (job.user_id, h.grant_id, p_generation, 'charge', 0, -take, 'charge:' || p_generation || ':' || h.grant_id);
      charge := charge - take;
    end if;
    perform public.give_back(job.user_id, p_generation, h.grant_id, h.held - take, 'release');
  end loop;
end $$;

-- After somebody has found out that we were the reason.
create function refund_generation(p_generation uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare h record; total int := 0;
begin
  perform 1 from public.credit_jobs where generation_id = p_generation for update;
  if exists (select 1 from public.credit_ledger where generation_id = p_generation and kind = 'refund')
    or exists (select 1 from public.credit_grants where source like 'refund:' || p_generation || ':%') then return 0; end if;
  for h in select user_id, grant_id, -held as credits from public.credit_ledger where generation_id = p_generation and kind = 'charge' loop
    perform 1 from public.profiles where id = h.user_id for update;
    perform public.give_back(h.user_id, p_generation, h.grant_id, h.credits, 'refund');
    total := total + h.credits;
  end loop;
  return total;
end $$;

-- The same rules as before. New: with an active credit plan the customer says how
-- many credits the build may use at most, and they are held in the same moment.
drop function request_generation(text, text, text, uuid, uuid);
create function request_generation(p_key text, p_prompt text, p_theme text, p_mechanic uuid default null,
  p_based_on uuid default null, p_credits int default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  prior public.generations;
  allowed int;
  with_credits boolean;
  rule public.credit_policy;
  price numeric;
begin
  -- The lock makes the counts below safe against parallel requests.
  perform 1 from public.profiles where id = me and adult_confirmed_at is not null for update;
  if not found then raise exception 'adult_required' using errcode = 'P0001'; end if;
  select * into prior from public.generations where user_id = me and request_key = p_key;
  if prior.id is not null then
    if prior.prompt is distinct from p_prompt or prior.mechanic_id is distinct from p_mechanic
      or prior.based_on is distinct from p_based_on
      or exists (select 1 from public.credit_jobs where generation_id = prior.id and held is distinct from p_credits) then
      raise exception 'key_reused' using errcode = 'P0001';
    end if;
    return prior.id;
  end if;
  -- Nobody goes on with the game of somebody else.
  if p_based_on is not null and not exists (select 1 from public.generations
      where id = p_based_on and user_id = me and (status = 'done' or (status = 'failed' and resumable))) then
    raise exception 'not_ready' using errcode = 'P0001';
  end if;
  if public.active_plan(me) is null then raise exception 'plan_required' using errcode = 'P0001'; end if;
  with_credits := public.credits_active(public.active_plan(me));
  select monthly_builds into allowed from public.plan_limits where plan = public.active_plan(me);
  if allowed is null and not with_credits then raise exception 'limit_undecided' using errcode = 'P0001'; end if;
  if public.builds_used(me) >= allowed then raise exception 'limit_reached' using errcode = 'P0001'; end if;
  if with_credits then
    select * into rule from public.credit_policy;
    if exists (select 1 from public.credit_payments p join public.payment_returns r on r.invoice = p.invoice
        where p.user_id = me and r.disputed) then
      raise exception 'payment_disputed' using errcode = 'P0001';
    end if;
    -- Nothing is ever taken that was not agreed to as a number.
    if p_credits is null then raise exception 'credits_unconfirmed' using errcode = 'P0001'; end if;
    if p_credits < rule.min_job_credits then raise exception 'credits_too_few' using errcode = 'P0001'; end if;
    if p_credits > rule.max_job_credits then raise exception 'credits_too_many' using errcode = 'P0001'; end if;
    perform public.allocate(me);
    if public.credits_available(me) < p_credits then raise exception 'credits_short' using errcode = 'P0001'; end if;
  end if;
  insert into public.generations (user_id, mechanic_id, prompt, theme, request_key, based_on)
  values (me, p_mechanic, p_prompt, left(p_theme, 80), p_key, p_based_on) returning * into prior;
  insert into public.generation_runs (generation_id) values (prior.id);
  if with_credits then
    price := public.micro_per_credit();
    insert into public.credit_jobs (generation_id, user_id, held, micro_per_credit, budget_micro)
    values (prior.id, me, p_credits, price, floor(p_credits * price));
    perform public.hold_credits(me, prior.id, p_credits);
  end if;
  return prior.id;
end $$;

create or replace function cancel_generation(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare was public.generation_status;
begin
  select status into was from public.generations where id = p_id and user_id = auth.uid() for update;
  if was is null or was not in ('queued', 'running') then return false; end if;
  update public.generations set status = 'cancelled', stage = 'cancelled', finished_at = now() where id = p_id;
  -- A running one is settled when the engine has said what it still cost.
  if was = 'queued' then perform public.settle_job(p_id, 'cancelled'); end if;
  return true;
end $$;

-- Closes what a worker that never came back has left open.
create function sweep_builds() returns void
language plpgsql security definer set search_path = '' as $$
declare over record;
begin
  update public.generations g set status = 'failed', stage = 'failed',
    error = 'The build stopped twice without a result.', finished_at = now()
  from public.generation_runs r
  where r.generation_id = g.id and g.status = 'running' and r.lease_until < now() and r.attempts >= 2;
  update public.provider_calls c set status = 'unresolved', closed_at = now()
  from public.generation_runs r
  where c.generation_id = r.generation_id and c.status = 'open' and r.lease_until < now();
  for over in select x.id, x.status from public.credit_jobs j
    join public.generations x on x.id = j.generation_id join public.generation_runs r on r.generation_id = x.id
    where j.settled_at is null and x.status in ('failed', 'cancelled') and (r.lease_until is null or r.lease_until < now())
    order by x.id loop
    perform public.settle_job(over.id, over.status::text);
  end loop;
end $$;

create or replace function claim_generation(p_worker text, p_seconds int default 300) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare job public.generations; run public.generation_runs;
begin
  -- One worker after the other. Otherwise two that ask in the same moment do not
  -- see each other's choice yet and start two builds of one customer.
  perform pg_advisory_xact_lock(hashtext('claim_generation'));
  perform public.sweep_builds();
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
    lease_until = now() + make_interval(secs => p_seconds) where generation_id = job.id returning * into run;
  return jsonb_build_object('id', job.id, 'prompt', job.prompt, 'theme', job.theme,
    -- Millionths of a dollar. The engine may spend less, never more.
    'budget_micro', coalesce((select budget_micro from public.credit_jobs where generation_id = job.id),
      (select job_max_micro from public.credit_policy)),
    'mechanic', (select jsonb_build_object('tag', m.mechanic_tag, 'core_loop', m.core_loop, 'universe_id', m.universe_id)
                 from public.mechanics m where m.id = job.mechanic_id));
end $$;

-- Asked before every single request to a model. The answer is written down before
-- it is given, so a crash, a second worker or a lost answer cannot spend twice.
create function open_call(p_id uuid, p_worker text, p_call text, p_role text, p_phase text, p_model text,
  p_max bigint, p_simulated boolean default false, p_escalated boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  rule public.credit_policy;
  run public.generation_runs;
  build public.generations;
  old public.provider_calls;
  most bigint; spent bigint; whole bigint; mine numeric; day bigint; month bigint;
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
      select coalesce(sum(credits), 0) * public.micro_per_credit() * (1000000 + rule.user_reserve_ppm) / 1000000 into mine
      from public.credit_grants where user_id = build.user_id and kind <> 'goodwill'
        and (created_at >= now() - interval '30 days' or expires_at is null or expires_at > now());
      if mine < p_max + (select coalesce(sum(public.counted(c)), 0) from public.provider_calls c
          where c.user_id = build.user_id and not c.simulated and c.at >= now() - interval '30 days') then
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
create function close_call(p_id uuid, p_call text, p_status text, p_usage jsonb default '{}') returns boolean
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
    output_tokens = coalesce((p_usage ->> 'output')::bigint, 0),
    cache_miss = left(p_usage ->> 'cache_miss', 40),
    ms = (p_usage ->> 'ms')::int, closed_at = now()
  where id = p_call and generation_id = p_id
    and (status = 'open' or (status = 'unresolved' and p_status <> 'unresolved'));
  return found;
end $$;

drop function finish_generation(uuid, text, boolean, text, jsonb, text, numeric, numeric, bigint);
create function finish_generation(p_id uuid, p_worker text, p_ok boolean, p_path text, p_report jsonb,
  p_error text, p_usd numeric, p_unconfirmed numeric, p_tokens bigint, p_resumable boolean default false)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare was public.generation_status; done boolean;
begin
  -- The same order of locks as everywhere: the build before its run.
  select status into was from public.generations where id = p_id for update;
  update public.provider_calls set status = 'unresolved', closed_at = now()
  where generation_id = p_id and status = 'open'
    and exists (select 1 from public.generation_runs where generation_id = p_id and worker = p_worker and lease_until is not null);
  update public.generation_runs r set
    -- Where every call was written down, the calls are the truth.
    usd = case when c.n > 0 then c.usd else r.usd + p_usd end,
    unconfirmed_usd = case when c.n > 0 then c.unclear else r.unconfirmed_usd + p_unconfirmed end,
    reported_usd = r.reported_usd + p_usd,
    tokens = r.tokens + p_tokens, lease_until = null
  from (select count(*) as n, coalesce(sum(cost_micro), 0) / 1000000.0 as usd,
      coalesce(sum(max_micro) filter (where status = 'unresolved'), 0) / 1000000.0 as unclear
    from public.provider_calls where generation_id = p_id) c
  where r.generation_id = p_id and r.worker = p_worker and r.lease_until is not null;
  if not found then return false; end if;
  if p_ok and p_path is null then raise exception 'A finished build needs its file'; end if;
  update public.generations set
    status = (case when p_ok then 'done' else 'failed' end)::public.generation_status,
    stage = case when p_ok then 'done' else 'failed' end,
    progress = case when p_ok then 100 else progress end, resumable = p_resumable and not p_ok,
    rbxlx_path = p_path, report = p_report, error = left(p_error, 500), finished_at = now()
  where id = p_id and status = 'running';
  done := found;
  perform public.settle_job(p_id, case when was = 'cancelled' then 'cancelled' when p_ok and done then 'delivered'
    when done and p_resumable and p_error = 'credits_used' then 'paused' else 'failed' end);
  return done;
end $$;

-- Payments. The website reads them from Stripe and says what they were for.
create function credits_paid(p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare who uuid; made boolean; pack public.credit_packs; rule public.credit_policy;
begin
  who := coalesce((select id from public.profiles where id = (p ->> 'user_id')::uuid),
    (select user_id from public.subscriptions where stripe_customer_id = p ->> 'customer'));
  -- Money of an unknown account must not vanish silently.
  if who is null then raise exception 'unknown_customer' using errcode = 'P0001'; end if;
  select * into rule from public.credit_policy;
  if p ->> 'kind' = 'pack' then
    select * into pack from public.credit_packs where id = p ->> 'pack';
    if pack.id is null then raise exception 'unknown_pack' using errcode = 'P0001'; end if;
    insert into public.credit_payments (id, invoice, user_id, kind, credits, starts_at, ends_at, total_cents, net_cents, currency)
    values (p ->> 'id', p ->> 'invoice', who, 'pack', pack.credits, now(), now() + make_interval(months => rule.purchased_months),
      (p ->> 'total_cents')::bigint, (p ->> 'net_cents')::bigint, p ->> 'currency') on conflict (id) do nothing;
    made := found;
    perform 1 from public.profiles where id = who for update;
    perform public.give(who, 'purchase', (pack.credits * public.kept_ppm(p ->> 'id') / 1000000)::int, 'payment:' || (p ->> 'id'),
      now() + make_interval(months => rule.purchased_months), p ->> 'id') where made;
    return made;
  end if;
  insert into public.credit_payments (id, invoice, user_id, kind, plan, credits, instead_of, months, starts_at, ends_at, total_cents, net_cents, currency)
  select p ->> 'id', p ->> 'invoice', who, 'plan', (p ->> 'plan')::public.plan_id,
    coalesce((select credits from public.plan_credits where plan = (p ->> 'plan')::public.plan_id and active), 0),
    case when p ->> 'instead_of' is not null then
      coalesce((select credits from public.plan_credits where plan = (p ->> 'instead_of')::public.plan_id and active), 0) end,
    (p ->> 'months')::int, (p ->> 'starts_at')::timestamptz, (p ->> 'ends_at')::timestamptz,
    (p ->> 'total_cents')::bigint, (p ->> 'net_cents')::bigint, p ->> 'currency'
  on conflict (id) do nothing;
  made := found;
  perform public.allocate(who);
  return made;
end $$;

-- A refund or a dispute. Takes back what is still there and never more: spent
-- credits stay spent, a balance below zero does not exist.
create function credits_returned(p_invoice text, p_refunded bigint default null, p_disputed boolean default null) returns int
language plpgsql security definer set search_path = '' as $$
declare g record; target int; gone int := 0; step int; n bigint;
begin
  insert into public.payment_returns as r (invoice, refunded_cents, disputed)
  values (p_invoice, coalesce(p_refunded, 0), coalesce(p_disputed, false))
  on conflict (invoice) do update set refunded_cents = greatest(r.refunded_cents, coalesce(p_refunded, 0)),
    disputed = coalesce(p_disputed, r.disputed);
  perform 1 from public.profiles where id in (select user_id from public.credit_payments where invoice = p_invoice) order by id for update;
  for g in select c.id, c.user_id, c.payment_id, c.expires_at,
      -- As it was granted: a payment that came after its own refund gave less from the start.
      coalesce(sum(l.available) filter (where l.kind = 'grant'), 0)::int as given,
      coalesce(-sum(l.available) filter (where l.kind in ('revoke', 'restore')), 0)::int as taken,
      sum(l.available)::int as has, max(l.id) as last
    from public.credit_grants c join public.credit_payments p on p.id = c.payment_id join public.credit_ledger l on l.grant_id = c.id
    where p.invoice = p_invoice group by c.id loop
    target := g.given - floor(g.given * public.kept_ppm(g.payment_id) / 1000000.0)::int;
    n := g.last;
    if target > g.taken and g.has > 0 then
      step := least(target - g.taken, g.has);
      insert into public.credit_ledger (user_id, grant_id, kind, available, held, key)
      values (g.user_id, g.id, 'revoke', -step, 0, 'revoke:' || g.id || ':' || n);
      gone := gone + step;
    elsif target < g.taken and (g.expires_at is null or g.expires_at > now()) then
      insert into public.credit_ledger (user_id, grant_id, kind, available, held, key)
      values (g.user_id, g.id, 'restore', g.taken - target, 0, 'restore:' || g.id || ':' || n);
      gone := gone - (g.taken - target);
    end if;
  end loop;
  return gone;
end $$;

create function give_promo(p_user uuid, p_credits int, p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profiles where id = p_user for update;
  return public.give(p_user, 'promo', p_credits, 'promo:' || p_key,
    now() + make_interval(days => (select promo_days from public.credit_policy))) is not null;
end $$;

-- What finished builds really cost, as credits of today. Null until there are enough.
create function usual_cost(p_change boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when count(*) >= (select estimate_from from public.credit_policy) then jsonb_build_object(
    'builds', count(*),
    'typical', ceil(percentile_cont(0.5) within group (order by x.micro) / public.micro_per_credit()),
    'high', ceil(percentile_cont(0.9) within group (order by x.micro) / public.micro_per_credit())) end
  from (select sum(c.cost_micro) as micro from public.generations g join public.provider_calls c on c.generation_id = g.id
    where g.status = 'done' and (g.based_on is not null) = p_change and not c.simulated and c.status = 'settled'
      and g.created_at > now() - interval '180 days' group by g.id) x
$$;

-- Everything the customer sees about credits. Null without a credit plan.
create function my_credits() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); rule public.credit_policy; mine public.plan_id := public.active_plan(me);
begin
  if me is null or not (public.credits_active(mine) or exists (select 1 from public.credit_grants where user_id = me)) then return null; end if;
  perform public.allocate(me);
  select * into rule from public.credit_policy;
  return jsonb_build_object(
    'available', public.credits_available(me),
    'held', (select coalesce(sum(held), 0) from public.credit_ledger where user_id = me),
    'monthly', (select credits from public.plan_credits where plan = mine and active),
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

-- The plans one can buy with credits in them. Empty until the owner opens them.
create function credit_plans() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('plan', c.plan, 'credits', c.credits, 'price_cents', c.price_cents,
    'active_games', l.active_games) order by c.price_cents), '[]')
  from public.plan_credits c left join public.plan_limits l on l.plan = c.plan where c.active
$$;

-- A build says what it may use, what it used, and whether one can go on with it.
create or replace function my_builds(p_id uuid default null) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at desc), '[]') from (
    select g.id, g.theme, g.prompt, g.status, g.stage, g.progress, g.error, g.report, g.created_at, g.finished_at,
      g.rbxlx_path is not null as has_file,
      g.published, g.resumable, g.based_on,
      (select jsonb_build_object('allowed', j.held, 'used', j.charged) from public.credit_jobs j where j.generation_id = g.id) as credits,
      -- Only while somebody waits for an answer.
      case when g.status = 'running' and g.talk_answer is null then g.talk end as talk
    from public.generations g where p_id is null or g.id = p_id
    order by g.created_at desc limit 30) b
$$;
create policy own_jobs on credit_jobs for select to authenticated using (user_id = (select auth.uid()));

do $$ declare t text; begin
  foreach t in array array['credit_policy', 'plan_credits', 'credit_packs', 'credit_payments', 'payment_returns',
      'credit_grants', 'credit_ledger', 'credit_jobs', 'provider_calls'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, service_role', t);
    execute format('grant select on public.%I to service_role', t);
  end loop;
end $$;
grant select (generation_id, user_id, held, charged) on credit_jobs to authenticated;
revoke all on all functions in schema public from public, anon;
revoke all on function credits_active(plan_id), micro_per_credit(), give(uuid, text, int, text, timestamptz, text), kept_ppm(text), allocate(uuid),
  credits_available(uuid), hold_credits(uuid, uuid, int), give_back(uuid, uuid, uuid, int, text), settle_job(uuid, text),
  refund_generation(uuid), sweep_builds(), open_call(uuid, text, text, text, text, text, bigint, boolean, boolean),
  close_call(uuid, text, text, jsonb), finish_generation(uuid, text, boolean, text, jsonb, text, numeric, numeric, bigint, boolean),
  credits_paid(jsonb), credits_returned(text, bigint, boolean), give_promo(uuid, int, text), usual_cost(boolean), my_credits(),
  request_generation(text, text, text, uuid, uuid, int), counted(provider_calls), never_change(), never_below_zero(), my_builds(uuid) from authenticated;
grant execute on function request_generation(text, text, text, uuid, uuid, int), my_credits(), my_builds(uuid), credit_plans() to authenticated;
grant execute on all functions in schema public to service_role;
