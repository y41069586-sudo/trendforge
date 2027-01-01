-- When our failures use up what a customer may cost us.
--
-- A build that fails through us is free, so the customer still has their credits.
-- But it cost us money, and customer_room is hard. Whoever met several failures
-- had credits and could not use them. Two things are new:
--   a pot of its own that pays for building on, hard in its size for one customer
--   and for all together, and counted in the limits of the day and the month too
--   and when that is empty: money off, more time or money back, as the customer
--   chooses, looked at by a person before it is done.
-- Nothing here moves money. A person does that and writes down where.

-- Zero until the owner puts a number here: then there is no pot, only the choice.
alter table credit_policy add column fault_month_max_micro bigint not null default 0 check (fault_month_max_micro >= 0);
alter table credit_policy add column fault_user_max_micro bigint not null default 0 check (fault_user_max_micro >= 0);
comment on column credit_policy.fault_month_max_micro is 'Most the pot for our failures pays in a calendar month, for all customers.';
comment on column credit_policy.fault_user_max_micro is 'Most it pays for one customer in a month of their plan.';
alter table provider_calls add column fault_pot boolean not null default false;
comment on column provider_calls.fault_pot is 'Paid out of the pot for our failures, not out of what the customer may cost.';
create index provider_calls_fault_pot on provider_calls (at) where fault_pot;

-- A customer who has credits and cannot use them because of us.
create table fault_cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  generation_id uuid references generations on delete set null,
  -- open: nobody has chosen. chosen: a person has to look. over: they can build again.
  state text not null default 'open' check (state in ('open', 'chosen', 'done', 'refused', 'over')),
  choice text check (choice in ('credit', 'extension', 'refund')),
  credits int not null default 0 check (credits >= 0),
  cents bigint not null default 0 check (cents >= 0),
  currency text,
  -- Until when the credits hold after an extension.
  until timestamptz,
  -- Where the money was moved, and what the customer is told when it was not.
  reference text,
  note text,
  created_at timestamptz not null default now(),
  chosen_at timestamptz,
  closed_at timestamptz,
  check ((state in ('chosen', 'done', 'refused')) = (choice is not null))
);
create unique index fault_cases_one on fault_cases (user_id) where state in ('open', 'chosen');
-- Which credits were handed in for it and what was paid for them.
create table fault_case_credits (
  case_id uuid not null references fault_cases on delete cascade,
  grant_id uuid not null references credit_grants on delete cascade,
  payment_id text references credit_payments on delete cascade,
  credits int not null check (credits > 0),
  cents bigint not null check (cents >= 0),
  primary key (case_id, grant_id)
);
alter table fault_cases enable row level security;
alter table fault_case_credits enable row level security;
revoke all on fault_cases, fault_case_credits from public, anon, authenticated, service_role;
grant select on fault_cases, fault_case_credits to service_role;

-- A booking of its own: 'revoke' is undone when a payment turns out to be fine.
alter table credit_ledger drop constraint credit_ledger_kind_check;
alter table credit_ledger add constraint credit_ledger_kind_check
  check (kind in ('grant', 'hold', 'charge', 'release', 'refund', 'expire', 'revoke', 'restore', 'remedy'));
alter table credit_ledger drop constraint credit_ledger_check;
alter table credit_ledger add constraint credit_ledger_check check (case kind
  when 'grant' then available > 0 and held = 0
  when 'hold' then available < 0 and held = -available
  when 'release' then available >= 0 and held < 0 and available <= -held
  when 'charge' then available = 0 and held < 0
  when 'refund' then available > 0 and held = 0
  when 'restore' then available > 0 and held = 0
  when 'remedy' then available <> 0 and held = 0
  else available < 0 and held = 0 end);

-- The same as before. Money that went back for a case was for credits that were
-- handed in, so it takes no others away.
create or replace function kept_ppm(p_payment text) returns bigint
language sql stable security definer set search_path = '' as $$
  select case when r.disputed then 0
    when r.refunded_cents is null or r.refunded_cents <= 0 then 1000000
    when t.total = 0 or r.refunded_cents >= t.total then 0
    else ((t.total - greatest(0, r.refunded_cents - f.cents)) * 1000000) / t.total end
  from public.credit_payments p
  cross join lateral (select sum(total_cents)::bigint as total from public.credit_payments where invoice = p.invoice) t
  cross join lateral (select coalesce(sum(c.cents), 0)::bigint as cents from public.fault_case_credits c
    join public.fault_cases x on x.id = c.case_id join public.credit_payments q on q.id = c.payment_id
    where q.invoice = p.invoice and x.choice = 'refund' and x.state in ('chosen', 'done')) f
  left join public.payment_returns r on r.invoice = p.invoice
  where p.id = p_payment
$$;

-- The same as before, without what the pot has paid.
create or replace function room_between(p_user uuid, p_from timestamptz, p_to timestamptz) returns numeric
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
       where not p.simulated and not p.fault_pot and p.generation_id in (select id from builds))
  from cover c
$$;

-- Did a build of the last two months cost us more than it was charged for? What the
-- customer cancelled does not count, or the pot would pay for changing one's mind.
create function met_our_faults(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.credit_jobs j
    where j.user_id = p_user and j.outcome in ('delivered', 'paused', 'failed') and j.settled_at > now() - interval '62 days'
      and (select coalesce(sum(public.counted(c)), 0) from public.provider_calls c where c.generation_id = j.generation_id and not c.simulated)
        > (coalesce(j.charged, 0) + 1) * j.micro_per_credit)
$$;

-- What the pot may still pay for one customer, in millionths of a dollar.
create function fault_pot_left(p_user uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select case when public.met_our_faults(p_user) then greatest(0, least(
      r.fault_month_max_micro - (select coalesce(sum(public.counted(c)), 0) from public.provider_calls c
        where c.fault_pot and c.at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'),
      r.fault_user_max_micro - (select coalesce(sum(public.counted(c)), 0) from public.provider_calls c
        where c.fault_pot and c.user_id = p_user and c.at >= (select opens from public.customer_month(p_user, now()))))) else 0 end
  from public.credit_policy r
$$;

-- How many of their credits a customer can really use today. Less than they have
-- only when we are the reason.
create function usable_credits(p_user uuid) returns int
language sql stable security definer set search_path = '' as $$
  select least(public.credits_available(p_user), floor(greatest(0, public.fault_pot_left(p_user) + greatest(0,
    public.customer_room(p_user, now())
    -- What other builds of theirs may still use.
    - (select coalesce(sum(greatest(0, j.budget_micro - (select coalesce(sum(public.counted(c)), 0) from public.provider_calls c
          where c.generation_id = j.generation_id and not c.simulated))), 0)
        from public.credit_jobs j where j.user_id = p_user and j.settled_at is null))) / public.micro_per_credit()))::int
$$;

-- What was paid for credits of one grant, in cents. Credits that came back after
-- their month had ended are worth what the ones they stand for had cost.
create function paid_for(p_grant uuid, p_credits int, out payment text, out cents bigint, out currency text)
language plpgsql stable security definer set search_path = '' as $$
declare g public.credit_grants; p public.credit_payments; before uuid := p_grant;
begin
  cents := 0;
  loop
    select * into g from public.credit_grants where id = before;
    exit when g.id is null or g.source !~ '^(release|refund|case):[^:]+:[0-9a-f-]{36}$';
    before := split_part(g.source, ':', 3)::uuid;
  end loop;
  select * into p from public.credit_payments where id = g.payment_id;
  if p.id is null then return; end if;
  payment := p.id;
  currency := p.currency;
  cents := ceil(p.total_cents::numeric * p_credits / (case when p.instead_of is null then greatest(1, p.months * p.credits) else g.credits end));
  cents := least(cents, greatest(0, p.total_cents - (select coalesce(sum(refunded_cents), 0) from public.payment_returns where invoice = p.invoice)));
end $$;

-- Until when credits hold that somebody gets more time for.
create function extended_until(p_user uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select greatest(now(), coalesce((select closes from public.customer_month(p_user, now())), now())) + interval '1 month'
$$;

-- What the customer sees. Null as long as nothing is wrong.
create function my_fault() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); last public.fault_cases; has int; can int; worth bigint; money text;
begin
  if me is null or not exists (select 1 from public.credit_grants where user_id = me) then return null; end if;
  perform public.allocate(me);
  has := public.credits_available(me);
  can := public.usable_credits(me);
  if can >= has then
    update public.fault_cases set state = 'over', closed_at = now() where user_id = me and state = 'open';
  end if;
  select * into last from public.fault_cases where user_id = me and state in ('chosen', 'done', 'refused')
    and (state = 'chosen' or closed_at > now() - interval '30 days') order by created_at desc limit 1;
  if can >= has and last.id is null then return null; end if;
  select coalesce(sum(v.cents), 0), min(v.currency) into worth, money
  from (select l.grant_id, sum(l.available)::int as n from public.credit_ledger l join public.credit_grants g on g.id = l.grant_id
    where l.user_id = me and (g.expires_at is null or g.expires_at > now()) group by l.grant_id having sum(l.available) > 0) x
  cross join lateral public.paid_for(x.grant_id, x.n) v;
  return jsonb_build_object(
    'blocked', can < has and last.state is distinct from 'chosen',
    'credits', has, 'usable', can, 'cents', worth, 'currency', money, 'until', public.extended_until(me),
    'case', case when last.id is not null then jsonb_build_object('state', last.state, 'choice', last.choice, 'credits', last.credits,
      'cents', last.cents, 'currency', last.currency, 'until', last.until, 'note', last.note, 'at', coalesce(last.closed_at, last.chosen_at)) end);
end $$;

-- The customer hands in the credits they have and says what they want for them.
-- They are gone in the same moment, so nobody uses them and gets money too.
create function choose_remedy(p_choice text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); mine public.fault_cases; g record; v record; has int := 0; worth bigint := 0; money text;
begin
  if p_choice is null or p_choice not in ('credit', 'extension', 'refund') then return false; end if;
  perform 1 from public.profiles where id = me for update;
  if not found then return false; end if;
  perform public.allocate(me);
  -- The second click finds the first one done.
  if exists (select 1 from public.fault_cases where user_id = me and state = 'chosen') then return false; end if;
  if public.usable_credits(me) >= public.credits_available(me) then return false; end if;
  if exists (select 1 from public.credit_payments p join public.payment_returns r on r.invoice = p.invoice where p.user_id = me and r.disputed) then
    raise exception 'payment_disputed' using errcode = 'P0001';
  end if;
  insert into public.fault_cases (user_id) values (me) on conflict (user_id) where state in ('open', 'chosen') do nothing;
  select * into mine from public.fault_cases where user_id = me and state = 'open' for update;
  for g in select l.grant_id, sum(l.available)::int as n from public.credit_ledger l join public.credit_grants c on c.id = l.grant_id
    where l.user_id = me and (c.expires_at is null or c.expires_at > now()) group by l.grant_id having sum(l.available) > 0 loop
    select * into v from public.paid_for(g.grant_id, g.n);
    insert into public.fault_case_credits (case_id, grant_id, payment_id, credits, cents) values (mine.id, g.grant_id, v.payment, g.n, v.cents);
    insert into public.credit_ledger (user_id, grant_id, kind, available, held, key) values (me, g.grant_id, 'remedy', -g.n, 0, 'remedy:' || mine.id || ':' || g.grant_id);
    has := has + g.n; worth := worth + v.cents; money := coalesce(money, v.currency);
  end loop;
  if p_choice <> 'extension' and worth = 0 then raise exception 'nothing_paid' using errcode = 'P0001'; end if;
  update public.fault_cases set state = 'chosen', choice = p_choice, credits = has, cents = case when p_choice = 'extension' then 0 else worth end,
    currency = money, until = case when p_choice = 'extension' then public.extended_until(me) end, chosen_at = now() where id = mine.id;
  return true;
end $$;

-- What a person decided. Money is moved by hand before this, and the reference says
-- where. Without a yes the credits come back, and the note tells the customer why.
create function settle_case(p_case uuid, p_ok boolean, p_reference text default null, p_note text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare x public.fault_cases; c record; ends timestamptz;
begin
  select * into x from public.fault_cases where id = p_case;
  perform 1 from public.profiles where id = x.user_id for update;
  select * into x from public.fault_cases where id = p_case for update;
  if x.id is null or x.state <> 'chosen' or p_ok is null then return false; end if;
  if p_ok and x.choice <> 'extension' and coalesce(trim(p_reference), '') = '' then raise exception 'reference_missing' using errcode = 'P0001'; end if;
  if not p_ok and coalesce(trim(p_note), '') = '' then raise exception 'note_missing' using errcode = 'P0001'; end if;
  if x.choice = 'extension' or not p_ok then
    for c in select f.*, g.expires_at from public.fault_case_credits f join public.credit_grants g on g.id = f.grant_id where f.case_id = x.id loop
      if p_ok or c.expires_at <= now() then
        -- Not a day is lost while it lay with us. The payment goes along, so a payment that returns takes them too.
        ends := case when p_ok then greatest(x.until, now() + interval '1 month') else now() + interval '1 month' end;
        perform public.give(x.user_id, 'goodwill', c.credits, 'case:' || x.id || ':' || c.grant_id, ends, c.payment_id);
      else
        insert into public.credit_ledger (user_id, grant_id, kind, available, held, key)
        values (x.user_id, c.grant_id, 'remedy', c.credits, 0, 'remedy-back:' || x.id || ':' || c.grant_id);
      end if;
    end loop;
  end if;
  update public.fault_cases set state = case when p_ok then 'done' else 'refused' end, reference = left(trim(p_reference), 120),
    note = left(trim(p_note), 400), closed_at = now(), until = coalesce(ends, x.until) where id = x.id;
  return true;
end $$;

-- For the owner: who waits, and how full the pot is.
create function admin_cases() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pot', jsonb_build_object('most', r.fault_month_max_micro / 1000000.0, 'each', r.fault_user_max_micro / 1000000.0,
      'used', (select coalesce(sum(public.counted(c)), 0) / 1000000.0 from public.provider_calls c
        where c.fault_pot and c.at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc')),
    'cases', (select coalesce(jsonb_agg(to_jsonb(x) order by (x.state = 'chosen') desc, x.created_at), '[]') from (
      select f.id, left(f.user_id::text, 8) as account, f.state, f.choice, f.credits, f.cents, f.currency, f.until, f.created_at, f.chosen_at,
        (select array_agg(distinct p.invoice) from public.fault_case_credits c join public.credit_payments p on p.id = c.payment_id where c.case_id = f.id) as invoices,
        (select count(*) from public.credit_jobs j where j.user_id = f.user_id and j.outcome = 'failed' and j.settled_at > now() - interval '62 days') as failures
      from public.fault_cases f where f.state in ('open', 'chosen')) x))
  from public.credit_policy r
$$;

-- The same as before, and where a customer has no room left through us, the pot is asked.
create or replace function open_call(p_id uuid, p_worker text, p_call text, p_role text, p_phase text, p_model text,
  p_max bigint, p_simulated boolean default false, p_escalated boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  rule public.credit_policy;
  run public.generation_runs;
  build public.generations;
  old public.provider_calls;
  most bigint; spent bigint; whole bigint; day bigint; month bigint; pot boolean := false;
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
        -- Their part is used up by our failures. The pot pays the whole request or nothing.
        pot := public.fault_pot_left(build.user_id) >= p_max;
        if not pot then
          if public.met_our_faults(build.user_id) then
            insert into public.fault_cases (user_id, generation_id) values (build.user_id, p_id)
            on conflict (user_id) where state in ('open', 'chosen') do nothing;
          end if;
          return jsonb_build_object('ok', false, 'reason', 'user_limit');
        end if;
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
  insert into public.provider_calls (id, generation_id, user_id, plan, attempt, role, phase, model, max_micro, simulated, escalated, fault_pot)
  values (p_call, p_id, build.user_id, public.active_plan(build.user_id), run.attempts, left(p_role, 60), left(p_phase, 30),
    left(p_model, 80), p_max, p_simulated, p_escalated, pot);
  return jsonb_build_object('ok', true, 'left', most - spent - p_max);
end $$;

revoke all on function met_our_faults(uuid), fault_pot_left(uuid), usable_credits(uuid), paid_for(uuid, int), extended_until(uuid),
  settle_case(uuid, boolean, text, text), admin_cases(), my_fault(), choose_remedy(text) from public, anon, authenticated;
grant execute on function my_fault(), choose_remedy(text) to authenticated;
grant execute on all functions in schema public to service_role;
