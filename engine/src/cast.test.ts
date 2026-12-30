import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  called,
  castGame,
  castOf,
  dress,
  isPerson,
  livingOf,
  momentsOf,
  reviewFigures,
  hiddenBy,
  reviewScenes,
  type Cast,
} from "./cast.ts";
import {
  figureExample,
  figuresOf,
  linesOf,
  partsWithLimbs,
  Recipe,
  recipeProblems,
  sculptAll,
  unpack,
} from "./figures.ts";
import { applyEdits } from "./edits.ts";
import { fileURLToPath } from "node:url";
import { pattern } from "./models.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld } from "./world-plan.ts";

const engineRoot = fileURLToPath(new URL("..", import.meta.url));
const read = (path: string) =>
  JSON.parse(readFileSync(join(engineRoot, path), "utf8"));
const answers = "concepts/waschsalon";
const figures = read(`${answers}/figuren.json`);
const scenes = read(`${answers}/szenen.json`);
const game = parseSpec(
  compileWorld("Fight monsters in a city laundry and beat the boss"),
);
const asked = livingOf(game, true);
const washed = (): GameSpec =>
  dress(game, {
    ...reviewFigures(figures, asked, game),
    scenes: scenes.scenes,
  });
const kinds = (spec: GameSpec) =>
  spec.systems.find((s) => s.id === "npc/foes")!.config!.kinds as {
    name: string;
    model: string;
    limbs: string;
  }[];

test("creatures of the planner are placeholders, a game without living things has none", () => {
  assert.deepEqual(
    asked.map((l) => [l.name, l.stock]),
    [
      ["Foe1", true],
      ["Foe2", true],
      ["Foe3", true],
      ["FoeBoss", true],
    ],
  );
  const castle = parseSpec(
    read("concepts/tastatur/spiele/keyboard-castle/spec.json"),
  );
  assert.deepEqual(livingOf(castle, false), []);
  // Nothing comes into a game by itself.
  assert.deepEqual(figuresOf(game).recipes, {});
  assert.deepEqual(figuresOf(castle).recipes, {});
});
test("a hunter drawn out of stiff blocks is still somebody who gets a figure", () => {
  const spec = structuredClone(game);
  const site = spec.world!.site!;
  site.models!.Warden = [
    "box|0,3,0|2,4,1|23272c|Fabric",
    "ball|0,6,0|1.4,1.4,1.4|b9ac94|SmoothPlastic",
  ];
  spec.systems.push({
    id: "npc/stalker",
    config: {
      kind: { name: "The Warden", model: "Warden", limbs: "", scale: 1 },
    },
  });
  assert.ok(livingOf(spec, false).some((l) => l.name === "Warden"));
});
test("people drawn out of balls and tubes for the code of a game are sculpted", () => {
  const side = (x: number) => [
    `ball|${x * 0.2},5.05,-0.5|0.12,0.14,0.08|2b2622|SmoothPlastic`,
    `round|${x},3.2,0|0.42,1.3,0.42|27405a|Fabric|0,0,${x * 7}`,
    `round|${x * 0.38},1.25,0|0.58,2,0.6|2c333a|Fabric`,
    `egg|${x * 0.38},0.16,-0.16|0.52,0.36,1|2b2622|SmoothPlastic`,
  ];
  const waiting = [
    "egg|0,3.3,0|1.7,2.3,1.05|27405a|Fabric",
    "egg|0,5,0|0.95,1.15,1|d9a688|SmoothPlastic",
    ...side(-1),
    ...side(1),
  ] as never[];
  assert.ok(isPerson(waiting));
  // A tall man in a tall hat is still somebody, a heap of things is not.
  const larger = (waiting as string[]).map((l) => {
    const [form, at, size, ...rest] = l.split("|");
    const by = (t: string) => t.split(",").map((v) => Number(v) * 1.45);
    return [form, by(at).join(), by(size).join(), ...rest].join("|");
  });
  const hat = "round|0,8.9,0|1.7,2,1.7|1c222c|Fabric";
  assert.ok(isPerson([...larger, hat] as never[]));
  const heap = "round|0,1,0|9,1,9|1c222c|Fabric";
  assert.ok(!isPerson([...larger, hat, heap] as never[]));
  // A lamp with two small bulbs on two legs has no face and no arms.
  assert.ok(!isPerson(waiting.slice(0, 2)));
  assert.ok(
    !isPerson(waiting.filter((l) => !(l as string).startsWith("ball"))),
  );
  const spec = structuredClone(game);
  spec.world!.site!.models!.WaitingJona = waiting;
  const found = livingOf(spec, false).find((l) => l.name === "WaitingJona");
  assert.match(found!.used, /person/);
  assert.equal(found!.now!.length, waiting.length);
  assert.ok(!livingOf(game, true).some((l) => /person/.test(l.used)));
});

test("a placeholder that stays is refused, so is a figure nobody asked for", () => {
  const { Foe1, ...rest } = figures.figures;
  const some = reviewFigures(
    { ...figures, figures: { ...rest, Dog: Foe1 }, names: {} },
    asked,
    game,
  ).findings.join("\n");
  assert.match(some, /Foe1 still looks like in every other game/);
  assert.match(some, /Dog: nobody asked for this figure/);
  const own = asked.map((l) => ({ ...l, stock: false }));
  assert.deepEqual(
    reviewFigures(
      { figures: {}, because: "They are good as they are." },
      own,
      game,
    ).findings,
    [],
  );
  const tiny = structuredClone(figures);
  tiny.figures.FoeBoss = {
    ...figureExample.figure,
    pieces: figureExample.figure.pieces.slice(0, 1),
  };
  assert.match(
    reviewFigures(tiny, asked, game).findings.join("\n"),
    /FoeBoss is .* studs high/,
  );
});
test("figures replace the placeholders with joints and names of this game", () => {
  assert.deepEqual(reviewFigures(figures, asked, game).findings, []);
  const spec = parseSpec(washed());
  const text = JSON.stringify([spec.systems, spec.world!.rooms]);
  assert.doesNotMatch(text, /Golem|Slime|Robot/);
  assert.match(text, /Beat The Spin King 5 times/);
  for (const kind of kinds(spec)) {
    assert.ok(spec.world!.site!.figures![kind.model]);
    const lines = spec.world!.site!.models![kind.model];
    // Every part belongs to one limb, in order and without a gap.
    let next = 1;
    for (const limb of kind.limbs.split(";")) {
      const [, from, to] = limb.match(/^[A-Za-z]+ (\d+)-(\d+) [-.\d,]+$/)!;
      assert.equal(Number(from), next);
      next = Number(to) + 1;
    }
    assert.equal(next, lines.length + 1);
  }
  // The original is not touched, and dressing twice changes nothing.
  assert.match(JSON.stringify(game.systems), /Golem/);
  assert.deepEqual(dress(spec, castOf(spec)), spec);
});
test("scenes of this game are fine, wrong ones are explained", () => {
  const spec = washed();
  const { findings } = reviewScenes(scenes, spec);
  assert.deepEqual(findings, []);
  const wrong = (change: (all: any) => void) => {
    const copy = structuredClone(scenes);
    change(copy.scenes);
    return reviewScenes(copy, spec).findings.join("\n");
  };
  assert.match(
    wrong((s) => (s[0].on = "find")),
    /nothing in this game brings/,
  );
  assert.match(
    wrong((s) => (s[0].on = "call")),
    /no code calls it/,
  );
  assert.match(
    wrong((s) => (s[0].only = "Bob")),
    /only names Bob/,
  );
  assert.match(
    wrong((s) => (s[0].cues[2].who = "queen")),
    /nobody in the cast/,
  );
  assert.match(
    wrong((s) => (s[0].cues[2].act = "backflip")),
    /there is idle/,
  );
  assert.match(
    wrong((s) => (s[0].cues[0].at = 9)),
    /begins after the end/,
  );
  assert.match(
    wrong((s) => (s[0].cues[0].color = "red")),
    /is no hex/,
  );
  assert.match(
    wrong((s) => (s[4].cast[0].model = "Dragon")),
    /unknown model/,
  );
  assert.match(
    wrong((s) => (s[1].name = s[0].name)),
    /given and different/,
  );
  assert.match(
    wrong((s) => {
      s[3].seconds = 6;
      s[3].cues.push({ at: 0, long: 1, what: "see", size: 9 });
    }),
    /comes often/,
  );
  // None is a good answer as well.
  assert.deepEqual(
    reviewScenes({ scenes: [], because: "A quiet game needs none." }, spec)
      .findings,
    [],
  );
});
test("nobody stands between the camera and what it goes close to", () => {
  const cue = (c: object) =>
    ({
      at: 0,
      long: 0,
      what: "see",
      who: "",
      act: "",
      text: "",
      color: "",
      ...c,
    }) as any;
  const cast = [{ who: "him", model: "Him", at: [3, 0, 25] }];
  const walk = cue({
    what: "move",
    who: "him",
    at: 0.2,
    long: 4,
    to: [0, 0, 0.4],
  });
  // The keys hang at the left hip, the camera stands at the right one.
  const keys = cue({
    at: 6.9,
    long: 1.6,
    to: [1.5, 5, 0.5],
    size: 3.2,
    turn: -58,
  });
  assert.equal(hiddenBy({ cast, cues: [walk, keys] }, keys), "him");
  const good = { ...keys, turn: 25 };
  assert.equal(hiddenBy({ cast, cues: [walk, good] }, good), undefined);
  // A face is part of whoever shows it.
  const face = { ...keys, to: [0, 7.3, 0.2], size: 4.8, turn: -14 };
  assert.equal(hiddenBy({ cast, cues: [walk, face] }, face), undefined);
});

test("a scene watched through half shut eyes for longer than two seconds is refused", () => {
  const spec = washed();
  const wrong = (change: (all: any) => void) => {
    const copy = structuredClone(scenes);
    change(copy.scenes);
    return reviewScenes(copy, spec).findings.join("\n");
  };
  // A hiding place through half shut eyes: ten seconds of black with a stripe.
  const lids = (at: number, size: number) => ({
    at,
    long: 0.5,
    what: "lids",
    size,
  });
  assert.match(
    wrong((s) => s[2].cues.push(lids(0, 0.5), lids(1.5, 0.62), lids(2.6, 0))),
    /through a slit/,
  );
  assert.doesNotMatch(
    wrong((s) => s[2].cues.push(lids(0, 0.5), lids(0.8, 0.16))),
    /through a slit/,
  );
});

test("a customer can change a figure and a scene of the finished game", () => {
  const spec = parseSpec(washed());
  const at = ["world", "site", "figures", "FoeBoss", "bones", "Cape"];
  const legs = applyEdits(spec, [
    {
      at: ["world", "site", "figures", "Foe2", "pieces", 0, "color"],
      what: "The bottle is purple",
      set: "7b2fd0",
    },
    {
      at: ["systems", "fx/scenes", "config", "scenes", "Spin cycle", "seconds"],
      what: "The entrance is longer",
      set: 7,
    },
  ]).spec;
  assert.match(JSON.stringify(legs.world!.site!.models!.Foe2), /7b2fd0/);
  assert.ok(kinds(legs)[1].limbs);
  // The others keep their figures, and one drawn with lines loses its old one.
  assert.equal(Object.keys(legs.world!.site!.figures!).length, 4);
  const lines = game.world!.site!.models!.Foe1;
  const drawn = applyEdits(spec, [
    {
      at: ["world", "site", "models", "Foe1"],
      what: "Drawn anew",
      set: lines,
    },
  ]).spec;
  assert.deepEqual(Object.keys(drawn.world!.site!.figures!), [
    "Foe2",
    "Foe3",
    "FoeBoss",
  ]);
  assert.throws(
    () => applyEdits(spec, [{ at, what: "No cape", remove: true }]),
    /Cape/,
  );
  assert.throws(
    () =>
      applyEdits(spec, [
        {
          at: ["systems", "fx/scenes", "config", "scenes", "Spin cycle", "on"],
          what: "Comes at another time",
          set: "find",
        },
      ]),
    /nothing in this game brings/,
  );
});
test("code of a game can name moments of its own", () => {
  const spec = {
    ...game,
    custom: [
      {
        source:
          'ctx.systems["fx/scenes"]:Play(player, "Gate opens", { at = at })',
      },
    ],
  } as unknown as GameSpec;
  assert.deepEqual(called(spec), ["Gate opens"]);
  assert.ok(momentsOf(spec)["Gate opens"]);
  assert.ok(!("find" in momentsOf(spec)));
});
test("the model is asked for figures, then for scenes, and corrects itself", async () => {
  const roles: string[] = [];
  const saw: any[] = [];
  const cast = await castGame({
    idea: { said: ["Monsters in a laundry"], idea: {} },
    spec: game,
    planned: true,
    ask: async (role, data) => {
      roles.push(role);
      saw.push(data);
      if (role === "sculptor")
        return roles.length === 1
          ? { ...figures, figures: { Foe1: figures.figures.Foe1 }, names: {} }
          : figures;
      return scenes;
    },
    until: async (ask, check) => {
      let last: { answer: unknown; findings: string[] } | undefined;
      for (;;) {
        const answer = await ask(last);
        const result = check(answer);
        if (!result.findings.length) return result;
        last = { answer, findings: result.findings };
      }
    },
  });
  assert.deepEqual(roles, ["sculptor", "sculptor", "animator"]);
  assert.match(saw[1].findings.join(), /FoeBoss still looks/);
  // No name of a hit and no look of another game is handed over.
  assert.equal(saw[0].figures.length, 4);
  assert.ok(saw[2].moments.boss.includes("The Spin King"));
  assert.equal(Object.keys(cast.figures).length, 4);
  // Nobody lives there: the sculptor is not even asked.
  const quiet: string[] = [];
  const none = await castGame({
    idea: { said: ["A keyboard castle"], idea: {} },
    spec: parseSpec(read("concepts/tastatur/spiele/keyboard-castle/spec.json")),
    planned: false,
    ask: async (role) => {
      quiet.push(role);
      return { scenes: [], because: "Building is the moment here." };
    },
    until: async (ask, check) => check(await ask()),
  });
  assert.deepEqual(quiet, ["animator"]);
  assert.deepEqual(none, { figures: {}, names: {}, scenes: [] } satisfies Cast);
});
test("a recipe gives parts for devices without meshes and says what is wrong", () => {
  const recipe = Recipe.parse(figureExample.figure);
  assert.deepEqual(recipeProblems("Example", recipe), []);
  const lines = linesOf(recipe);
  assert.ok(lines.length >= 5 && lines.length <= 80);
  for (const l of lines) assert.match(l, pattern);
  assert.match(partsWithLimbs(recipe).limbs, /^Body 1-/);
  const lost = structuredClone(figureExample.figure) as any;
  lost.pieces[0].bone = "Wing";
  assert.ok(recipeProblems("Example", lost).length > 0);
  const loop = structuredClone(figureExample.figure) as any;
  loop.bones.Head.parent = "Head";
  assert.ok(recipeProblems("Example", loop).length > 0);
});
test("Blender sculpts a figure within its limits and keeps it on the shelf", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-figures-"));
  const before = process.env.RISEBRICK_FIGURES;
  process.env.RISEBRICK_FIGURES = dir;
  t.after(() => {
    if (before === undefined) delete process.env.RISEBRICK_FIGURES;
    else process.env.RISEBRICK_FIGURES = before;
    rmSync(dir, { recursive: true, force: true });
  });
  const all = { Foe1: Recipe.parse(figures.figures.Foe1) };
  const first = await sculptAll(all);
  if (first.missing) return t.skip("Blender is not installed here");
  const { bones, meshes } = unpack(first.figures.Foe1);
  assert.ok(bones.Head && bones.Tail);
  const faces = meshes.reduce((n, m) => n + m.faces.length / 3, 0);
  assert.ok(faces > 800 && faces < 12_000, String(faces));
  for (const m of meshes) {
    assert.ok(m.at.length / 3 < 60_000);
    assert.ok(Math.max(...m.faces) < m.at.length / 3);
  }
  const start = Date.now();
  assert.deepEqual((await sculptAll(all)).figures, first.figures);
  assert.ok(Date.now() - start < 500, "The shelf is not used");
  assert.ok(existsSync(dir));
});
