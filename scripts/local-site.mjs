// The built website with its real database rules on this machine, and stand-ins for Supabase,
// Stripe, Roblox and Resend. For tests and for trial runs, never for real accounts.
import { execFileSync, spawn } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServices } from "./fake-services.mjs";
import { startSupabase } from "./fake-supabase.mjs";

const root = new URL("..", import.meta.url).pathname;

export async function localSite({ port, secrets = {}, env: more = {}, prepare }) {
  const site = `http://localhost:${port}`;
  const token = secrets.token ?? randomBytes(32).toString("hex");
  const whsec = secrets.whsec ?? "whsec_" + randomBytes(12).toString("hex");
  const work = mkdtempSync(join(tmpdir(), "risebrick-site-"));
  const sb = await startSupabase();
  prepare?.(sb.db);
  const web = await startServices();
  web.state.stripeReturn = `${site}/en/dashboard/billing?paid=1`;
  // The connected site is a different build than the demo, so it gets its own folder.
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "app", "components", "lib", "public", "proxy.ts", "package.json", "tsconfig.json", "next.config.ts", "engine/src", "engine/research"], { cwd: root, encoding: "utf8" }).trim().split("\n");
  for (const f of files) if (existsSync(join(root, f))) cpSync(join(root, f), join(work, f));
  execFileSync("cp", ["-al", join(root, "node_modules"), join(work, "node_modules")]);
  const env = {
    ...process.env, ...sb.env, NODE_ENV: "production", SITE_URL: site, WORKER_TOKEN: token,
    STRIPE_SECRET_KEY: "sk_test", STRIPE_WEBHOOK_SECRET: whsec, RESEND_API_KEY: "re_test",
    ROBLOX_CLIENT_ID: "client", ROBLOX_CLIENT_SECRET: "client-secret", ROBLOX_TOKEN_KEY: randomBytes(32).toString("base64"),
    ...more,
  };
  execFileSync("node_modules/.bin/next", ["build"], { cwd: work, env, stdio: ["ignore", "ignore", "inherit"] });
  let stopped = false;
  const self = {
    sb, web, site, token, whsec, work, app: undefined,
    /** Starts the website, also once more with other settings. */
    start(env) {
      const app = spawn("node_modules/.bin/next", ["start", "-p", String(port)], {
        cwd: work, stdio: ["ignore", "pipe", "inherit"],
        env: { ...env, STANDIN: web.url, NODE_OPTIONS: `--import ${join(root, "scripts/standin-fetch.mjs")}` },
      });
      app.env = env;
      app.stdout.resume();
      return (self.app = app);
    },
    async up() {
      for (let i = 0; i < 100; i++) {
        if (await fetch(site + "/en/login").then((r) => r.ok, () => false)) return;
        await new Promise((r) => setTimeout(r, 200));
      }
      throw Error("The site did not start");
    },
    /** A message from Stripe, signed like a real one. */
    signed(event, at = Date.now(), secret = whsec) {
      const body = JSON.stringify(event), t = Math.floor(at / 1000);
      return fetch(`${site}/api/stripe/webhook`, { method: "POST", body, headers: { "stripe-signature": `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}` } });
    },
    stop() {
      if (stopped) return;
      stopped = true;
      self.app?.kill();
      web.stop();
      sb.stop();
      rmSync(work, { recursive: true, force: true });
    },
  };
  // Whoever breaks off must not leave a website behind that the next one talks to.
  process.once("exit", () => self.stop());
  self.start(env);
  await self.up();
  return self;
}

const cents = (amount) => Math.round(amount - amount / 1.19);
/** An invoice as Stripe has written them since 2025. */
export const invoice = (id, user, lines, { from, to }, more = {}) => ({
  id: "evt_" + id, type: "invoice.paid", created: Math.floor(Date.now() / 1000),
  data: { object: {
    id, customer: "cus_c", currency: "eur", metadata: {}, parent: { subscription_details: { metadata: { user_id: user } } },
    lines: { has_more: false, data: lines.map((l, i) => ({
      id: `${id}_l${i}`, amount: l.amount, period: { start: l.from ?? from, end: l.to ?? to }, discount_amounts: [],
      taxes: [{ amount: cents(l.amount), tax_behavior: "inclusive" }], pricing: { price_details: { price: l.price } },
      parent: { subscription_item_details: { proration: Boolean(l.proration) } } })) },
    ...more,
  } },
});
/** Stripe says how a subscription is doing. */
export const subscription = (id, user, status, { key = "risebrick_solo_month", sub = "sub_1", customer = "cus_1", type = "updated", created = Date.now() } = {}) => ({
  id, type: "customer.subscription." + type, created: Math.floor(created / 1000),
  data: { object: { id: sub, customer, status, cancel_at_period_end: false, metadata: { user_id: user }, items: { data: [{ current_period_end: Math.floor(Date.now() / 1000) + 2e6, price: { lookup_key: key } }] } } },
});
/** A new customer goes through the sign-up of the website. */
export async function signUp(page, { site, sb }, email) {
  await page.goto(`${site}/en/signup`);
  await page.fill("#email", email);
  await page.fill("#password", "correct horse battery");
  await page.click("form:has(#email) button[type=submit]");
  if (sb.mails.at(-1)?.to === email) throw Error("without the 18+ box nothing is sent");
  await page.check("input[type=checkbox]");
  await page.click("form:has(#email) button[type=submit]");
  await page.getByText("We sent you a link").waitFor();
  const { hash } = sb.mails.at(-1);
  await page.goto(`${site}/api/auth/callback?token_hash=${hash}&type=email&next=/en/dashboard`);
  await page.waitForURL("**/en/dashboard");
  return sb.users.get(email).id;
}
