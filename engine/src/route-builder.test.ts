import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { sample } from "./story-sample.ts";
import { Project, specOf, filesOf } from "./project.ts";
import { workbench, offeredTools } from "./workbench.ts";
import { RoutePlan, routeFiles } from "./route-builder.ts";
import { storyOf } from "./story.ts";

const plan = RoutePlan.parse({
  departure: "Field crew",
  lobby: ["CheckIn", "WaitingBench", "Luggage", "LampPost"],
  title: "Cold storage",
  intro: "The crate is moving. Find out why before the gallery opens.",
  places: [
    {
      name: "Ice dig",
      floor: "a1dbed",
      wall: "537f9a",
      surface: "Ice",
      set: ["Crystal", "Crate", "Generator", "Rocks"],
    },
    {
      name: "Lab",
      floor: "687981",
      wall: "a1dbed",
      set: ["LabBench", "SinkUnit", "FileCabinets", "Fridge"],
    },
    {
      name: "Museum",
      floor: "ba936b",
      wall: "6d3926",
      surface: "Marble",
      set: ["StandingLamp", "LibraryShelf", "Ficus", "WaitingBench"],
    },
  ],
  goals: [
    {
      at: 1,
      kind: "gather",
      text: "Chip two fossils out of the ice",
      label: "Extract",
      model: "bone",
      count: 2,
    },
    {
      at: 2,
      kind: "code",
      text: "Read the lab logs to open the scanner",
      notes: ["Ribs #", "Feet #"],
      order: "Ribs then feet",
    },
    {
      at: 1,
      kind: "use",
      text: "Tag the ice core for quarantine",
      model: "crystal",
      placed: "parcel",
      label: "Seal",
    },
    {
      at: 3,
      kind: "choose",
      text: "Which specimen cannot walk?",
      options: [
        { label: "Leg", model: "bone" },
        { label: "Shell", model: "shell" },
      ],
      right: 2,
    },
    {
      at: 3,
      kind: "use",
      text: "Install the safe exhibit",
      label: "Unpack",
      model: "parcel",
      placed: "shell",
    },
  ],
  ending: "Opening day",
  payoff: "The only thing running through the museum is the crowd.",
});
function fresh(t: import("node:test").TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "route-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return Project.create(join(dir, "game"), "An ice dig and a museum");
}
test("a compact plan expands once, with a return trip and doors tied to progress", async (t) => {
  const p = fresh(t);
  assert.ok(offeredTools().find((tool) => tool.name === "build_route"));
  const bench = workbench(p);
  const before = new Map(p.files);
  await bench.use("build_route", plan);
  assert.deepEqual(p.files, routeFiles(before, plan));
  const after = p.digest;
  assert.equal(specOf(p.files).meta.title, plan.title);
  const story = storyOf(specOf(p.files))!;
  assert.deepEqual(
    story.chapters[0].steps.map((s) => s.opens),
    [["Gate1"], [], ["Gate2"], [], []],
  );
  assert.equal(story.chapters[0].steps[4].placed, "Routeshell");
  const input = Buffer.byteLength(JSON.stringify(plan));
  const expanded = [...p.files].reduce(
    (n, [k, v]) =>
      before.has(k)
        ? n
        : n +
          Buffer.byteLength(
            k.endsWith(".json") ? JSON.stringify(JSON.parse(v)) : v,
          ),
    0,
  );
  t.diagnostic(
    input +
      " bytes of decisions, " +
      expanded +
      " bytes of new files (JSON minified)",
  );
  assert.ok(expanded > 4 * input);
  await assert.rejects(bench.use("build_route", plan), /already exists/);
  assert.equal(p.digest, after);
  assert.notEqual(p.book.state, "finished");
});
test("rejects skips, inaccessible goals, missing models, repetition and collisions atomically", async (t) => {
  const p = fresh(t),
    before = p.digest,
    bench = workbench(p);
  for (const bad of [
    { ...plan, goals: plan.goals.slice(1) },
    { ...plan, goals: plan.goals.slice(0, 3) },
    { ...plan, lobby: ["Crate", "Absent"] },
    { ...plan, goals: [1, 2, 3].map((at) => ({ ...plan.goals[0], at })) },
    {
      ...plan,
      places: plan.places.map((p, i) => (i === 2 ? { ...p, turn: "west" } : p)),
    },
  ]) {
    await assert.rejects(bench.use("build_route", bad));
    assert.equal(p.digest, before);
  }
});
test(
  "exported route runs through the lobby to a saved win",
  { skip: !process.env.RISEBRICK_TYPES },
  async (t) => {
    const p = fresh(t);
    const bench = workbench(p);
    await bench.use("build_route", plan);
    const gates = bench.check(true);
    for (const g of gates) assert.ok(g.ok, JSON.stringify(g).slice(0, 2000));
    const proof = gates.find((g) => g.gate === "story")?.evidence;
    t.diagnostic(JSON.stringify(proof));
    assert.equal(proof?.storyChapters, 1);
  },
);

test("a larger route can bind an existing server mechanic and still requires review", async (t) => {
  const p = fresh(t);
  const bench = workbench(p);
  const source = filesOf(sample())
    .get("modules/server/Clock.luau")!
    .replaceAll("N3", "P1S1");
  p.files.set("modules/server/Clock.luau", source);
  await bench.use("part", {
    id: "tower",
    kind: "environment",
    what: "A clock tower that runs backwards",
    serves: "A tower changes with every minute",
    ours: "Climb down into the future",
  });
  const route = {
    ...plan,
    part: "tower",
    places: Array.from({ length: 12 }, (_, i) => ({
      ...plan.places[i % 3],
      name: "Landing " + (i + 1),
    })),
    goals: [
      {
        kind: "wait",
        module: "Clock",
        signal: "Done",
        only: "P1S1",
        at: 1,
        text: "Wind the clock",
      },
      ...Array.from({ length: 11 }, (_, i) => ({
        ...plan.goals[i % 2 ? 0 : 2],
        at: i + 2,
      })),
    ],
  };
  await assert.rejects(
    bench.use("build_route", {
      ...route,
      goals: route.goals.map((g, i) => (i ? g : { ...g, signal: "Missing" })),
    }),
    /no signal/,
  );
  await bench.use("build_route", route);
  const s = specOf(p.files);
  assert.equal(s.custom[0].source, source);
  assert.equal(storyOf(s)!.chapters[0].steps[0].system, "custom/Clock");
  assert.equal(s.world!.rooms[1].area!.building!.doors.length, 11);
  assert.ok(p.book.parts[0].files?.includes("world.json"));
  assert.equal(p.book.parts[0].state, "open");
});
