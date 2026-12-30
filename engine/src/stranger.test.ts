import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { openGame, specOf } from "./changes.ts";
import { playGame } from "./improve.ts";
import { tryGame } from "./invent.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import {
  afterPlay,
  friendsIn,
  gaps,
  longest,
  patience,
  playTen,
  reviewVisits,
  treadsOf,
  type Visit,
} from "./stranger.ts";

const at = (file: string) =>
  fileURLToPath(new URL("../" + file, import.meta.url));
const visit = (times: number[], more: Partial<Visit> = {}): Visit => ({
  minutes: 10,
  news: times.map((t, i) => ({ at: t, kind: "goal", what: "Thing " + i })),
  deeds: [],
  goals: [],
  stuck: { seconds: 5, goal: "", at: 0 },
  purchases: 0,
  walking: 0,
  waiting: 0,
  coins: [],
  ...more,
});
const steady = visit([0, 60, 150, 240, 330, 420, 500, 590]);

test("a game that keeps bringing something new has no findings", () => {
  assert.deepEqual(reviewVisits([steady, steady]), []);
  assert.equal(gaps(steady).at(-1)!.to, 600);
});

test("a long stretch of the same is named with what was done in it", () => {
  const same = Array.from({ length: 40 }, (_, i) => ({
    at: 80 + i * 10,
    what: "Collect",
  }));
  const v = visit([0, 30, 70], {
    deeds: same,
    goals: [{ at: 5, what: "Collect crystals" }],
  });
  const [first, ...rest] = reviewVisits([v, v]);
  assert.equal(rest.length, 0);
  assert.match(first, /From 1:10 to 10:00/);
  assert.match(first, /40 x "Collect"/);
  assert.match(first, /The goal says "Collect crystals"/);
});

test("bad luck of one stranger is not the fault of the game", () => {
  assert.deepEqual(reviewVisits([visit([0, 30]), steady]), []);
});

test("standing before a goal that never answers is found as well", () => {
  const v = visit(
    steady.news.map((n) => n.at),
    {
      stuck: { seconds: 90, goal: "Fly home", at: 200 },
    },
  );
  assert.match(reviewVisits([v])[0], /nothing answers for 90 s .*"Fly home"/);
});

test("work without a next thing in sight is found", () => {
  const deeds = Array.from({ length: 12 }, (_, i) => ({
    at: 20 + i * 30,
    what: "Fold",
  }));
  const times = steady.news.map((n) => n.at);
  const lost = visit(times, { deeds, aimed: -1 });
  assert.match(reviewVisits([lost])[0], /"Fold" 12 times .*what for/);
  assert.deepEqual(reviewVisits([{ ...lost, aimed: 4 }]), []);
  // A story leads from task to task, its next thing is the next page.
  assert.deepEqual(reviewVisits([{ ...lost, treads: [] }]), []);
});

test("a build is repaired once for it and then says what is left", () => {
  assert.deepEqual(afterPlay(false, ["dull"]).issues, ["dull"]);
  assert.deepEqual(afterPlay(false, ["dull"]).pending, []);
  const last = afterPlay(true, ["dull"]);
  assert.deepEqual(last.issues, []);
  assert.deepEqual(last.pending, ["Ten minutes of play: dull"]);
});

test("friends come where the game needs them", () => {
  const spec = parseSpec(
    JSON.parse(readFileSync(at("concepts/wurf/spiele/sofa/spec.json"), "utf8")),
  );
  assert.equal(friendsIn(spec), 2);
  assert.equal(friendsIn({ ...spec, multiplayer: undefined } as GameSpec), 0);
});

test("a change that does not shorten the wait is taken back", async () => {
  const folder = mkdtempSync(join(tmpdir(), "stranger-"));
  for (const f of ["spec.json", "blueprint.json", "game.json"])
    cpSync(
      at("concepts/tastatur/spiele/keyboard-castle/" + f),
      join(folder, f),
    );
  const start = openGame(folder);
  const asked: string[] = [];
  const run = (after: number[]) => {
    const waits = [visit([0, 30]), visit(after)];
    return playGame(folder, start, {
      visit: async () => [waits.shift()!],
      ask: async (_role, data) => {
        asked.push(JSON.stringify(data));
        return { kind: "change", ...change };
      },
      build: () => ({ findings: [], gates: [], scenarios: 0 }) as never,
    });
  };
  const before = specOf(folder, start);
  const shop = before.systems.find((s) => s.id === "economy/shop")!;
  const offer = (shop.config.offers as { key: string; price: number }[])[0];
  const change = {
    title: "Socken früher",
    say: "Die ersten Socken kosten weniger, du kaufst also früher etwas.",
    edits: [
      {
        at: ["systems", "economy/shop", "config", "offers", offer.key, "price"],
        what: "Preis der Socken",
        set: offer.price - 50,
      },
    ],
  };
  const worse = await run([0, 30]);
  assert.equal(worse.game.current, start.current);
  assert.equal(worse.open.length, 1);
  assert.match(asked[0], /played it for ten minutes/);
  const better = await run(steady.news.map((n) => n.at));
  assert.notEqual(better.game.current, start.current);
  assert.deepEqual(better.open, []);
  assert(better.quiet[1] < better.quiet[0]);
  assert.equal(better.game.versions.at(-1)!.played?.length, 1);
});

test(
  "a real game is played and brings something new all the time",
  {
    skip: !process.env.RISEBRICK_TYPES,
  },
  async () => {
    const spec = parseSpec(
      JSON.parse(
        readFileSync(at("examples/angesehen/tycoon/spec.json"), "utf8"),
      ),
    );
    const dir = mkdtempSync(join(tmpdir(), "stranger-"));
    assert.deepEqual(tryGame(() => spec, dir).findings, []);
    const visits = await playTen(join(dir, "game.rbxlx"), spec);
    assert.deepEqual(reviewVisits(visits), []);
    for (const v of visits) {
      const { from, to } = longest(v);
      assert(to - from <= patience.quiet);
      // The factory is the point of the game, so it comes before the field.
      const asked = v.goals.map((g) => g.what);
      const plot = asked.findIndex((g) => /plot/.test(g));
      const field = asked.findIndex((g) => /^Collect/.test(g));
      assert(plot >= 0 && plot < field, asked.slice(0, 4).join("; "));
      assert(v.purchases >= 4);
    }
  },
);

test("work that never gets done for somebody alone is found", () => {
  const push = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ at: 170 + i * 8, what: "Push" }));
  const goals = [
    { at: 10, what: "Take the key" },
    { at: 166, what: "Push the car to the lift" },
  ];
  const alone = { ...visit([5]), minutes: 6, goals };
  assert.deepEqual(treadsOf({ ...alone, deeds: push(4) }), []);
  const treads = treadsOf({ ...alone, deeds: push(23) });
  assert.equal(treads.length, 1);
  const found = reviewVisits([{ ...alone, treads }, alone]).join("\n");
  assert.match(found, /alone does 23 x "Push" for "Push the car/);
  assert.match(found, /what a break takes back/);
});

test("a call that leads to nothing is found", () => {
  const v = {
    ...steady,
    empty: [{ at: 330, what: "Something shines under the bell" }],
  };
  assert.match(reviewVisits([v, v]).join(), /At 5:30 "Something shines/);
});

test("work that moves no number, and a camera that stares at a pot", () => {
  const still = visit([0, 60, 150, 240, 330, 420, 500, 590], {
    counter: { seconds: 597, what: "0 guests are full", at: 0, deeds: 118 },
  });
  assert.match(
    reviewVisits([still, still])[0],
    /"0 guests are full" and does not move for 597 s/,
  );
  // One of them sat down once, that is enough: the shot is the same for everybody.
  const stares = visit([0, 60, 150, 240, 330, 420, 500, 590], {
    blind: [
      {
        at: 155.9,
        seconds: 6.2,
        what: "House Set1",
        share: 0.79,
        after: "Sit",
      },
    ],
  });
  const found = reviewVisits([steady, stares]);
  assert.equal(found.length, 1);
  assert.match(found[0], /At 2:35 after "Sit" .* 79 % of the picture/);
  const glance = structuredClone(stares);
  (glance.blind as { seconds: number }[])[0].seconds = 1;
  assert.deepEqual(reviewVisits([steady, glance]), []);
});
