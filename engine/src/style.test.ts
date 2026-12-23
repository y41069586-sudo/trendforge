import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { centreKinds, goodsModel, goodsShapes, readGoods } from "./decor.ts";
import { loadLibrary, resolveConfig } from "./library.ts";
import { partsOf } from "./models.ts";
import { ideas } from "./ideas.ts";
import { contrast, feeling, isFear, readTone } from "./style.ts";
import { compileWorld } from "./world-plan.ts";

const config = (prompt: string, id: string) =>
  compileWorld(prompt).systems.find((s) => s.id === id)?.config as Record<
    string,
    unknown
  >;

describe("the idea decides how a game feels", () => {
  test("different ideas look different, not only in colour", () => {
    const looks = [
      "Horror: gather lost dolls in a dark abandoned forest",
      "Throw silly eggs into space and hatch cute pets",
      "Medieval castle tycoon with knights",
      "Race futuristic cars through a neon city at night",
      "Cozy farm, collect apples and sell them",
    ].map((p) => config(p, "ui/style"));
    assert.equal(new Set(looks.map((l) => l.title)).size, looks.length);
    assert.equal(new Set(looks.map((l) => l.panel)).size, looks.length);
    assert.equal(looks[0].presence, "quiet");
    assert.equal(looks[1].presence, "loud");
  });

  test("a serious threat takes light, colour and help away, silly ghosts do not", () => {
    const fear = "Horror: collect lost dolls and sell them in a dark forest";
    assert.ok(isFear(readTone(fear)));
    assert.equal(config(fear, "world/atmosphere").preset, "horror");
    assert.equal(config(fear, "fx/feel").mood, "tense");
    assert.equal(config(fear, "ui/guide").first, false);
    const { site } = compileWorld(fear).world;
    assert.ok(site!.scatter.includes("DeadTree"));
    assert.ok(!site!.scatter.some((k) => /Blossom|Flower/.test(k)));
    const silly =
      "Silly ghost party: collect pumpkins and sell them, funny and colorful";
    assert.ok(!isFear(readTone(silly)));
    assert.notEqual(config(silly, "world/atmosphere").preset, "horror");
  });

  test("shop, buttons and click sounds follow the mood", () => {
    const look = (p: string) => {
      const c = config(p, "ui/style");
      return [c.catalog, c.frame, c.variety, config(p, "fx/feel").voice];
    };
    assert.deepEqual(look("Throw silly eggs into space and hatch cute pets"), [
      "shelf",
      "tag",
      feeling("Throw silly eggs into space and hatch cute pets").style.variety,
      "toy",
    ]);
    assert.deepEqual(
      look("Horror: collect lost dolls and sell them in a dark forest"),
      ["board", "bare", 0, "dread"],
    );
    const castle = look("Medieval castle tycoon with knights");
    assert.equal(castle[0], "book");
    assert.equal(castle[3], "page");
    const neon = look("Race futuristic cars through a neon city at night");
    assert.equal(neon[1], "brackets");
    assert.equal(neon[3], "beep");
    // Goods, ground of the windows and even the keeper belong to the idea.
    const surface = (p: string) => config(p, "ui/style").surface;
    assert.equal(
      surface("Throw silly eggs into space and hatch cute pets"),
      "studs",
    );
    assert.equal(
      surface("Horror: collect lost dolls and sell them in a dark forest"),
      "planks",
    );
  });

  test("denied words and words inside words do not count", () => {
    assert.equal(readTone("Ein Obby ohne Horror").dread, 0);
    assert.equal(readTone("A calm lobby, no monsters").dread, 0);
    assert.equal(readTone("Verdiene 48 Münzen in der Lobby").pace, 0);
    assert.ok(readTone("Autorennen").pace > 0);
  });

  test("the same idea feels the same in both languages", () => {
    for (const [de, en] of [
      ["Gruseliger Wald", "Creepy forest"],
      ["Mittelalter Burg", "Medieval castle"],
      ["Gemütlicher Bauernhof", "Cozy farm"],
    ])
      assert.deepEqual(readTone(de), readTone(en), de);
  });

  test("wishes about the interface win", () => {
    assert.equal(feeling("Obby ohne HUD").style.presence, "none");
    assert.equal(feeling("Obby with a minimal HUD").style.presence, "quiet");
    assert.equal(feeling("Pixel obby").style.title, "Arcade");
    const [r, g] = [1, 3].map((i) =>
      parseInt(feeling("Obby mit pinkem HUD").style.accent.slice(i, i + 2), 16),
    );
    assert.ok(r > g);
  });

  test("every idea stays readable and valid", () => {
    const system = loadLibrary().get("ui/style")!;
    const prompts = [
      ...ideas(40, 7).map((i) => i.prompt),
      "Horror in a hospital",
      "Candy land horror",
      "Pixel pirates",
      "Blood moon vampire castle",
      "Zen garden",
    ];
    for (const p of prompts) {
      const { style } = feeling(p);
      assert.ok(contrast(style.ink, style.panel) >= 7, p);
      assert.ok(contrast(style.soft, style.panel) >= 4.5, p);
      assert.ok(contrast(style.accent, style.panel) >= 3, p);
      assert.doesNotThrow(
        () => resolveConfig(system.config, style, "ui/style"),
        p,
      );
    }
  });
});

describe("things follow the idea", () => {
  test("what players collect is read from the sentence", () => {
    const read = (p: string) => {
      const g = readGoods(p);
      return g && [g.name, g.shape];
    };
    assert.deepEqual(read("Gather lost dolls in a forest"), [
      "lost dolls",
      "doll",
    ]);
    assert.deepEqual(read("Sammle Pilze und verkaufe sie"), [
      "mushrooms",
      "mushroom",
    ]);
    assert.deepEqual(read("collect old scrolls and sell them"), [
      "old scrolls",
      "page",
    ]);
    // A thing nobody modelled still has its own name.
    assert.deepEqual(read("Collect broken umbrellas and sell them"), [
      "broken umbrellas",
      "sack",
    ]);
    assert.equal(read("Collect points and sell them"), undefined);
    assert.equal(read("Race cars"), undefined);
  });

  test("the field shows the thing itself, not always crystals", () => {
    const models = [
      "Collect shells on a beach and sell them",
      "Collect mushrooms in a forest and sell them",
      "Collect old books in a desert and sell them",
    ].map((p) => compileWorld(p).world.site!);
    const goods = models.map((s) => s.models![s.goods!].join());
    assert.equal(new Set(goods).size, 3);
    // Neither do all plazas share one fountain.
    const middles = [
      "Collect shells on a beach and sell them",
      "Collect ice in the snow and sell it",
      "Gather star shards on a space station",
      "Horror: collect lost dolls in a dark forest",
    ].map((p) => compileWorld(p).world.site!.models!.Centre?.join());
    assert.equal(new Set(middles).size, 4);
  });

  test("models stand on the ground and stay small", () => {
    for (const shape of goodsShapes) {
      const parts = partsOf(goodsModel(shape));
      assert.ok(parts.length <= 14, shape);
      const top = Math.max(...parts.map((p) => p.offset[1]));
      assert.ok(top > 0.5 && top < 5, shape);
      // Players touch the first part, so it must be easy to hit.
      assert.ok(Math.max(...parts[0].size) >= 1, shape);
    }
    assert.ok(centreKinds.length >= 12);
  });
});
