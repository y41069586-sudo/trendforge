import assert from "node:assert/strict";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { writeProject } from "./build.ts";
import { clientGate, flightGate, rojoGate } from "./gates.ts";
import { siteProblems } from "./site.ts";
import { parseSpec, Scenario, type GameSpec } from "./spec.ts";
import { workspaceFor } from "./world.ts";

// The core of a game in which people walk about on a flying plane.
const core = (from = "pilot/spiele/keep-it-flying-kern"): GameSpec =>
  parseSpec(
    JSON.parse(
      readFileSync(
        new URL(`../concepts/${from}/spec.json`, import.meta.url),
        "utf8",
      ),
    ),
  );
const deckOf = (spec: GameSpec) =>
  spec.world!.rooms.find((r) => r.area?.role === "deck")!;
/** Builds the game, may change a file of it, and lets one check run. */
const checked = (
  spec: GameSpec,
  gate = flightGate,
  spoil?: (project: string) => void,
) => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-flight-"));
  try {
    const result = writeProject(spec, join(dir, "project"));
    spoil?.(join(dir, "project"));
    const place = rojoGate(result);
    assert.ok(place.ok, place.findings.join("\n"));
    return gate(result);
  } finally {
    rmSync(dir, { recursive: true });
  }
};

const flown = (spec: GameSpec) => checked(spec);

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

  test("the leaf swings open on the way and nothing closes the opening behind it", () => {
    // A plane that waits on a rock for the people it fetches.
    const rescue = () => {
      const spec = core("beweis/pilot/kern");
      const deck = spec.systems.find((s) => s.id === "vehicle/deck")!;
      const row = { name: "the rock", kind: "field", from: 50, stop: true };
      Object.assign(deck.config!, { strips: [row], door: "Door" });
      Object.assign(deckOf(spec).area!.spots!, { Door: [-3.6, 6, 0, 270] });
      return spec;
    };
    const good = flown(rescue());
    assert.ok(good.ok, good.findings.join("\n"));
    const shut = rescue();
    const lining = shut.world!.site!.models!.LiningDoor as string[];
    lining.push("box|-4.9,2.8,6|0.3,5.4,3.6|f2b632|Metal");
    assert.match(flown(shut).findings.join("\n"), /The door leads nowhere/);
  });

  test("what moves in play takes its surface along", () => {
    const good = checked(core("beweis/pilot/kern"), clientGate);
    assert.ok(good.ok, good.findings.join("\n"));
    // The same plane, but nothing drawn follows the part below it.
    const left = checked(core("beweis/pilot/kern"), clientGate, (project) => {
      const file = readdirSync(project, { recursive: true, encoding: "utf8" })
        .filter((f) => /skin/.test(f) && f.endsWith(".luau"))
        .map((f) => join(project, f))
        .find((f) => readFileSync(f, "utf8").includes("function S:Trail()"))!;
      const source = readFileSync(file, "utf8");
      const still = "function S:Trail()\n\tif true then return end";
      writeFileSync(file, source.replace("function S:Trail()", still));
    });
    assert.match(left.findings.join("\n"), /its surface stays where it was/);
  });
});
