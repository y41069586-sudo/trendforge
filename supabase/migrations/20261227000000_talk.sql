-- The engine reads real games first, then asks the customer while the build waits.
-- `talk` is what the page shows, `talk_answer` what the customer sent back.
alter table generations add column talk jsonb;
alter table generations add column talk_answer jsonb;

-- Only the worker that holds the build may ask.
create function ask_customer(p_id uuid, p_worker text, p_talk jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if pg_column_size(p_talk) > 40000 then raise exception 'talk_too_large' using errcode = 'P0001'; end if;
  update public.generations g set talk = p_talk, talk_answer = null
  from public.generation_runs r
  where g.id = p_id and r.generation_id = g.id and g.status = 'running' and r.worker = p_worker;
  return found;
end $$;

-- One answer per question round. A late click on an old round changes nothing.
create function answer_build(p_id uuid, p_round int, p_answer jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(p_answer) <> 'object' or pg_column_size(p_answer) > 8000 then
    raise exception 'answer_invalid' using errcode = 'P0001';
  end if;
  update public.generations set talk_answer = p_answer
  where id = p_id and user_id = auth.uid() and status = 'running'
    and talk_answer is null and (talk ->> 'round')::int = p_round;
  return found;
end $$;

create function talk_answer(p_id uuid, p_worker text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select g.talk_answer
  from public.generations g join public.generation_runs r on r.generation_id = g.id
  where g.id = p_id and g.status = 'running' and r.worker = p_worker
$$;

create or replace function my_builds(p_id uuid default null) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at desc), '[]') from (
    select g.id, g.theme, g.prompt, g.status, g.stage, g.progress, g.error, g.report, g.created_at, g.finished_at,
      g.rbxlx_path is not null as has_file,
      g.published,
      -- Only while somebody waits for an answer.
      case when g.status = 'running' and g.talk_answer is null then g.talk end as talk
    from public.generations g where p_id is null or g.id = p_id
    order by g.created_at desc limit 30) b
$$;

revoke all on function ask_customer(uuid, text, jsonb), answer_build(uuid, int, jsonb), talk_answer(uuid, text) from public, anon, authenticated;
grant execute on function answer_build(uuid, int, jsonb) to authenticated;
grant execute on all functions in schema public to service_role;
