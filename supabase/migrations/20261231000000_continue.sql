-- A customer may order a change to a game they already have. The engine then
-- opens the project of that build, stored privately next to the game.
alter table generations add column based_on uuid references generations on delete set null;

-- Only the arguments change, everything else is the rule from before.
drop function request_generation(text, text, text, uuid);
create function request_generation(p_key text, p_prompt text, p_theme text, p_mechanic uuid default null, p_based_on uuid default null)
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
    if prior.prompt is distinct from p_prompt or prior.mechanic_id is distinct from p_mechanic
      or prior.based_on is distinct from p_based_on then
      raise exception 'key_reused' using errcode = 'P0001';
    end if;
    return prior.id;
  end if;
  -- Nobody goes on with the game of somebody else.
  if p_based_on is not null and not exists (select 1 from public.generations
      where id = p_based_on and user_id = me and status = 'done') then
    raise exception 'not_ready' using errcode = 'P0001';
  end if;
  if public.active_plan(me) is null then raise exception 'plan_required' using errcode = 'P0001'; end if;
  select monthly_builds into allowed from public.plan_limits where plan = public.active_plan(me);
  if allowed is null then raise exception 'limit_undecided' using errcode = 'P0001'; end if;
  if public.builds_used(me) >= allowed then raise exception 'limit_reached' using errcode = 'P0001'; end if;
  insert into public.generations (user_id, mechanic_id, prompt, theme, request_key, based_on)
  values (me, p_mechanic, p_prompt, left(p_theme, 80), p_key, p_based_on) returning * into prior;
  insert into public.generation_runs (generation_id) values (prior.id);
  return prior.id;
end $$;

-- Where the project of the earlier build lies, for the worker that holds this one.
create function project_path(p_id uuid, p_worker text) returns text
language sql stable security definer set search_path = '' as $$
  select g.user_id || '/' || g.based_on || '/project.json'
  from public.generations g join public.generation_runs r on r.generation_id = g.id
  where g.id = p_id and g.based_on is not null and g.status = 'running' and r.worker = p_worker and r.lease_until >= now()
$$;

revoke all on function request_generation(text, text, text, uuid, uuid), project_path(uuid, text) from public, anon, authenticated;
grant execute on function request_generation(text, text, text, uuid, uuid) to authenticated;
grant execute on all functions in schema public to service_role;
