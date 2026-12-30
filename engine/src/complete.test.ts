import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeProject } from "./build.ts";
import { codesFor, complete, readWishes } from "./complete.ts";
import { extrasGate, rojoGate } from "./gates.ts";
import { ideas } from "./ideas.ts";
import { readScene } from "./measure.ts";
import { clear, open, sight } from "./opening.ts";
import { compileRoute } from "./route.ts";
import type { Vec } from "./scene.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { firstWare } from "./stall.ts";
import { compileWorld } from "./world-plan.ts";

type Named = { key: string; name: string; effect: string };
const config = (
  s: { systems: { id: string; config?: object }[] },
  id: string,
) =>
  s.systems.find((x) => x.id === id)?.config as
    | Record<string, never[]>
    | undefined;

test("wishes and refusals are read in both languages", () => {
  assert.equal(
    readWishes("A race game without a shop, codes or events").events,
    false,
  );
  assert.equal(
    readWishes("Rennspiel ohne Shop und Codes, aber mit Events").events,
    true,
  );
  assert.equal(
    readWishes("Rennspiel ohne Shop und Codes, aber mit Events").codes,
    false,
  );
  assert.equal(readWishes("Sammelspiel mit Tauschen").trade, true);
  assert.equal(readWishes("Work in a workshop").shop, undefined);
  assert.equal(readWishes("No robux, please").passes, false);
});

test("the same planner adds different things to different ideas", () => {
  const loud = compileWorld("Throw silly eggs into space and hatch cute pets");
  const calm = compileWorld(
    "A calm island where you collect shells and sell them",
  );
  const fear = compileWorld(
    "Horror: gather lost dolls in a dark abandoned forest",
  );
  for (const spec of [loud, calm, fear]) {
    assert(config(spec, "camera/sequence")!.cutscenes.length, "opening");
    parseSpec(spec);
    // Nothing is sold that does nothing.
    const offers = config(spec, "economy/shop")!.offers as Named[];
    const perks = config(spec, "player/perks")! as unknown as Record<
      string,
      Named[]
    >;
    assert.deepEqual(
      offers.map((o) => o.key),
      perks.upgrades.map((u) => u.key),
    );
    const sold = (spec as { monetization?: GameSpec["monetization"] })
      .monetization;
    assert.deepEqual(
      (sold?.gamePasses ?? []).map((p) => p.key),
      perks.passes.map((p) => p.key),
    );
  }
  assert(config(loud, "economy/trade") && config(loud, "core/events"));
  assert(!config(calm, "core/events") && config(calm, "economy/rewards"));
  for (const id of ["core/events", "economy/rewards", "economy/trade"])
    assert(!config(fear, id), "horror stays free of " + id);
  assert.equal((fear as { monetization?: unknown }).monetization, undefined);
  assert.notDeepEqual(
    config(loud, "economy/shop")!.offers,
    config(calm, "economy/shop")!.offers,
  );
});

test("a refusal leaves the part out and money nobody can spend too", () => {
  const bare = compileWorld(
    "Obby in the clouds without a shop, codes and events",
  );
  for (const id of ["economy/shop", "economy/rewards", "core/events"])
    assert(!config(bare, id), id);
  const still = compileWorld("Race in a neon city without an intro");
  assert(!config(still, "camera/sequence") && config(still, "economy/shop"));
});

test("day, night, weather and rolling come where the idea speaks of them", () => {
  type Phase = { name: string; weather: string; coins: number; danger: number };
  const sky = (prompt: string) =>
    config(compileWorld(prompt), "world/cycle")?.phases as unknown as
      | Phase[]
      | undefined;
  const farm = sky("A cozy farm with day and night where you sell apples")!;
  assert.deepEqual(
    farm.map((p) => p.name),
    ["Day", "Night", "Morning"],
  );
  // A harder time has to be worth staying out for.
  for (const p of farm) if (p.danger > 1) assert(p.coins > 1, p.name);
  assert(
    sky("Ein Feld zum Ernten und Verkaufen mit Gewitter")!.some(
      (p) => p.weather === "storm",
    ),
  );
  assert(!sky("A cozy farm without day and night where you sell apples"));
  assert(!sky("A cozy farm where you sell apples"));
  const auras = "Collect shells on an island, sell them and roll for auras";
  const kinds = config(compileWorld(auras), "economy/rolls")!
    .kinds as unknown as { odds: number; coins: number }[];
  for (let i = 1; i < kinds.length; i++)
    assert(
      kinds[i].odds > kinds[i - 1].odds && kinds[i].coins > kinds[i - 1].coins,
    );
  assert(
    !config(
      compileWorld("Collect shells on an island and sell them, no auras"),
      "economy/rolls",
    ),
  );
});

test("completing twice changes nothing and own parts stay", () => {
  const prompt = "Collect apples on a cozy farm and sell them";
  const once = parseSpec(compileWorld(prompt));
  assert.deepEqual(parseSpec(complete(structuredClone(once), prompt)), once);
  const mine = structuredClone(once);
  const shop = mine.systems.find((s) => s.id === "economy/shop")!;
  shop.config = { offers: [] };
  complete(mine, prompt);
  assert.deepEqual(shop.config, { offers: [] });
});

test("codes come from the title and stay typable", () => {
  for (const title of ["Ümläut Höhe", "A B", "The Ninth Pulse"])
    for (const { code } of codesFor(title, 50))
      assert.match(code, /^[A-Z0-9]{4,20}$/);
});

test("frequent and rare ideas all get a valid whole game", () => {
  let openings = 0;
  const list = ideas(12, 77);
  for (const idea of list) {
    const spec = parseSpec(compileWorld(idea.prompt));
    openings += config(spec, "camera/sequence") ? 1 : 0;
  }
  assert.equal(openings, list.length);
});

test("the opening flight never meets a wall in the built place", () => {
  const dir = mkdtempSync(join(tmpdir(), "opening-"));
  try {
    for (const [n, draft] of [
      compileWorld("Tycoon with a race track in a neon city"),
      compileWorld("Horror: survive the night in a forest around a lantern"),
      compileRoute("Reception -> Ward -> Laboratory -> Archive"),
    ].entries()) {
      const spec = parseSpec(draft);
      const build = writeProject(spec, join(dir, "p" + n));
      assert(rojoGate(build).ok);
      const scene = readScene(build.placeFile, join(dir, n + ".json"));
      const scenes = config(spec, "camera/sequence")! as unknown as {
        points: { name: string; position: Vec; lookAt: Vec }[];
        cutscenes: { shots: { from: string; to: string }[] }[];
      };
      const at = new Map(scenes.points.map((p) => [p.name, p]));
      for (const shot of scenes.cutscenes[0].shots) {
        const [a, b] = [at.get(shot.from)!, at.get(shot.to)!];
        assert(clear(scene, a.position, b.position, 1), n + " " + shot.from);
        assert(open(scene, b, 60, 3) > 0.7, n + " covered " + shot.to);
        assert(sight(scene, b.position, b.lookAt) > 0.4, n + " " + shot.to);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the gate notices goods without an effect and goals that cannot be reached", () => {
  const dir = mkdtempSync(join(tmpdir(), "extras-"));
  const run = (name: string, change: (s: GameSpec) => void) => {
    const spec = parseSpec(compileWorld("Obby in the clouds"));
    change(spec);
    const build = writeProject(spec, join(dir, name));
    assert(rojoGate(build).ok);
    return extrasGate(build);
  };
  try {
    const fine = run("fine", () => {});
    assert(fine.ok, fine.findings.join());
    assert(fine.evidence!.codes && fine.evidence!.goals);
    const hollow = run("hollow", (s) => {
      s.systems.find((x) => x.id === "player/perks")!.config.upgrades = [];
    });
    assert.match(hollow.findings.join(), /Nothing happens after buying/);
    const weak = run("weak", (s) => {
      const list = s.systems.find((x) => x.id === "core/events")!.config
        .list as { effect: string }[];
      list[0].effect = "luck";
    });
    assert.equal(weak.ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the shop is a place on the map with goods of that place", () => {
  const goods = new Set<string>();
  const looks = new Set<string>();
  for (const [prompt, sign] of [
    ["Collect snowballs in a snowy village and sell them", "Shop"],
    ["Horror: collect lost dolls and sell them in a dark forest", "Take one"],
    ["Collect crystals on a space station and sell them", "Supply"],
    ["Collect gold in an old medieval castle and sell it", "Trader"],
  ]) {
    const spec = parseSpec(compileWorld(prompt));
    const stall = spec
      .world!.rooms.flatMap((r) => r.area?.set ?? [])
      .filter((s) => s.model === "Stall");
    assert.equal(stall.length, 1, prompt);
    assert.equal(stall[0].sign, sign);
    const { offers } = config(spec, "economy/shop") as unknown as {
      offers: { label: string }[];
    };
    const lines = spec.world!.site!.models!.Stall;
    // Board, lamp, then one cushion for each thing on sale.
    assert(lines.length > firstWare + offers.length);
    const cushions = lines
      .slice(firstWare, firstWare + offers.length)
      .map((l) => Number(l.split("|")[1].split(",")[0]));
    cushions.slice(1).forEach((x, i) => assert(x - cushions[i] > 1.5));
    looks.add(lines.slice(firstWare + offers.length).join());
    goods.add(offers.map((o) => o.label).join());
  }
  assert.equal(goods.size, 4);
  assert.equal(looks.size, 4);
});
