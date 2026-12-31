import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test, { after, before } from "node:test";
import { startDb } from "./local-db.mjs";

let db, anna, ben;
const user = (email, adult = true) =>
  db.sql(`insert into auth.users (email, raw_user_meta_data) values ('${email}', '{"adult":"${adult}","language":"de"}') returning id;`);
const subscribe = (id, plan, more = "") =>
  db.server(`select apply_subscription('evt_' || gen_random_uuid(), now(), '${id}', 'cus_${id}', 'sub_${id}', '${plan}', 'active', now() + interval '20 days', false);${more}`);
const build = (id, key, prompt = "Ein Rennspiel in der Wüste") =>
  db.as(id, `select request_generation(:'key', :'prompt', 'Wüste');`, { key, prompt });
const claim = (w = "w1") => JSON.parse(db.server(`select claim_generation('${w}');`) || "null");
const finish = (id, w, ok = true, usd = 0) =>
  db.server(`select finish_generation('${id}', '${w}', ${ok}, ${ok ? "'x/game.rbxlx'" : "null"}, '{}', null, ${usd}, 0, 10);`);

before(() => {
  db = startDb();
  anna = user("anna@example.com");
  ben = user("ben@example.com");
  db.sql("update plan_limits set monthly_builds = 3 where plan = 'solo';");
});
after(() => db?.stop());

test("a build needs a plan, an adult and a decided limit", () => {
  assert.throws(() => build(anna, "key-00001"), /plan_required/);
  const young = user("young@example.com", false);
  subscribe(young, "solo");
  assert.throws(() => build(young, "key-00001"), /adult_required/);
  const studio = user("studio@example.com");
  subscribe(studio, "studio");
  assert.throws(() => build(studio, "key-00001"), /limit_undecided/);
  assert.throws(() => db.anon("select request_generation('key-00001', 'Ein Rennspiel', 'x');"), /permission denied/);
});

test("the same request is one build, the month has a limit", () => {
  subscribe(anna, "solo");
  const id = build(anna, "key-00001");
  assert.equal(build(anna, "key-00001"), id);
  assert.throws(() => build(anna, "key-00001", "Etwas ganz anderes"), /key_reused/);
  build(anna, "key-00002");
  const third = build(anna, "key-00003");
  assert.throws(() => build(anna, "key-00004"), /limit_reached/);
  // A cancelled build gives its slot back.
  assert.equal(db.as(ben, `select cancel_generation('${third}');`), "f");
  assert.equal(db.as(anna, `select cancel_generation('${third}');`), "t");
  assert.ok(build(anna, "key-00004"));
});

test("a whole page of wishes is an order, a book is not", () => {
  const dora = user("dora@example.com");
  subscribe(dora, "solo");
  assert.throws(() => build(dora, "key-long2", "x".repeat(12001)), /generations_prompt_check/);
  const id = build(dora, "key-long1", "x".repeat(12000));
  assert.equal(db.sql(`select char_length(prompt) from generations where id = '${id}';`), "12000");
  db.sql(`delete from generations where id = '${id}';`);
});

test("a change goes on with an own finished game only", () => {
  const cara = user("cara@example.com");
  subscribe(cara, "solo");
  const change = (id, from, key = "change-01") => db.as(id, `select request_generation('${key}', 'Mach es schneller', 'x', null, '${from}');`);
  const old = build(cara, "cara-00001");
  assert.throws(() => change(cara, old), /not_ready/, "not finished yet");
  db.sql(`update generations set status = 'done' where id = '${old}';`);
  assert.throws(() => change(anna, old), /not_ready/, "somebody else's");
  const next = change(cara, old);
  assert.equal(change(cara, old), next);
  assert.throws(() => db.as(cara, "select request_generation('change-01', 'Mach es schneller', 'x');"), /key_reused/);
  assert.equal(db.server(`select project_path('${next}', 'w1') is null;`), "t", "only for the worker that holds it");
  db.sql(`update generations set status = 'running' where id = '${next}'; update generation_runs set worker = 'w1', lease_until = now() + interval '1 minute' where generation_id = '${next}';`);
  assert.equal(db.server(`select project_path('${next}', 'w1');`), `${cara}/${old}/project.json`);
  assert.equal(db.server(`select project_path('${next}', 'w2') is null;`), "t");
  assert.throws(() => db.as(cara, `select project_path('${next}', 'w1');`), /permission denied/);
  db.sql(`delete from auth.users where id = '${cara}';`);
});

test("customers see their own rows only and write none", () => {
  subscribe(ben, "solo");
  assert.equal(db.as(ben, "select count(*) from generations;"), "0");
  assert.equal(db.as(anna, "select count(*) from generations;"), "4");
  assert.equal(db.as(anna, "select count(*) from profiles;"), "1");
  for (const bad of [
    "update generations set status = 'done';",
    "insert into subscriptions (user_id, stripe_customer_id, plan, status) values (auth.uid(), 'x', 'studio', 'active');",
    "select * from subscriptions;",
    "select * from roblox_connections;",
    "select * from generation_runs;",
    "update profiles set adult_confirmed_at = now();",
    "select claim_generation('me');",
    "select apply_subscription('e', now(), auth.uid(), 'c', 's', 'studio', 'active', now(), false);",
    "select active_plan(auth.uid());",
    "delete from user_games;",
  ])
    assert.throws(() => db.as(anna, bad), /permission denied/, bad);
  assert.throws(() => db.anon("select * from trend_games;"), /permission denied/);
  db.as(anna, "update profiles set display_name = 'Anna';");
  assert.equal(db.sql("select count(*) from profiles where display_name = 'Anna';"), "1");
});

test("trends are open to paying accounts", () => {
  db.sql(`insert into trend_games (universe_id, name) values (1, 'A'), (2, 'B');
    insert into trend_snapshots (universe_id, taken_at, sort_name, rank, playing, visits) values
    (1, now(), 'up', 1, 300, 9), (1, now() - interval '24 hours', 'up', 5, 100, 5), (1, now() - interval '72 hours', 'up', 9, 50, 1),
    (2, now(), 'up', 2, 100, 9);`);
  const free = user("free@example.com");
  assert.equal(db.as(free, "select count(*) from trend_risers;"), "0");
  assert.equal(db.as(anna, "select growth_24h::float, growth_72h::float, rank_72h from trend_risers where universe_id = 1;"), "2|5|9");
  // No history, no invented growth.
  assert.equal(db.as(anna, "select growth_24h is null and score is null from trend_risers where universe_id = 2;"), "t");
});

test("workers never share a build, crashes are retried once", async () => {
  // Ten workers at once, one build per customer may run.
  build(ben, "ben-00001");
  const calls = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      new Promise((done) => {
        const p = spawn("psql", ["-h", db.dir, "-U", "postgres", "-XqAt", "-c", `select claim_generation('p${i}')`]);
        let out = "";
        p.stdout.on("data", (d) => (out += d));
        p.on("close", () => done(out.trim() && { worker: "p" + i, ...JSON.parse(out) }));
      }),
    ),
  );
  const got = calls.filter(Boolean);
  assert.equal(new Set(got.map((g) => g.id)).size, got.length);
  const owners = db.sql("select user_id, count(*) from generations where status = 'running' group by 1;").split("\n");
  assert.ok(owners.length === 2 && owners.every((o) => o.endsWith("|1")), owners.join());
  const mine = got[0];
  assert.equal(db.server(`select report_generation('${mine.id}', 'thief', 'x', 50);`), "f");
  assert.equal(db.server(`select report_generation('${mine.id}', '${mine.worker}', 'build', 50);`), "t");
  // The lease runs out: another worker takes over, the first one may not finish.
  db.sql(`update generation_runs set lease_until = now() - interval '1 second' where generation_id = '${mine.id}';`);
  const again = claim("second");
  assert.equal(again.id, mine.id);
  assert.equal(finish(mine.id, mine.worker), "f");
  db.sql(`update generation_runs set lease_until = now() - interval '1 second' where generation_id = '${mine.id}';`);
  claim("third");
  assert.equal(db.sql(`select status, error is not null from generations where id = '${mine.id}';`), "failed|t");
});

test("two workers in the same moment cannot start two builds of one customer", async () => {
  const mia = user("mia@example.com");
  subscribe(mia, "solo");
  const ids = [build(mia, "mia-000001"), build(mia, "mia-000002")];
  db.sql(`update generations set created_at = '2000-01-01' where user_id = '${mia}';`);
  // The first one has taken its build but has not committed yet when the second one asks.
  const slow = new Promise((done) => spawn("psql", ["-h", db.dir, "-U", "postgres", "-XqAt", "-c", "select claim_generation('slow'); select pg_sleep(1);"]).on("close", done));
  let busy = "0";
  for (let i = 0; i < 100 && busy === "0"; i++) busy = db.sql("select count(*) from pg_stat_activity where wait_event = 'PgSleep';");
  assert.equal(busy, "1");
  const second = claim("quick");
  await slow;
  assert.ok(!ids.includes(second?.id), "a second build of the same customer was started");
  assert.equal(db.sql(`select count(*) from generations where user_id = '${mia}' and status = 'running';`), "1");
  if (second) db.sql(`update generations set status = 'queued' where id = '${second.id}';`);
  db.sql(`delete from auth.users where id = '${mia}';`);
});

test("costs stay on record, a cancelled build cannot finish", () => {
  const cara = user("cara@example.com");
  subscribe(cara, "solo");
  const id = build(cara, "cara-0001");
  let job;
  for (let i = 0; i < 9 && job?.id !== id; i++) job = claim("c");
  assert.equal(job.id, id);
  db.as(cara, `select cancel_generation('${id}');`);
  assert.equal(db.server(`select report_generation('${id}', 'c', 'x', 50);`), "f");
  assert.equal(finish(id, "c", true, 0.42), "f");
  assert.equal(db.sql(`select g.status, r.usd::float from generations g join generation_runs r on r.generation_id = g.id where g.id = '${id}';`), "cancelled|0.42");
  assert.equal(finish(id, "c", true, 0.42), "f");
  assert.equal(db.sql(`select usd::float from generation_runs where generation_id = '${id}';`), "0.42");
});

test("billing events count once and in order", () => {
  const dora = user("dora@example.com");
  const event = (id, minutes, sub, plan, status) =>
    db.server(`select apply_subscription('${id}', now() + interval '${minutes} minutes', '${dora}', 'cus_d', '${sub}', '${plan}', '${status}', now() + interval '1 month', false);`);
  const plan = () => JSON.parse(db.as(dora, "select my_account();")).plan;
  assert.equal(event("e1", 1, "s1", "solo", "active"), "t");
  assert.equal(event("e1", 1, "s1", "solo", "active"), "f");
  event("e3", 3, "s1", "studio", "active");
  event("e2", 2, "s1", "solo", "canceled");
  assert.equal(plan(), "studio");
  // Switched to a new subscription, then the end of the old one arrives.
  event("e4", 4, "s2", "solo", "active");
  event("e5", 5, "s1", "studio", "canceled");
  assert.equal(plan(), "solo");
  event("e6", 6, "s2", "solo", "canceled");
  assert.equal(plan(), null);
});

test("game slots follow the plan, a refresh runs once", () => {
  const slot = (place) => db.server(`select reserve_game('${anna}', 7, ${place});`);
  assert.equal(slot(1), "t");
  db.sql(`insert into user_games (user_id, universe_id, place_id) values ('${anna}', 7, 1);`);
  assert.equal(slot(1), "t");
  assert.equal(slot(2), "f");
  db.sql(`insert into roblox_connections (user_id, roblox_user_id, access_token_enc, refresh_token_enc, expires_at) values ('${anna}', 5, 'a', 'b', now());`);
  const lock = () => db.server(`select lock_roblox_refresh('${anna}');`);
  assert.deepEqual([lock(), lock()], ["t", "f"]);
  assert.ok(!db.as(anna, "select my_account();").includes("token"));
});

test("the engine asks, only the owner answers, once per round", () => {
  subscribe(ben, "solo");
  db.sql("update generations set status = 'done' where status in ('queued', 'running');");
  const id = build(ben, "key-talk1");
  assert.equal(db.as(ben, `select answer_build('${id}', 1, '{}');`), "f", "nothing was asked yet");
  assert.equal(claim("t").id, id);
  const ask = (w, round) => db.server(`select ask_customer('${id}', '${w}', '{"round":${round},"questions":[]}');`);
  assert.equal(ask("thief", 1), "f");
  assert.equal(ask("t", 1), "t");
  const shown = (who) => JSON.parse(db.as(who, `select my_builds('${id}');`))[0]?.talk;
  assert.equal(shown(ben).round, 1);
  assert.equal(shown(anna), undefined);
  const say = (who, round, what = '{"answers":{"a":{"own":"Eis"}}}') => db.as(who, `select answer_build('${id}', ${round}, '${what}');`);
  assert.equal(say(anna, 1), "f");
  assert.equal(say(ben, 2), "f");
  assert.throws(() => say(ben, 1, '"text"'), /answer_invalid/);
  assert.throws(() => say(ben, 1, JSON.stringify({ a: Array.from({ length: 9000 }, (_, i) => i) })), /answer_invalid/);
  assert.equal(say(ben, 1), "t");
  assert.equal(say(ben, 1), "f", "the first answer counts");
  assert.equal(shown(ben), null);
  const back = (w) => db.server(`select talk_answer('${id}', '${w}');`);
  assert.equal(back("thief"), "");
  assert.equal(JSON.parse(back("t")).answers.a.own, "Eis");
  assert.equal(ask("t", 2), "t");
  assert.equal(back("t"), "", "a new round starts empty");
  for (const f of [`ask_customer('${id}', 't', '{}')`, `talk_answer('${id}', 't')`]) assert.throws(() => db.as(ben, `select ${f};`), /permission denied/);
  assert.equal(finish(id, "t"), "t");
  assert.equal(say(ben, 2), "f", "the build is over");
});

test("deleting an account removes everything", () => {
  db.sql(`delete from auth.users where id = '${anna}';`);
  assert.equal(db.sql(`select (select count(*) from generations where user_id = '${anna}') + (select count(*) from user_games where user_id = '${anna}') + (select count(*) from subscriptions where user_id = '${anna}');`), "0");
});
