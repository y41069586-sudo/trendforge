// One order of one Starter customer, from signing up to the downloaded game, on this machine.
//
//   npm run starter -- --rehearse       a script answers instead of the paid service, costs nothing
//                      --credits 100    the same with less, to see what happens when it is not enough
//   npm run starter -- --check          what a paid run would do and what is missing, costs nothing
//   npm run starter -- --paid           real requests, at most 10 USD, only with the owner's approval
//
// Nobody helps on the way: the idea goes into the form of the website, the worker of the product
// builds, and what comes out is kept as it is. Money is guarded three times, by the credits in the
// database, by the meter of the engine and by engine/src/ceiling.ts, which alone has the key.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statfsSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { ceiling, mostUsd } from "../engine/src/ceiling.ts";
import { judged, playFun } from "../engine/src/fun.ts";
import { heads } from "../engine/src/llm.ts";
import { Project, specOf } from "../engine/src/project.ts";
import { pricesFrom, settingsFor } from "../engine/src/routing.ts";
import { starterReport, tell } from "../engine/src/starter-report.ts";
import { closeTo, wholeOf } from "../engine/src/whole.ts";
import { hire } from "./own-worker.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
export const credits = 1000;
const rehearsed = "A blind creature hunts by feeling steps on metal";

/** Empty when the owner has allowed this very run. What they set is good for that day and the next. */
export function missing(env, now = new Date()) {
  const out = [];
  if (!env.RISEBRICK_API_KEY) out.push("RISEBRICK_API_KEY is not set in the environment");
  const [, day] = /^starter-10-usd:(\d{4}-\d\d-\d\d)$/.exec(env.RISEBRICK_BENCHMARK_APPROVED ?? "") ?? [];
  const age = day ? (now - new Date(day)) / 86_400_000 : NaN;
  if (!(age > -1 && age < 2)) out.push("RISEBRICK_BENCHMARK_APPROVED has to be starter-10-usd:<date of today>, set by the owner");
  if (!env.RISEBRICK_TYPES || !existsSync(env.RISEBRICK_TYPES)) out.push("RISEBRICK_TYPES does not point to the Roblox types, run scripts/setup-tools.sh");
  return out;
}

const freePort = () =>
  new Promise((done) => {
    const s = createServer().listen(0, () => {
      const { port } = s.address();
      s.close(() => done(port));
    });
  });

export async function offers(key) {
  const get = async (url, headers) => {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw Error(`${new URL(url).host} answered ${res.status}`);
    return res;
  };
  const [models, page] = await Promise.all([
    get("https://api.anthropic.com/v1/models?limit=100", heads(key)).then((r) => r.json()),
    get("https://platform.claude.com/docs/en/about-claude/pricing.md").then((r) => r.text()),
  ]);
  return { offered: models.data.map((m) => m.id), prices: pricesFrom(page) };
}

/** The limits of a plan that is only calculated with so far, for the database of one run. */
const limitsOf = (t) => `update plan_credits set credits = ${t.credits} where plan = 'starter'; update credit_policy set micro_eur_per_credit = ${t.perCredit},
  eur_per_usd_ppm = ${t.usd.eurPer}, margin_ppm = ${t.usd.buffer}, user_reserve_ppm = ${Math.floor((t.reserve * 1e6) / (t.credits * t.perCredit))};`;

/** letIn: credits from the owner by hand, without Stripe. tariff: another plan than the one of 1000 credits. change: what they want different once they have their game, for the credits that are left. */
export async function run({ kind, idea, dir, key, upstream, settings, prices, allowed = credits, usd = mostUsd, tariff, change, letIn }) {
  // The stand-ins need the packages of the website, the check above does not.
  const { chromium } = createRequire(import.meta.url)("playwright");
  const [{ invoice, localSite, signUp, subscription }, { languageOf }] = await Promise.all([
    import("./local-site.mjs"), import("../engine/src/interview.ts"),
  ]);
  const from = new Date().toISOString();
  const steps = [], shots = join(dir, "customer");
  mkdirSync(shots, { recursive: true, mode: 0o700 });
  const step = (what) => {
    steps.push({ at: new Date().toISOString(), what });
    console.log(steps.at(-1).at.slice(11, 19), what);
  };
  const guard = await ceiling({ key, dir: join(dir, "money"), usd, prices, upstream });
  let site, browser, worker, error;
  const out = { file: false, bytes: 0, says: "", changed: undefined };
  const work = join(dir, "work");
  const sql = (q) => site.sb.db.sql(q);
  const row = (q) => JSON.parse(sql(`select coalesce(row_to_json(x), '{}') from (${q}) x;`) || "{}");
  let user, job;
  try {
    site = await localSite({
      port: await freePort(),
      env: { ENGINE_ASKS: "1" },
      // The proposal of the owner, switched on here only. The limits are those of this one run.
      prepare: (db) => db.sql(`${letIn ? "" : "update plan_credits set active = true;"} update credit_policy set day_max_micro = ${Math.round(usd * 1e6)}, month_max_micro = ${Math.round(usd * 1e6)}; ${tariff ? limitsOf(tariff) : ""}`),
    });
    const de = languageOf(idea) === "de", lang = de ? "de" : "en";
    browser = await chromium.launch();
    const page = await (await browser.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true })).newPage();
    let n = 0;
    const shot = (name) => page.screenshot({ path: join(shots, `${String(++n).padStart(2, "0")}-${name}.png`), fullPage: true }).catch(() => {});

    user = await signUp(page, site, "starter@example.com");
    step("signed up as an adult and confirmed the address");
    if (letIn) {
      site.sb.db.server(`select open_test('starter@example.com', ${letIn}, ${usd}, 'first');`);
      await page.goto(`${site.site}/en/dashboard/billing`);
      // They see their credits, and nothing that could be bought.
      await page.locator("main").getByText(`${letIn}`, { exact: false }).first().waitFor();
      if (await page.getByRole("button", { name: /^(Get|Switch to) / }).count()) throw Error("Something is for sale");
      await page.waitForTimeout(1000);
      await shot("checkout");
      step(`let in by the owner with ${letIn} credits`);
    } else {
      site.web.state.stripe.prices.set("risebrick_starter_month", { id: "price_s", unit_amount: 2900, lookup_key: "risebrick_starter_month" });
      await page.goto(`${site.site}/en/dashboard/billing`);
      await page.getByRole("button", { name: "Get Starter" }).click();
      await page.getByRole("dialog").locator("input[type=checkbox]").check();
      await shot("checkout");
      await page.getByRole("dialog").getByRole("button").last().click();
      await page.waitForURL("**paid=1");
      const now = Math.floor(Date.now() / 1000);
      for (const e of [
        invoice("in_1", user, [{ price: "price_s", amount: 2900 }], { from: now - 60, to: now + 30 * 86400 }),
        subscription("evt_1", user, "active", { key: "risebrick_starter_month", sub: "sub_c", customer: "cus_c" }),
      ])
        if ((await site.signed(e)).status !== 200) throw Error("The subscription was not accepted");
      step("bought Starter for 29 euros, played by the stand-in for Stripe, no money moved");
    }

    // From here on the engine may ask, and only through the guard.
    worker = hire({
      guard, settings, usd, site: site.site, token: site.token, name: "starter-" + process.pid,
      directory: work, keep: true, listen: 1000, env: kind === "rehearsal" ? { RISEBRICK_EYES: process.env.RISEBRICK_EYES ?? "0" } : {},
    });
    // Somebody who leaves everything open. Every word more would be help.
    const decide = page.getByRole("button", { name: de ? "Rest entscheidest du" : "You decide the rest" });
    const agree = page.getByRole("button", { name: de ? "Passt, so bauen" : "Yes, build this" });
    const latest = () => row(`select id, status, stage, error, report from generations where user_id = '${user}' order by created_at desc limit 1`);
    /** One order from the field on the page to the file, or to the words why there is none. */
    const order = async (where, text, most, name) => {
      await page.goto(`${site.site}/${lang}/dashboard/idea${where}`);
      await page.locator("#idea").fill(text);
      await page.fill("#budget", String(most));
      await shot(name);
      await page.locator("form button[type=submit]").click();
      let done = false;
      const building = (async () => {
        for (let i = 0; i < 60; i++) {
          if (await worker.step()) return;
          await new Promise((r) => setTimeout(r, 1000));
        }
        throw Error("The order never reached the worker");
      })().finally(() => (done = true));
      building.catch(() => {});
      step("ordered: " + text);
      let was = "", looked = 0;
      while (!done) {
        for (const [button, what] of [[decide, "questions"], [agree, "outline"]])
          if (await button.isEnabled({ timeout: 200 }).catch(() => false)) {
            await shot(what);
            await button.click({ timeout: 5000 }).catch(() => {});
            step(what === "questions" ? "was asked and left the answers to Risebrick" : "agreed to what Risebrick is going to build");
            await page.waitForTimeout(1500);
          }
        const s = latest();
        if (s.stage && s.stage !== was) step(`sees "${(was = s.stage)}"`);
        if (Date.now() - looked > 120_000) {
          looked = Date.now();
          await shot("building");
        }
        await page.waitForTimeout(700);
      }
      await building;
      const now = latest();
      await page.waitForTimeout(6000);
      await shot("end");
      await page.goto(`${site.site}/${lang}/dashboard/games`);
      await page.waitForLoadState("networkidle").catch(() => {});
      await shot("games");
      out.says = (await page.locator("main").innerText()).slice(0, 4000);
      const link = page.locator(`a[href="/api/builds/${now.id}/file"]`).first();
      if (!(await link.count())) {
        step(`got no game: ${now.error ?? now.status}`);
        return { ...now, file: false };
      }
      const [file] = await Promise.all([page.waitForEvent("download"), link.click()]);
      await file.saveAs(join(dir, "game.rbxlx"));
      step("downloaded the game");
      return { ...now, file: true };
    };
    job = await order("", idea, allowed, "order");
    out.file = job.file;
    const left = () => row(`select coalesce(sum(available), 0)::int as left from credit_ledger where user_id = '${user}'`).left;
    if (change && job.file && left() >= 100) {
      const again = await order(`?build=${job.id}`, change, left(), "change");
      // A change that fails leaves them the game they had.
      out.changed = again.file;
      if (again.file) job = again;
    } else if (change) out.changed = false;
    if (out.file) out.bytes = readFileSync(join(dir, "game.rbxlx")).length;
  } catch (e) {
    error = e;
    step("the run broke off: " + e.message);
  }

  // What is there is judged and kept, however it ended.
  const project = job?.id ? join(work, job.id, "project") : undefined;
  const there = project && Project.exists(project) ? Project.open(project) : undefined;
  let whole, played;
  if (there?.best) {
    whole = wholeOf(there.book, { digest: there.best.digest, files: there.filesAt(there.best.n) });
    if (out.file)
      try {
        const result = judged(await playFun(join(dir, "game.rbxlx"), specOf(there.filesAt(there.best.n))));
        writeFileSync(join(dir, "played.json"), JSON.stringify(result, null, 1));
        played = { worst: result.weak.map((w) => w.text) };
      } catch (e) {
        played = { worst: [], error: e.message };
      }
  }
  const tables = {};
  let database = { calls: 0, usd: 0, unresolved: 0 }, wallet = {}, used = {};
  if (site && user) {
    for (const t of ["generations", "generation_runs", "credit_payments", "credit_grants", "credit_ledger", "credit_jobs", "provider_calls"])
      tables[t] = JSON.parse(sql(`select coalesce(json_agg(x), '[]') from ${t} x;`));
    const calls = tables.provider_calls;
    database = {
      calls: calls.length,
      usd: calls.reduce((s, c) => s + (c.cost_micro ?? 0), 0) / 1e6,
      unresolved: calls.filter((c) => c.status === "open" || c.status === "unresolved").length,
    };
    wallet = row(`select coalesce(sum(available), 0)::int as left from credit_ledger where user_id = '${user}'`);
    // Whatever they allowed and paid, the first order and the change together.
    const jobs = tables.credit_jobs;
    used = { held: jobs[0]?.held, charged: jobs.length ? jobs.reduce((n, j) => n + (j.charged ?? 0), 0) : undefined };
    writeFileSync(join(dir, "database.json"), JSON.stringify(tables, null, 1));
  }
  worker?.stop();
  await browser?.close();
  await guard.close();
  site?.stop();
  const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }).trim();
  const report = starterReport(
    {
      kind, idea, from, to: new Date().toISOString(), limitUsd: usd, steps, delivered: out, database, whole, played,
      commit: git("rev-parse", "--short", "HEAD"), changed: git("status", "--porcelain", "--untracked-files=no") !== "",
      credits: { authorized: used.held ?? allowed, used: used.charged ?? null, left: wallet.left ?? null },
    },
    guard.lines(), prices, project,
  );
  if (tariff) report.tariff = tariff.id;
  if (there) report.run.pictures = join(project, "pictures");
  writeFileSync(join(dir, "report.json"), JSON.stringify(report, null, 1));
  writeFileSync(join(dir, "bericht.md"), tell(report) + "\n");
  const parts = dirname(dir);
  execFileSync("tar", ["-czf", dir + ".tar.gz", "-C", parts, relative(parts, dir)]);
  console.log(`\n${dir}/bericht.md\n${dir}.tar.gz`);
  if (error) throw error;
  return report;
}

/** The whole way with a script in place of the paid service. more: what run() takes besides. */
export async function rehearse(out, allowed = credits, more = {}) {
  const { pretend } = await import("../engine/fixtures/developer/service.ts");
  const service = await pretend();
  const dir = more.dir ?? join(out, "probe-" + new Date().toISOString().replace(/\D/g, "").slice(0, 14));
  const price = { input: 4, output: 20, write: 5, read: 0.2, writeHour: 8 };
  try {
    const report = await run({
      kind: "rehearsal", idea: rehearsed, dir, key: "nothing", upstream: service.url, prices: new Map([["script", price]]), allowed,
      settings: { RISEBRICK_MODEL: "script", RISEBRICK_INPUT_USD: "4", RISEBRICK_OUTPUT_USD: "20", RISEBRICK_CACHE_WRITE_USD: "5", RISEBRICK_CACHE_READ_USD: "0.2", RISEBRICK_CACHE_WRITE_HOUR_USD: "8", RISEBRICK_MODELS: "", RISEBRICK_LOOK: "off" },
      ...more, dir,
    });
    return { dir, report };
  } finally {
    service.stop();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { rehearse: { type: "boolean" }, check: { type: "boolean" }, paid: { type: "boolean" }, idea: { type: "string" }, strong: { type: "string" }, solid: { type: "string" }, out: { type: "string" }, credits: { type: "string" } } });
  // Out of the environment at once, so nothing that is started from here gets it.
  const { RISEBRICK_API_KEY: key, ...env } = process.env;
  for (const n of ["RISEBRICK_API_KEY", "ANTHROPIC_API_KEY"]) delete process.env[n];
  const out = resolve(values.out ?? join(root, "engine/out/starter"));
  if (values.rehearse) await rehearse(out, Number(values.credits ?? credits));
  else {
    if (!values.check && !values.paid) throw Error("Say --rehearse, --check or --paid");
    const lacks = missing({ ...env, RISEBRICK_API_KEY: key });
    const idea = (values.idea ? readFileSync(values.idea, "utf8") : (env.RISEBRICK_BENCHMARK_IDEA ?? "")).trim();
    if (idea.length < 20) lacks.push("RISEBRICK_BENCHMARK_IDEA has to hold the idea of the customer, one sentence");
    else for (const hit of closeTo(idea, root)) lacks.push(`This idea is close to something known here, ${hit.path}: ${hit.text.slice(0, 120)}`);
    const disk = statfsSync(root);
    if (disk.bavail * disk.bsize < 2e9) lacks.push("Less than 2 GB of disk are left");
    let settings, prices;
    if (!values.strong) lacks.push("--strong has to name the model for inventing and programming, --solid may name one for reading and walking");
    else if (key)
      try {
        const o = await offers(key);
        settings = settingsFor({ strong: values.strong, solid: values.solid ?? values.strong }, o.offered, o.prices);
        prices = new Map([values.strong, values.solid ?? values.strong].map((id) => [id, o.prices.get(id)]));
        console.table(Object.fromEntries(prices));
      } catch (e) {
        lacks.push("The free look at models and prices failed: " + e.message);
      }
    // One approval is one limit: whoever starts again goes on in the same money book.
    const dir = join(out, (env.RISEBRICK_BENCHMARK_APPROVED ?? "none").replace(/[^\w-]/g, "-"));
    if (lacks.length) {
      console.error("Not started, nothing was spent:\n- " + lacks.join("\n- "));
      process.exitCode = 1;
    } else if (values.check) console.log(`Everything is there. --paid would spend at most ${mostUsd} USD and ${credits} credits on:\n${idea}`);
    else {
      if (existsSync(join(dir, "report.json"))) {
        // The earlier attempt stays whole, the money book moves on with us.
        const old = `${dir}-${readFileSync(join(dir, "report.json"), "utf8").match(/"from": "([\d-]+)T([\d:]+)/)?.slice(1).join("-").replaceAll(":", "") ?? Date.now()}`;
        cpSync(dir, old, { recursive: true });
        for (const f of ["report.json", "bericht.md", "customer", "work", "game.rbxlx", "played.json", "database.json"]) rmSync(join(dir, f), { recursive: true, force: true });
      }
      await run({ kind: "paid", idea, dir, key, settings, prices });
    }
  }
}
