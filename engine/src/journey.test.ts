import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseSpec, type GameSpec } from "./spec.ts";
import { storyMap, storyProblems } from "./story.ts";

// A story that leads through a city, a drive, several halls and a flight.
const spec = parseSpec(
  JSON.parse(
    readFileSync(
      new URL("../concepts/pilot/spiele/keep-it-flying/spec.json", import.meta.url),
      "utf8",
    ),
  ),
);
type Step = Record<string, unknown> & { kind: string; system: string; goes: string; spots: string[] };
const chapters = (game: GameSpec) =>
  (
    game.systems.find((s) => s.id === "story/chapters")!.config as {
      chapters: { area: string; steps: Step[] }[];
    }
  ).chapters;
const steps = (game: GameSpec) => chapters(game).flatMap((c) => c.steps);

test("a journey from bed to landing holds together", () => {
  assert.deepEqual(storyProblems(spec), []);
});

test("halls that adjoin are walked through, separate ones are not", () => {
  const game = structuredClone(spec);
  const joined = game.world!.rooms.filter((r) => r.area?.adjoins);
  assert.ok(joined.length > 1);
  for (const r of joined) r.area!.adjoins = false;
  assert.match(storyProblems(game).join("\n"), /Another area is another chapter/);
});

test("a wait needs a system that is there", () => {
  const game = structuredClone(spec);
  const wait = steps(game).find((s) => s.kind === "wait")!;
  wait.system = "vehicle/none";
  assert.match(storyProblems(game).join("\n"), /there is no system vehicle\/none/);
});

test("a step that goes somewhere needs that place, and the map is told about it", () => {
  const game = structuredClone(spec);
  const going = steps(game).find((s) => s.goes);
  assert.ok(going, "the journey uses no step that goes somewhere");
  const told = JSON.stringify([...Object.values(storyMap(spec.systems) ?? {})].map((v) => (v instanceof Map ? [...v] : v instanceof Set ? [...v] : v)));
  assert.ok(told.includes(going.goes), told.slice(0, 400));
  going.goes = "Nowhere";
  assert.match(storyProblems(game).join("\n"), /Nowhere/);
});
