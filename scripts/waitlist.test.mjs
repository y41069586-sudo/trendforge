// Run with Node 22.15+ using node --test scripts/waitlist.test.mjs.
// No live contacts or API calls. Resolve the same @/ alias as Next.js.
import { registerHooks } from "node:module";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) return next(new URL("../" + specifier.slice(2) + ".ts", import.meta.url).href, context);
    return next(specifier, context);
  },
});
const { POST } = await import("../app/api/waitlist/route.ts");
const { GET } = await import("../app/api/waitlist/confirm/route.ts");
const { createConfirmToken } = await import("../lib/email/token.ts");
const email = "test+one@example.com";
const segment = randomUUID();
process.env.RESEND_WAITLIST_SEGMENT_ID = segment;
process.env.RESEND_API_KEY = randomUUID();
process.env.WAITLIST_NOTIFY_TO = "owner@example.com";
delete process.env.WAITLIST_SECRET;

function signup(input = {}) {
  return POST(new Request("https://example.com/api/waitlist", {
    method: "POST",
    body: JSON.stringify({ email, adult: true, locale: "en", plan: "studio", ...input }),
  }));
}

function simulate(t, ...responses) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const path = new URL(url).pathname;
    calls.push({
      path, method: init.method, key: init.headers["Idempotency-Key"],
      body: init.body && JSON.parse(init.body),
    });
    const [status, data] = responses.shift();
    return Response.json(data ?? {}, { status });
  });
  t.after(() => {
    assert.equal(responses.length, 0);
    t.mock.restoreAll();
  });
  return calls;
}
const contact = { id: "contact", unsubscribed: false };
const added = [[404], [201, { id: "created" }], [200], [200]];

for (const locale of ["en", "de"]) {
  test("direct signup, branded welcome and owner notice in " + locale, async (t) => {
    const calls = simulate(t, ...added);
    assert.equal((await signup({ locale, email: "  TEST+one@Example.COM  " })).status, 200);
    assert.deepEqual(calls.map(c => c.path), ["/contacts/test%2Bone%40example.com", "/contacts", "/emails", "/emails"]);
    assert.deepEqual(calls[1].body, { email, segments: [{ id: segment }] });
    const [welcome, notice] = calls.slice(2);
    assert.ok(welcome.key && notice.key && welcome.key !== notice.key);
    assert.deepEqual(welcome.body.to, [email]);
    assert.match(welcome.body.subject, locale === "de" ? /Du stehst/ : /You’re on/);
    assert.match(welcome.body.html, /risebrick.com\/email\/icon.png/);
    assert.match(welcome.body.html, /mailto:contact@risebrick.com/);
    assert.doesNotMatch(welcome.body.html + welcome.body.text, /confirm|bestätig|[?&]t=/i);
    assert.deepEqual(notice.body.to, [process.env.WAITLIST_NOTIFY_TO]);
    assert.equal(notice.body.reply_to, email);
    assert.match(notice.body.text, /Studio/);
  });
}
test("invalid addresses, missing age and honeypots make no calls", async t => {
  const calls = simulate(t);
  assert.equal((await signup({ adult: false })).status, 400);
  assert.equal((await signup({ email: "wrong" })).status, 400);
  assert.equal((await signup({ website: "bot" })).status, 200);
  assert.equal(calls.length, 0);
});
test("existing membership does not repeat either message", async t => {
  const calls = simulate(t, [200, contact], [200, { data: [{ id: segment }] }]);
  assert.equal((await signup()).status, 200);
  assert.deepEqual(calls.map(c => c.method), ["GET", "GET"]);
});
test("existing contact can join once, without changing global subscription", async t => {
  const calls = simulate(t, [200, contact], [200, { data: [] }], [201], [200], [200]);
  assert.equal((await signup()).status, 200);
  assert.equal(calls[2].path, "/contacts/contact/segments/" + segment);
  assert.equal(calls[2].method, "POST");
});
test("global opt-out stays in place", async t => {
  const calls = simulate(t, [200, { ...contact, unsubscribed: true }]);
  assert.equal((await signup()).status, 400);
  assert.equal(calls.length, 1);
});
test("failed storage cannot produce a welcome", async t => {
  const calls = simulate(t, [404], [422], [404]);
  t.mock.method(console, "error", () => {});
  assert.equal((await signup()).status, 502);
  assert.ok(calls.every(c => c.path !== "/emails"));
});
test("a failed welcome retries with the same key and keeps the signup", async t => {
  const calls = simulate(t, [404], [201, { id: "created" }], [503], [200], [503]);
  t.mock.method(console, "error", () => {});
  assert.equal((await signup()).status, 200);
  assert.equal(calls.length, 5);
  assert.equal(calls[2].key, calls[4].key);
  assert.deepEqual(calls[3].body.to, [process.env.WAITLIST_NOTIFY_TO]);
});
test("legacy links remain valid and redirect without forwarding their tokens", async t => {
  const calls = simulate(t, ...added);
  process.env.WAITLIST_SECRET = randomUUID();
  const token = createConfirmToken(email, "studio");
  const open = value => GET(new Request("https://example.com/api/waitlist/confirm?lang=en&t=" + value));
  assert.match((await open(token + "bad")).headers.get("location"), /abgelaufen/);
  assert.equal(calls.length, 0);
  assert.equal((await open(token)).headers.get("location"), "/en/warteliste/bestaetigt?ok=1");
  assert.equal(calls.length, 4);
});
test("skill page signup sends the file link and tells the owner the source", async t => {
  const calls = simulate(t, ...added);
  assert.equal((await signup({ source: "skill-cake" })).status, 200);
  assert.match(calls[2].body.html + calls[2].body.text, /risebrick\.com\/skill\/roblox-game\.zip/);
  assert.match(calls[3].body.text, /Quelle: skill-cake/);
  assert.match(calls[3].body.subject, /über den Skill/);
  assert.match(calls[3].body.html, /Kuchen-Video/);
});
test("someone already on the list still gets the skill file, but only on the skill page", async t => {
  const calls = simulate(t, [200, contact], [200, { data: [{ id: segment }] }], [200], [200, contact], [200, { data: [{ id: segment }] }]);
  assert.equal((await signup({ source: "skill" })).status, 200);
  assert.deepEqual(calls[2].body.to, [email]);
  assert.match(calls[2].body.html, /risebrick\.com\/skill\/roblox-game\.zip/);
  assert.equal((await signup()).status, 200);
  assert.equal(calls.length, 5);
});
test("a strange source is ignored and normal signups get no file", async t => {
  const calls = simulate(t, ...added);
  assert.equal((await signup({ source: "<b>x</b>" })).status, 200);
  assert.doesNotMatch(calls[2].body.html, /roblox-game/);
  assert.doesNotMatch(calls[3].body.text + calls[3].body.html, /Quelle|<b>x/);
});
