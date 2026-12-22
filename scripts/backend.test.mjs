// Runs the built website against a stand-in for Supabase and Stripe and clicks through it.
// `node --test scripts/backend.test.mjs`. Needs a local Postgres and Playwright.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { startSupabase } from "./fake-supabase.mjs";
import { remote } from "../engine/src/remote.ts";

const root = new URL("..", import.meta.url).pathname;
const { chromium } = createRequire(import.meta.url)("playwright");
const token = "worker-token-for-tests-".padEnd(48, "x"), whsec = "whsec_test";
const work = mkdtempSync(join(tmpdir(), "risebrick-site-"));
const port = 4300 + (process.pid % 500), site = `http://localhost:${port}`;
let sb, stripe, app, browser, page, orders = [];

before(async () => {
  sb = await startSupabase();
  sb.db.sql("update plan_limits set monthly_builds = 5 where plan = 'solo';");
  stripe = createServer(async (req, res) => {
    let raw = "";
    for await (const c of req) raw += c;
    orders.push({ path: req.url, auth: req.headers.authorization, form: Object.fromEntries(new URLSearchParams(raw)) });
    const body = req.url.startsWith("/v1/prices") ? { data: [{ id: "price_1" }] } : { url: `${site}/en/dashboard/billing?paid=1` };
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(body));
  });
  await new Promise((r) => stripe.listen(0, "127.0.0.1", r));
  // The connected site is a different build than the demo, so it gets its own folder.
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "app", "components", "lib", "public", "proxy.ts", "package.json", "tsconfig.json", "next.config.ts"], { cwd: root, encoding: "utf8" }).trim().split("\n");
  for (const f of files) if (existsSync(join(root, f))) cpSync(join(root, f), join(work, f));
  execFileSync("cp", ["-al", join(root, "node_modules"), join(work, "node_modules")]);
  const env = {
    ...process.env, ...sb.env, NODE_ENV: "production", SITE_URL: site, WORKER_TOKEN: token,
    STRIPE_API: `http://127.0.0.1:${stripe.address().port}`, STRIPE_SECRET_KEY: "sk_test", STRIPE_WEBHOOK_SECRET: whsec,
  };
  execFileSync("node_modules/.bin/next", ["build"], { cwd: work, env, stdio: ["ignore", "ignore", "inherit"] });
  start(env);
  await up();
  browser = await chromium.launch();
  page = await browser.newPage();
}, { timeout: 300000 });
function start(env) {
  app = spawn("node_modules/.bin/next", ["start", "-p", String(port)], { cwd: work, env, stdio: ["ignore", "ignore", "inherit"] });
  app.env = env;
}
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
  stripe?.close();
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
  return remote({ site, token, name, directory: join(work, "jobs"), job, heartbeat: 200 });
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
  const order = orders.find((o) => o.path === "/v1/checkout/sessions");
  assert.equal(order.form["subscription_data[metadata][user_id]"], anna);
  assert.equal(order.form.customer_email, "anna@example.com");
  assert.match(decodeURIComponent(orders[0].path), /lookup_keys\[0\]=risebrick_solo_/);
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
  await page.getByText("Waiting for a free slot").first().waitFor();
}

test("a build runs from click to file and only its owner gets it", async () => {
  await order("Throw a pie across the sea and collect crabs");
  const w = engine(`say({stage:"static"});await wait(3500);const f=base+"/game.rbxlx";writeFileSync(f,"<roblox>"+request.prompt+request.budgetUsd);say({status:"local-pass",file:f,checks:[{gate:"boot",ok:true}],notes:["Set by the sea."],cost:{usd:0,inputTokens:0}})`);
  assert.equal(await w.step(), true);
  const link = page.getByRole("link", { name: "Download file" });
  await link.waitFor();
  await page.getByText("Set by the sea.").waitFor();
  await page.getByText("not played by a person yet").waitFor();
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
  await page.getByText("Waiting for a free slot").first().waitFor();
  const { job } = await (await api("claim", {})).json();
  assert.match(job.prompt, /frozen bakery[\s\S]*Mechanic to use, everything else must be new:/);
  await api("finish", { id: job.id, ok: false });
});

test("the cost page is for admins, sessions renew and end", async () => {
  await page.goto(`${site}/en/dashboard/costs`);
  assert.doesNotMatch(await page.locator("body").innerText(), /Unconfirmed/);
  app.kill();
  await new Promise((r) => app.once("exit", r));
  start({ ...app.env, ADMIN_USER_IDS: anna });
  await up();
  await page.goto(`${site}/en/dashboard/costs`);
  await page.getByText("$0.25").first().waitFor();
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
  await page.getByText("Checked automatically on").first().waitFor();
  await page.locator("header button[aria-haspopup]").click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await page.waitForURL(`${site}/en`);
  await page.goto(`${site}/en/dashboard`);
  await page.waitForURL("**/en/login");
});
