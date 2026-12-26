import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { writeProject } from "./build.ts";
import { flightGate, rojoGate } from "./gates.ts";
import { siteProblems } from "./site.ts";
import { parseSpec, Scenario, type GameSpec } from "./spec.ts";
import { workspaceFor } from "./world.ts";

// The core of a game in which people walk about on a flying plane.
const core = (): GameSpec =>
  parseSpec(
    JSON.parse(
      readFileSync(
        new URL(
          "../concepts/pilot/spiele/keep-it-flying-kern/spec.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ),
  );
const deckOf = (spec: GameSpec) =>
  spec.world!.rooms.find((r) => r.area?.role === "deck")!;
const flown = (spec: GameSpec) => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-flight-"));
  try {
    const result = writeProject(spec, join(dir, "project"));
    const place = rojoGate(result);
    assert.ok(place.ok, place.findings.join("\n"));
    return flightGate(result);
  } finally {
    rmSync(dir, { recursive: true });
  }
};

describe("flying together", { concurrency: true }, () => {
  test("the floor of a vehicle only marks where it is, the drawn one carries", () => {
    const spec = core();
    assert.deepEqual(siteProblems(spec.world!), []);
    const id = deckOf(spec).id;
    const tree = JSON.parse(
      JSON.stringify(workspaceFor(spec.world!, spec.assets)),
    );
    const find = (node: any, name: string): any => {
      if (!node || typeof node !== "object") return;
      if (node[name]) return node[name];
      for (const v of Object.values(node)) {
        const hit = find(v, name);
        if (hit) return hit;
      }
    };
    const room = find(tree, id);
    assert.equal(room.Floor.$properties.CanCollide, false);
    assert.equal(room.Floor.$properties.Transparency, 1);
  });

  test("a button on the screen needs a topic and what it says", () => {
    const say = (step: object) =>
      Scenario.safeParse({
        name: "Levers",
        steps: [
          { do: "join", who: "Ann" },
          step,
          { do: "expect", who: "Ann", attribute: "Aboard", value: true },
        ],
      }).success;
    const at = "deck",
      data = { what: "throttle", value: 1 };
    assert.ok(say({ do: "send", who: "Ann", at, data }));
    assert.ok(!say({ do: "send", who: "Ann", at }));
    assert.ok(!say({ do: "send", who: "Ann", data }));
  });

  test("a whole crew lands, a plane that cannot lift off is refused", () => {
    const good = flown(core());
    assert.ok(good.ok, good.findings.join("\n"));
    const heavy = core();
    const deck = heavy.systems.find((s) => s.id === "vehicle/deck")!;
    (deck.config as Record<string, unknown>).stall = 140;
    (deck.config as Record<string, unknown>).power = 6;
    assert.equal(flown(heavy).ok, false);
  });
});
