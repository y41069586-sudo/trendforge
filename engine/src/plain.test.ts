import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { drawKit, Kit } from "./kit.ts";
import { line, partsOf, pattern } from "./models.ts";
import { linesOf, Recipe } from "./figures.ts";
import { bareSides, limits, plainThings, throughCeilings } from "./plain.ts";
import { unpackKit } from "./unpack.ts";
import { parseSpec } from "./spec.ts";
import { isLittle } from "./who.ts";

const colours = { wall: "ffc64d", roof: "d8433b" };
const wall = (...more: string[]) => [
  line("box", [0, 6, 0], [16, 12, 12], "f7f3e8"),
  ...more,
];
const world = (set: object[], models: object) =>
  ({
    rooms: [{ id: "A", area: { set } }],
    site: { models },
  }) as unknown as Parameters<typeof plainThings>[0];
const at = (model: string, x: number, z: number) => ({
  model,
  at: [x, z],
  turn: 0,
  scale: 1,
});

test("a large wall with nothing on it is named with its side", () => {
  const [front] = bareSides(wall());
  assert.deepEqual(front, { side: "front", square: 12 });
  const windows = [-5, 0, 5].flatMap((x) =>
    [3, 9].map((y) => line("box", [x, y, -6.1], [2, 3, 0.4], "8fdcff")),
  );
  const seen = bareSides(wall(...windows));
  assert(seen[0].square < limits.bare);
  // The windows are on the front only.
  assert.equal(seen[2].square, 12);
});
test("roofs, spokes and trees are not taken for walls", () => {
  const roof = line(
    "box",
    [0, 8, 0],
    [20, 1, 20],
    "d8433b",
    "Plastic",
    [40, 0, 0],
  );
  const post = line("box", [0, 4, 0], [2, 8, 2], "8a5a34");
  assert(bareSides([roof, post]).every((s) => s.square < limits.bare));
  const crown = line("box", [0, 16, 0], [18, 18, 18], "4cb944");
  const w = world([at("Tree", 0, 0)], { Tree: [post, crown] });
  assert.deepEqual(plainThings(w), []);
});
test("a building without anything that belongs to it stands alone", () => {
  const models = {
    House: drawKit({ kind: "house", ...colours }),
    Bench: drawKit({ kind: "bench" }),
    Garden: drawKit({ kind: "garden" }),
  };
  const alone = plainThings(
    world([at("House", 0, 0), at("Bench", 60, 0), at("Bench", 80, 0)], models),
  );
  assert.equal(alone.length, 1);
  assert.match(alone[0], /House at 0, 0 stands alone/);
  assert.deepEqual(
    plainThings(
      world(
        [at("House", 0, 0), at("Garden", 0, -14), at("Bench", 14, 0)],
        models,
      ),
    ),
    [],
  );
});
test("the first drawing of the flag game would be refused, the new one passes", () => {
  const read = (file: string) =>
    parseSpec(JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8")));
  const now = read("../concepts/wurf/spiele/fahne/spec.json");
  assert.deepEqual(plainThings(now.world!), []);
  // The sofa game was drawn before this check existed and shows what it finds.
  const sofa = read("../concepts/wurf/spiele/sofa/spec.json");
  assert.match(
    plainThings(sofa.world!).join("\n"),
    /Model Church: .*nothing on it/,
  );
});
test("every size of a kit house is finished on all sides and has a door for people", () => {
  for (const width of [12, 15, 16, 20, 24])
    for (const depth of [10, 14, 18])
      for (const floors of [1, 2, 3])
        for (const shop of [true, false]) {
          const lines = drawKit({
            kind: "house",
            ...colours,
            width,
            depth,
            floors,
            shop,
          });
          const name = [width, depth, floors, shop].join();
          assert(lines.length <= 90, name);
          assert(
            lines.every((l) => pattern.test(l)),
            name,
          );
          for (const s of bareSides(lines))
            assert(s.square < limits.bare, name + s.side);
        }
  const door = partsOf(
    drawKit({ kind: "house", ...colours, door: "123456" }),
  ).find((p) => p.color.map((v) => Math.round(v * 255)).join() === "18,52,86")!;
  assert(door.size[0] >= 4 && door.size[1] >= 6);
});
test("a kit in the answer becomes lines, a broken one is left for the check", () => {
  const w = unpackKit({
    site: {
      models: {
        Lamp: { kit: { kind: "lamp" } },
        Bad: { kit: { kind: "castle" } },
        Own: ["box|0,1,0|2,2,2|ffffff|Plastic"],
      },
    },
  }) as { site: { models: Record<string, unknown> } };
  assert.deepEqual(w.site.models.Lamp, drawKit({ kind: "lamp" }));
  assert.deepEqual(w.site.models.Bad, { kit: { kind: "castle" } });
  assert.equal((w.site.models.Own as string[]).length, 1);
  assert.equal(Kit.options.length, 11);
});

test("nothing stands in the middle of a boardwalk, a gate at its end may", () => {
  const models = {
    BoardWalk: [
      line("box", [0, 0.2, 0], [10, 0.4, 24], "77614a", "WoodPlanks"),
    ],
    Post: [line("box", [0, 4, 0], [1, 8, 1], "3b352d", "Wood")],
    Gate: [-6, 6].map((x) =>
      line("box", [x, 6, 0], [1, 12, 1], "3b352d", "Wood"),
    ),
  };
  const ways = (...set: ReturnType<typeof at>[]) =>
    plainThings(world(set, models)).filter((l) => /middle of/.test(l));
  assert.match(
    ways(at("BoardWalk", 40, 0), at("Post", 41, 5))[0],
    /Post at 41, 5 stands in the middle of BoardWalk/,
  );
  // Beside it, and a gate one walks through.
  assert.deepEqual(
    ways(at("BoardWalk", 40, 0), at("Post", 46, 5), at("Gate", 40, -9)),
    [],
  );
  // Turned by a quarter the way runs along the other axis.
  assert.equal(
    ways({ ...at("BoardWalk", 40, 0), turn: 90 }, at("Post", 48, 0)).length,
    1,
  );
});

test("an approved core is not measured again with rules learned later", () => {
  const bare = { House: wall() };
  const core = world([at("House", 0, 0)], bare);
  assert.notDeepEqual(plainThings(core), []);
  assert.deepEqual(plainThings(core, core), []);
  // What comes around it is new and has to hold.
  const grown = world([at("House", 0, 0), at("Barn", 60, 0)], {
    ...bare,
    Barn: wall(),
  });
  const found = plainThings(grown, core);
  assert.ok(
    found.length > 0 && found.every((l) => l.includes("Barn")),
    found.join(),
  );
});

test("for an ant a chair leg is no bare wall, a cupboard as plain as a wall still is", () => {
  const giant = world([at("Leg", 0, 0), at("Cupboard", 90, 0)], {
    Leg: [line("box", [0, 40, 0], [12, 80, 12], "8a5a34")],
    Cupboard: [line("box", [0, 40, 0], [60, 80, 30], "8a5a34")],
  });
  const named = (little: boolean) =>
    plainThings(giant, undefined, little)
      .filter((l) => /with nothing on it/.test(l))
      .map((l) => l.split(":")[0]);
  assert.deepEqual(named(false), ["Model Leg", "Model Cupboard"]);
  assert.deepEqual(named(true), ["Model Cupboard"]);
  const ant = { meta: { pitch: "Du bist eine Ameise", theme: "Kitchen" } };
  assert.ok(isLittle({ ...ant, systems: [{ id: "player/creature" }] }));
  // Ants that only live there make nobody small.
  assert.ok(!isLittle({ ...ant, systems: [] }));
});

test("nobody sees the back of what stands at the outer wall of the only room", () => {
  const shelf = [line("box", [0, 12, 0], [14, 24, 13], "8a5a34")];
  const room = (spots: object) =>
    ({
      rooms: [
        {
          id: "A",
          area: { set: [at("Shelf", 0, 53)], width: 120, depth: 120, spots },
        },
      ],
      site: { models: { Shelf: shelf } },
    }) as unknown as Parameters<typeof plainThings>[0];
  assert.match(plainThings(room({})).join(), /back shows/);
  const closed = plainThings(room({ Arrive: [0, 0] })).join();
  assert.match(closed, /front shows/);
  assert.doesNotMatch(closed, /back shows/);
});

test("two worlds with nothing between them have no outside, two yards next to each other do", () => {
  const place = (id: string, z: number, spots: object) => ({
    id,
    x: 0,
    z,
    area: {
      width: 60,
      depth: 60,
      turn: 0,
      spots,
      set: [{ ...at("Wall", 0, -25), turn: 180 }],
    },
  });
  const two = (z: number) =>
    ({
      rooms: [
        place("Kitchen", 0, { Arrive: [0, 0, 0, 0] }),
        place("Burrow", z, { TunnelOut: [0, 0, 0, 0] }),
      ],
      site: {
        step: 8,
        routes: [],
        models: {
          Wall: [
            line("box", [0, 6, 0], [40, 12, 2], "6a4d37"),
            ...Array.from({ length: 10 }, (_, i) =>
              line("egg", [i * 4 - 18, 6, -1], [4, 9, 1.4], "755640"),
            ),
          ],
        },
      },
    }) as unknown as Parameters<typeof plainThings>[0];
  assert.deepEqual(plainThings(two(40)), []);
  assert.match(plainThings(two(9)).join("\n"), /Wall: .*back shows/);
});

test("a ceiling does not cut through what stands below it", () => {
  const models = {
    LowCeiling: [line("box", [0, 1, 0], [50, 2, 50], "ffffff")],
    Table: [line("box", [0, 11, 0], [40, 2, 40], "8a5a34")],
    CakeBell: [line("round", [0, 10, 0], [16, 20, 16], "ffffff")],
    StovePipe: [line("round", [0, 20, 0], [2, 40, 2], "333333")],
  };
  const stands = (model: string, y: number, x = 0) => ({
    model,
    at: [x, 0],
    y,
    turn: 0,
    scale: 1,
  });
  const set = (high: number) => [
    stands("LowCeiling", high),
    stands("Table", 0),
    stands("CakeBell", 12),
    stands("StovePipe", 0),
  ];
  const cut = throughCeilings(set(22), models);
  assert.equal(cut.length, 1);
  assert.match(cut[0], /CakeBell goes 10 studs through LowCeiling/);
  assert.deepEqual(throughCeilings(set(36), models), []);
});

test("a smooth model is measured by its real pieces, not by its rough body", () => {
  const tower = (more: object[] = []) =>
    Recipe.parse({
      bones: { Body: { at: [0, 0, 0] } },
      pieces: [
        {
          bone: "Body",
          kind: "lathe",
          color: "e4e0d4",
          material: "Plaster",
          profile: [
            [7, 0],
            [5, 40],
          ],
        },
        ...more,
      ],
      stiff: true,
    });
  const front = (r: Recipe) => bareSides(linesOf(r), 1, r)[0].square;
  assert.ok(front(tower()) >= limits.bare, "a white tube is bare");
  // Set back into the slope, the rough body as wide as the foot hides them.
  const windows = [6, 13, 20, 27, 34].map((y) => ({
    bone: "Body",
    kind: "block",
    color: "26343a",
    at: [0, y, -(7.1 - y * 0.05)],
    size: [3, 4, 0.8],
  }));
  assert.ok(front(tower(windows)) < limits.bare);
  assert.ok(bareSides(linesOf(tower(windows)))[0].square >= limits.bare);
});
