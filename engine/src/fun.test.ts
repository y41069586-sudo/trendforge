import assert from "node:assert/strict";
import test from "node:test";
import {
  badness,
  feel,
  judged,
  type Party,
  playFun,
  reportOf,
  storyOf,
  verdictOf,
  weakIn,
} from "./fun.ts";
import type { GameSpec } from "./spec.ts";
import type { Visit } from "./stranger.ts";

type Hurt = NonNullable<Visit["hurts"]>[number];
const hurt = (at: number, more: Partial<Hurt> = {}): Hurt => ({
  at,
  what: "He got you",
  lead: 4,
  led: false,
  after: "Take",
  ...more,
});
const visit = (parts: number, hurts: Hurt[], more: Partial<Visit> = {}) =>
  ({
    minutes: 4,
    // Something new every twenty seconds.
    news: Array.from({ length: 12 }, (_, i) => ({
      at: 3 + i * 20,
      kind: "place",
      what: "Place " + i,
    })),
    deeds: [{ at: 5, what: "Take" }],
    goals: [{ at: 0, what: "Load the lorry" }],
    stuck: { seconds: 0, goal: "", at: 0 },
    purchases: 0,
    walking: 0,
    waiting: 0,
    coins: [],
    hurts,
    // Eighteen different answers in four minutes.
    beats: Array.from({ length: 18 }, (_, i) => ({
      at: 6 + i * 12,
      cue: i % 3 ? "open" : "coins",
      what: "Answer " + i,
    })),
    gained: { parts, coins: 0, first: 6 },
    options: [2, 3, 2, 1, 3, 2, 2],
    ...more,
  }) as Visit;
const good: Party = {
  careful: [visit(4, []), visit(3.8, [])],
  follow: [visit(3.4, [hurt(90)]), visit(3.5, [])],
  hasty: [visit(2, [hurt(40), hurt(120)]), visit(2.2, [hurt(60)])],
};
const names = (p: Party) => weakIn(p).map((w) => w.what);

test("fair danger, good play that pays and a choice leave nothing to say", () => {
  assert.deepEqual(names(good), []);
  assert.equal(feel(good).far.careful > feel(good).far.hasty, true);
});

test("a hit without a warning is found, one unlucky moment is not", () => {
  const with_ = (...hurts: Hurt[]): Party => ({
    ...good,
    follow: [visit(3.4, hurts), visit(3.5, [])],
  });
  assert.deepEqual(names(with_(hurt(30, { lead: 0.4 }))), []);
  const found = weakIn(with_(hurt(30, { lead: 0.4 }), hurt(200, { lead: -1 })));
  assert.equal(found[0].what, "sudden");
  assert.match(found[0].text, /only 0\.4 s before.*at 0:30/);
});

test("a marker that leads into the danger is the worst of all", () => {
  const led = (...at: number[]) => at.map((t) => hurt(t, { led: true }));
  const p = { ...good, follow: [visit(3.4, led(107, 190))] };
  assert.equal(weakIn(p)[0].what, "led");
  assert.match(weakIn(p)[0].text, /at 1:47/);
  assert.deepEqual(names({ ...p, follow: [visit(3.4, led(107))] }), []);
});

test("when listening saves nobody and changes nothing, both are said", () => {
  const same = [visit(3, [hurt(50)]), visit(3, [hurt(60)])];
  assert.deepEqual(names({ careful: same, follow: same, hasty: same }), [
    "deaf",
    "same",
  ]);
  const p = { ...good, hasty: [visit(6, [hurt(50), hurt(70)])] };
  assert.deepEqual(names(p), ["toothless"]);
});

test("a calm game without danger is not asked to have one", () => {
  const calm = [visit(3, []), visit(3, [])];
  assert.deepEqual(names({ careful: calm, follow: calm, hasty: calm }), []);
  // Somebody who bumps into a person once is in no danger either.
  const bump = [visit(3, [hurt(50, { what: "Bump!" })]), visit(3, [])];
  assert.deepEqual(names({ careful: calm, follow: bump, hasty: bump }), []);
  // Seven threats that never come are something else.
  const beats = Array.from({ length: 12 }, (_, i) => ({
    at: i * 20,
    cue: "alert",
    what: "Behind you " + i,
  }));
  const loud = [visit(3, [], { beats }), visit(3, [])];
  assert.ok(
    names({ careful: loud, follow: loud, hasty: loud }).includes("empty"),
  );
});

test("one thing to do all the time is no choice", () => {
  const one = (v: Visit): Visit => ({ ...v, options: [1, 1, 1, 0, 1, 1, 2] });
  const p = {
    careful: good.careful.map(one),
    follow: good.follow.map(one),
    hasty: good.hasty,
  };
  assert.deepEqual(names(p), ["single"]);
  assert.ok(badness(weakIn(p)) < 4);
});

test("the story keeps what led to a hit, however long the game is", () => {
  const beats = [
    ...Array.from({ length: 90 }, (_, i) => ({
      at: i,
      cue: "coins",
      what: "Coin " + i,
    })),
    { at: 200, cue: "asks", what: "Look back" },
    { at: 204, cue: "asks", what: "STILL!" },
  ];
  const v = visit(1, [hurt(205, { lead: 1 })], { beats });
  const story = storyOf(v).join("\n");
  assert.match(
    story,
    /3:20 the screen asks: Look back\n3:24 the screen asks: STILL!\n3:25 HIT: He got you \(first warned 1 s before\)/,
  );
  assert.ok(storyOf(v).length <= 80);
});

test("two versions are laid side by side in one sentence", () => {
  const same = [visit(3, [hurt(50)])];
  const bad = judged({ careful: same, follow: same, hasty: same });
  assert.match(verdictOf(bad, judged(good)), /^It plays better, gone: /);
  assert.match(verdictOf(judged(good), bad), /^It plays worse, new: /);
  // Nothing new to complain about, but the careful ones are left alone now.
  const calmer = judged({ ...good, careful: [visit(4, [hurt(30), hurt(90)])] });
  assert.match(
    verdictOf(calmer, judged(good)),
    /careful players are hit 0 times instead of 0\.5/,
  );
  assert.equal(reportOf(bad).weak.length, 2);
});

test("every temper plays with every seed, visits made before are taken over", async () => {
  const calls: string[] = [];
  const go = (async (_p, _f, seed, minutes, _s, temper) => {
    calls.push(`${temper} ${seed} ${minutes}`);
    return visit(1, []);
  }) as Parameters<typeof playFun>[2] extends { go?: infer G } | undefined
    ? NonNullable<G>
    : never;
  const spec = { systems: [] } as unknown as GameSpec;
  const all = await playFun("x", spec, { minutes: 2, go });
  assert.deepEqual(calls.sort(), [
    "careful 1 2",
    "careful 2 2",
    "follow 1 2",
    "follow 2 2",
    "hasty 1 2",
    "hasty 2 2",
  ]);
  assert.equal(all.follow.length, 2);
  calls.length = 0;
  const known = [visit(9, [])];
  const some = await playFun("x", spec, { go, follow: known });
  assert.equal(calls.length, 4);
  assert.equal(some.follow, known);
});

test("a game that has shown everything after a minute is found", () => {
  const seen = (at: number[]) =>
    Object.fromEntries(
      Object.entries(good).map(([t, vs]) => [
        t,
        vs.map((v) => ({
          ...v,
          news: at.map((a) => ({ at: a, kind: "place", what: "At " + a })),
        })),
      ]),
    ) as Party;
  assert.deepEqual(names(seen([1, 5, 9, 20, 40, 59, 181, 200])), ["stale"]);
  assert.deepEqual(names(seen([5, 70, 100, 130, 170])), []);
  // Who only looked in for two minutes says nothing about the third.
  const short = seen([5]);
  for (const v of Object.values(short).flat()) v.minutes = 2;
  assert.ok(!names(short).includes("stale"));
});
