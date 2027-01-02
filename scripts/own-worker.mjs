// The machine that builds what is ordered on a real website, with the money of the owner.
// It runs on GitHub (.github/workflows/engine-worker.yml), because a cloud session cannot use a key of
// the Claude API. It takes orders for a while and then ends by itself.
//
//   node scripts/own-worker.mjs --secrets <file>     the file holds {key, token} and is deleted at once
//
// RISEBRICK_SITE says where the orders are. RISEBRICK_STRONG and RISEBRICK_SOLID name a model or only
// its family, then the newest with an official price is taken. Money is guarded as in starter-benchmark.mjs:
// by the credits in the database, by the meter of the engine and by engine/src/ceiling.ts.
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { ceiling, mostUsd } from "../engine/src/ceiling.ts";
import { remote } from "../engine/src/remote.ts";
import { newerThan, settingsFor } from "../engine/src/routing.ts";
import { offers } from "./model-offers.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

/** A whole name stays as it is. Of a family the newest that is offered and has a price. */
export function newest(name, offered, prices) {
  if (offered.includes(name)) return name;
  const family = offered.filter((id) => id.split("-").includes(name) && prices.has(id));
  const found = family.find((id) => !newerThan(id, family).length);
  if (!found) throw Error(`Nothing called ${name} is offered with a price`);
  return found;
}

/** Empty when the machine may start. */
export function lacking({ key, token, site, types }) {
  const out = [];
  if (!key) out.push("RISEBRICK_API_KEY is missing in the secrets of the repository");
  if (!token || token.length < 32) out.push("RISEBRICK_WORKER_TOKEN is missing in the secrets or shorter than 32 characters");
  if (!/^https:\/\/|^http:\/\/localhost:/.test(site ?? "")) out.push("RISEBRICK_SITE is missing in the variables of the repository");
  if (!types) out.push("RISEBRICK_TYPES is not set");
  return out;
}

/** The engine, which may only ask through the guard, and the one who takes orders for it. */
export function hire({ guard, settings, usd, env = {}, ...more }) {
  Object.assign(process.env, {
    RISEBRICK_EYES: "1", ...settings, RISEBRICK_API: guard.url, RISEBRICK_API_KEY: guard.password, RISEBRICK_PAID: "approved", RISEBRICK_RECORD: "1", RISEBRICK_CACHE: "1", ...env,
  });
  return remote({ usd, heartbeat: 5000, ...more });
}

/** Takes orders until the time is over. What is being built then is finished. */
export async function takeOrders(worker, { minutes, pause = 10_000, say = console.log }) {
  const end = Date.now() + minutes * 60_000;
  let done = 0, silent = 0;
  while (Date.now() < end) {
    try {
      // Only how many, never what: everybody can read this log.
      if (await worker.step()) say(`Order ${++done} is over`);
      silent = 0;
    } catch (e) {
      // A wrong password or address does not get better by asking again.
      if (e.cause === "final" || ++silent > 30) throw e;
      say("The website did not answer, trying again");
    }
    await new Promise((r) => setTimeout(r, pause));
  }
  return done;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: v } = parseArgs({ options: { secrets: { type: "string" } } });
  if (!v.secrets) throw Error("--secrets has to name a file with {key, token}");
  const { key, token } = JSON.parse(readFileSync(v.secrets, "utf8"));
  // Gone before anything is started that a game could run in.
  rmSync(v.secrets);
  const env = process.env;
  const lacks = lacking({ key, token, site: env.RISEBRICK_SITE, types: env.RISEBRICK_TYPES });
  if (lacks.length) {
    console.error("Not started, nothing was spent:\n- " + lacks.join("\n- "));
    process.exit(1);
  }
  const o = await offers(key);
  // The thrifty way is the usual one. RISEBRICK_FULL=1 gives every role the model it had before.
  const [strong, solid, light] = [env.RISEBRICK_STRONG || "opus", env.RISEBRICK_SOLID || "sonnet", ...(env.RISEBRICK_FULL === "1" ? [] : [env.RISEBRICK_LIGHT || "haiku"])].map((n) => newest(n, o.offered, o.prices));
  const usd = Math.min(mostUsd, Number(env.RISEBRICK_JOB_USD) || 0);
  if (!(usd > 0)) throw Error("RISEBRICK_JOB_USD has to say how many dollars this machine may spend until it ends");
  const base = join(root, "engine/out/own-worker");
  mkdirSync(base, { recursive: true, mode: 0o700 });
  const settings = settingsFor({ strong, solid, light }, o.offered, o.prices);
  const guard = await ceiling({ key, usd, dir: join(base, "money"), prices: new Map([strong, solid, light].filter(Boolean).map((id) => [id, o.prices.get(id)])) });
  const worker = hire({
    guard, usd, settings,
    // Apply the compact planning policy only to this isolated owner trial.
    env: env.RISEBRICK_SITE.replace(/\/$/, "") === "https://risebrick-owner-3ku7o9.netlify.app" && usd <= 5.52
      ? { RISEBRICK_COMPACT_PLAN: "1" } : {},
    site: env.RISEBRICK_SITE.replace(/\/$/, ""), token, name: `own-${Date.now().toString(36)}`, directory: join(base, "work"),
    hours: Number(env.RISEBRICK_JOB_HOURS) || 2.5,
  });
  const minutes = Number(env.RISEBRICK_OPEN_MINUTES) || 180;
  console.log(`Ready. Takes orders for ${minutes} minutes, at most ${usd} USD.`);
  try {
    console.log(`${await takeOrders(worker, { minutes })} orders in this time.`);
  } finally {
    worker.stop();
    await guard.close();
    const spent = guard.lines().filter((l) => l.state !== "refused").reduce((s, l) => s + l.usd, 0);
    console.log(`Spent at most ${spent.toFixed(2)} USD.`);
  }
}
