import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadAbilities } from "./abilities.ts";
import {
  Blueprint,
  blueprintRequest,
  compose,
  make,
  reviewBlueprint,
} from "./blueprint.ts";
import { answerWish, openGame, specOf } from "./changes.ts";
import type { Concept } from "./concept.ts";
import {
  approveCore,
  coreOf,
  graft,
  outermost,
  growGame,
  lostFrom,
  reviewCore,
  reviewGrown,
  reviewPlace,
} from "./core.ts";
import { valueAt } from "./edits.ts";
import { tryGame } from "./invent.ts";
import type { GameSpec } from "./spec.ts";

// A core that was built, changed once ("Der Wurf ist zu langsam"), approved and
// grown into the whole game.
const folder = fileURLToPath(
  new URL("../concepts/wurf/spiele/fahne-kern", import.meta.url),
);
const json = (file: string): unknown =>
  JSON.parse(readFileSync(join(folder, file), "utf8"));
const concept = json("concept.json") as Concept;
const blueprint = Blueprint.parse(json("blueprint.json"));
const game = openGame(folder);
const core = coreOf(folder);
const [first, tuned, grown] = [1, 2, 3].map((n) => specOf(folder, game, n));
const pace = (s: GameSpec) =>
  s.custom
    .find((m) => m.name === "CourseRules")!
    .source.match(/M\.gravity = (\d+)/)![1];

test("a core is small and carries only what the action needs", () => {
  assert.deepEqual(reviewCore(blueprint), []);
  assert.deepEqual(reviewPlace(first), []);
  const review = (b: Blueprint) =>
    reviewBlueprint(b, concept, loadAbilities(), { stage: "core" });
  const { findings, blueprint: read } = review(structuredClone(blueprint));
  assert.deepEqual(findings, []);
  // What the core leaves out is written down and never sold as done.
  assert.ok(read!.open.some((o) => o.point === "week"));
  const more = structuredClone(blueprint);
  more.extras.push({ what: "daily", serves: ["core"] });
  more.systems.push({ id: "economy/shop", config: {}, serves: ["core"] });
  more.systems.find((s) => s.id === "fx/feel")!.config.camera = 0;
  delete more.feedback;
  const said = review(more).findings.join("\n");
  for (const why of [
    /daily belong/,
    /economy\/shop belong/,
    /camera does not/,
    /feedback is missing/,
  ])
    assert.match(said, why);
  assert.match(reviewPlace(grown).join(), /6 areas, at most 3/);
});

test("the request of a core and of a build-out say what is asked", () => {
  const text = (o: Parameters<typeof blueprintRequest>[3]) =>
    JSON.stringify(blueprintRequest(concept, ["x"], [], o));
  assert.match(text({ stage: "core" }), /only the core of the game/);
  assert.match(text({ core }), /played the core and approved it/);
  assert.doesNotMatch(text({}), /only the core of the game|approved it/);
});

test("the whole game keeps the approved core, changes of the customer included", () => {
  assert.equal(pace(first), "60");
  assert.equal(pace(tuned), "110");
  assert.equal(pace(grown), "110");
  assert.deepEqual(lostFrom(core, grown), []);
  assert.ok(grown.world!.rooms.length > tuned.world!.rooms.length);
  // What the core left empty was filled by the build-out.
  const museum = ["custom", "CourseRules", "config", "museum"];
  assert.equal(valueAt(tuned, museum), "");
  assert.equal(valueAt(grown, museum), "Museum");
});

test("a core may grow at its end, and a story takes over the lead", () => {
  const value = (s: GameSpec, key: string) =>
    valueAt(s, ["custom", "CourseRules", "config", key]);
  const list = Object.entries(
    tuned.custom.find((m) => m.name === "CourseRules")!.config!,
  ).find(([, v]) => Array.isArray(v) && v.length)!;
  const [key, had] = list as [string, unknown[]];
  const more = structuredClone(grown);
  const set = (k: string, v: unknown) => {
    for (const m of more.custom) if (m.config) m.config[k] = v as never;
  };
  set(key, [...had, had[0]]);
  assert.deepEqual(lostFrom(core, more), []);
  assert.deepEqual(value(graft(more, core), key), [...had, had[0]]);
  // Another one in front pushes nothing of the core away.
  set(key, ["x", ...had.slice(1), had[0]]);
  assert.ok(lostFrom(core, more).length);
  assert.deepEqual(value(graft(more, core), key), [...had, had[0]]);
  set("lead", 0);
  assert.ok(lostFrom(core, more).some((l) => /lead/.test(l)));
  assert.equal(value(graft(more, core), "lead"), 1);
  more.systems.push({ id: "story/chapters", config: {} } as never);
  assert.equal(value(graft(more, core), "lead"), 0);
});

test("the edge of a core opens for the way on, its middle stays", () => {
  const more = structuredClone(grown);
  const at = core.at.find(
    (a) =>
      a[3] === "area" &&
      ((valueAt(core.spec, a) as { set?: unknown[] }).set?.length ?? 0) > 2,
  )!;
  const area = valueAt(more, at) as {
    width: number;
    set: { model: string; at: number[] }[];
  };
  const model = area.set[0].model;
  const gate = { ...area.set[0], model, at: [area.width / 2 - 1, 0] };
  area.set.push(gate);
  assert.deepEqual(lostFrom(core, more), []);
  const has = (s: GameSpec, p: object) =>
    (valueAt(s, at) as typeof area).set.some(
      (o) => JSON.stringify(o) === JSON.stringify(p),
    );
  assert.ok(has(graft(more, core), gate));
  // Something new in the middle does not stay, something lost there comes back.
  const middle = { ...gate, at: [1, 1] };
  area.set.push(middle);
  const inner = area.set.findIndex(
    (p) => Math.abs(p.at[0]) < 12 && Math.abs(p.at[1]) < 12 && p !== middle,
  );
  const [lost] = inner < 0 ? [] : area.set.splice(inner, 1);
  assert.ok(lostFrom(core, more).length);
  assert.ok(!has(graft(more, core), middle));
  if (lost) assert.ok(has(graft(more, core), lost));
});

test("a game in one room grows inside of it, clear of where people stood", () => {
  const at = core.at.find((a) => a[3] === "area")!;
  const [mine, more] = [structuredClone(core), structuredClone(grown)];
  type Place = {
    set: { model: string; at: number[]; turn?: number }[];
    spots?: Record<string, number[]>;
  };
  const [was, now] = [mine.spec, more].map((s) => valueAt(s, at) as Place);
  was.spots = { Bench: [0, 0], Pot: [0, 12] };
  now.spots = { ...was.spots, Stove: [10, 0] };
  const stove = { ...was.set[0], at: [10, 4] };
  now.set = [...was.set, stove];
  const there = (s: GameSpec) =>
    (valueAt(s, at) as Place).set.some((p) => p.at.join() === "10,4");
  assert.deepEqual(lostFrom(mine, more), []);
  assert.ok(there(graft(more, mine)));
  // Nothing new stands where somebody works.
  now.set.push({ ...stove, at: [1, 2] });
  assert.equal(lostFrom(mine, more).length, 1);
  assert.deepEqual(
    (valueAt(graft(more, mine), at) as Place).set.length,
    was.set.length + 1,
  );
});

test("a place that was changed before it was approved still grows", () => {
  const at = core.at.find((a) => a[3] === "area")!;
  const mine = structuredClone(core);
  mine.at = outermost([...mine.at, [...at, "set"], [...at, "set", 0, "y"]]);
  assert.deepEqual(mine.at, core.at);
  const more = structuredClone(grown);
  const area = valueAt(more, at) as { width: number; set: { at: number[] }[] };
  area.set.push({ ...area.set[0], at: [area.width / 2 - 1, 0] });
  const back = valueAt(graft(more, mine), at) as typeof area;
  assert.equal(back.set.length, area.set.length);
});

test("a build-out that changes the core gets the core back", () => {
  const other = structuredClone(grown);
  const m = other.custom.find((c) => c.name === "CourseRules")!;
  m.source = m.source.replace("M.gravity = 110", "M.gravity = 20");
  other.systems.find((s) => s.id === "fx/feel")!.config.music = 1;
  other.world!.rooms = other.world!.rooms.filter((r) => r.id !== "Wiese");
  assert.equal(lostFrom(core, other).length, 3);
  const back = graft(other, core);
  assert.deepEqual(lostFrom(core, back), []);
  assert.equal(pace(back), "110");
  assert.ok(back.world!.rooms.some((r) => r.id === "Dorf"));
  // A plan that forgets the mechanic of the core is asked again.
  assert.match(
    reviewGrown({ ...blueprint, use: [] }, core).join(),
    /played with trick-course/,
  );
  // Every build of this blueprint gets the core, not only the last one.
  const use = loadAbilities().filter((a) => a.id === "trick-course");
  const world = structuredClone(first.world!);
  for (const name of Object.keys(use[0].models))
    delete world.site!.models![name];
  const args = [blueprint, use, "x", world] as const;
  assert.equal(pace(compose(concept, args[0], [...use], "x", world)), "60");
  assert.equal(
    pace(make({ concept, core }, args[0], [...use], "x", world)),
    "110",
  );
});

test("the approved core is protected and the build-out is a version", async () => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-core-"));
  cpSync(folder, dir, { recursive: true });
  const two = {
    ...game,
    current: 2,
    versions: game.versions.slice(0, 2),
    kept: [],
  };
  const approved = approveCore(two, tuned, blueprint);
  assert.equal(approved.kept.length, 1);
  // Approved again it is still one core.
  assert.equal(approveCore(approved, tuned, blueprint).kept.length, 1);
  const none = {
    ask: () => Promise.reject(Error("no model")),
    build: () => {
      throw Error("no build");
    },
  };
  const back = await answerWish(dir, game, "zurück", none);
  assert.equal(back.game.current, 2);
  assert.deepEqual(specOf(dir, back.game), tuned);
  // A game that is not built on this core cannot become its next version.
  const stranger = mkdtempSync(join(tmpdir(), "risebrick-other-"));
  cpSync(join(folder, "spec.json"), join(stranger, "spec.json"));
  assert.throws(() => growGame(dir, game, stranger), /approved core changed/);
  // A core nobody approved is no ground to build on.
  const raw = mkdtempSync(join(tmpdir(), "risebrick-raw-"));
  cpSync(join(folder, "spec.json"), join(raw, "spec.json"));
  assert.throws(() => coreOf(raw), /noch nicht freigegeben/);
});

test("the grown game passes every check", () => {
  const { findings, scenarios } = tryGame(
    () => grown,
    mkdtempSync(join(tmpdir(), "risebrick-grown-")),
  );
  assert.deepEqual(findings, []);
  assert.equal(scenarios, 6);
});

test("a core that begins in the air may begin on the ground in the whole game, its scenarios begin as before", () => {
  const pilot = fileURLToPath(
    new URL("../concepts/beweis/pilot/kern", import.meta.url),
  );
  const core = coreOf(pilot);
  const more = structuredClone(core.spec);
  const deck = more.systems.find((s) => s.id === "vehicle/deck")!;
  Object.assign(deck.config, { aloft: 0, distance: 44000, stay: true });
  const rock = more.world!.rooms.find((r) => r.id === "Rock")!;
  rock.area!.role = "landmark";
  const plane = more.world!.rooms.find((r) => r.id === "Plane")!;
  plane.area!.adjoins = true;
  const next = graft(more, core);
  assert.deepEqual(lostFrom(core, next), []);
  const now = next.systems.find((s) => s.id === "vehicle/deck")!.config;
  assert.equal(now.aloft, 0);
  assert.equal(now.distance, 44000);
  assert.equal(
    next.world!.rooms.find((r) => r.id === "Rock")!.area!.role,
    "landmark",
  );
  assert.equal(
    next.world!.rooms.find((r) => r.id === "Plane")!.area!.adjoins,
    true,
  );
  assert.deepEqual(next.scenarios![0].from, {
    "vehicle/deck": { aloft: 6, distance: 26000 },
  });
  // A switch of the core may get its line of the checklist, nothing else of it changes.
  const button = (s: GameSpec) =>
    (
      s.systems.find((x) => x.id === "vehicle/deck")!.config.buttons as {
        name: string;
        check?: number;
      }[]
    )[0];
  button(more).check = 1;
  assert.equal(button(graft(more, core)).check, 1);
  button(more).name = "OTHER";
  assert.equal(button(graft(more, core)).name, "BATTERY");
  assert.equal(button(graft(more, core)).check, undefined);
  // How it flies stays what was approved.
  deck.config.stall = 20;
  assert.ok(lostFrom(core, more).some((l) => /stall/.test(l)));
  assert.equal(
    graft(more, core).systems.find((s) => s.id === "vehicle/deck")!.config
      .stall,
    62,
  );
});
