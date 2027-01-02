import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import test from "node:test";
import sharp from "sharp";
import type { Concept } from "./concept.ts";
import {
  filmOf,
  judge,
  judgeRequest,
  lineup,
  type Looks,
  maxRounds,
  type Passed,
  tellGate,
  twentieth,
  viewerRequest,
  worst,
} from "./gate.ts";
import { openGame } from "./changes.ts";
import { judged, type Party } from "./fun.ts";
import { gateGame } from "./improve.ts";
import { parseSpec } from "./spec.ts";
import type { Visit } from "./stranger.ts";

const folder = new URL(
  "../concepts/pilot/spiele/keep-it-flying-kern/",
  import.meta.url,
).pathname;
const core = parseSpec(JSON.parse(readFileSync(folder + "spec.json", "utf8")));
/** The core with something that stays, the way a whole game has it. */
const spec = {
  ...core,
  systems: [...core.systems, { id: "player/levels", config: {} }],
} as typeof core;
const concept = JSON.parse(
  readFileSync(folder + "concept.json", "utf8"),
) as Concept;
const yes = {
  holds: true,
  because: "They named it in their own words",
  change: "nothing at all",
};
const no = (change: string) => ({
  holds: false,
  because: "They said something else",
  change,
});
const viewer: NonNullable<Looks["viewer"]> = {
  doing: "Somebody mends a plane that flies",
  why: "So that it does not fall down",
  feeling: ["hectic"],
  next: "Run to the smoke on the wing",
  lost: "nowhere",
  blocks: [],
  usable: [],
  way: { seen: true, because: "A light leads to the steps" },
};
const fine: Looks = {
  viewer,
  judged: { doing: yes, why: yes, feeling: yes, way: yes },
  place: {
    at: 3,
    of: 6,
    because: "Clear colours, one sees the plane",
    lift: "More light on the plane and less grey",
  },
};
const visit = (deeds: number[], news: number[]): Visit => ({
  minutes: 5,
  deeds: deeds.map((at) => ({ at, what: "Mend" })),
  news: news.map((at) => ({ at, what: "new at " + at, kind: "place" })),
  goals: [],
  stuck: { seconds: 0, goal: "", at: 0 },
  purchases: 0,
  walking: 0,
  waiting: 0,
  coins: [],
});
const temper = (at: number[], parts: number): Visit => ({
  ...visit([10, 40, 70], [10]),
  hurts: at.map((t) => ({
    at: t,
    what: "caught",
    lead: 4,
    led: false,
    after: "Mend",
  })),
  beats: ["coins", "gate", "alert", "open", "collect", "reward"].flatMap(
    (cue, i) =>
      [1, 2, 3].map((n) => ({ at: 9 * i * n + n, cue, what: `${cue} ${n}` })),
  ),
  gained: { parts, coins: 0, first: 9 },
  options: [2, 3, 2, 3, 2, 2],
});
const party: Party = {
  careful: [temper([], 5)],
  follow: [temper([80], 4)],
  hasty: [temper([50, 90, 160], 2)],
};
const often = Array.from({ length: 22 }, (_, i) => 5 + i * 12);
const counted = {
  round: 1,
  visits: [visit(often, [10, 150, 200])],
  dead: [] as string[],
  played: judged(party),
};

test("the film shows ten seconds of the scenario that proves the core", () => {
  const film = filmOf(spec, spec.scenarios![0].name);
  assert.equal(film.length, 10);
  assert.equal(film[0].moment, "film:1@0");
  assert.equal(film[9].moment, "film:1@99");
});

test("a story is filmed as it is played, not as a scenario starts it", () => {
  const story = {
    ...spec,
    systems: [...spec.systems, { id: "story/chapters", config: {} }],
  } as typeof spec;
  const film = filmOf(story, spec.scenarios![0].name);
  assert.deepEqual([film.length, film[0].moment], [10, "hands:1"]);
});

test("whoever looks first gets no hint, whoever judges sees no picture", () => {
  const asked = viewerRequest([
    { name: "film-1", shows: "The crew mends the wing", file: "a.png" },
  ]);
  const text = JSON.stringify(asked);
  for (const word of [concept.title, concept.pitch, "mends the wing"])
    assert.ok(!text.includes(word), word);
  const judged = JSON.stringify(judgeRequest(concept, viewer));
  assert.ok(judged.includes(concept.core.action));
  assert.ok(!judged.includes(".png"));
});

test("only all nine open the gate, an unknown is no yes", () => {
  const p = judge(spec, fine, counted);
  // This core still has rough things of its own, the rest holds.
  assert.deepEqual(
    p.rows.filter((r) => !r.holds).map((r) => r.n),
    [5],
  );
  assert.equal(p.open, false);
  const clean = {
    ...spec,
    world: undefined,
    systems: spec.systems.filter((v) =>
      ["core/troubles", "player/levels"].includes(v.id),
    ),
    custom: [],
  };
  assert.equal(judge(clean as typeof spec, fine, counted).open, true);
  const blind = judge(clean as typeof spec, {}, counted);
  assert.equal(blind.open, false);
  assert.equal(blind.rows[0].holds, undefined);
});

test("every condition falls by itself and names its reason", () => {
  const falls = (
    looks: Partial<Looks>,
    more: object,
    n: number,
    why: RegExp,
  ) => {
    const row = judge(spec, { ...fine, ...looks }, { ...counted, ...more })
      .rows[n - 1];
    assert.equal(row.holds, false, row.what);
    assert.match(row.because + row.change.join(), why);
  };
  const judged = fine.judged!;
  falls(
    { judged: { ...judged, why: no("Show the leak first") } },
    {},
    1,
    /Show the leak/,
  );
  falls({}, { visits: [visit(often, [10])] }, 2, /22 times, nothing new/);
  // A good toy does not excuse a game in which nothing changes.
  falls(
    {},
    { visits: [visit(often, [10])], tried: "practice 0.9" },
    2,
    /practice 0.9/,
  );
  falls({ place: { ...fine.place!, at: 6 } }, {}, 3, /More light on the plane/);
  falls({}, { dead: ["Cooler in Airfield cannot be opened"] }, 4, /Cooler/);
  falls(
    {
      viewer: {
        ...viewer,
        blocks: [{ picture: "film-2", thing: "a box as a cow" }],
      },
    },
    {},
    5,
    /box as a cow \(film-2\)/,
  );
  falls(
    { judged: { ...judged, way: no("Light the steps") } },
    {},
    6,
    /Light the steps/,
  );
  falls(
    { judged: { ...judged, feeling: no("Let it shake") } },
    {},
    7,
    /Let it shake/,
  );
  // A whole game has something that is still there on the next visit, a core not yet.
  const film = judge(core, fine, counted).rows[8];
  assert.equal(film.holds, false);
  assert.match(film.because, /next visit/);
  assert.equal(
    judge(core, fine, { ...counted, early: true }).rows[8].holds,
    true,
  );
});

test("a promise to deal anew counts only when a second visit shows it", () => {
  const news = Array.from({ length: 14 }, (_, i) => ({
    at: i * 20,
    what: `room ${"abcdefghijklmn"[i]}`,
    kind: "text",
  }));
  const once = { ...visit(often, []), news };
  const row = (more: object) =>
    judge(spec, fine, { ...counted, visits: [once, once], ...more }).rows[8];
  const dealt = ["which rooms come", "who waits in them"];
  assert.equal(row({ dealt }).holds, false);
  assert.match(row({ dealt }).change.join(), /which rooms come/);
  // A game that promises no such thing may show the same things again.
  assert.equal(row({}).holds, true);
  // And a broken test player says nothing about the game.
  assert.equal(row({ dealt, broken: "lost" }).holds, true);
});

test("the three worst go on, understanding before looks", () => {
  const p = judge(
    spec,
    {
      ...fine,
      judged: {
        doing: yes,
        why: no("Show the leak"),
        way: no("Light the steps"),
        feeling: no("Let it shake"),
      },
      place: { ...fine.place!, at: 6 },
    },
    { ...counted, dead: ["Cooler does nothing"] },
  );
  const three = worst(p);
  assert.equal(three.length, 3);
  assert.match(three[0], /Show the leak/);
  assert.match(three[1], /Let it shake/);
  assert.match(three[2], /Light the steps/);
});

test("nobody can tell which picture is ours", async () => {
  const dir = mkdtempSync(join(tmpdir(), "gate-"));
  const files = await Promise.all(
    ["ours", "a", "b", "c"].map(async (n, i) => {
      const file = join(dir, n + ".png");
      const scene = sharp({
        create: {
          width: i ? 480 : 1600,
          height: i ? 270 : 900,
          channels: 3,
          background: `hsl(${i * 80}, 70%, 50%)`,
        },
      }).png();
      // Pictures of others come with black bars above and below.
      await (
        i
          ? sharp(await scene.toBuffer()).extend({
              top: 45,
              bottom: 45,
              background: "#000",
            })
          : scene
      ).toFile(file);
      return file;
    }),
  );
  const row = await lineup(
    files[0],
    { hits: files.slice(1).map((file) => ({ file })) } as never,
    join(dir, "beside"),
    1,
  );
  assert.equal(row.filter((p) => p.own).length, 1);
  // A build that goes on in another folder mixes them the same way.
  const elsewhere = files.map((file, i) => {
    const copy = join(dir, `other-${files.length - i}-${basename(file)}`);
    copyFileSync(file, copy);
    return copy;
  });
  const again = await lineup(
    elsewhere[0],
    { hits: elsewhere.slice(1).map((file) => ({ file })) } as never,
    join(dir, "beside-again"),
    1,
  );
  assert.deepEqual(
    again.map((p) => [p.print, p.own]),
    row.map((p) => [p.print, p.own]),
  );
  for (const { file } of row) {
    assert.ok(!file.includes("ours"));
    const { width, height } = await sharp(file).metadata();
    assert.deepEqual([width, height], [480, 270]);
    const { data } = await sharp(file)
      .extract({ left: 200, top: 2, width: 1, height: 1 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    assert.ok(Math.max(...data) > 60, "a black bar is left");
  }
});

test("nothing new between the 11th and the 20th time is not good enough", () => {
  assert.equal(twentieth([visit(often, [150, 200])]).holds, true);
  assert.equal(twentieth([visit(often, [10, 20, 290])]).holds, false);
  assert.equal(twentieth([]).holds, false);
});

test("six rounds, then the report says what does not hold and the bar stays", async () => {
  const shut = judge(
    spec,
    { ...fine, judged: { ...fine.judged!, why: no("Show the leak") } },
    counted,
  );
  const tools = {
    ask: async () => ({}),
    build: async () => ({ findings: [] }),
    dir: mkdtempSync(join(tmpdir(), "gate-")),
  };
  const round = (n: number): Passed => ({ ...shut, round: n });
  let asked = 0;
  const { all } = await gateGame(
    folder,
    openGame(folder),
    {
      ...tools,
      pass: async (_: unknown, n: number) => (asked++, round(n)),
    } as never,
    () => {},
    Array.from({ length: maxRounds - 1 }, (_, i) => round(i + 1)),
  );
  assert.equal(asked, 1);
  assert.equal(all.length, maxRounds);
  const told = tellGate(all, true);
  assert.match(
    told,
    /Das Tor bleibt zu, nach 6 Runden\. Die Latte wurde nicht gesenkt/,
  );
  assert.match(told, /was man tut und warum \| nein \| nein/);
});
