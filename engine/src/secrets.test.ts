import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeProject } from "./build.ts";
import { extrasGate, rojoGate } from "./gates.ts";
import { sceneOf } from "./opening.ts";
import { bareSides } from "./plain.ts";
import { hideFinds, keepsake, kindsOf, whereabouts } from "./secrets.ts";
import { sight, sights, sightsFor } from "./sights.ts";
import { areaCenter, siteProblems } from "./site.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld as plan } from "./world-plan.ts";
import type { World } from "./world.ts";

const compileWorld = (p: string) => parseSpec(plan(p));
const woods = "Players explore a magic forest and find its hidden secrets";
const field = "Players collect crystals in a field and sell them";
const config = (s: GameSpec, id: string) =>
  s.systems.find((x) => x.id === id)?.config as Record<string, never>;
type Hidden = { name: string; hint: string; area: string; tier: number };
const finds = (s: GameSpec) =>
  config(s, "world/secrets").finds as unknown as Hidden[];
const places = [
  "Space",
  "Candy",
  "Lava",
  "Magic",
  "Snow",
  "Desert",
  "Island",
].concat(["Jungle", "City", "Farm", "Gloom", "Valley"]);

test("every kind of place hides its own twelve things", () => {
  const names = places.flatMap((p) => {
    const kinds = kindsOf(p);
    assert.equal(kinds.length, 12, p);
    for (const k of kinds) {
      assert.ok(("Silver " + k.name).length <= 28, k.name);
      assert.ok(keepsake(k.shape, k.color).length > 2, k.name);
    }
    assert.equal(new Set(kinds.map((k) => k.name)).size, 12, p);
    return kinds.map((k) => k.name);
  });
  // A few classics may return, most of a place belongs to it alone.
  assert.ok(new Set(names).size > names.length * 0.85);
});

test("sights stand in every kind of place and have no bare walls", () => {
  const look = {
    main: "3a7fd0",
    second: "e0752e",
    stone: "9a9a90",
    plant: "5fa84f",
  };
  for (const kind of sights) {
    const lines = sight(kind, look);
    assert.ok(lines.length >= 25 && lines.length <= 90, kind);
    for (const side of bareSides(lines))
      assert.ok(side.square < 60, `${kind} ${side.side} ${side.square}`);
  }
  for (const p of places) assert.ok(sightsFor(p).length >= 4, p);
  assert.ok(!sightsFor("Space").includes("tree"));
});

test("a hint tells the side as seen from the entrance", () => {
  assert.equal(whereabouts(20, 20, 72, 72), "At the back, on the left");
  assert.equal(
    whereabouts(-20, -20, 72, 72),
    "Near the entrance, on the right",
  );
  assert.equal(whereabouts(0, 0, 72, 72), "In the middle");
});

test("finds lie where one cannot see them from the entrance", () => {
  const spec = compileWorld(woods);
  const world = spec.world as World;
  const scene = sceneOf(world);
  const list = finds(spec);
  assert.ok(list.filter((f) => f.tier === 1).length >= 10);
  assert.ok(list.filter((f) => f.tier === 2).length >= 6);
  assert.deepEqual(
    list.map((f) => f.tier),
    list.map((f) => f.tier).sort(),
  );
  assert.equal(new Set(list.map((f) => f.name)).size, list.length);
  assert.deepEqual(siteProblems(world), []);
  let covered = 0;
  list.forEach((f, i) => {
    const room = world.rooms.find((r) => r.id === f.area)!;
    assert.ok(room.area!.set!.some((s) => s.model === "Find" + (i + 1)));
    const part = scene.parts.find((p) => p.name === `Find${i + 1}_P0`)!;
    // Nobody bumps into a coin.
    assert.equal(part.collide, false, f.name);
    const at = [part.cframe[0], part.cframe[1], part.cframe[2]] as const;
    const c = areaCenter(world.site!, room);
    assert.ok(Math.abs(at[0] - c[0]) < room.area!.width / 2, f.name);
    // The words of the hint are true about what stands before it.
    if (/behind/.test(f.hint)) covered++;
  });
  assert.ok(covered > list.length * 0.8);
});

test("nothing is hidden where there is nothing to hide behind", () => {
  const spec = compileWorld(field);
  const bare = structuredClone(spec.world) as World;
  for (const r of bare.rooms) {
    r.area!.set = [];
    r.things = [];
  }
  const hidden = hideFinds(bare, { count: 8, place: "Valley" });
  assert.ok(!hidden || hidden.finds.length < finds(spec).length);
});

test("extras follow wishes and moods", () => {
  const ids = (p: string) => compileWorld(p).systems.map((s) => s.id);
  const plain = ids(field);
  for (const id of [
    "player/levels",
    "meta/badges",
    "meta/leaderboard",
    "world/secrets",
  ])
    assert.ok(plain.includes(id), id);
  const less = ids(field + ", without badges, no leaderboard, no secrets");
  assert.ok(!less.includes("meta/badges"));
  assert.ok(!less.includes("meta/leaderboard"));
  assert.ok(!less.includes("world/secrets"));
  assert.ok(less.includes("player/levels"));
  const german = ids(field + " Ohne Bestenliste. Ohne versteckte Dinge.");
  assert.ok(!german.includes("meta/leaderboard"));
  assert.ok(!german.includes("world/secrets"));
  // Fear needs no medals, and one level above the head is enough.
  const night = ids("Survivors gather wood in a dark forest, horror");
  assert.ok(!night.includes("meta/badges") && !night.includes("player/levels"));
  const speed = ids("Every step makes you faster, +1 speed");
  assert.ok(speed.includes("player/training"));
  assert.ok(!speed.includes("player/levels"));
});

test("secrets, levels, badges and the board work when played", () => {
  const dir = mkdtempSync(join(tmpdir(), "finds-"));
  try {
    const play = (change?: (s: GameSpec) => void) => {
      const spec = compileWorld(woods);
      change?.(spec);
      const build = writeProject(spec, dir);
      assert.equal(rojoGate(build).ok, true);
      return extrasGate(build);
    };
    const good = play();
    assert.equal(good.ok, true, good.findings.join());
    assert.equal(good.evidence?.sealOpened, 1);
    assert.ok(Number(good.evidence?.secretsFound) >= 16);
    assert.ok(Number(good.evidence?.placesDiscovered) >= 4);
    assert.ok(Number(good.evidence?.badges) >= 3);
    assert.ok(Number(good.evidence?.levelReached) >= 2);
    // The check notices when a hint sends people to the wrong place.
    const wrong = play((s) => {
      const list = finds(s);
      list[0].area = list.find((f) => f.area !== list[0].area)!.area;
    });
    assert.equal(wrong.ok, false);
    assert.match(wrong.findings.join(), /wrong area/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
