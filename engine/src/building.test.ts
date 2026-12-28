import assert from "node:assert/strict";
import { gaps } from "./city.ts";
import test from "node:test";
import {
  Building,
  buildingProblems,
  doorSpan,
  drawBuilding,
  joineryOf,
  planOf,
  planText,
  reached,
  shared,
} from "./building.ts";
import type { Crafted } from "./craft.ts";

const models = {
  Cupboard: ["block|0,4,0|4,8,3|5a3a26|WoodPlanks"],
  Table: ["block|0,1.5,0|4,3,4|5a3a26|WoodPlanks"],
};
const room = (id: string, box: number[], more = {}) => ({
  id,
  box,
  floor: "4a3a2a",
  wall: "8a8070",
  ...more,
});
/** Hall, store room on its right, a cellar behind the store. */
const house = (change = {}) =>
  Building.parse({
    trim: "332211",
    rooms: [
      room("Hall", [-20, -20, 0, 20]),
      room("Store", [0, -20, 20, 0], { sign: "Store room" }),
      room("Cellar", [0, 0, 20, 20]),
    ],
    doors: [
      { id: "ToStore", between: ["Hall", "Store"], at: -10 },
      {
        id: "ToCellar",
        between: ["Store", "Cellar"],
        at: 10,
        locked: "It needs a key.",
      },
    ],
    hides: [{ id: "Cup", model: "Cupboard", at: [-17, 10], turn: 90 }],
    spots: { Start: [-10, 0], Key: [10, -10], End: [10, 10] },
    ...change,
  });
const problems = (b: Building) =>
  buildingProblems("House", b, [60, 60], models, []);

test("two rooms share the wall between them, and only that", () => {
  const b = house();
  const [hall, store, cellar] = b.rooms;
  assert.deepEqual(
    [
      shared(hall, store)?.line,
      shared(hall, store)?.from,
      shared(hall, store)?.to,
    ],
    [0, -20, 0],
  );
  assert.equal(shared(store, cellar)?.line, 0);
  const span = doorSpan(b, b.doors[0])!;
  assert.deepEqual([span.a, span.b], [-13, -7]);
});
test("a sound house has no findings", () => {
  assert.deepEqual(problems(house()), []);
});
test("what lies behind a locked door is reached with the key only", () => {
  const b = house();
  const plan = planOf(b, models, []);
  const shut = reached(plan, -10, 0, (id) => id !== "ToCellar");
  const open = reached(plan, -10, 0, () => true);
  assert.ok(shut.has(10, -10) && !shut.has(10, 10));
  assert.ok(open.has(10, 10));
  assert.ok(open.size > shut.size);
});
test("a room without a door, a door without a wall and a stolen hiding place are told", () => {
  const walled = problems(house({ doors: [] })).join("\n");
  assert.match(walled, /Store|Cellar/);
  const nowhere = problems(
    house({
      doors: [
        { id: "ToStore", between: ["Hall", "Store"], at: -10 },
        { id: "Odd", between: ["Hall", "Cellar"], at: -14 },
      ],
    }),
  ).join("\n");
  assert.match(nowhere, /Odd/);
  const gone = problems(
    house({ hides: [{ id: "Cup", model: "Nothing", at: [-17, 10] }] }),
  ).join("\n");
  assert.match(gone, /Cup|Nothing/);
});
test("the sign of a room hangs in the finished house", () => {
  const drawn = (b: Building) => {
    const parts: Record<string, unknown>[] = [];
    // Signs are fastened to a part after it was put down.
    const put = (name: string) => {
      const part: Record<string, unknown> = { name };
      parts.push(part);
      return part;
    };
    drawBuilding(b, put as unknown as Parameters<typeof drawBuilding>[1], 0);
    return JSON.stringify(parts);
  };
  assert.match(drawn(house()), /Store room/i);
  const plain = house();
  delete plain.rooms[1].sign;
  assert.doesNotMatch(drawn(plain), /Store room/i);
});

/** What the joiner is asked for, and the parts it stands for. */
function joinedHouse(change = {}) {
  const parts: Record<string, Record<string, unknown>> = {};
  const asked: { name: string; key: string; mesh: Crafted; leaf: boolean }[] =
    [];
  const put = (name: string, at: number[], size: number[]) =>
    (parts[name] = { $properties: { Size: size }, at });
  drawBuilding(house(change), put as never, 0, (name, key, _, make, leaf) =>
    asked.push({ name, key, mesh: make(), leaf: !!leaf }),
  );
  return { parts, asked };
}
test("every room is made by the joiner, its blocks stay to walk against", () => {
  const { parts, asked } = joinedHouse();
  for (const id of ["Hall", "Store", "Cellar"])
    assert.ok(
      asked.some((a) => a.key === `Room_${id}_`),
      id,
    );
  for (const { name, key, mesh } of asked) {
    assert.ok(mesh.meshes.length > 0, name);
    for (const m of mesh.meshes) assert.ok(m.faces <= 20_000, name);
    // A mesh that hides nothing would stand in front of the old blocks.
    if (key.startsWith("Leaf_") || key.startsWith("Frame_"))
      assert.ok(
        Object.values(parts).some(
          (p) =>
            (p.$attributes as Record<string, unknown>)?.Crafted &&
            (p.$attributes as Record<string, unknown>)?.Of === name,
        ),
        name,
      );
  }
  assert.ok(asked.some((a) => a.leaf));
});
test("materials choose floor and walls, words of the plan win", () => {
  const of = (more = {}) =>
    joineryOf(
      house({
        rooms: [room("Hall", [0, 0, 20, 20], more)],
        doors: [],
        hides: [],
        spots: {},
      }).rooms[0],
    );
  assert.equal(of({ material: "WoodPlanks" }).laid, "boards");
  assert.equal(of({ material: "Fabric" }).laid, "carpet");
  assert.equal(of({ paper: "Fabric" }).joinery, "classic");
  assert.equal(of({ paper: "Concrete" }).joinery, "rough");
  const own = of({
    paper: "Fabric",
    joinery: "plain",
    print: "none",
    laid: "tiles",
  });
  assert.deepEqual(
    [own.joinery, own.print, own.laid],
    ["plain", "none", "tiles"],
  );
});

test("a window can be one clear pane or an open way out", () => {
  const drawn = (look: string) => {
    const b = house({
      windows: [
        { room: "Hall", side: 3, at: 0, wide: 18, y: 0, high: 8, look },
      ],
    });
    const parts: {
      color: string;
      material?: string;
      look?: { clear?: number };
    }[] = [];
    drawBuilding(
      b,
      (_n, _at, _size, color, material, more) => {
        parts.push({ color, material, look: more });
        return {};
      },
      0,
    );
    return parts.filter((p) => p.material === "Glass" && p.color === "2c3a55");
  };
  assert.equal(drawn("open").length, 0);
  assert.equal(drawn("view").length, 1);
  assert.ok((drawn("view")[0].look?.clear ?? 0) > 0.8);
  assert.equal(drawn("window")[0].look?.clear, undefined);
});

test("houses of a city make room for what stands in their row", () => {
  const spans = (taken: Parameters<typeof gaps>[2]) =>
    gaps(0, 200, taken).map(([, a, b]) => [a, b]);
  assert.deepEqual(spans([]), [[0, 200]]);
  assert.deepEqual(spans([{ x: 100, z: 0, w: 40, d: 40 }]), [
    [0, 80],
    [120, 200],
  ]);
  // Overlapping, out of order and over the end.
  assert.deepEqual(
    spans([
      { x: 190, z: 0, w: 40, d: 40 },
      { x: 60, z: 0, w: 40, d: 40 },
      { x: 40, z: 0, w: 40, d: 40 },
    ]),
    [
      [0, 20],
      [80, 170],
    ],
  );
});

test("places under the sky are one on the plan and have no walls", () => {
  const room = (id: string, box: number[], air = true) => ({
    id,
    box,
    floor: "6d7268",
    material: "Pebble",
    wall: "4b4a45",
    ...(air ? { air } : {}),
  });
  const b = Building.parse({
    high: 12,
    trim: "4b4a45",
    rooms: [
      room("Square", [-20, -20, 20, 0]),
      room("Path", [0, 0, 20, 30]),
      room("Shed", [-20, 0, 0, 20], false),
    ],
    doors: [{ id: "In", between: ["Square", "Shed"], at: -10 }],
  });
  assert.deepEqual(buildingProblems("Park", b, [40, 60], {}, []), []);
  const plan = planOf(b, {}, []);
  // From the square to the path without a door, into the shed only through one.
  assert.ok(reached(plan, -10, -10, () => false).has(10, 20));
  assert.ok(!reached(plan, -10, -10, () => false).has(-10, 10));
  assert.ok(reached(plan, -10, -10, () => true).has(-10, 10));
  const names: string[] = [];
  const looks: unknown[] = [];
  const pen: Parameters<typeof drawBuilding>[1] = (name, _p, _s, _c, _m, k) => {
    names.push(name);
    if (name.startsWith("Worn_")) looks.push(k?.solid);
    return {};
  };
  drawBuilding(b, pen, 0);
  // The ground outside is walked and driven on, nobody stumbles over it.
  assert.ok(names.some((n) => n.startsWith("Worn_Square_Stain")));
  assert.ok(names.some((n) => n.startsWith("Worn_Square_Rut")));
  assert.ok(!names.some((n) => n.startsWith("Worn_Shed")));
  assert.ok(looks.length > 10 && looks.every((v) => v === false));
  assert.ok(
    !names.some((n) => /^(R_(Square|Path)_(Top|W)|Lamp_(Square|Path))/.test(n)),
  );
  assert.ok(
    names.some((n) => n.startsWith("R_Shed_W")) && names.includes("R_Shed_Top"),
  );
});

test("a house has an outside wherever one stands under the sky before it", () => {
  const b = Building.parse({
    trim: "332211",
    rooms: [
      room("Hall", [-20, -20, 20, 20]),
      room("Yard", [-20, -40, 20, -20], { air: true, wall: "b5523c" }),
    ],
    doors: [{ id: "Front", between: ["Hall", "Yard"], at: 10 }],
    windows: [{ room: "Hall", side: 0, at: -8, wide: 8 }],
    spots: { Start: [0, 0] },
  });
  const skin: { at: number[]; size: number[] }[] = [];
  drawBuilding(
    b,
    (name, at, size, color) => {
      if (/_O0_Yard/.test(name) && color === "b5523c") skin.push({ at, size });
      return {};
    },
    0,
  );
  const hit = (x: number, y: number) =>
    skin.some(
      ({ at, size }) =>
        Math.abs(x - at[0]) < size[0] / 2 && Math.abs(y - at[1]) < size[1] / 2,
    );
  // In front of the wall inside, so nobody looks at its bare back.
  assert.ok(skin.length && skin.every(({ at }) => at[2] < -20));
  assert.ok(hit(0, 5) && hit(-19, 3) && hit(-8, 1) && hit(10, 11));
  // Window and door stay open.
  assert.ok(!hit(-8, 5) && !hit(10, 4));
});
test("between the feet of a wheel nobody takes a short cut, a gate stays open", () => {
  const b = house();
  const feet = (deep: number) => [
    `box|-3.2,3,0|0.8,6,${deep}|a63a2e|Metal`,
    `box|3.2,3,0|0.8,6,${deep}|a63a2e|Metal`,
    "roundX|0,11.6,0|8,0.7,0.7|5a5f62|Metal",
  ];
  const under = (deep: number) =>
    planOf(b, { Big: feet(deep) }, [{ model: "Big", at: [-10, 0], y: 0 }]);
  assert.deepEqual(under(1).under, []);
  const wheel = under(12);
  assert.ok(wheel.under.length >= 6, String(wheel.under.length));
  // The player may go there, so the plan itself calls the squares free.
  for (const [c, q] of wheel.under) assert.equal(wheel.floor[q][c], ".");
  assert.match(planText(wheel).split("|")[2], /[o#]u+[o#]/);
});
