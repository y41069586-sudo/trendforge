import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { z } from "zod";
import { writeProject } from "./build.ts";
import {
  clientGate,
  extrasGate,
  placeGate,
  rojoGate,
  scenarioGate,
  siteGate,
  startGate,
} from "./gates.ts";
import { drawKit, Kit } from "./kit.ts";
import { partsOf, pattern } from "./models.ts";
import { plainThings } from "./plain.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { workspaceFor } from "./world.ts";

// A whole game in one yard, drawn by a model through the blueprint.
const saved = JSON.parse(
  readFileSync(
    new URL("../concepts/wurf-ei/spiele/egg-up/spec.json", import.meta.url),
    "utf8",
  ),
);
const game = parseSpec(saved);
type Node = { $properties?: Record<string, unknown>; [key: string]: unknown };
const mapOf = (spec: GameSpec) =>
  (workspaceFor(spec.world!, spec.assets) as Record<string, Node>)
    .Map as Record<string, Node>;
const changed = (change: (site: any, room: (id: string) => any) => void) => {
  const spec = structuredClone(saved);
  change(spec.world.site, (id) =>
    spec.world.rooms.find((r: { id: string }) => r.id === id),
  );
  return spec;
};

describe("a game in one yard", { concurrency: true }, () => {
  test("walls, towers, pens, own stations and plates are built", () => {
    const map = mapOf(game);
    const all = Object.values(map).flatMap((area) => Object.keys(area));
    for (const [name, least] of [
      [/^Wall/, 40],
      [/^House\d+Glass/, 40],
      [/^Slot\d+$/, 5 * 24],
      [/^Station\d+$/, 12],
      [/^Launch\d+$/, 5],
      [/^Opens$/, 3],
    ] as const)
      assert.ok(
        all.filter((n) => name.test(n)).length >= least,
        `${name}: ${all.filter((n) => name.test(n)).length}`,
      );
    assert.deepEqual(plainThings(game.world!), []);
  });
  test("fewer places in a pen, other surroundings", () => {
    const map = mapOf(
      parseSpec(
        changed((site, room) => {
          site.surround = "hills";
          delete site.skyline;
          room("Pen1").area.slots = 12;
          delete room("Coop").area.opens;
        }),
      ),
    );
    const slots = Object.keys(map.Pen1).filter((n) => /^Slot\d+$/.test(n));
    assert.equal(slots.length, 12);
    assert.ok(!map.Coop.Opens);
    const all = Object.values(map).flatMap((area) => Object.keys(area));
    assert.ok(!all.some((n) => /^House\d+Glass/.test(n)));
  });
  test("it plays from the first launch to the shop", () => {
    const dir = mkdtempSync(join(tmpdir(), "risebrick-yard-"));
    try {
      const build = writeProject(game, join(dir, "project"));
      for (const gate of [
        rojoGate,
        placeGate,
        siteGate,
        scenarioGate,
        clientGate,
        startGate,
        extrasGate,
      ]) {
        const result = gate(build);
        assert.ok(result.ok, result.gate + ": " + result.findings.join("; "));
      }
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});

test("creatures, scenery, bars and eggs of the kit are valid models", () => {
  const tried: Record<string, number> = {};
  const { oneOf } = z.toJSONSchema(Kit, { io: "input" }) as unknown as {
    oneOf: {
      properties: Record<string, { const?: string; enum?: string[] }>;
    }[];
  };
  const values = (kind: string, key: string) =>
    oneOf.find((o) => o.properties.kind.const === kind)!.properties[key].enum!;
  const draw = (kit: object) => {
    const lines = drawKit(kit as Parameters<typeof drawKit>[0]);
    for (const l of lines) assert.match(l, pattern);
    const kind = (kit as { kind: string }).kind;
    tried[kind] = (tried[kind] ?? 0) + 1;
    return partsOf(lines);
  };
  const c = { main: "ff7a59", second: "ffe3c9", glow: "3aa0ff" };
  for (const body of values("creature", "body"))
    for (const rarity of [1, 4, 7]) {
      const parts = draw({ kind: "creature", body, rarity, seed: 3, ...c });
      // It stands on the ground, not in it.
      const low = Math.min(...parts.map((p) => p.offset[1] - p.size[1] / 2));
      assert.ok(low > -0.6, `${body}: ${low}`);
    }
  for (const what of values("scenery", "what"))
    draw({ kind: "scenery", what, seed: 2, ...c });
  for (const head of values("bar", "head")) {
    const parts = draw({
      kind: "bar",
      head,
      weight: 6,
      main: "c98a4b",
      second: "e8b84a",
    });
    const wide = Math.max(
      ...parts.map((p) => Math.abs(p.offset[0]) + p.size[0] / 2),
    );
    assert.ok(wide > 3 && wide < 11, `${head} reaches ${wide}`);
  }
  for (const form of values("egg", "pattern"))
    draw({ kind: "egg", shell: "fff1cf", marks: "ff7a59", pattern: form });
  assert.ok(tried.creature >= 20 && tried.scenery >= 10 && tried.bar >= 8);
});
