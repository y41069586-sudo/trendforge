import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeProject } from "./build.ts";
import { bootGate, clientGate, modulesGate, rojoGate } from "./gates.ts";
import { loadLibrary, resolveConfig } from "./library.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld } from "./world-plan.ts";

/** Any small world, with the blocks under test in it. A fixture, not a game. */
function withBlocks(
  blocks: Record<string, Record<string, unknown>>,
  spots: Record<string, [number, number]>,
): GameSpec {
  const raw = structuredClone(
    compileWorld("Players collect crystals in a field and sell them"),
  ) as unknown as {
    world: {
      rooms: { id: string; area: Record<string, unknown> }[];
      site: { models: Record<string, string[]> };
    };
    systems: { id: string; config: Record<string, unknown> }[];
  };
  raw.world.rooms.find((r) => r.id === "Plaza")!.area.spots = spots;
  raw.world.site.models.Table = [
    "box|0,2.6,0|5,0.4,3|8a5a34|Wood",
    "box|-2.1,1.2,-1.1|0.4,2.4,0.4|6b4326|Wood",
    "box|2.1,1.2,-1.1|0.4,2.4,0.4|6b4326|Wood",
    "box|-2.1,1.2,1.1|0.4,2.4,0.4|6b4326|Wood",
    "box|2.1,1.2,1.1|0.4,2.4,0.4|6b4326|Wood",
  ];
  for (const [id, config] of Object.entries(blocks))
    raw.systems.push({ id, config });
  return parseSpec(raw);
}
function play(spec: GameSpec, more = false) {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-modules-"));
  try {
    const built = writeProject(spec, dir);
    assert.deepEqual(rojoGate(built).findings, []);
    const gates = more
      ? [bootGate(built), clientGate(built), modulesGate(built)]
      : [modulesGate(built)];
    for (const g of gates) assert.deepEqual(g.findings, [], g.gate);
    return gates.at(-1)!.evidence as Record<string, unknown>;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const thing = { icon: "crate", model: "Table", wide: 2, deep: 1 };
const placing = {
  spots: ["PlotA", "PlotB"],
  wide: 8,
  deep: 8,
  kinds: [
    { key: "Table", name: "Table", ...thing, start: 1 },
    { key: "Bench", name: "Bench", ...thing, price: 50 },
  ],
};
const table = { model: "Table", count: 3, near: "wall" };
const kind = (key: string, where: string, more = {}) => ({
  key,
  where,
  ...more,
});
const rooms = {
  gate: "Gate",
  length: 8,
  sides: 3,
  prize: 40,
  kinds: [
    kind("start", "start"),
    kind("corridor", "way", { deep: 2 }),
    kind("office", "any", { wide: 2, things: [table] }),
    kind("store", "side", { things: [{ ...table, near: "corner" }] }),
    kind("finish", "finish", { wide: 2, name: "The exit" }),
  ],
};
const game = (key: string, win: string, seconds = 12) => ({
  key,
  title: key,
  rule: "Do it",
  win,
  seconds,
  spot: "Ring",
});
const spots: Record<string, [number, number]> = {
  Gate: [0, 0],
  Ring: [6, 6],
  PlotA: [-10, 0],
  PlotB: [10, 0],
};

test("plots, new rooms and short games work in one exported game", () => {
  const found = play(
    withBlocks(
      {
        "world/placing": placing,
        "world/rooms": rooms,
        "core/minigames": {
          prize: 25,
          games: [
            game("Last", "last"),
            game("Points", "points"),
            game("Race", "first"),
          ],
        },
      },
      spots,
    ),
    true,
  );
  assert.equal(found.bought, "Bench");
  assert.equal(found.rooms, 11);
  assert.equal((found.rounds as string[]).length, 2);
  assert.ok((found.called as { begin: number }).begin >= 2);
});

test("every way to win comes to an end, also with one game and no place for it", () => {
  for (const win of ["survive", "goal", "last"]) {
    const only = { ...game("Only", win), spot: "" };
    const found = play(withBlocks({ "core/minigames": { games: [only] } }, {}));
    assert.deepEqual(found.rounds, ["Only", "Only"], win);
    assert.equal(found.votes, undefined, win);
  }
});

test("what cannot work is refused before anybody plays", () => {
  const broken = withBlocks(
    { "world/rooms": { ...rooms, kinds: [kind("start", "start")] } },
    spots,
  );
  const dir = mkdtempSync(join(tmpdir(), "risebrick-modules-"));
  try {
    const built = writeProject(broken, dir);
    assert.ok(rojoGate(built).ok);
    assert.match(bootGate(built).findings.join(), /world\/rooms/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the blocks are in the library with everything they need", () => {
  const library = loadLibrary();
  for (const id of ["world/rooms", "world/placing", "core/minigames"]) {
    const system = library.get(id)!;
    for (const need of system.dependsOn)
      assert.ok(library.has(need), `${id} needs ${need}`);
    // The defaults alone are valid settings.
    assert.ok(resolveConfig(system.config, {}, id), id);
  }
});
