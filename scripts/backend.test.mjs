// Runs the built website against a stand-in for Supabase and Stripe and clicks through it.
// `node --test scripts/backend.test.mjs`. Needs a local Postgres and Playwright.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { startServices } from "./fake-services.mjs";
import { startSupabase } from "./fake-supabase.mjs";
import { remote } from "../engine/src/remote.ts";
import { heard, loadTalk, roundOf, said } from "../engine/src/talk.ts";

// Orders are built without looking at real games, so no test depends on the network.
process.env.RISEBRICK_LOOK = "off";
const root = new URL("..", import.meta.url).pathname;
const { chromium } = createRequire(import.meta.url)("playwright");
const token = "worker-token-for-tests-".padEnd(48, "x"), whsec = "whsec_test", cron = "cron-token-for-tests-".padEnd(48, "x");
const work = mkdtempSync(join(tmpdir(), "risebrick-site-"));
const port = 4300 + (process.pid % 500), site = `http://localhost:${port}`;
let sb, web, app, browser, page;

before(async () => {
  sb = await startSupabase();
  sb.db.sql("update plan_limits set monthly_builds = 5 where plan = 'solo';");
  web = await startServices();
  web.state.stripeReturn = `${site}/en/dashboard/billing?paid=1`;
  // The connected site is a different build than the demo, so it gets its own folder.
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "app", "components", "lib", "public", "proxy.ts", "package.json", "tsconfig.json", "next.config.ts", "engine/src", "engine/research"], { cwd: root, encoding: "utf8" }).trim().split("\n");
  for (const f of files) if (existsSync(join(root, f))) cpSync(join(root, f), join(work, f));
  execFileSync("cp", ["-al", join(root, "node_modules"), join(work, "node_modules")]);
  const env = {
    ...process.env, ...sb.env, NODE_ENV: "production", SITE_URL: site, WORKER_TOKEN: token,
    STRIPE_SECRET_KEY: "sk_test", STRIPE_WEBHOOK_SECRET: whsec, CRON_TOKEN: cron, RESEND_API_KEY: "re_test",
    ROBLOX_CLIENT_ID: "client", ROBLOX_CLIENT_SECRET: "client-secret", ROBLOX_TOKEN_KEY: randomBytes(32).toString("base64"),
  };
  execFileSync("node_modules/.bin/next", ["build"], { cwd: work, env, stdio: ["ignore", "ignore", "inherit"] });
  start(env);
  await up();
  browser = await chromium.launch();
  page = await browser.newPage();
}, { timeout: 300000 });
function start(env) {
  app = spawn("node_modules/.bin/next", ["start", "-p", String(port)], {
    cwd: work, stdio: ["ignore", "pipe", "inherit"],
    env: { ...env, STANDIN: web.url, NODE_OPTIONS: `--import ${join(root, "scripts/standin-fetch.mjs")}` },
  });
  app.env = env;
  app.stdout.resume();
}
// A signal arrives whenever the site gets to it, so wait until it says the clock moved.
const moveClock = () => new Promise((done, fail) => {
  const late = setTimeout(() => fail(Error("The clock of the site did not move")), 10000);
  const read = (text) => {
    if (!String(text).includes("clock moved")) return;
    clearTimeout(late);
    app.stdout.off("data", read);
    done();
  };
  app.stdout.on("data", read);
  app.kill("SIGUSR2");
});
async function up() {
  for (let i = 0; i < 100; i++) {
    if (await fetch(site + "/en/login").then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw Error("The site did not start");
}
after(async () => {
  await browser?.close();
  app?.kill();
  web?.stop();
  sb?.stop();
  rmSync(work, { recursive: true, force: true });
});

/** Pictures for a person to look at: SHOTS=folder. */
const shot = (name, width = 1280) =>
  process.env.SHOTS && page.setViewportSize({ width, height: 860 }).then(() => page.waitForTimeout(900)).then(() => page.screenshot({ path: join(process.env.SHOTS, name + ".png"), fullPage: true }));
const text = () => page.locator("main").innerText();
const api = (action, body, auth = token) =>
  fetch(`${site}/api/worker/${action}`, { method: "POST", headers: { Authorization: `Bearer ${auth}` }, body: JSON.stringify({ worker: "w-1", ...body }) });
const signed = (event, at = Date.now(), secret = whsec) => {
  const body = JSON.stringify(event), t = Math.floor(at / 1000);
  return fetch(`${site}/api/stripe/webhook`, { method: "POST", body, headers: { "stripe-signature": `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}` } });
};
const event = (id, user, status, type = "updated", created = Date.now()) => ({
  id, type: "customer.subscription." + type, created: Math.floor(created / 1000),
  data: { object: { id: "sub_1", customer: "cus_1", status, cancel_at_period_end: false, metadata: { user_id: user }, items: { data: [{ current_period_end: Math.floor(Date.now() / 1000) + 2e6, price: { lookup_key: "risebrick_solo_month" } }] } } },
});
/** Stands in for the engine: one line of script decides how a build ends. */
const engine = (script, name = "w-remote") => {
  const job = join(work, `job-${name}.mjs`);
  writeFileSync(job, `import {writeFileSync} from "node:fs";process.once("message",async ({request,base})=>{const say=m=>process.send(m);const wait=ms=>new Promise(r=>setTimeout(r,ms));${script};process.disconnect()})`);
  return remote({ site, token, name, directory: join(work, "jobs"), job, heartbeat: 200, listen: 200 });
};

async function join_(email) {
  const context = await browser.newContext();
  page = await context.newPage();
  await page.goto(`${site}/en/signup`);
  await page.fill("#email", email);
  await page.fill("#password", "correct horse battery");
  await page.click("form:has(#email) button[type=submit]");
  assert.equal(sb.mails.at(-1)?.to === email, false, "without the 18+ box nothing is sent");
  await page.check("input[type=checkbox]");
  await page.click("form:has(#email) button[type=submit]");
  await page.getByText("We sent you a link").waitFor();
  const { hash } = sb.mails.at(-1);
  await page.goto(`${site}/api/auth/callback?token_hash=${hash}&type=email&next=/en/dashboard`);
  await page.waitForURL("**/en/dashboard");
  return sb.users.get(email).id;
}
let anna;

test("the dashboard is closed without an account", async () => {
  for (const path of ["", "/games", "/billing", "/idea", "/costs"]) {
    const res = await fetch(`${site}/de/dashboard${path}`, { redirect: "manual" });
    assert.equal(res.status, 307);
    assert.match(res.headers.get("location"), /\/de\/login$/);
  }
  const forged = await fetch(`${site}/en/dashboard`, { redirect: "manual", headers: { Cookie: "sb-127-auth-token=" + JSON.stringify({ access_token: "a.b.c" }) } });
  assert.equal(forged.status, 307);
  const away = await fetch(`${site}/api/auth/callback?code=wrong&next=https://evil.example`, { redirect: "manual" });
  assert.equal(away.headers.get("location"), `${site}/en/login?link=expired`);
});

test("sign up, confirm, an honest empty account without demo numbers", async () => {
  anna = await join_("anna@example.com");
  await page.getByText("You need a plan to start building").waitFor();
  const seen = await page.locator("body").innerText();
  await shot("home-empty");
  await shot("home-empty-phone", 390);
  assert.match(seen, /Your first game goes here/);
  assert.doesNotMatch(seen, /Demo|fictional/i);
  const cookies = (await page.context().cookies()).filter((c) => c.name.startsWith("sb-"));
  assert.ok(cookies.length && cookies.every((c) => c.httpOnly), "scripts cannot read the session");
  await page.goto(`${site}/en/dashboard/idea`);
  await page.locator("textarea, input[type=text]").first().fill("Throw a pie across the sea and collect crabs");
  await page.locator("form button[type=submit]").click();
  await page.getByRole("button", { name: "Build right away" }).click();
  await page.getByText("You need a plan before Risebrick can build").waitFor();
});

test("checkout starts once, the webhook opens the plan, forged and old messages do nothing", async () => {
  await page.goto(`${site}/en/dashboard/billing`);
  await page.getByRole("button", { name: "Get Solo" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input[type=checkbox]").check();
  await dialog.getByRole("button").last().click();
  await page.waitForURL("**paid=1");
  await page.getByText("Stripe is confirming your payment").waitFor();
  const order = web.to("api.stripe.com", "/v1/checkout/sessions")[0];
  assert.equal(order.form["subscription_data[metadata][user_id]"], anna);
  assert.equal(order.form.customer_email, "anna@example.com");
  assert.match(decodeURIComponent(web.to("api.stripe.com", "/v1/prices")[0].query), /lookup_keys\[0\]=risebrick_solo_/);
  assert.equal((await signed(event("evt_1", anna, "active"), Date.now(), "wrong")).status, 400);
  assert.equal((await signed(event("evt_1", anna, "active"), Date.now() - 6e5)).status, 400);
  assert.equal(sb.db.sql("select count(*) from subscriptions;"), "0");
  assert.equal((await (await signed(event("evt_1", anna, "active"))).json()).applied, true);
  assert.equal((await (await signed(event("evt_1", anna, "active"))).json()).applied, false);
  await page.goto(`${site}/en/dashboard/billing`);
  await page.getByText("renews on").waitFor();
  await shot("billing");
});

async function order(idea) {
  await page.goto(`${site}/en/dashboard/idea`);
  await page.locator("textarea, input[type=text]").first().fill(idea);
  await page.locator("form button[type=submit]").click();
  await page.getByRole("button", { name: "Build right away" }).click();
  await page.getByText("Waiting for a free slot").first().waitFor();
}

test("answers to the questions become part of the order", async () => {
  await page.goto(`${site}/en/dashboard/idea`);
  await page.locator("#idea").fill("A tycoon in a candy world");
  await page.locator("form button[type=submit]").click();
  await page.getByRole("button", { name: "Colorful and silly" }).click();
  const next = page.getByRole("heading", { level: 2 }).first();
  await next.waitFor();
  const build = page.getByRole("button", { name: "Build game" });
  const said = [];
  for (let i = 0; i < 14 && !(await build.count()); i++) {
    const ask = await next.innerText();
    if (ask === "What is it called?") {
      await page.getByLabel("Or in your own words").fill("Gumdrop Row");
      await page.getByRole("button", { name: "Next" }).click();
      said.push("Gumdrop Row");
    } else await page.getByRole("button", { name: "You decide" }).click();
    await page.waitForFunction((old) => document.querySelector("section h2")?.textContent !== old, ask);
  }
  assert.deepEqual(said, ["Gumdrop Row"]);
  await shot("answers");
  await build.click();
  await page.getByText("Waiting for a free slot").first().waitFor();
  const prompt = sb.db.sql("select prompt from generations order by created_at desc limit 1;");
  assert.match(prompt, /^A tycoon in a candy world/);
  assert.match(prompt, /Gumdrop Row/);
  assert.ok(prompt.length > 45);
  sb.db.sql("delete from generations;");
});

test("a build runs from click to file and only its owner gets it", async () => {
  await order("Throw a pie across the sea and collect crabs");
  const w = engine(`say({stage:"static"});await wait(3500);const f=base+"/game.rbxlx";writeFileSync(f,"<roblox>"+request.prompt+request.budgetUsd);say({status:"local-pass",file:f,checks:[{gate:"boot",ok:true}],notes:["Set by the sea."],open:["A lighthouse that answers"],acceptance:{customer:{ok:true},quality:{ok:false},technical:{ok:true}},evidence:{looks:"nobody saw it"},cost:{usd:0,inputTokens:0}})`);
  assert.equal(await w.step(), true);
  const link = page.getByRole("link", { name: "Download file" });
  await link.waitFor();
  await page.getByText("Set by the sea.").waitFor();
  await page.getByText("not played by a person yet").waitFor();
  // Theirs, good and working stand next to each other, and nobody calls it played.
  const judged = await text();
  assert.match(judged, /Is it your idea\?\s*Yes\s*Is it good\?\s*Not yet\s*Does all of it work\?\s*Yes/);
  assert.match(judged, /Nobody has played it in Roblox Studio yet[\s\S]*Nobody saw what it looks like/);
  assert.match(judged, /Still missing from your idea\s*A lighthouse that answers\s*None of it was dropped/);
  await shot("build-done");
  const href = await link.getAttribute("href");
  const file = await page.request.get(site + href);
  assert.match(await file.text(), /^<roblox>Throw a pie.*0$/s);
  assert.equal((await fetch(site + href)).status, 404);
  assert.equal(await w.step(), false);
  assert.equal(existsSync(join(work, "jobs")) && execFileSync("ls", [join(work, "jobs")], { encoding: "utf8" }), "", "nothing stays on the machine");
  const mine = page;
  await join_("ben@example.com");
  assert.equal((await page.request.get(site + href)).status(), 404);
  assert.equal((await page.request.get(site + href.replace("/file", ""))).status(), 404);
  page = mine;
});

test("cancelling stops the engine and keeps the cost", async () => {
  await order("A slow game about snails");
  const w = engine(`say({stage:"static",cost:{usd:0.25,inputTokens:7}});await wait(20000)`, "w-slow");
  const done = w.step();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByText("doesn’t count towards your monthly builds").waitFor();
  await shot("build-cancelled");
  const t = Date.now();
  await done;
  assert.ok(Date.now() - t < 5000);
  assert.equal(sb.db.sql("select r.usd::real || ' ' || g.status from generation_runs r join generations g on g.id = r.generation_id where r.usd > 0;"), "0.25 cancelled");
});

test("a build that fails its checks is never handed over", async () => {
  await order("A game nobody can build");
  await engine(`say({status:"failed",reason:"needs_model"})`, "w-fail").step();
  await page.getByText("can’t build this idea on its own yet").waitFor();
  await page.goto(`${site}/en/dashboard/games`);
  await page.getByText("Checked automatically on").first().waitFor();
  await shot("games");
  assert.match(await text(), /can’t build this idea/);
  assert.equal(sb.db.as(anna, "select my_account() ->> 'builds_used';"), "1");
});

const tools = Boolean(process.env.RISEBRICK_TYPES) && ["rojo", "selene", "lune", "luau-lsp"].every((t) => spawnSync(t, ["--version"]).status === 0);
test("the real engine builds a game for a customer", { skip: !tools && "needs the engine tools", timeout: 240000 }, async () => {
  await order("Throw a pie across the sea and collect crabs");
  const w = remote({ site, token, name: "w-real", directory: join(work, "real") });
  await w.step();
  const link = page.getByRole("link", { name: "Download file" });
  await link.waitFor();
  const file = await (await page.request.get(site + (await link.getAttribute("href")))).text();
  assert.match(file, /^<roblox/);
  assert.ok(file.length > 1e6);
  await shot("build-real");
});

test("the worker door opens for the worker only", async () => {
  assert.equal((await api("claim", {}, "wrong")).status, 401);
  assert.equal((await api("claim", {}, "")).status, 401);
  assert.equal((await api("nothing", { id: "x" })).status, 400);
  await order("A game two workers want");
  const { job } = await (await api("claim", {})).json();
  assert.deepEqual(Object.keys(job).sort(), ["id", "prompt", "theme"]);
  const other = { id: job.id, worker: "w-2" };
  assert.deepEqual(await (await api("report", other)).json(), { go: false });
  assert.equal((await api("upload", other)).status, 409);
  assert.deepEqual(await (await api("finish", { ...other, ok: false })).json(), { done: false });
  assert.equal((await api("finish", { id: job.id, ok: true })).status, 409, "no file, no finished build");
  assert.deepEqual(await (await api("finish", { id: job.id, ok: false, error: "not_passed" })).json(), { done: true });
});

test("a trend build carries the mechanic, not the name of the original", async () => {
  await page.goto(`${site}/en/dashboard/generate`);
  await page.locator("textarea").first().fill("It is set in a frozen bakery at the north pole");
  await page.locator("form button[type=submit]").click();
  await page.getByRole("button", { name: "Build right away" }).click();
  await page.getByText("Waiting for a free slot").first().waitFor();
  const { job } = await (await api("claim", {})).json();
  assert.match(job.prompt, /frozen bakery[\s\S]*Mechanic to use, everything else must be new:/);
  await api("finish", { id: job.id, ok: false });
});

test("Roblox is connected with a proof key and stored encrypted", async () => {
  const link = await page.request.get(`${site}/api/roblox/connect?next=/en/dashboard/games`, { maxRedirects: 0 });
  const go = web.consent(link.headers().location);
  assert.equal(go.redirect, `${site}/api/roblox/callback`);
  const back = (state) => page.request.get(`${site}/api/roblox/callback?code=${go.code}&state=${state}`, { maxRedirects: 0 });
  // Somebody else's answer is refused and uses up the attempt.
  assert.match((await back("stolen")).headers().location, /roblox=failed$/);
  assert.match((await back(go.state)).headers().location, /roblox=failed$/);
  assert.equal(sb.db.sql("select count(*) from roblox_connections;"), "0");
  const again = web.consent((await page.request.get(`${site}/api/roblox/connect?next=/en/dashboard/games`, { maxRedirects: 0 })).headers().location);
  web.games.set(501, { name: "Pie Bay", visits: 1200 });
  await page.goto(`${site}/api/roblox/callback?code=${again.code}&state=${again.state}`);
  await page.waitForURL("**/games?roblox=connected");
  await page.getByText("AnnaBuilds").waitFor();
  assert.doesNotMatch(sb.db.sql("select access_token_enc || refresh_token_enc from roblox_connections;"), /[ar]t-/);
});

const publish = async () => {
  await page.goto(`${site}/en/dashboard/games`);
  await page.getByRole("link", { name: "Publish", exact: true }).last().click();
  await page.getByText("Into which game?").waitFor();
  await page.locator("form input[type=checkbox]").check();
  await page.getByRole("button", { name: "Publish now" }).click();
};
test("a game is published after a look at its name, and a refused file changes nothing", async () => {
  web.games.set(501, { name: "Throw an Egg 2" });
  sb.db.sql("insert into trend_games (universe_id, name) values (9001, '[UPD] Throw an Egg');");
  await publish();
  await page.getByText("is too close to").waitFor();
  assert.equal(web.to("apis.roblox.com", "/assets").length, 0);
  web.games.set(501, { name: "Pie Bay", visits: 1200 });
  web.state.refuseUpload = true;
  await publish();
  await page.getByText("Roblox refused the file").waitFor();
  assert.equal(sb.db.sql("select count(*) from user_games;"), "0");
  web.state.refuseUpload = false;
  // The access token has run out in the meantime. The refresh token works once.
  sb.db.sql("update roblox_connections set expires_at = now() - interval '1 minute';");
  await publish();
  await page.getByText("Your game is on Roblox").waitFor();
  await shot("published");
  const sent = web.places.get("5010");
  assert.match(sent, /"assetType":"Place","published":true/);
  assert.match(sent, /<roblox/);
  assert.equal(sb.db.sql("select name || ' ' || version || ' ' || status from user_games;"), "Pie Bay 4 live");
  assert.equal(web.to("apis.roblox.com", "/oauth/v1/token").filter((c) => c.form.grant_type === "refresh_token").length, 1);
});

test("an upload is closed by the clock when the customer has left the page", async () => {
  await publish();
  await page.getByText("Roblox is checking the file").waitFor();
  await page.goto("about:blank");
  const pending = () => sb.db.sql("select count(*) from publications where status = 'pending';");
  for (let i = 0; i < 5 && pending() !== "0"; i++) await clock("uploads");
  assert.equal(pending(), "0");
  assert.equal(sb.db.sql("select count(*) from publications where status = 'done';"), "2");
  assert.equal(sb.db.sql("select count(*) from generations where published;"), "2");
  // Connecting again from the publish page leads back to the same build.
  const id = sb.db.sql("select generation_id from user_games;");
  const link = await page.request.get(`${site}/api/roblox/connect?next=/en/dashboard/publish&build=${id}`, { maxRedirects: 0 });
  const go = web.consent(link.headers().location);
  const back = await page.request.get(`${site}/api/roblox/callback?code=${go.code}&state=${go.state}`, { maxRedirects: 0 });
  assert.equal(back.headers().location, `${site}/en/dashboard/publish?build=${id}&roblox=connected`);
});

const clock = (job, auth = cron) => fetch(`${site}/api/cron/${job}`, { method: "POST", headers: { Authorization: `Bearer ${auth}` } });
test("the scanner fills the trends, a changed charts page leaves them alone", async () => {
  assert.equal((await clock("scan", token)).status, 401);
  web.games.set(601, { name: "Lava Bakery", playing: 900, visits: 5000 });
  web.games.set(602, { name: "Moon Ferry", playing: 300, visits: 800 });
  web.state.charts = { "up-and-coming": [601, 602], "top-trending": [602] };
  assert.deepEqual(await (await clock("scan")).json(), { games: 2, rows: 3 });
  sb.db.sql("insert into trend_snapshots (universe_id, taken_at, sort_name, rank, playing, visits) values (601, now() - interval '24 hours', 'up-and-coming', 8, 300, 1000);");
  web.state.charts = null;
  const failed = await clock("scan");
  assert.equal(failed.status, 500);
  const list = JSON.parse(sb.db.as(anna, "select trend_list('up-and-coming');"));
  assert.deepEqual(list.map((r) => [r.game.name, r.growth_24h]), [["Lava Bakery", 2], ["Moon Ferry", null]]);
  await page.goto(`${site}/en/dashboard/trends`);
  await page.getByText("Buildable trends only").click();
  await page.getByText("Lava Bakery").first().waitFor();
  await shot("trends-live");
});

test("players are counted, Monday judges once and mails once", async () => {
  web.games.set(501, { name: "Pie Bay", playing: 40, visits: 9000 });
  assert.deepEqual(await (await clock("track")).json(), { universes: 1, rows: 1 });
  assert.equal(sb.db.sql("select playing || ' ' || visits from game_snapshots;"), "40 9000");
  // Two measured weeks before the 21st: 20 players, then 40.
  sb.db.sql(`insert into game_snapshots select g.id, d, case when d < '2026-12-14' then 20 else 40 end, 1000 * extract(day from d)::int
    from user_games g, generate_series('2026-12-07 12:00+00'::timestamptz, '2026-12-20 12:00+00', '1 day') d on conflict do nothing;`);
  sb.db.sql("update user_games set published_at = '2026-11-20';");
  // Today is a Tuesday, so nothing happens. Then the clock of the site moves to Monday, 9 AM in Berlin.
  const run = async () => (await clock("monday")).json();
  if (new Date().getUTCDay() !== 1) assert.equal((await run()).due, false);
  await moveClock();
  try {
    assert.deepEqual(await run(), { week: "2026-12-21", due: true, judged: 1, mailed: 1, failed: 0 });
    assert.deepEqual(await run(), { week: "2026-12-21", due: true, judged: 0, mailed: 0, failed: 0 });
  } finally {
    await moveClock();
  }
  const mails = web.to("api.resend.com", "/emails").map((c) => JSON.parse(c.raw));
  assert.equal(mails.length, 1);
  assert.deepEqual([mails[0].to, mails[0].subject].flat(), ["anna@example.com", "Pie Bay: Update"]);
  assert.match(mails[0].text, /up 100%, from 20 to 40 players/);
  if (process.env.SHOTS) writeFileSync(join(process.env.SHOTS, "monday.html"), mails[0].html);
  // The link of the mail works without signing in, but only its button changes something.
  const stop = mails[0].headers["List-Unsubscribe"].slice(1, -1);
  assert.match(await (await fetch(stop)).text(), /<form method="post">/);
  assert.equal(sb.db.sql(`select weekly_email from profiles where id = '${anna}';`), "t");
  await fetch(stop, { method: "POST" });
  assert.equal(sb.db.sql(`select weekly_email from profiles where id = '${anna}';`), "f");
  await page.goto(`${site}/en/dashboard/games`);
  await page.getByText("Players are up 100%").waitFor();
  await shot("games-live");
  await page.getByRole("link", { name: "Build update" }).click();
  await page.waitForURL("**/idea?update=*");
  assert.match(await page.locator("textarea").inputValue(), /^Throw a pie[\s\S]*\nAdd /);
});

test("an update goes on with the project of the game, not with a new one", async () => {
  sb.db.sql("update plan_limits set monthly_builds = 20 where plan = 'solo';");
  // Still on the page that "Build update" opened.
  await page.locator("form:has(#idea) button[type=submit]").click();
  await page.getByText("Waiting for a free slot").first().waitFor();
  const game = sb.db.sql("select generation_id from user_games;");
  const { job } = await (await api("claim", {})).json();
  assert.equal(sb.db.sql(`select based_on from generations where id = '${job.id}';`), game);
  // The first game was made without a project. The engine learns that and says so.
  assert.deepEqual([job.change, job.project], [true, undefined]);
  const to = await (await api("upload", { id: job.id, project: true })).json();
  for (const [url, body] of [[to.url, "<roblox"], [to.project, '{"format":1}']]) assert.equal((await fetch(url, { method: "PUT", body })).status, 200);
  assert.equal((await (await api("finish", { id: job.id, ok: true })).json()).done, true);
  sb.db.as(anna, `select request_generation('key-more-1', 'Make it rain', 'x', null, '${job.id}');`);
  const { job: next } = await (await api("claim", {})).json();
  assert.equal(await (await fetch(next.project)).text(), '{"format":1}');
  await api("finish", { id: next.id, ok: false });
});

test("pausing frees the slot, disconnecting forgets Roblox", async () => {
  await page.goto(`${site}/en/dashboard/games`);
  await page.getByRole("button", { name: "Pause and free the slot" }).click();
  await page.getByRole("button", { name: "Resume" }).waitFor();
  assert.deepEqual(await (await clock("track")).json(), { universes: 0, rows: 0 });
  await page.getByRole("button", { name: "Disconnect" }).click();
  await page.getByRole("link", { name: "Connect", exact: true }).waitFor();
  assert.equal(web.to("apis.roblox.com", "/oauth/v1/token/revoke").length, 1);
  assert.equal(sb.db.sql("select count(*) from roblox_connections;"), "0");
  assert.match(await (await fetch(`${site}/api/email/stop?t=${anna}.wrong`, { method: "POST" })).text(), /not valid/);
});

// A recorded reading of real games. The engine half (asking, writing the sentences) needs a model.
test("with a model the engine asks during the build and builds on the answers", async () => {
  app.kill("SIGKILL");
  await new Promise((r) => app.once("exit", r));
  start({ ...app.env, ENGINE_ASKS: "1" });
  await up();
  sb.db.sql("update plan_limits set monthly_builds = 20;");
  const talk = loadTalk(join(root, "engine/concepts/fragen/restaurant"));
  const [one, two, three] = talk.asking.questions;
  const rounds = [roundOf({ ...talk, answers: {}, outline: undefined }, 1, 15), roundOf(talk, 2, 15), roundOf(talk, 3, 15)];
  // How the developer shows an idea: nothing left to ask, and what we decided is marked as ours.
  const points = [
    { id: "cat", what: "Die Katze klaut Fisch, wenn niemand hinsieht", because: "So hat man immer einen Grund, zurückzulaufen" },
    { id: "night", what: "Nachts kommen Gäste, die es am Tag nicht gibt", because: "Die Küche ist dieselbe, das Spiel ein anderes" },
  ];
  rounds.push({ round: 4, minutes: 15, questions: [], answers: {}, sentences: ["Du kochst mit Freunden in einer Küche, die nie stillsteht."], dials: [], points });
  const heardFile = join(work, "heard.json");
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto(`${site}/de/dashboard/idea`);
  await page.locator("#idea").fill(talk.idea);
  await page.locator("form button[type=submit]").click();
  await page.getByRole("heading", { name: "Risebrick liest deine Idee" }).waitFor();
  const done = engine(`const back=[];for(const talk of ${JSON.stringify(rounds)}){const got=new Promise(r=>process.once("message",r));say({talk});back.push(await got)}writeFileSync(${JSON.stringify(heardFile)},JSON.stringify(back));say({stage:"concept-designer"});await wait(1500);say({status:"failed"})`, "w-asks").step();

  // Round one: the questions this sentence raised, one at a time.
  const head = page.locator("section h2").first();
  await page.getByRole("heading", { name: one.ask }).waitFor();
  await page.getByText("Wartet auf deine Antwort").waitFor();
  await shot("talk-question", 390);
  await shot("talk-question-wide");
  await page.getByRole("button", { name: one.options[1].label }).click();
  await page.getByRole("heading", { name: two.ask }).waitFor();
  await page.getByText("Damit ändert sich: " + one.options[1].changed).waitFor();
  await shot("talk-changed", 390);
  await page.getByRole("button", { name: "Entscheide du" }).click();
  await page.getByRole("heading", { name: three.ask }).waitFor();
  await page.getByLabel("Oder in deinen Worten").fill("Eine Katze schläft am Herd");
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.waitForFunction((old) => document.querySelector("section h2")?.textContent !== old, three.ask);
  await page.getByRole("button", { name: "Rest entscheidest du" }).click();

  // Round two: five sentences. Something was meant differently, so it is described again.
  await page.getByRole("heading", { name: "Das wird dein Spiel" }).waitFor();
  for (const s of talk.outline.sentences) await page.getByText(s).waitFor();
  await page.getByRole("button", { name: "Antworten ändern" }).click();
  await head.filter({ hasText: "Was soll anders sein?" }).waitFor();
  await page.getByRole("button", { name: "Neu beschreiben" }).click();

  // Round three, found again under the own games: a little more of one thing.
  await page.goto(`${site}/de/dashboard/games`);
  await page.getByRole("heading", { name: "Das wird dein Spiel" }).waitFor();
  const dial = talk.outline.dials[0];
  await page.getByRole("group", { name: dial.label }).getByRole("button", { name: "Mehr" }).click();
  await page.getByText(dial.more.changed).waitFor();
  await shot("talk-outline", 390);
  await shot("talk-outline-wide");
  await page.getByRole("button", { name: "Passt, so bauen" }).click();

  // Round four: one decision is fine, one is not, and something else is said in own words.
  await page.getByText(points[0].what).waitFor();
  assert.equal(await page.getByRole("button", { name: "Antworten ändern" }).count(), 0);
  assert.equal(await page.getByRole("heading", { name: "Mehr oder weniger davon?" }).count(), 0);
  const point = (p, name) => page.getByRole("group", { name: p.what }).getByRole("button", { name, exact: true });
  await point(points[0], "Passt").click();
  await page.getByRole("button", { name: "Passt, so bauen" }).waitFor();
  await point(points[1], "Anders").click();
  await page.getByLabel("Stimmt noch etwas nicht?").fill("Es soll immer Abend sein");
  await shot("talk-points", 390);
  await shot("talk-points-wide");
  await page.getByRole("button", { name: "Neu denken" }).click();
  await page.getByRole("heading", { name: "Das wird dein Spiel" }).waitFor({ state: "detached" });
  await done;

  const back = JSON.parse(readFileSync(heardFile, "utf8"));
  assert.deepEqual(back.map((b) => b.to), [1, 2, 3, 4]);
  // The rounds are recorded, so each answer is read against the round it belongs to.
  const first = said(heard({ ...talk, answers: {}, turned: {} }, back[0].answer));
  assert.ok(first.includes("Eine Katze schläft am Herd"));
  assert.ok(first.includes(one.options[1].say));
  assert.ok(said(heard(talk, back[2].answer)).some((s) => s.includes(dial.more.say)));
  assert.deepEqual(back[2].answer.turned, { [dial.id]: "more" });
  assert.deepEqual(back[3].answer.points, { cat: "yes", night: "no" });
  assert.equal(back[3].answer.say, "Es soll immer Abend sein");
});

const lime = Math.floor(Date.now() / 1000), monthLater = lime + 2592000;
/** An invoice as Stripe has written them since 2025. */
const invoice = (id, user, lines, more = {}) => ({
  id: "evt_" + id, type: "invoice.paid", created: lime,
  data: { object: {
    id, customer: "cus_c", currency: "eur", metadata: {}, parent: { subscription_details: { metadata: { user_id: user } } },
    lines: { has_more: false, data: lines.map((l, i) => ({
      id: `${id}_l${i}`, amount: l.amount, period: { start: l.from ?? lime, end: l.to ?? monthLater }, discount_amounts: [],
      taxes: [{ amount: Math.round(l.amount - l.amount / 1.19), tax_behavior: "inclusive" }], pricing: { price_details: { price: l.price } },
      parent: { subscription_item_details: { proration: Boolean(l.proration) } } })) },
    ...more,
  } },
});
const plain = (id, type, object) => ({ id, type, created: lime, data: { object } });
const subscribed = (id, user, plan, status = "active") => {
  const e = event(id, user, status);
  Object.assign(e.data.object, { id: "sub_c", customer: "cus_c" });
  e.data.object.items.data[0].price.lookup_key = `risebrick_${plan}_month`;
  return e;
};
const owned = (user) => JSON.parse(sb.db.as(user, "select my_credits();"));

test("credits: bought, allowed by the customer, used up, gone on with, and paid back", async () => {
  sb.db.sql("update plan_credits set active = true; update credit_policy set day_max_micro = 50000000, month_max_micro = 50000000; insert into credit_packs (id, credits, price_cents, active) values ('small', 500, 900, true);");
  const { prices, payments, disputes } = web.state.stripe;
  for (const [key, id, cents] of [["risebrick_starter_month", "price_s", 2900], ["risebrick_creator_month", "price_c", 4900], ["risebrick_pack_small", "price_p", 1000]]) prices.set(key, { id, unit_amount: cents, lookup_key: key });
  const before = page;
  const cora = await join_("cora@example.com");

  // The price is what the database says, and a plan with credits is bought by the month.
  await page.goto(`${site}/en/dashboard/billing`);
  await page.getByText("€29").first().waitFor();
  await page.getByText("1,000 credits a month").first().waitFor();
  assert.equal(await page.getByRole("button", { name: "Get Solo" }).count(), 0);
  await page.getByRole("button", { name: "Get Starter" }).click();
  await page.getByRole("dialog").locator("input[type=checkbox]").check();
  await page.getByRole("dialog").getByRole("button").last().click();
  await page.waitForURL("**paid=1");
  assert.equal(web.to("api.stripe.com", "/v1/checkout/sessions").at(-1).form["line_items[0][price]"], "price_s");

  const half = lime + 1296000;
  // The money comes before the subscription, and it comes twice.
  const first = invoice("in_c1", cora, [{ price: "price_s", amount: 2900, from: lime - 1296000, to: half }]);
  assert.equal((await signed(first)).status, 200);
  assert.equal((await signed(first)).status, 200);
  assert.equal((await signed(subscribed("evt_c1", cora, "starter"))).status, 200);
  assert.equal(owned(cora).available, 1000);
  assert.equal(web.to("api.stripe.com", "/v1/prices/price_s")[0].headers["stripe-version"], "2025-03-31.basil");
  // Money for something else is none of our business, a price we cannot look up is.
  prices.set("other", { id: "price_x", unit_amount: 500, lookup_key: "something_else" });
  assert.equal((await signed(invoice("in_x", cora, [{ price: "price_x", amount: 500 }]))).status, 200);
  assert.equal((await signed(invoice("in_y", cora, [{ price: "price_lost", amount: 2900 }]))).status, 500, "Stripe has to send it again");
  assert.equal(owned(cora).available, 1000);

  // Without a number nothing is started and nothing is taken.
  await page.goto(`${site}/en/dashboard/idea`);
  await page.getByText("we haven’t measured enough of them").waitFor();
  await page.locator("#idea").fill("Raise a village on the back of a whale");
  // Depending on the engine the questions come before the build or during it.
  const go = async () => {
    const send = page.locator("form button[type=submit]"), skip = page.getByRole("button", { name: "Build right away" });
    if (await skip.count()) return skip.click();
    await send.click();
    if (!app.env.ENGINE_ASKS) await skip.click();
  };
  await go();
  await page.getByText("Choose how many credits this build may use").waitFor();
  assert.deepEqual([owned(cora).available, owned(cora).held], [1000, 0]);
  await page.fill("#budget", "400");
  await shot("credits-allow");
  await shot("credits-allow-phone", 390);
  await go();
  await page.getByText("Waiting for a free slot").first().waitFor();
  const again = page.getByRole("button", { name: "Build right away" });
  if (await again.count()) assert.equal(await again.isDisabled(), true, "one click more is not one build more");
  assert.deepEqual([owned(cora).available, owned(cora).held], [600, 400]);

  // The engine asks before each request. What goes past the promise is refused by the database.
  const { job } = await (await api("claim", {})).json();
  assert.ok(job.budget > 3.7e6 && job.budget < 4.1e6, String(job.budget));
  const may = async (call, max, more = {}) => (await api("open", { id: job.id, call, max, role: "developer", phase: "build", model: "test", ...more })).json();
  assert.equal((await may("call-aaaa-1", 3_000_000)).ok, true);
  const bill = (call, cost_micro, more = {}) => api("close", { id: job.id, call, status: "settled", usage: { cost_micro, uncached_micro: cost_micro * 2, input: 1000, cache_read: 9000, output: 500, ...more } });
  assert.deepEqual(await (await bill("call-aaaa-1", 2_500_000)).json(), { ok: true });
  assert.deepEqual(await (await bill("call-aaaa-1", 2_500_000)).json(), { ok: false }, "one bill, once");
  const no = await may("call-aaaa-2", 3_000_000);
  assert.deepEqual([no.ok, no.reason], [false, "job_limit"]);
  assert.deepEqual(await (await api("finish", { id: job.id, ok: false, error: "credits_used", resumable: true, usd: 2.5 })).json(), { done: true });
  await page.getByText("credits for this build are used up").first().waitFor();
  // They got work for it that is kept, so what it really used is paid. The rest is back.
  assert.deepEqual([owned(cora).available, owned(cora).held], [750, 0]);

  await page.goto(`${site}/en/dashboard/games`);
  await page.getByText("Used 250 of 400 credits").waitFor();
  await shot("credits-go-on");
  await page.getByRole("link", { name: "Go on building" }).click();
  await page.getByText("Everything you asked for stays on the list").waitFor();
  await page.fill("#budget", "300");
  await page.getByRole("button", { name: "Build", exact: true }).click();
  await page.getByText("Waiting for a free slot").first().waitFor();
  const next = (await (await api("claim", {})).json()).job;
  assert.equal(next.change, true);
  assert.equal(next.prompt.split("\n")[0], job.prompt.split("\n")[0], "the same order, not a new one");
  // This time it fails because of us, and that is free.
  await api("open", { id: next.id, call: "call-bbbb-1", max: 1_000_000, role: "developer", phase: "build", model: "test" });
  await api("close", { id: next.id, call: "call-bbbb-1", status: "settled", usage: { cost_micro: 900_000, output: 5 } });
  await api("finish", { id: next.id, ok: false, error: "not_passed", usd: 0.9 });
  assert.equal(owned(cora).available, 750);

  await page.goto(`${site}/en/dashboard/games`);
  await page.getByRole("link", { name: "Go on building" }).waitFor();

  // More credits: refused while Stripe would take another price than the page shows.
  await page.goto(`${site}/en/dashboard/billing`);
  await page.getByText("Risebrick never buys more on its own").waitFor();
  await shot("credits-billing");
  await shot("credits-billing-phone", 390);
  const sessions = () => web.to("api.stripe.com", "/v1/checkout/sessions");
  const asked = sessions().length;
  const buy = page.getByRole("button", { name: /500 for €9/ });
  await buy.click();
  await page.getByText("This pack is not available right now").waitFor();
  assert.equal(sessions().length, asked);
  prices.get("risebrick_pack_small").unit_amount = 900;
  await buy.click();
  await page.waitForURL("**paid=1");
  assert.deepEqual([sessions().at(-1).form.mode, sessions().at(-1).form["invoice_creation[invoice_data][metadata][user_id]"]], ["payment", cora]);
  await signed(invoice("in_p", cora, [{ price: "price_p", amount: 900 }], { parent: null, metadata: { user_id: cora } }));
  assert.equal(owned(cora).available, 1250);

  // Up a plan in the middle of the month: the old line gives money back, the new one takes it.
  await signed(invoice("in_up", cora, [{ price: "price_s", amount: -1450, to: half, proration: true }, { price: "price_c", amount: 2450, to: half, proration: true }]));
  await signed(subscribed("evt_c2", cora, "creator"));
  const up = owned(cora).available;
  // 15 days of a month with 28 to 31 of them, from the difference between 1000 and 2000.
  assert.ok([28, 29, 30, 31].some((d) => up === 1250 + Math.floor(15000 / d)), String(up));

  // Money that goes back takes the credits with it, a part takes a part, and twice is once.
  payments.set("pi_p", ["in_p"]);
  await signed(plain("evt_r1", "charge.refunded", { amount_refunded: 900, payment_intent: "pi_p" }));
  await signed(plain("evt_r2", "charge.refunded", { amount_refunded: 900, payment_intent: "pi_p" }));
  assert.equal(owned(cora).available, up - 500);

  // A dispute closes building. How it ended is asked for, whatever order the messages come in.
  payments.set("pi_1", ["in_c1"]);
  disputes.set("dp_1", { id: "dp_1", status: "needs_response", payment_intent: "pi_1" });
  await signed(plain("evt_d1", "charge.dispute.created", { id: "dp_1" }));
  assert.throws(() => sb.db.as(cora, "select request_generation('key-dispute', 'Ein Spiel mit Walen', 'Wal', null, null, 100);"), /payment_disputed/);
  disputes.get("dp_1").status = "won";
  await signed(plain("evt_d2", "charge.dispute.closed", { id: "dp_1" }));
  await signed(plain("evt_d1", "charge.dispute.created", { id: "dp_1" }));
  assert.equal(owned(cora).available, up - 500);
  await page.goto(`${site}/en/dashboard/billing`);
  await page.getByText("Taken back because the payment was returned").first().waitFor();

  // A customer without credits sees nothing of all this, and cannot spend any.
  const other = await join_("dora@example.com");
  assert.equal(sb.db.as(other, "select my_credits() is null;"), "t");
  assert.equal((await page.request.get(`${site}/api/costs`)).status(), 404);
  page = before;
});

test("the cost page is for admins, sessions renew and end", async () => {
  await page.goto(`${site}/en/dashboard/costs`);
  assert.doesNotMatch(await page.locator("body").innerText(), /Unconfirmed/);
  // Asked politely, the server waits for the open page and may never end.
  app.kill("SIGKILL");
  await new Promise((r) => app.once("exit", r));
  start({ ...app.env, ADMIN_USER_IDS: anna });
  await up();
  await page.goto(`${site}/en/dashboard/costs`);
  await page.getByText("$0.25").first().waitFor();
  await page.getByText("This is not an invoice from the provider").waitFor();
  const numbers = await (await page.request.get(`${site}/api/costs?days=7`)).json();
  // Two requests, 3.40 dollars, nothing delivered with them. No price per game is made up.
  assert.deepEqual([numbers.total.calls, numbers.total.usd, numbers.usd_per_game, numbers.money.margin_eur], [2, 3.4, null, null]);
  assert.ok(numbers.money.net_eur > 0);
  await shot("costs");
  // Leave the site first, an open page loads its links in the background.
  await page.goto("about:blank");
  // An access token that has run out is replaced on the next page view.
  const name = (await page.context().cookies(site)).find((c) => c.name.endsWith("auth-token"));
  const raw = JSON.parse(Buffer.from(name.value.replace("base64-", ""), "base64url").toString());
  raw.expires_at = 1;
  await page.context().addCookies([{ ...name, value: "base64-" + Buffer.from(JSON.stringify(raw)).toString("base64url") }]);
  const before = sb.renewed;
  const jar = (await page.context().cookies(site)).map((c) => `${c.name}=${c.value}`).join("; ");
  assert.equal((await fetch(`${site}/en/dashboard/games`, { headers: { Cookie: jar } })).status, 200);
  assert.equal(sb.renewed - before, 1, "renewed once per page, the page reuses it");
  await page.goto(`${site}/en/dashboard/games`);
  await page.getByText("Pie Bay").first().waitFor();
  await page.locator("header button[aria-haspopup]").click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await page.waitForURL(`${site}/en`);
  await page.goto(`${site}/en/dashboard`);
  await page.waitForURL("**/en/login");
});
