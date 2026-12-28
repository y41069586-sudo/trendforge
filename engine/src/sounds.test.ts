import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  cuesOf,
  type Heardable,
  heardIn,
  layOut,
  mute,
  picksIn,
  reviewSounds,
  soundGame,
  SoundList,
  toUpload,
  voiced,
} from "./sounds.ts";
import { hear, rate, type Recipe, render, unlike, wav } from "./synth.ts";
import type { GameSpec } from "./spec.ts";

type L = Recipe["layers"][number];
const open = { size: 0, wet: 0 };
const strike = (
  body: "wood" | "metal" | "earth" | "skin" | "cloth",
  size: number,
  more: object = {},
): L =>
  ({
    make: "strike",
    long: 0.2,
    loud: 0.8,
    body,
    size,
    hard: 0.5,
    ...more,
  }) as L;
const air = (long: number, low: number, high: number, more: object = {}): L =>
  ({
    make: "air",
    long,
    loud: 0.7,
    low,
    high,
    gust: 0.6,
    pace: 3,
    ...more,
  }) as L;
const take = (idea: string, ...layers: L[]) => ({
  idea,
  recipe: { layers, room: open },
});
const sound = (
  name: string,
  binds: object[],
  takes: object[],
  main = false,
) => ({
  name,
  binds,
  loud: 0.6,
  main,
  hears: "What one hears there and what it says to whoever plays",
  takes,
});
const has: Heardable = {
  areas: ["Kitchen"],
  floors: ["Slate", "WoodPlanks"],
  doors: ["door"],
  spots: ["Stove"],
  signals: [{ system: "custom/Orders", signals: ["Served"] }],
  cues: ["collect"],
  danger: true,
};
const list = () => ({
  sounds: [
    sound(
      "Fridge",
      [{ on: "ground", area: "" }],
      [
        take("Air of a vent", air(12, 200, 1200)),
        take("Rain on tin outside", {
          make: "grains",
          long: 12,
          loud: 0.7,
          body: "metal",
          size: 0.1,
          each: 60,
          uneven: 1,
        }),
      ],
    ),
    sound(
      "Tiles",
      [{ on: "steps", materials: ["Slate"] }],
      [take("Hard sole on tile", strike("wood", 0.1, { hard: 0.9 }))],
    ),
    sound(
      "Boards",
      [{ on: "steps", materials: ["WoodPlanks"] }],
      [
        take("Hollow board", strike("wood", 0.8), {
          make: "rub",
          long: 0.2,
          loud: 0.5,
          body: "wood",
          size: 0.3,
          from: 120,
          to: 200,
        }),
      ],
    ),
    sound(
      "DoorOpens",
      [{ on: "door", kind: "", open: true }],
      [
        take("Dry hinge", {
          make: "rub",
          long: 1,
          loud: 0.8,
          body: "metal",
          size: 0.5,
          from: 50,
          to: 160,
        }),
      ],
    ),
    sound(
      "DoorShuts",
      [{ on: "door", kind: "", open: false }],
      [
        take(
          "Leaf in its frame",
          strike("wood", 0.6),
          strike("metal", 0.2, { at: 0.1 }),
        ),
      ],
    ),
    sound(
      "Bell",
      [
        { on: "signal", system: "custom/Orders", signal: "Served", reach: 80 },
        { on: "cue", cue: "collect" },
      ],
      [
        take("Counter bell", strike("metal", 0.2)),
        take("Pan on the stove", strike("metal", 0.7, { times: 3, gap: 0.2 })),
      ],
      true,
    ),
    sound(
      "Burnt",
      [{ on: "cue", cue: "deny" }],
      [take("Hiss of fat", air(0.8, 2500, 8000, { fall: 0.5 }))],
    ),
    sound(
      "Far",
      [{ on: "far" }],
      [
        take(
          "Slow heel",
          strike("earth", 0.4, { long: 10, times: 10, gap: 1, hard: 0.9 }),
          air(10, 500, 900, { loud: 0.1 }),
        ),
        take(
          "Bunch of keys",
          strike("metal", 0.05, { long: 10, times: 14, gap: 0.7 }),
        ),
      ],
    ),
    sound(
      "Near",
      [{ on: "near" }],
      [
        take(
          "Heart and cloth",
          strike("skin", 0.6, { long: 9, times: 11, gap: 0.8 }),
          strike("cloth", 0.4, { long: 9, times: 11, gap: 0.8 }),
        ),
        take("Breath in the nose", air(9, 900, 4000, { gust: 1, pace: 1.6 })),
      ],
    ),
  ],
  silence: {
    seconds: 1,
    because: "Everything stops when it has noticed somebody",
  },
});
type Loose = ReturnType<typeof list>;
const said = (change: (l: any) => void) => {
  const l: Loose = list();
  change(l);
  return reviewSounds(l, has).findings.join("\n");
};

test("a sound has a body, always the same one, and a loop has no seam", () => {
  const x = render({ layers: [strike("wood", 0.5)], room: open });
  assert.deepEqual(x, render({ layers: [strike("wood", 0.5)], room: open }));
  assert.ok(x.every((v) => Math.abs(v) <= 0.9));
  const loop = render(
    { layers: [air(10, 200, 1500)], room: open },
    { loop: true },
  );
  // From the last sample to the first is no larger step than anywhere inside.
  let most = 0;
  for (let i = 1; i < loop.length; i++)
    most = Math.max(most, Math.abs(loop[i] - loop[i - 1]));
  assert.ok(Math.abs(loop[0] - loop.at(-1)!) <= most);
  assert.ok(Math.abs(loop.length / rate - 8.5) < 0.01);
  const file = wav(x);
  assert.equal(
    file.toString("latin1", 0, 4) + file.toString("latin1", 8, 12),
    "RIFFWAVE",
  );
  assert.equal(file.readUInt32LE(40), x.length * 2);
});
test("large things are lower, iron rings longer than wood, others are unlike", () => {
  const h = (l: L) => hear(render({ layers: [l], room: open }));
  assert.ok(h(strike("wood", 0.95)).phone < h(strike("wood", 0.05)).phone);
  const lasts = (l: L) => {
    const x = render({ layers: [l], room: open });
    const e = (a: number, b: number) =>
      x.slice(a * rate, b * rate).reduce((s, v) => s + v * v, 0);
    return e(0.25, 0.45) / e(0, 0.2);
  };
  assert.ok(lasts(strike("metal", 0.5)) > 20 * lasts(strike("wood", 0.5)));
  assert.ok(unlike(h(strike("wood", 0.5)), h(strike("metal", 0.5))) > 0.25);
  assert.equal(unlike(h(strike("wood", 0.5)), h(strike("wood", 0.5))), 0);
});
test("a complete list passes and every gap is named on its own", () => {
  assert.equal(
    said(() => {}),
    "",
  );
  const cases: [(l: any) => void, RegExp][] = [
    [(l) => l.sounds.splice(0, 1), /nothing is heard in Kitchen/],
    [(l) => l.sounds.splice(1, 1), /without a sound on Slate/],
    [(l) => l.sounds.splice(3, 1), /nobody hears a door open/],
    [
      (l) => (l.sounds[5].main = false),
      /nothing sounds like the thing this game is about/,
    ],
    [(l) => l.sounds.splice(7, 1), /does not hear danger before one sees it/],
    [(l) => l.sounds.splice(8, 1), /danger that is close sounds like nothing/],
    [(l) => (l.silence.seconds = 0), /everything else stops/],
    [(l) => l.sounds.splice(6, 1), /when something went wrong/],
    [
      (l) => l.sounds[5].binds.pop(),
      /plays collect and they still have the notes/,
    ],
    [
      (l) => (l.sounds[5].binds[0].signal = "Cooked"),
      /no signal Cooked, it has Served/,
    ],
    [
      (l) => l.sounds[0].binds.push({ on: "thing", spot: "Moon", reach: 40 }),
      /no spot Moon/,
    ],
    [(l) => l.sounds[7].takes.pop(), /Far: an important sound comes in two/],
    [
      (l) => (l.sounds[5].takes[1] = structuredClone(l.sounds[5].takes[0])),
      /Bell: versions 1 and 2 sound nearly the same/,
    ],
    [
      (l) =>
        (l.sounds[5].takes[0].recipe.layers = [
          {
            make: "tone",
            long: 0.4,
            loud: 1,
            notes: [{ hz: 880, loud: 1 }],
            wobble: 0,
            beat: 0,
            rough: 0,
          },
        ]),
      /that is a beep/,
    ],
    [
      (l) =>
        (l.sounds[8].takes[0].recipe.layers = [
          strike("skin", 0.9, { long: 9, times: 11, gap: 0.8, hard: 0.1 }),
        ]),
      /a phone plays \d %/,
    ],
    [
      (l) => (l.sounds[0].takes[0].recipe.layers[0].long = 3),
      /is heard as a loop/,
    ],
  ];
  for (const [spoil, why] of cases) assert.match(said(spoil), why);
});
test("the game gets the list, the owner a page, the upload one version of each", () => {
  const l = SoundList.parse(list());
  const bare: { systems: { id: string; config?: object }[] } = {
    systems: [{ id: "fx/feel" }],
  };
  const game = voiced(bare as Parameters<typeof voiced>[0], l);
  const config = game.systems[1].config as any;
  assert.equal(game.systems[1].id, "audio/scape");
  assert.equal(config.far, "Far");
  assert.deepEqual(config.signals[0], {
    system: "custom/Orders",
    signal: "Served",
    reach: 80,
    key: "Bell",
    loud: 0.6,
  });
  assert.equal(voiced(game, l).systems.length, 2);
  const dir = mkdtempSync(join(tmpdir(), "rb-snd-"));
  try {
    const page = readFileSync(layOut(l, dir, "A <b>"), "utf8");
    assert.equal(page.match(/<audio/g)!.length, 13);
    assert.ok(page.includes("A &lt;b&gt;"));
    const first = toUpload(l, picksIn(dir));
    writeFileSync(join(dir, "auswahl.json"), '{"Bell":2}');
    const chosen = toUpload(l, picksIn(dir));
    assert.equal(first.length, 9);
    assert.deepEqual(
      chosen.filter((s, i) => s.key !== first[i].key).map((s) => s.name),
      ["Bell"],
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("cues that code chooses on the spot are heard too", () => {
  assert.deepEqual(
    cuesOf(
      `S.feel:Cue("all", "reward", { text = "ready" })
S.feel:Cue(p, if kind == "in" then "collect" else "step", { at = v.at })`,
    ),
    ["reward", "collect", "step"],
  );
});
test("a game without sounds of its own is a draft and says why", async () => {
  const spec = {
    systems: [{ id: "npc/stalker", config: {} }],
    custom: [
      {
        name: "Orders",
        side: "server",
        source: 'S.Served = signal.new()\nS.feel:Cue(p, "collect")',
      },
    ],
    world: {
      rooms: [
        {
          id: "Kitchen",
          area: {
            building: {
              rooms: [{ material: "Slate" }],
              doors: [{ kind: "door" }],
              spots: { Stove: [1, 2] },
            },
          },
        },
      ],
      site: { ground: { material: "WoodPlanks" } },
    },
  } as unknown as GameSpec;
  assert.deepEqual(heardIn(spec), { ...has, floors: ["WoodPlanks", "Slate"] });
  assert.match(mute(spec)[0], /no sounds of its own/);
  let asked = 0;
  const bad = await soundGame(
    spec,
    {},
    undefined,
    async () => (asked++, { sounds: [] }),
  );
  assert.equal(asked, 4);
  assert.ok(bad.mute!.length);
  const good = await soundGame(spec, {}, undefined, async () => list());
  assert.deepEqual(mute(good.spec), []);
  // What still fits is not asked for again.
  const again = await soundGame(
    spec,
    {},
    undefined,
    async () => assert.fail(),
    good.sounds,
  );
  assert.equal(again.sounds, good.sounds);
});
