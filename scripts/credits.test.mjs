// The books about credits and model money, against a real Postgres with the real migrations.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test, { after, before } from "node:test";
import { inDollar, inEuro, month as monthOf, tariffs } from "../engine/src/economics.ts";
import { startDb } from "./local-db.mjs";

let db, n = 0;
const month = 30 * 86400;
before(() => {
  db = startDb();
  // 1 euro = 1 dollar and no air, so 1 credit is exactly 1 cent of model cost.
  db.sql(`update credit_policy set eur_per_usd_ppm = 1000000, margin_ppm = 0, day_max_micro = 1000000000, month_max_micro = 1000000000;
    update plan_credits set active = true;`);
});
after(() => db?.stop());

const json = (text) => JSON.parse(text || "null");
/** A new customer who has paid one month. */
function customer(plan = "starter", { days = 30, pay = true } = {}) {
  const id = db.sql(`insert into auth.users (email, raw_user_meta_data) values ('c${++n}@example.com', '{"adult":"true"}') returning id;`);
  db.server(`select apply_subscription('evt_' || gen_random_uuid(), now(), '${id}', 'cus_${id}', 'sub_${id}', '${plan}', 'active', now() + interval '${days} days', false);`);
  if (pay) paid(id, { plan });
  return id;
}
const paid = (user, { id = "in_" + ++n, plan = "starter", from = 0, to = month, months = 1, total = 2900, ...more } = {}) => {
  const at = (s) => new Date(Date.now() + s * 1000).toISOString();
  return db.server(`select credits_paid(:'p');`, { p: JSON.stringify({ id, invoice: id, user_id: user, plan, months, starts_at: at(from), ends_at: at(to), total_cents: total, net_cents: Math.round(total / 1.19), currency: "eur", ...more }) });
};
const credits = (user) => json(db.as(user, "select my_credits();"));
const order = (user, most, key = "key-" + String(++n).padStart(6, "0"), prompt = "Ein Rennspiel in der Wüste") =>
  db.as(user, `select request_generation(:'key', :'prompt', 'Wüste', null, null, ${most});`, { key, prompt });
/** Only one build waits at a time in these tests, so the next one is the one. */
const claim = (w = "w1") => json(db.server(`select claim_generation('${w}');`));
const open = (id, micro, { w = "w1", call = "call-" + String(++n).padStart(6, "0"), more = "" } = {}) => ({ call, ...json(db.server(`select open_call('${id}', '${w}', '${call}', 'developer', 'build', 'test', ${micro}${more});`)) });
const close = (id, call, micro, status = "settled") => db.server(`select close_call('${id}', '${call}', '${status}', '{"cost_micro":${micro},"input":10,"output":5}');`);
const finish = (id, ok = true, w = "w1", more = "false", error = "") => db.server(`select finish_generation('${id}', '${w}', ${ok}, ${ok ? "'x/game.rbxlx'" : "null"}, '{}', nullif('${error}', ''), 0, 0, 10, ${more});`);
const usd = (x) => Math.round(x * 1e6);
/** Runs SQL as the server in processes of their own, all at the same moment. */
const together = (statements) =>
  Promise.all(statements.map((sql) => new Promise((done) => {
    const p = spawn("psql", ["-h", db.dir, "-U", "postgres", "-XqAt", "-c", sql]);
    let out = "", err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("close", () => done({ out: out.trim(), err }));
  })));
/** Whatever happened: every balance is what the rows say, and none is below zero. */
const sound = () => assert.equal(db.sql(`select count(*) from (select grant_id from credit_ledger group by grant_id having sum(available) < 0 or sum(held) < 0) x;`), "0");

test("as it comes, no credits are sold and no paid request leaves the house", () => {
  const fresh = startDb();
  try {
    assert.equal(fresh.sql("select count(*) from plan_credits where active;"), "0");
    assert.equal(fresh.sql("select day_max_micro + month_max_micro + job_max_micro from credit_policy;"), "0");
    assert.equal(fresh.sql("select string_agg(plan || ' ' || credits || ' ' || price_cents, ', ' order by credits) from plan_credits;"), "starter 1000 2900, creator 2000 4900, studio 3500 7900");
    // 1000 credits stand for 10 euros. With the air for exchange rates that stays under the 10 euros of the plan.
    const usdFor1000 = Number(fresh.sql("select floor(1000 * micro_per_credit()) / 1000000;"));
    assert.ok(usdFor1000 * 0.95 <= 10 && usdFor1000 > 9.5, String(usdFor1000));
  } finally {
    fresh.stop();
  }
});

test("a paid month gives its credits once, whoever asks and how often", async () => {
  const a = customer();
  assert.equal(credits(a).available, 1000);
  const id = db.sql(`select id from credit_payments where user_id = '${a}';`);
  assert.equal(paid(a, { id }), "f", "the same invoice again");
  await together(Array.from({ length: 8 }, () => `select allocate('${a}')`));
  const mine = credits(a);
  assert.deepEqual([mine.available, mine.monthly, mine.monthly_left, mine.held], [1000, 1000, 1000, 0]);
  assert.equal(mine.usual.build, null, "nobody has measured what a game costs");
});

test("an order holds what was agreed to, and asks for a number first", () => {
  const a = customer();
  assert.throws(() => order(a, "null"), /credits_unconfirmed/);
  assert.throws(() => order(a, 5), /credits_too_few/);
  assert.throws(() => order(a, 1001), /credits_short/);
  const id = order(a, 600, "key-held1");
  assert.equal(order(a, 600, "key-held1"), id, "a second click is the same order");
  assert.throws(() => order(a, 700, "key-held1"), /key_reused/);
  assert.deepEqual([credits(a).available, credits(a).held], [400, 600]);
  assert.throws(() => order(a, 401), /credits_short/);
  // Nobody has begun, so everything comes back at once.
  assert.equal(db.as(a, `select cancel_generation('${id}');`), "t");
  assert.equal(db.as(a, `select cancel_generation('${id}');`), "f");
  assert.deepEqual([credits(a).available, credits(a).held], [1000, 0]);
  sound();
});

test("ten orders at the same moment cannot spend the same credits", async () => {
  const a = customer();
  const all = await together(Array.from({ length: 10 }, (_, i) =>
    `begin; set local role authenticated; set local request.jwt.claim.sub = '${a}'; select request_generation('race-0000${i}', 'Ein Spiel mit Autos', 'x', null, null, 300); commit;`));
  assert.equal(all.filter((r) => /^[\da-f-]{36}$/.test(r.out)).length, 3);
  assert.ok(all.filter((r) => /credits_short/.test(r.err)).length === 7);
  assert.deepEqual([credits(a).available, credits(a).held], [100, 900]);
  db.sql("update generations set status = 'cancelled' where status = 'queued'; select sweep_builds();");
  assert.equal(credits(a).available, 1000);
  sound();
});

test("every request is allowed before it leaves, and only real cost is charged", () => {
  const a = customer();
  const id = order(a, 500);
  const job = claim();
  assert.equal(job.id, id);
  assert.equal(job.budget_micro, usd(5));
  const one = open(id, usd(3));
  assert.equal(one.ok, true);
  assert.equal(open(id, usd(3)).reason, "job_limit", "three are on their way, five are allowed");
  assert.equal(open(id, usd(3), { call: one.call }).ok, true, "the answer got lost, the same question is the same call");
  assert.equal(open(id, usd(1), { call: one.call }).ok, false);
  assert.equal(close(id, one.call, usd(1.234567)), "t");
  assert.equal(close(id, one.call, usd(1.234567)), "f", "the same bill twice");
  assert.equal(open(id, usd(3), { call: one.call }).ok, false, "a used permission is not given again");
  assert.equal(open(id, usd(1), { w: "thief" }).reason, "not_yours");
  // Refused by the service without a bill: the room comes back.
  const two = open(id, usd(3.7));
  close(id, two.call, 0, "rejected");
  const three = open(id, usd(3.7));
  assert.equal(three.ok, true);
  close(id, three.call, usd(0.1));
  assert.equal(finish(id), "t");
  assert.equal(finish(id), "f");
  // 1.334567 dollars are 133.4567 credits. Rounded once, at the end.
  assert.deepEqual([credits(a).available, credits(a).held], [1000 - 134, 0]);
  assert.equal(db.sql(`select usd from generation_runs where generation_id = '${id}';`), "1.334567");
  const [last] = credits(a).history;
  assert.deepEqual([last.kind, last.used, last.allowed, last.outcome], ["settled", 134, 500, "delivered"]);
  assert.deepEqual(json(db.as(a, `select my_builds('${id}');`))[0].credits, { used: 134, allowed: 500 });
  sound();
});

test("a build that fails costs the customer nothing and us what it did", () => {
  const a = customer();
  const id = order(a, 500);
  claim();
  close(id, open(id, usd(2)).call, usd(1.5));
  finish(id, false);
  assert.equal(credits(a).available, 1000);
  assert.equal(db.sql(`select outcome || ' ' || charged from credit_jobs where generation_id = '${id}';`), "failed 0");
  assert.equal(db.sql(`select sum(cost_micro) from provider_calls where generation_id = '${id}';`), String(usd(1.5)));
});

test("a build that ran out of credits is kept, and an order goes on with it", () => {
  const a = customer();
  const id = order(a, 500);
  claim();
  assert.throws(() => db.as(a, `select request_generation('more-0001', 'Mach weiter damit', 'x', null, '${id}', 200);`), /not_ready/);
  finish(id, false, "w1", "true");
  const next = db.as(a, `select request_generation('more-0001', 'Mach weiter damit', 'x', null, '${id}', 200);`);
  assert.match(next, /^[\da-f-]{36}$/);
  assert.equal(claim().id, next);
  finish(next, false);
});

test("credits that are used up are paid when the work is kept, a stop of ours is free", () => {
  const a = customer();
  const build = (error, more) => {
    const id = order(a, 200);
    claim();
    close(id, open(id, usd(1)).call, usd(0.8));
    finish(id, false, "w1", more, error);
    return db.sql(`select outcome || ' ' || charged from credit_jobs where generation_id = '${id}';`);
  };
  assert.equal(build("credits_used", "true"), "paused 80");
  assert.equal(credits(a).available, 920);
  // Nothing was kept, or we stopped it: not their bill.
  assert.equal(build("credits_used", "false"), "failed 0");
  assert.equal(build("paused_by_us", "true"), "failed 0");
  assert.equal(credits(a).available, 920);
  sound();
});

test("whoever cancels pays what was used, an unclear bill is ours", () => {
  const a = customer();
  const id = order(a, 500);
  claim();
  close(id, open(id, usd(2)).call, usd(0.5));
  const lost = open(id, usd(2));
  db.as(a, `select cancel_generation('${id}');`);
  assert.equal(open(id, usd(0.1)).reason, "not_yours", "a cancelled build may not ask any more");
  assert.equal(credits(a).held, 500, "until the engine has said what it still cost");
  finish(id, false);
  assert.equal(credits(a).available, 950);
  assert.equal(db.sql(`select status from provider_calls where id = '${lost.call}';`), "unresolved");
  // Weeks later the invoice of the provider says what it was. Nobody is charged again.
  assert.equal(close(id, lost.call, usd(1.1)), "t");
  assert.equal(credits(a).available, 950);
  assert.equal(db.sql(`select sum(cost_micro) from provider_calls where generation_id = '${id}';`), String(usd(1.6)));
  sound();
});

test("a machine that dies in the middle neither loses nor repeats a cent", () => {
  const a = customer();
  const id = order(a, 1000);
  claim("dead");
  const lost = open(id, usd(8), { w: "dead" });
  const dies = () => db.sql(`update generation_runs set lease_until = now() - interval '1 second' where generation_id = '${id}';`);
  dies();
  assert.equal(claim("next").id, id);
  assert.equal(db.sql(`select status from provider_calls where id = '${lost.call}';`), "unresolved");
  assert.equal(open(id, usd(1), { w: "dead" }).ok, false, "the first one is not dead after all, and may not go on");
  // The second attempt has the budget of the customer, but both together have an end.
  assert.equal(open(id, usd(7.5), { w: "next" }).reason, "job_limit");
  const go = open(id, usd(6), { w: "next" });
  assert.equal(go.ok, true);
  close(id, go.call, usd(4));
  finish(id, true, "next");
  assert.equal(credits(a).available, 600, "the crash is not on the bill");
  // Twice dead: everything comes back without anybody doing anything.
  const b = customer();
  const other = order(b, 300);
  for (const w of ["x", "y"]) {
    assert.equal(claim(w + "-worker").id, other);
    db.sql(`update generation_runs set lease_until = now() - interval '1 second' where generation_id = '${other}';`);
  }
  assert.equal(claim("z-worker"), null);
  assert.deepEqual([credits(b).available, credits(b).held], [1000, 0]);
  sound();
});

test("limits for everybody hold when many builds ask at the same moment", async () => {
  const ids = Array.from({ length: 3 }, () => order(customer(), 1000));
  const jobs = ids.map((_, i) => claim("many-" + i));
  const before = Number(db.sql("select coalesce(sum(counted(c)), 0) from provider_calls c where at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';"));
  db.sql(`update credit_policy set day_max_micro = ${before + usd(5)};`);
  const asked = await together(jobs.flatMap((job, i) => Array.from({ length: 6 }, (_, k) => `select open_call('${job.id}', 'many-${i}', 'race-call-${i}-${k}', 'r', 'p', 'm', ${usd(1)})`)));
  const granted = asked.filter((r) => json(r.out).ok).length;
  assert.equal(granted, 5);
  assert.ok(asked.filter((r) => json(r.out).reason === "global_limit").length === 13);
  // The big red button.
  db.sql("update credit_policy set day_max_micro = 1000000000, stopped = true;");
  assert.equal(open(jobs[0].id, 1, { w: "many-0" }).reason, "stopped");
  db.sql("update credit_policy set stopped = false;");
  jobs.forEach((job, i) => finish(job.id, false, "many-" + i));
});

test("one customer cannot let us pay for failure after failure", () => {
  const a = customer();
  const burn = () => {
    const id = order(a, 1000);
    claim();
    const go = open(id, usd(9));
    if (go.ok) close(id, go.call, usd(9));
    finish(id, false);
    return go.ok ? "ok" : go.reason;
  };
  // 10 dollars of credits, half as much on top is ours to lose.
  assert.deepEqual([burn(), burn()], ["ok", "user_limit"]);
  assert.equal(credits(a).available, 1000);
});

test("a script uses the limits of its build but no real money", () => {
  const a = customer();
  const id = order(a, 200);
  claim();
  const go = open(id, usd(1), { more: ", true" });
  close(id, go.call, usd(1));
  db.sql("update credit_policy set stopped = false, day_max_micro = 0;");
  assert.equal(open(id, usd(0.5), { more: ", true" }).ok, true);
  assert.equal(open(id, usd(0.5)).reason, "global_limit");
  db.sql("update credit_policy set day_max_micro = 1000000000;");
  finish(id, false);
});

test("what expires first goes first, bought credits last, nothing is lost to a failure of ours", () => {
  const a = customer();
  db.sql("insert into credit_packs values ('small', 400, 1500, true) on conflict do nothing;");
  const buy = { id: "cs_" + ++n, kind: "pack", pack: "small" };
  assert.equal(paid(a, buy), "t");
  assert.equal(paid(a, buy), "f");
  assert.equal(db.server(`select give_promo('${a}', 50, 'welcome-${a}');`), "t");
  assert.equal(db.server(`select give_promo('${a}', 50, 'welcome-${a}');`), "f");
  assert.equal(credits(a).available, 1450);
  const id = order(a, 1100);
  const from = db.sql(`select string_agg(g.kind || ' ' || l.held, ', ' order by l.id) from credit_ledger l join credit_grants g on g.id = l.grant_id where l.kind = 'hold' and l.generation_id = '${id}';`);
  assert.match(from, /, purchase 50$/);
  claim();
  // The month ends while it builds. The row cannot be changed, so the clock of the test is.
  db.sql(`alter table credit_grants disable trigger all; update credit_grants set expires_at = now() - interval '1 minute' where user_id = '${a}' and kind = 'subscription';
    update credit_payments set ends_at = now() - interval '1 minute', starts_at = now() - interval '31 days' where user_id = '${a}' and kind = 'plan'; alter table credit_grants enable trigger all;`);
  assert.equal(credits(a).available, 350);
  finish(id, false);
  const after = credits(a);
  assert.equal(after.available, 1450, "the held ones came back as new ones");
  assert.ok(after.history.some((h) => h.kind === "grant" && h.source === "goodwill" && h.credits === 1000));
  sound();
});

test("credits left at the end of the month are written off once", () => {
  const a = customer();
  db.sql(`alter table credit_grants disable trigger all; update credit_grants set expires_at = now() - interval '1 minute' where user_id = '${a}'; alter table credit_grants enable trigger all;
    update credit_payments set starts_at = now() - interval '31 days', ends_at = now() - interval '1 minute' where user_id = '${a}';`);
  assert.equal(credits(a).available, 0);
  assert.equal(credits(a).available, 0);
  assert.equal(db.sql(`select count(*) || ' ' || sum(available) from credit_ledger where user_id = '${a}' and kind = 'expire';`), "1 -1000");
  // The next paid month begins with its own credits.
  paid(a);
  assert.equal(credits(a).available, 1000);
});

test("a year gives every month its share, and only the month that runs", () => {
  const a = customer("creator", { pay: false });
  paid(a, { plan: "creator", months: 12, from: -70 * 86400, to: 295 * 86400, total: 49200 });
  assert.equal(credits(a).available, 2000);
  assert.equal(db.sql(`select string_agg(split_part(source, ':', 3), ',') from credit_grants where user_id = '${a}';`), "2");
});

test("months of different length give credits once", () => {
  // Anchored on the 31st: from the end of February to the end of March is more than one month.
  const a = customer("starter", { pay: false });
  paid(a, { from: -30.5 * 86400, to: 0.4 * 86400 });
  assert.equal(credits(a).available, 1000);
});

test("a better plan in the middle of the month adds the difference for the rest", () => {
  const a = customer("starter", { pay: false });
  paid(a, { from: -15 * 86400, to: 15 * 86400 });
  paid(a, { plan: "studio", instead_of: "starter", from: 0, to: 15 * 86400, total: 2500 });
  const { available } = credits(a);
  assert.ok(available >= 1000 + 2500 * (15 / 31) - 1 && available <= 1000 + 2500 * (15 / 28), String(available));
  // The other way round nothing is taken and nothing given.
  const b = customer("studio");
  paid(b, { plan: "starter", instead_of: "studio", to: 15 * 86400, total: 0 });
  assert.equal(credits(b).available, 3500);
});

test("a refund takes back what is left and never more", () => {
  const a = customer("starter", { pay: false });
  paid(a, { id: "in_refund", total: 3000 });
  const back = (cents, disputed = "null") => Number(db.server(`select credits_returned('in_refund', ${cents}, ${disputed});`));
  const id = order(a, 1000);
  claim();
  close(id, open(id, usd(8)).call, usd(8));
  finish(id);
  assert.equal(credits(a).available, 200);
  assert.equal(back(300), 100, "a tenth of the money is a tenth of the credits");
  assert.equal(back(300), 0);
  assert.equal(back(100), 0, "an older message");
  assert.equal(back(3000), 100, "eight hundred are spent and stay spent");
  assert.equal(credits(a).available, 0);
  sound();
});

test("a refund that arrives before its payment still counts", () => {
  const a = customer("starter", { pay: false });
  db.server("select credits_returned('in_early', 2900, null);");
  paid(a, { id: "in_early" });
  assert.equal(credits(a).available, 0);
  assert.equal(db.server(`select credits_returned('in_unknown', 100, null);`), "0");
});

test("a dispute stops new builds until it is over", () => {
  const a = customer("starter", { pay: false });
  paid(a, { id: "in_dispute" });
  db.server("select credits_returned('in_dispute', null, true);");
  assert.equal(credits(a).available, 0);
  assert.throws(() => order(a, 100), /payment_disputed/);
  db.server("select credits_returned('in_dispute', null, false);");
  assert.equal(credits(a).available, 1000);
  assert.match(order(a, 100), /^[\da-f-]{36}$/);
  finish(claim().id, false);
  sound();
});

test("a charge is given back once when it was our fault", () => {
  const a = customer();
  const id = order(a, 300);
  claim();
  close(id, open(id, usd(2)).call, usd(2));
  finish(id);
  assert.equal(credits(a).available, 800);
  assert.equal(db.server(`select refund_generation('${id}');`), "200");
  assert.equal(db.server(`select refund_generation('${id}');`), "0");
  assert.equal(credits(a).available, 1000);
});

test("a plan that has ended builds nothing and loses no game", () => {
  const a = customer();
  const id = order(a, 200);
  claim();
  finish(id);
  db.server(`select apply_subscription('evt_end_${a}', now() + interval '1 minute', '${a}', 'cus_${a}', 'sub_${a}', 'starter', 'canceled', now(), false);`);
  assert.throws(() => order(a, 100), /plan_required/);
  assert.equal(json(db.as(a, "select my_builds();"))[0].has_file, true);
  assert.equal(credits(a).available, 1000, "what was paid is shown until it expires");
});

test("the books cannot be rewritten, not by a customer and not by the server", () => {
  const a = customer(), b = customer();
  for (const sql of ["update credit_ledger set available = 1000000;", "delete from credit_ledger;", "truncate credit_ledger;", "delete from credit_grants;"])
    assert.throws(() => db.sql(sql), /append only/, sql);
  for (const sql of ["insert into credit_ledger (user_id, grant_id, kind, available, held, key) select user_id, id, 'refund', 999, 0, 'x' from credit_grants limit 1;", "update credit_jobs set charged = 0;", "update provider_calls set cost_micro = 0;", "update credit_policy set stopped = true;"])
    assert.throws(() => db.server(sql), /permission denied/, sql);
  // Not even a function with a mistake in it gets a balance below zero.
  assert.throws(() => db.sql(`insert into credit_ledger (user_id, grant_id, kind, available, held, key) select user_id, id, 'revoke', -999999, 0, 'below' from credit_grants where user_id = '${a}';`), /below zero/);
  for (const sql of [`select give_promo('${a}', 1000, 'me');`, `select allocate('${a}');`, "select * from credit_ledger;", "select * from credit_policy;", "select * from provider_calls;", `select settle_job(gen_random_uuid(), 'failed');`, `select credits_paid('{}');`, `select open_call(gen_random_uuid(), 'w', 'c', 'r', 'p', 'm', 1);`, "select budget_micro from credit_jobs;"])
    assert.throws(() => db.as(a, sql), /permission denied/, sql);
  assert.equal(db.as(b, "select count(held) from credit_jobs;"), "0");
  assert.throws(() => db.anon("select my_credits();"), /permission denied/);
});

test("nobody is told a usual price before enough was measured", () => {
  const all = Number(db.sql("select count(*) from generations g where status = 'done' and exists (select 1 from provider_calls where generation_id = g.id);"));
  db.sql(`update credit_policy set estimate_from = ${all + 1};`);
  const a = customer();
  assert.equal(credits(a).usual.build, null);
  db.sql(`update credit_policy set estimate_from = ${all};`);
  const { build } = credits(a).usual;
  assert.ok(build.builds === all && build.typical > 0 && build.high >= build.typical);
});

test("an account that is deleted takes its credits along and leaves the cost", () => {
  const a = customer();
  const id = order(a, 200);
  claim();
  close(id, open(id, usd(1)).call, usd(0.7));
  finish(id);
  const cost = db.sql("select sum(cost_micro) from provider_calls;");
  db.sql(`delete from auth.users where id = '${a}';`);
  assert.equal(db.sql(`select (select count(*) from credit_ledger where user_id = '${a}') + (select count(*) from credit_grants where user_id = '${a}') + (select count(*) from credit_payments where user_id = '${a}');`), "0");
  assert.equal(db.sql("select sum(cost_micro) from provider_calls;"), cost);
});

test("the report counts failures, keeps scripts apart and invents no margin", () => {
  const fresh = startDb(), was = db;
  db = fresh;
  try {
    db.sql("update credit_policy set eur_per_usd_ppm = 1000000, margin_ppm = 0, day_max_micro = 1000000000, month_max_micro = 1000000000; update plan_credits set active = true;");
    const a = customer("creator");
    const run = (micro, ok, more) => {
      const id = order(a, 300);
      claim();
      const go = open(id, micro, { more });
      db.server(`select close_call('${id}', '${go.call}', 'settled', '{"cost_micro":${micro},"uncached_micro":${2 * micro},"input":10,"cache_read":90,"output":5}');`);
      finish(id, ok);
    };
    run(usd(1), true);
    run(usd(2), true);
    run(usd(3), false);
    run(usd(3), true, ", true");
    const r = json(db.server("select cost_report();"));
    assert.equal(r.total.usd, 6);
    assert.equal(r.total.uncached_usd, 12);
    assert.equal(r.total.cache_hit, 90);
    assert.deepEqual([r.builds["new done"].n, r.builds["new done"].median, r.builds["new failed"].max], [2, 1.5, 3]);
    assert.equal(r.usd_per_game, 3, "six dollars for two games, the failure is in it");
    assert.equal(r.completion, 67);
    assert.equal(r.by.phase.build.usd, 6);
    assert.equal(r.by.plan.creator.calls, 3);
    assert.equal(r.free_usd, 0);
    assert.equal(r.credits.charge, 600);
    assert.equal(r.money.net_eur, 24.37);
    assert.equal(r.money.margin_eur, null, "nobody has said yet what payments cost");
    db.sql("update credit_policy set payment_fee_ppm = 15000, payment_fee_cents = 25, infra_month_cents = 0;");
    assert.ok(Math.abs(json(db.server("select cost_report();")).money.margin_eur - (24.37 - 0.37 - 0.25 - 6)) < 0.02);
    assert.equal(json(db.server("select cost_report(p_simulated := true);")).total.usd, 3);
    assert.throws(() => db.as(a, "select cost_report();"), /permission denied/);
  } finally {
    db = was;
    fresh.stop();
  }
});

/** Lets time pass: everything that was written is so many days older. */
const older = (days) =>
  db.sql(`set session_replication_role = replica;
    update provider_calls set at = at - interval '${days} days';
    update generations set created_at = created_at - interval '${days} days';
    update credit_grants set created_at = created_at - interval '${days} days', expires_at = expires_at - interval '${days} days';
    update credit_ledger set at = at - interval '${days} days';
    update credit_payments set starts_at = starts_at - interval '${days} days', ends_at = ends_at - interval '${days} days';`);
/** A build that fails and has cost this much. Or why it was not allowed to. */
function lose(user, most, dollars) {
  const id = order(user, most);
  claim();
  const go = open(id, usd(dollars));
  if (go.ok) close(id, go.call, usd(dollars));
  finish(id, false);
  return go.ok ? "ok" : go.reason;
}

test("credits that last longer than a month pay for our failures once, not every month", () => {
  const a = customer();
  assert.ok(db.server(`select give('${a}', 'purchase', 1000, 'pack-of-${a}', now() + interval '1 year');`));
  let lost = 0;
  for (let m = 0; m < 4; m++) {
    while (lose(a, 900, 5) === "ok") lost += 5;
    older(31);
    paid(a);
  }
  // Four months of 10 dollars and a pack of 10, and half of it on top. Before, it was 120.
  assert.ok(lost <= 75, String(lost));
  // And whoever has paid again can build again.
  assert.equal(lose(a, 900, 5), "ok");
  sound();
});

test("a new month starts with its own money, a build over the turn stays in the old one", () => {
  const a = customer();
  older(25);
  const late = order(a, 900);
  claim();
  const first = open(late, usd(8));
  close(late, first.call, usd(8));
  finish(late);
  older(4);
  const over = order(a, 100);
  claim();
  older(2);
  paid(a);
  credits(a);
  // The old month had 10 dollars and 5 of ours, 8 are gone. The build has one.
  assert.equal(open(over, usd(1)).ok, true);
  finish(over, false);
  // Counted over 30 days this would have been refused, although it is paid for.
  assert.equal(lose(a, 1000, 10), "ok");
  assert.equal(lose(a, 1000, 6), "user_limit");
  sound();
});

/** What the page of a customer knows about credits they cannot use. */
const fault = (user) => json(db.as(user, "select my_fault();"));
const choose = (user, way) => db.as(user, `select choose_remedy('${way}');`);
const pot = (all, each) => db.sql(`update credit_policy set fault_month_max_micro = ${usd(all)}, fault_user_max_micro = ${usd(each)};`);
/** Ten dollars of credits, our reserve of five, and two failures that took all of it. */
function stuck(more) {
  const a = customer("starter", more);
  assert.equal(lose(a, 1000, 9), "ok");
  assert.equal(lose(a, 1000, 6), "ok");
  return a;
}

test("when our failures use up the month, the pot for them pays, and never more than its size", async () => {
  const before = db.sql("select coalesce(sum(cost_micro), 0) from provider_calls where fault_pot;");
  assert.equal(before, "0", "nothing of all the above came out of it");
  const a = stuck();
  assert.deepEqual([fault(a).blocked, fault(a).credits, fault(a).usable], [true, 1000, 0]);
  assert.equal(lose(a, 1000, 1), "user_limit", "without a pot the limit is as hard as ever");
  pot(12, 8);
  assert.deepEqual([fault(a).blocked, fault(a).usable], [true, 800]);
  const id = order(a, 1000);
  claim();
  const one = open(id, usd(5));
  assert.equal(one.ok, true);
  close(id, one.call, usd(5));
  assert.equal(open(id, usd(4)).reason, "user_limit", "eight for one customer");
  const two = open(id, usd(3));
  close(id, two.call, usd(3));
  finish(id);
  assert.equal(credits(a).available, 200, "a game they got is paid with their credits");
  assert.equal(lose(a, 200, 1), "user_limit");
  // Another one gets what is left for all: four, although it may have eight.
  const b = stuck();
  assert.equal(fault(b).usable, 400);
  const next = order(b, 400);
  claim();
  const asked = await together(Array.from({ length: 8 }, (_, i) => `select open_call('${next}', 'w1', 'call-pot-000${i}', 'developer', 'build', 'test', ${usd(1)});`));
  assert.equal(asked.filter((r) => json(r.out).ok).length, 4);
  finish(next, false);
  // What nobody knows the bill of counts in full, here too.
  assert.equal(db.sql("select sum(counted(c)) from provider_calls c where fault_pot;"), String(usd(12)));
  assert.equal(lose(b, 1000, 1), "user_limit");
  // Nobody gets into it who did not lose anything through us.
  const c = customer();
  pot(1000, 1000);
  assert.deepEqual([fault(c), db.sql(`select fault_pot_left('${c}');`)], [null, "0"]);
  // And the limit of the day stands above it.
  const day = db.sql("select day_max_micro from credit_policy;");
  db.sql("update credit_policy set day_max_micro = 0;");
  assert.equal(lose(b, 1000, 1), "global_limit");
  db.sql(`update credit_policy set day_max_micro = ${day};`);
  pot(0, 0);
  sound();
});

test("whoever only changes their mind does not open the pot", () => {
  db.sql("update credit_policy set charge_cancelled = false;");
  const a = customer();
  const id = order(a, 1000);
  claim();
  const go = open(id, usd(9));
  close(id, go.call, usd(9));
  db.as(a, `select cancel_generation('${id}');`);
  finish(id, false);
  pot(1000, 1000);
  assert.equal(credits(a).available, 1000);
  assert.equal(db.sql(`select fault_pot_left('${a}');`), "0");
  db.sql("update credit_policy set charge_cancelled = true;");
  pot(0, 0);
});

test("an empty pot leaves a choice, a person looks at it, and nothing is given twice", async () => {
  const money = stuck();
  assert.equal(lose(money, 1000, 1), "user_limit");
  assert.equal(db.sql(`select state from fault_cases where user_id = '${money}';`), "open", "the owner sees who is stuck before they ask");
  assert.deepEqual([fault(money).cents, fault(money).currency], [2900, "eur"]);
  assert.equal(db.as(customer(), "select choose_remedy('refund');"), "f", "nobody who can build");
  assert.equal(choose(money, "everything"), "f");
  // Four clicks at once are one.
  const clicks = await together(["refund", "refund", "credit", "extension"].map((w) =>
    `begin; set local role authenticated; set local request.jwt.claim.sub = '${money}'; select choose_remedy('${w}'); commit;`));
  assert.equal(clicks.filter((r) => r.out === "t").length, 1);
  assert.equal(credits(money).available, 0);
  const first = () => json(db.server("select admin_cases();")).cases.find((c) => c.account === money.slice(0, 8));
  assert.equal(first().state, "chosen");
  assert.equal(first().failures, 3);
  assert.throws(() => db.as(money, `select settle_case('${first().id}', true, 'x');`), /permission denied/);

  // Money back. The webhook of Stripe must not take any other credits for it.
  const b = stuck();
  const paidWith = db.sql(`select id from credit_payments where user_id = '${b}';`);
  assert.equal(choose(b, "refund"), "t");
  const id = db.sql(`select id from fault_cases where user_id = '${b}';`);
  assert.throws(() => db.server(`select settle_case('${id}', true);`), /reference_missing/);
  assert.equal(db.server(`select settle_case('${id}', true, 're_test');`), "t");
  assert.equal(db.server(`select settle_case('${id}', true, 're_test');`), "f");
  assert.equal(fault(b).case.state, "done");
  db.server(`select credits_returned('${paidWith}', 2900);`);
  assert.equal(credits(b).available, 0);
  paid(b);
  assert.equal(credits(b).available, 1000, "a new payment gives its credits");

  // Half of the month was used, so half of the money is left. The rest of a payment stays.
  const c = customer();
  const own = db.sql(`select id from credit_payments where user_id = '${c}';`);
  const good = order(c, 500);
  claim();
  const went = open(good, usd(5));
  close(good, went.call, usd(5));
  finish(good);
  assert.equal(lose(c, 500, 5), "ok");
  assert.equal(lose(c, 500, 5), "ok");
  assert.deepEqual([fault(c).credits, fault(c).usable, fault(c).cents], [500, 0, 1450]);
  db.sql("insert into credit_packs values ('small', 400, 1500, true) on conflict do nothing;");
  assert.equal(choose(c, "refund"), "t");
  paid(c, { id: "cs_" + ++n, kind: "pack", pack: "small" });
  db.server(`select credits_returned('${own}', 1450);`);
  assert.equal(credits(c).available, 400);
  assert.equal(credits(c).history.filter((h) => h.kind === "revoke").length, 0);

  // No, with a reason: everything is as before.
  const d = stuck();
  choose(d, "credit");
  const no = db.sql(`select id from fault_cases where user_id = '${d}';`);
  assert.throws(() => db.server(`select settle_case('${no}', false);`), /note_missing/);
  assert.equal(db.server(`select settle_case('${no}', false, null, 'Please write to us.');`), "t");
  assert.equal(credits(d).available, 1000);
  assert.deepEqual([fault(d).blocked, fault(d).case.state, fault(d).case.note], [true, "refused", "Please write to us."]);
  assert.equal(choose(d, "extension"), "t", "they can choose again");
  sound();
});

test("more time: the credits hold a month longer and can be used in the next one", () => {
  const a = stuck();
  assert.equal(choose(a, "extension"), "t");
  const id = db.sql(`select id from fault_cases where user_id = '${a}' and state = 'chosen';`);
  // It lay with us for five days.
  older(5);
  assert.equal(db.server(`select settle_case('${id}', true);`), "t");
  assert.equal(credits(a).available, 1000);
  older(27);
  paid(a);
  assert.equal(credits(a).available, 2000, "the new month, and the old credits with it");
  assert.ok(fault(a).usable >= 1500, JSON.stringify(fault(a)));
  assert.equal(lose(a, 1000, 10), "ok");
  // A payment that goes back takes them along, they are no gift.
  const old = db.sql(`select payment_id from credit_grants where user_id = '${a}' and source like 'case:%';`);
  db.server(`select credits_returned('${old}', null, true);`);
  assert.equal(credits(a).available, 1000);
  sound();
});

test("29 euros with 450 credits leave 20, whatever goes wrong", async () => {
  const own = startDb();
  const keep = db;
  db = own;
  try {
    const plan = tariffs().find((t) => t.id === "starter-450");
    const ppm = Math.floor((plan.reserve * 1e6) / (plan.credits * plan.perCredit));
    db.sql(`update credit_policy set micro_eur_per_credit = ${plan.perCredit}, eur_per_usd_ppm = ${plan.usd.eurPer}, margin_ppm = ${plan.usd.buffer},
        user_reserve_ppm = ${ppm}, purchase_tax_ppm = ${plan.purchaseTax}, payment_fee_ppm = ${plan.feeShare}, payment_fee_cents = ${plan.feeFixed / 1e4}, infra_month_cents = 0,
        day_max_micro = 1000000000, month_max_micro = 1000000000;
      update plan_credits set active = true, credits = ${plan.credits} where plan = 'starter';`);
    const spent = (user) => Number(db.sql(`select coalesce(sum(counted(c)), 0) from provider_calls c where user_id = '${user}';`));
    const left = (user) => monthOf(plan, inEuro(spent(user), plan));
    /** Asks for as much as it gets, in steps of 25 cents, and uses all of it. */
    const spend = (id, until = Infinity) => {
      let all = 0;
      for (const step of [0.5, 0.1, 0.01])
        while (all + step <= until) {
          const go = open(id, usd(step));
          if (!go.ok) break;
          close(id, go.call, usd(step));
          all += step;
        }
      return all;
    };
    // Everything used as planned: 350 for the first build, 100 for changes.
    const a = customer("starter", { pay: false });
    paid(a, { total: 2900, net_cents: 2900 });
    for (const most of [plan.firstBuild, plan.credits - plan.firstBuild]) {
      const id = order(a, most);
      claim();
      spend(id);
      finish(id);
    }
    assert.equal(credits(a).available, 0);
    assert.ok(inEuro(spent(a), plan) <= plan.credits * plan.perCredit);
    assert.ok(left(a).ok && left(a).left > 21e6, JSON.stringify(left(a)));
    // The report of the owner says the same as the calculation. It knows no buffer.
    const plain = monthOf(plan, inEuro(spent(a), { ...plan, usd: { ...plan.usd, buffer: 0 } }));
    const kept = json(db.server("select money_kept(now() - interval '1 day', now() + interval '1 day');"));
    assert.ok(Math.abs(kept.kept_eur - (plain.left + plan.variable) / 1e6) < 0.02, JSON.stringify([kept, plain]));

    // Everything fails: they have all their credits, we have paid, and it ends there.
    const b = customer("starter", { pay: false });
    paid(b);
    for (let i = 0; i < 4; i++) {
      const id = order(b, plan.firstBuild);
      claim();
      const go = open(id, usd(0.5));
      // One bill never becomes clear. It counts in full.
      if (go.ok && i) close(id, go.call, usd(0.5));
      spend(id);
      finish(id, false);
    }
    assert.equal(credits(b).available, plan.credits, "a failure costs the customer nothing");
    const worst = left(b);
    assert.ok(worst.spent > 5_490_000 && worst.spent <= 5_500_000, JSON.stringify(worst));
    assert.ok(worst.ok && worst.left >= 20_067_000, JSON.stringify(worst));

    // Two orders at the same moment share one pot.
    const c = customer("starter", { pay: false });
    paid(c);
    await together([0, 1, 2].map((i) =>
      `begin; set local role authenticated; set local request.jwt.claim.sub = '${c}'; select request_generation('same-0000${i}', 'Ein Spiel mit Autos', 'x', null, null, ${plan.firstBuild}); commit;`));
    assert.equal(db.sql(`select count(*) from credit_jobs where user_id = '${c}';`), "1");
    sound();

    // 750 credits work the same way and do not leave enough.
    const big = tariffs().find((t) => t.id === "starter-750");
    db.sql(`update plan_credits set credits = ${big.credits} where plan = 'starter'; update credit_policy set user_reserve_ppm = ${Math.floor((big.reserve * 1e6) / (big.credits * big.perCredit))};`);
    const d = customer("starter", { pay: false });
    paid(d);
    db.sql("update generations set status = 'cancelled' where status = 'queued';");
    for (let i = 0; i < 3; i++) {
      const id = order(d, big.credits);
      claim();
      spend(id);
      finish(id, false);
    }
    const most = monthOf(big, inEuro(spent(d), big));
    assert.ok(!most.ok && most.left < 17e6, JSON.stringify(most));
    assert.ok(inDollar(8_500_000, big) >= spent(d));
  } finally {
    db = keep;
    own.stop();
  }
});

test("every kind of cost of a request is written down on its own", () => {
  const a = customer();
  const id = order(a, 500);
  claim();
  const go = open(id, usd(1));
  db.server(`select close_call('${id}', '${go.call}', 'settled', '{"cost_micro":50000,"input":10,"cache_write":300,"cache_write_hour":200,"cache_read":7,"output":5,"searches":2,"tools_micro":20000,"pictures":3,"tries":1,"result":"end_turn"}');`);
  assert.equal(
    db.sql(`select concat_ws(' ', cache_write_tokens, cache_write_hour_tokens, cache_read_tokens, searches, tools_micro, pictures, tries, result) from provider_calls where id = '${go.call}';`),
    "300 200 7 2 20000 3 1 end_turn",
  );
  finish(id, false);
});

test("somebody let in by hand builds without Stripe, and nothing is for sale", () => {
  const own = startDb(), keep = db;
  db = own;
  try {
    const email = "owner@example.com";
    const let_in = (more = "450, 5.52, 'first'", who = email) => json(db.server(`select open_test('${who}', ${more});`));
    assert.throws(() => let_in(), /no_such_account/);
    const a = db.sql(`insert into auth.users (email, raw_user_meta_data) values ('${email}', '{"adult":"true"}') returning id;`);
    assert.throws(() => db.as(a, `select open_test('${email}', 450, 5, 'mine');`), /permission denied/);
    assert.throws(() => let_in("450, 11, 'much'"), /out_of_range/);
    assert.throws(() => order(a, 350), /plan_required/);
    assert.equal(let_in(undefined, "Owner@Example.com ").credits, 450);
    assert.equal(let_in().credits, 450, "the same again gives nothing more");
    assert.equal(json(db.as(a, "select credit_plans();")).length, 0);
    assert.deepEqual([credits(a).available, credits(a).monthly], [450, null]);
    assert.throws(() => order(a, 451), /credits_short/);
    const id = order(a, 350);
    claim();
    const one = open(id, usd(2));
    assert.equal(one.ok, true);
    assert.equal(open(id, usd(2)).reason, "job_limit");
    close(id, one.call, usd(2));
    finish(id);
    assert.ok(credits(a).available > 240 && credits(a).available < 260, String(credits(a).available));
    // The limit for everybody holds too.
    const next = order(a, 200);
    claim();
    let_in("450, 2.5, 'first'");
    assert.equal(open(next, usd(1)).reason, "global_limit");
    // Somebody else who signs up gets nothing.
    const b = db.sql(`insert into auth.users (email, raw_user_meta_data) values ('b@example.com', '{"adult":"true"}') returning id;`);
    assert.throws(() => order(b, 100), /plan_required/);
    sound();
    // Where something is sold, or was, this door stays shut.
    db.sql("update plan_credits set active = true, for_sale = true where plan = 'creator';");
    assert.throws(() => let_in("10, 1, 'late'"), /shop_is_open/);
  } finally {
    db = keep;
    own.stop();
  }
});
