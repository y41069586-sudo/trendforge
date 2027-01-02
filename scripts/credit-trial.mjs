// What 450 credits are good for: several orders of customers, what they really cost, and what a
// person thinks of the games without knowing any of it. 450 is an experiment. Nothing here touches
// the website or the plans, and every order runs in a database of its own on this machine.
//
//   npm run trial -- --rehearse                    a script answers instead of the paid service, costs nothing
//   npm run trial -- --check --ideas ideen.txt     what a paid run would do and what is missing, costs nothing
//   npm run trial -- --paid --ideas ideen.txt      real requests, only with the owner's approval for this sum and day
//   npm run trial -- --say "spiel-1 bilder 4 5 3 ja Worte" --in <folder>     a verdict, as often as needed
//   npm run trial -- --open --in <folder>          opens the key when every game has a verdict
//
// ideen.txt holds one order on each line. After " || " may stand what the customer wants changed
// once they have their game, paid out of the credits that are left.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { lay, missing as unjudged, open, parse, say, told } from "../engine/src/blind.ts";
import { mostUsd } from "../engine/src/ceiling.ts";
import { inDollar, tariffs } from "../engine/src/economics.ts";
import { settingsFor } from "../engine/src/routing.ts";
import { closeTo } from "../engine/src/whole.ts";
import { missing, offers, rehearse, run } from "./starter-benchmark.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
export const tariff = tariffs().find((t) => t.id === "starter-450");
/** The most one customer can cost: their credits and our reserve. In dollars, rounded up to a cent. */
export const each = Math.min(mostUsd, Math.ceil(inDollar(tariff.credits * tariff.perCredit + tariff.reserve, tariff) / 1e4) / 100);

/** One order on each line, with a change behind it or without. */
export const ordersOf = (text) =>
  text.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => {
    const [idea, change] = l.split("||").map((s) => s.trim());
    return { idea, ...(change ? { change } : {}) };
  });

/**
 * Empty when the owner has allowed exactly this: this many dollars for all orders together, on this
 * day or the next. An approval for the run of one customer does not open this one, nor the other way.
 */
export function lacking(env, orders, now = new Date()) {
  const [, usd, day] = /^trial-450-(\d{1,3})-usd:(\d{4}-\d\d-\d\d)$/.exec(env.RISEBRICK_TRIAL_APPROVED ?? "") ?? [];
  // The same key and tools as for one customer, and the same rule for the day.
  const out = missing({ ...env, RISEBRICK_BENCHMARK_APPROVED: day ? `starter-10-usd:${day}` : "" }, now).map((m) =>
    m.startsWith("RISEBRICK_BENCHMARK_APPROVED") ? "RISEBRICK_TRIAL_APPROVED has to be trial-450-<most USD for everything>-usd:<date of today>, set by the owner" : m);
  const worst = Math.round(each * orders.length * 100) / 100;
  if (!orders.length) out.push("--ideas has to name a file with one order on each line");
  else if (day && worst > Number(usd)) out.push(`${orders.length} orders may cost ${worst} USD, allowed are ${usd}`);
  for (const o of orders) if (o.idea.length < 20) out.push(`This is no order: "${o.idea}"`);
  return out;
}

/** What became of one customer, as the blind verdict needs it. */
const tried = (name, dir, idea, report, rehearsal) => ({
  name, dir, idea, rehearsal,
  delivered: report?.run.delivered.file ?? false,
  usd: report?.money.spent ?? 0, unclear: report?.money.unclear ?? 0,
  credits: { used: report?.run.credits.used ?? null, left: report?.run.credits.left ?? null },
  pictures: report?.run.pictures,
});

export async function trial({ base, orders, go, rehearsal }) {
  if (existsSync(join(base, "geheim"))) throw Error(`${base} holds a trial that is over`);
  mkdirSync(base, { recursive: true, mode: 0o700 });
  const all = [];
  for (const [i, o] of orders.entries()) {
    const name = `kunde-${i + 1}`, dir = join(base, name), file = join(dir, "report.json");
    console.log(`\n${name}: ${o.idea}`);
    // Somebody who starts again goes on with the next customer, nobody is paid for twice.
    const done = existsSync(file);
    try {
      if (!done) await go(o, dir);
    } catch (e) {
      console.error(`${name} broke off: ${e.message}`);
    }
    const report = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined;
    all.push(tried(name, dir, o.idea, report, rehearsal));
    writeFileSync(join(base, "stand.json"), JSON.stringify(all, null, 1));
  }
  const names = lay(base, all);
  console.log(names.length
    ? `\n${names.length} games wait for a blind verdict in ${join(base, "blind")}. bogen.md says how.`
    : "\nNo game was delivered, so there is nothing to judge. --open tells what it cost.");
  return all;
}

export function result(base) {
  const r = open(base, tariff);
  const text = told(r, tariff);
  writeFileSync(join(base, "ergebnis.json"), JSON.stringify(r, null, 1));
  writeFileSync(join(base, "ergebnis.md"), text);
  return { r, text };
}

/** Two customers, with a script in place of the paid service. */
export const practise = (base, orders) =>
  trial({
    base, orders, rehearsal: true,
    go: (o, dir) => rehearse(base, tariff.firstBuild, { dir, usd: each, tariff, idea: o.idea, change: o.change }),
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = { type: "string" }, flag = { type: "boolean" };
  const { values: v } = parseArgs({ options: { rehearse: flag, check: flag, paid: flag, open: flag, say: { type: "string", multiple: true }, ideas: text, in: text, strong: text, solid: text } });
  // Out of the environment at once, so nothing that is started from here gets it.
  const { RISEBRICK_API_KEY: key, ...env } = process.env;
  for (const n of ["RISEBRICK_API_KEY", "ANTHROPIC_API_KEY"]) delete process.env[n];
  const home = join(root, "engine/out/trial-450");
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  if (v.say || v.open) {
    if (!v.in) throw Error("--in has to name the folder of the trial");
    const base = resolve(v.in);
    if (v.say) {
      const left = say(base, v.say.map(parse));
      console.log(left.length ? `Written down. Still without a verdict: ${left.join(", ")}` : "Written down. Every game has a verdict, --open opens the key.");
    }
    if (v.open) console.log(result(base).text);
    else if (!v.say) console.log(unjudged(base).join("\n"));
  } else if (v.rehearse) {
    const idea = "A blind creature hunts by feeling steps on metal";
    await practise(join(home, "probe-" + stamp), [{ idea }, { idea }]);
  } else {
    if (!v.check && !v.paid) throw Error("Say --rehearse, --check, --paid, --say or --open");
    const orders = v.ideas ? ordersOf(readFileSync(v.ideas, "utf8")) : [];
    const lacks = lacking({ ...env, RISEBRICK_API_KEY: key }, orders);
    for (const o of orders) for (const hit of closeTo(o.idea, root)) lacks.push(`"${o.idea.slice(0, 60)}" is close to something known here, ${hit.path}: ${hit.text.slice(0, 120)}`);
    let settings, prices;
    if (!v.strong) lacks.push("--strong has to name the model for inventing and programming, --solid may name one for reading and walking");
    else if (key)
      try {
        const o = await offers(key);
        settings = settingsFor({ strong: v.strong, solid: v.solid ?? v.strong }, o.offered, o.prices);
        prices = new Map([v.strong, v.solid ?? v.strong].map((id) => [id, o.prices.get(id)]));
        console.table(Object.fromEntries(prices));
      } catch (e) {
        lacks.push("The free look at models and prices failed: " + e.message);
      }
    if (lacks.length) {
      console.error("Not started, nothing was spent:\n- " + lacks.join("\n- "));
      process.exitCode = 1;
    } else if (v.check) console.log(`Everything is there. --paid would spend at most ${each} USD on each of ${orders.length} orders, ${Math.round(each * orders.length * 100) / 100} USD together.`);
    else {
      // One approval is one folder and one money book for each customer, whoever starts again goes on in it.
      const base = join(home, env.RISEBRICK_TRIAL_APPROVED.replace(/[^\w-]/g, "-"));
      const plan = join(base, "auftrag.json");
      mkdirSync(base, { recursive: true, mode: 0o700 });
      // The approval was for these orders. Others need another one.
      if (existsSync(plan) && readFileSync(plan, "utf8") !== JSON.stringify(orders)) throw Error("This approval was used for other orders");
      writeFileSync(plan, JSON.stringify(orders));
      await trial({
        base, orders, rehearsal: false,
        go: (o, dir) => run({ kind: "paid", idea: o.idea, change: o.change, dir, key, settings, prices, allowed: tariff.firstBuild, usd: each, tariff }),
      });
    }
  }
}
