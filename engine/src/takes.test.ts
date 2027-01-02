import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { Concept } from "./concept.ts";
import {
  chooseTake,
  count,
  playTake,
  provenOf,
  type Take,
  weakIn,
} from "./takes.ts";

const dice =
  "local function dice(s) s.n = (s.n * 1103515245 + 12345) % 2147483648 return s.n / 2147483648 end\n";
/** Push a sled up while a gust comes, let go in time: early and exact hands win. */
const good =
  dice +
  `return {
  start = function(seed) local s = { n = seed * 7919 + 13, t = 0, high = 0, wind = 0, x = 0, lost = 0 } s.next = 2 + dice(s) * 2 s.side = if dice(s) < 0.5 then -1 else 1 return s end,
  step = function(s, input, dt, say)
    s.t += dt
    if (input.act or math.abs(input.x) > 0.3) and not s.moved then s.moved = true say("grip") end
    s.x = math.clamp(s.x + input.x * dt * 3, -1, 1)
    if s.t > s.next and s.wind <= 0 then s.wind = 0.5 + dice(s) * 0.7 s.side = if dice(s) < 0.5 then -1 else 1 say(if s.side < 0 then "left" else "right") s.hit = false s.wait = 0.55 end
    if s.wind > 0 then
      s.wait -= dt
      if s.wait <= 0 then
        s.wind -= dt
        if input.act and s.x * s.side < 0.35 and not s.hit then s.hit = true s.high = math.max(0, s.high - 9) s.lost += 1 say("slip") end
        if s.wind <= 0 then s.next = s.t + 0.8 + dice(s) * 2.4 say(if s.hit then "calm" else "clean") if not s.hit then s.high += 3 end end
      end
    end
    if input.act then local was = s.high s.high += dt * 2.2 if math.floor(was / 4) ~= math.floor(s.high / 4) then say("step") end end
  end,
  best = function(s) local x = 0 if s.wind > 0 then x = math.clamp((s.side * 0.9 - s.x) * 4, -1, 1) else x = math.clamp(-s.x * 4, -1, 1) end return { x = x, act = s.wind <= 0 or s.x * s.side > 0.4 } end,
  score = function(s) return s.high end,
  over = function(s) return s.t > 40 or s.high > 90 end,
}`;
/** Holding one button is all there is. */
const dull =
  "return { start = function(seed) return { t = 0, high = 0 } end, step = function(s, input, dt, say) s.t += dt if input.act then s.high += dt say('up') end end, best = function() return { act = true } end, score = function(s) return s.high end, over = function(s) return s.t > 20 end } -- " +
  "x".repeat(60);
const take = (name: string, code: string): Take => ({
  name,
  hands: "Push the sled with the button, lean against the wind with the stick",
  answer: "The sled creaks, the wind howls from one side, snow flies",
  grows: "One hears the gust earlier and leans before it comes",
  other: "Leaning against something one can hear coming",
  code,
});

test("a toy with something to learn stands, holding a button does not", async () => {
  const dir = mkdtempSync(join(tmpdir(), "take-"));
  const numbers = count(await playTake(good, join(dir, "a.json")));
  assert.deepEqual(weakIn(numbers), [], JSON.stringify(numbers));
  assert.ok(numbers.skill.practised > numbers.skill.beginner);
  const flat = weakIn(count(await playTake(dull, join(dir, "b.json"))));
  assert.match(flat.join("\n"), /Nobody gets better at it/);
  assert.match(flat.join("\n"), /run in only \d+ different ways/);
  assert.match(flat.join("\n"), /only 1 answers/);
});

const concept = {
  core: { action: "Push a sled uphill", feels: "brave" },
  special: "The wind",
  mood: "cold",
} as unknown as Concept;
test("a beginner wins a little at first, or the toy is too hard", () => {
  const n = (beginner: number) =>
    weakIn({
      skill: { idle: 0, random: 0.05, beginner, practised: 0.6, master: 1 },
      answer: 0.3,
      silent: 1,
      courses: 18,
      seconds: 30,
      kinds: ["a", "b", "c", "d"],
    } as Parameters<typeof weakIn>[0]).join();
  assert.match(n(0.08), /reaches only 0\.08/);
  assert.doesNotMatch(n(0.2), /reaches only/);
});

test("weak versions come back with numbers, a standing one is taken with a reason", async () => {
  const asked: Record<string, unknown>[] = [];
  const answers = [
    { takes: [take("One", dull), take("Two", dull), take("Three", good)] },
    { takes: [take("One", good), take("Two", dull), take("Three", good)] },
  ];
  const { tried, chosen, because } = await chooseTake({
    concept,
    said: ["A sled game"],
    dir: mkdtempSync(join(tmpdir(), "take-")),
    ask: async (agent, data) => {
      asked.push({ agent, ...(data as object) });
      return agent === "tinker"
        ? answers.shift()
        : {
            take: "Three",
            because: "Leaning into the gust is the brave part of this game",
          };
    },
  });
  assert.equal(chosen?.name, "Three");
  assert.match(because, /brave part/);
  assert.equal(tried.filter((t) => t.weak.length).length, 1);
  assert.match(
    (asked[1].findings as string[]).join("\n"),
    /Version 1 \(One\): .*Nobody gets better/,
  );
  // What fell through is no choice, and nobody judges by reading code.
  const offered = asked[2].versions as { name: string }[];
  assert.deepEqual(
    offered.map((v) => v.name),
    ["One", "Three"],
  );
  assert.ok(!JSON.stringify(offered).includes("return {"));
  assert.equal(provenOf(chosen!).code, good);
});

test("a toy that breaks says where", async () => {
  const { tried, chosen } = await chooseTake({
    concept,
    said: ["x"],
    dir: mkdtempSync(join(tmpdir(), "take-")),
    ask: async () => ({
      takes: ["One", "Two", "Three"].map((n) =>
        take(n, good.replace("s.t += dt", "s.t += nothing.here")),
      ),
    }),
  });
  assert.equal(chosen, undefined);
  assert.match(tried[0].weak[0], /The toy breaks: .*(nil|nothing)/s);
});
