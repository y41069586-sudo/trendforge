import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { writeProject } from "./build.ts";
import { bootGate, placeGate, rojoGate, runGates, siteGate } from "./gates.ts";
import { readScene } from "./measure.ts";
import { generate } from "./pipeline.ts";
import { courseSteps, jumpReach, partBudget, siteProblems } from "./site.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld, readBrief } from "./world-plan.ts";
import { workspaceFor } from "./world.ts";

function project<T>(spec: GameSpec, run: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-site-"));
  try {
    return run(join(dir, "project"));
  } finally {
    rmSync(dir, { recursive: true });
  }
}
const world = (prompt: string) => compileWorld(prompt).world;

describe("open worlds", { concurrency: true }, () => {
  test("large squares outside are paved, lawns and earth are never a bare sheet", () => {
    const reliefs = (stuff: string, laid?: string): string[] => {
      const { world: w, assets } = structuredClone(
        compileWorld("Two teams capture rings in a lava arena"),
      );
      w.site!.ground.material = "Slate";
      for (const r of w.rooms) {
        r.area!.material = stuff as never;
        r.area!.round = undefined;
        if (laid) r.area!.laid = laid as never;
      }
      return (
        JSON.stringify(workspaceFor(w, assets)).match(/"Relief":"[a-z]+"/g) ??
        []
      );
    };
    assert.ok(reliefs("Slate").includes('"Relief":"cobbles"'));
    assert.ok(reliefs("Marble").includes('"Relief":"tiles"'));
    assert.ok(reliefs("Grass").every((r) => r === '"Relief":"meadow"'));
    assert.ok(reliefs("Grass").length > 2);
    assert.ok(reliefs("Ground", "none").includes('"Relief":"earth"'));
    assert.ok(!reliefs("Slate", "none").includes('"Relief":"cobbles"'));
  });
  test("one huge room: its walls block no road, its ceiling lets the sun in, high shelves carry", () => {
    const { world: w, assets } = structuredClone(
      compileWorld("Two teams capture rings in a lava arena"),
    );
    w.rooms = w.rooms.slice(0, 1);
    w.site!.routes = [];
    const area = w.rooms[0].area!;
    area.role = "start";
    area.opens = undefined;
    const slab = (size: number[]) => [`box|0,0,0|${size}|ffffff|Wood`];
    Object.assign(w.site!.models!, {
      Wall: slab([area.width, 30, 2]),
      Ceiling: slab([60, 3, 60]),
      Shelf: slab([20, 2, 20]),
    });
    const deep = area.depth;
    const put = (model: string, x: number, z: number, y: number) => ({
      model,
      at: [x, z] as [number, number],
      y,
      turn: 0,
      scale: 1,
    });
    area.set = [
      put("Wall", 0, 1 - deep / 2, 0),
      put("Ceiling", 0, 0, 90),
      put("Shelf", 0, 0, 50),
      put("Shelf", 0, 0, 20),
    ] as typeof area.set;
    area.spots = { Top: [0, 4, 53] };
    const road = /blocks the way in/;
    assert.match(siteProblems(w).join(), road);
    area.spots.Arrive = [0, 8];
    assert.doesNotMatch(siteProblems(w).join(), road);
    const text = JSON.stringify(workspaceFor(w, assets));
    const own = (name: string) =>
      text.split(`"${name}_P0":`)[1].split('"$attributes"')[0];
    assert.match(own("Set1"), /"CastShadow":false/);
    assert.doesNotMatch(own("Set0"), /"CastShadow":false/);
    assert.doesNotMatch(own("Set2"), /"CanCollide":false/);
    assert.match(own("Set3"), /"CanCollide":false/);
  });
  test("a second world behind a tunnel needs no road, one enters at its first spot", () => {
    const { world: w, assets } = structuredClone(
      compileWorld("Two teams capture rings in a lava arena"),
    );
    w.rooms = w.rooms.slice(0, 2);
    w.links = [];
    w.site!.routes = [];
    w.site!.surround = "void";
    const [one, two] = w.rooms.map((r) => r.area!);
    one.role = "start";
    two.role = "landmark";
    w.spawn = w.rooms[0].id;
    for (const a of [one, two]) {
      Object.assign(a, { height: 0, turn: 0, opens: undefined, set: [] });
      delete a.adjoins;
    }
    const lost = /cannot be reached/;
    Object.assign(w.rooms[0], { x: 0, z: 0 });
    Object.assign(w.rooms[1], { x: 0, z: 60 });
    assert.match(siteProblems(w).join(), lost);
    one.spots = { Arrive: [0, 0, 0, 0] };
    two.spots = { TunnelOut: [-20, 4, 0, 90] };
    assert.doesNotMatch(siteProblems(w).join(), lost);
    const map = JSON.stringify(workspaceFor(w, assets));
    // The way out of the tunnel is where a story sends people.
    const way = map.slice(map.lastIndexOf('"Waypoint":'));
    assert.match(way.slice(0, 200), /"CFrame":\[-20,3\.3,484,/);
  });
  test("teams, survival and moving courses are read, foreign games stay open", () => {
    const arena = readBrief("Two teams capture rings in a lava arena");
    assert.deepEqual(
      [arena.activities, arena.fight, arena.open],
      [["contest"], false, []],
    );
    assert.equal(readBrief("Teamkampf in einer Arena").fight, true);
    const night = readBrief("Survive five minutes of blizzard in the snow");
    assert.deepEqual(
      [night.activities, night.seconds, night.heart[0]],
      [["survive"], 300, "campfire"],
    );
    // Rings are no golf holes. A game with own rules is never counted as read.
    for (const game of ["disc golf", "volleyball", "relay"])
      assert.deepEqual(readBrief("Two teams compete at " + game).open, [
        "game: " + game,
      ]);
    const course = (prompt: string) =>
      world(prompt)
        .site!.routes.filter((r) => r.kind === "course")
        .flatMap((r) => courseSteps(world(prompt).site!, r, 1))
        .filter((s) => s.kind === "mover").length;
    assert.ok(
      course("Obby with moving platforms over lava") >
        2 * course("Obby over lava"),
    );
  });
  test("a brief with one word for the team still fits its party", async () => {
    const base = mkdtempSync(join(tmpdir(), "risebrick-party-"));
    const { report } = await generate(
      {
        prompt: "Shelter together from a meteor shower on a ring world",
        budgetUsd: 0,
        maxTokens: 0,
      },
      { base },
    );
    rmSync(base, { recursive: true });
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
  });
  test("contests and survival rounds play to the end, broken ones fail", () => {
    const play = (spec: GameSpec) =>
      project(spec, (dir) => {
        const result = writeProject(spec, dir);
        assert.ok(rojoGate(result).ok);
        return siteGate(result);
      });
    const fight = play(
      parseSpec(compileWorld("Teamkampf in einer Wüstenarena")),
    );
    assert.ok(fight.ok, fight.findings.join());
    assert.equal(fight.evidence?.roundsCompleted, 2);
    assert.equal(fight.evidence?.combatChecked, 1);
    const spec = parseSpec(compileWorld("Survive two minutes of storm"));
    const survive = (change: Record<string, unknown>) => {
      const copy = structuredClone(spec);
      Object.assign(
        copy.systems.find((s) => s.id === "core/survive")!.config,
        change,
      );
      return play(copy);
    };
    const good = survive({});
    assert.ok(good.ok, good.findings.join());
    assert.equal(good.evidence?.survivalSeconds, 120);
    // Nobody can feed a heart that drains five times as fast.
    assert.match(survive({ drain: 5 }).findings.join(), /cannot hold out/);
    // And a heart that hardly drains needs no players.
    assert.match(survive({ drain: 0.1 }).findings.join(), /without doing/);
  });
  test("a brief becomes activities, not a genre", () => {
    const names = (p: string) => readBrief(p).activities.join();
    assert.equal(names("Rennspiel in der Wüste"), "drive");
    assert.equal(
      names("Tycoon mit Rennstrecke in einer Neonstadt"),
      "drive,produce",
    );
    assert.equal(names("Flugsimulator auf einer Insel"), "fly");
    assert.equal(names("Sammle Pilze und verkaufe sie"), "gather");
    assert.equal(names("Obby ohne Rennstrecke"), "climb");
    assert.equal(names("Ein Krankenhaus bei Nacht"), "");
    const goods = (p: string) => readBrief(p).goods;
    assert.equal(goods("Sammle Kristalle, 5 Runden, 6 Plots").name, "crystals");
    // Asked for but not covered. The planner must say so.
    assert.ok(readBrief("Racing with sword combat").open.includes("combat"));
  });

  test("48 briefs give valid and different layouts", () => {
    const deeds = [
      "Rennspiel",
      "Obby",
      "Sammelspiel",
      "Tycoon",
      "Flugsimulator",
      "Tycoon mit Rennstrecke",
      "Racing, mining crystals and an obby",
      "Flughafen und Tycoon",
    ];
    const places = ["Wüste", "Schnee", "Weltraum", "Insel", "Candy", "Stadt"];
    const shapes = new Set<string>();
    for (const deed of deeds)
      for (const place of places) {
        const w = world(deed + " in " + place);
        assert.deepEqual(siteProblems(w), []);
        shapes.add(JSON.stringify([w.rooms, w.site!.routes]));
      }
    assert.equal(shapes.size, 48);
    assert.deepEqual(world("Obby in Candy"), world("Obby in Candy"));
  });

  test("an island has a coast, islands around it and a sea without an end", () => {
    const beach = parseSpec(compileWorld("Collect shells on a beach"));
    assert.equal(beach.world!.site!.surround, "sea");
    const { Map: map } = workspaceFor(
      beach.world!,
      beach.assets,
    ) as unknown as {
      Map: { Landscape: object };
    };
    const names = Object.keys(map.Landscape);
    assert.equal(names.filter((k) => /^Sea\d*$/.test(k)).length, 9);
    assert.ok(names.filter((k) => k.startsWith("Cape")).length >= 4);
    const islets = new Set(
      names.flatMap((k) => k.match(/^Islet\d+/)?.[0] ?? []),
    );
    assert.equal(islets.size, 7);
  });
  test("a place for one activity is closed by walls and giants of its world", () => {
    const around = (prompt: string) => world(prompt).site!.surround;
    assert.equal(around("Collect mushrooms in a magic forest"), "cliffs");
    assert.equal(around("Throw an egg into space"), "cliffs");
    // Driving and several activities need the wide view, islands their sea.
    for (const open of [
      "Race cars through a canyon",
      "Tycoon with a race track in the snow",
      "Collect shells on a beach",
    ])
      assert.notEqual(around(open), "cliffs", open);
    const plain = parseSpec(
      compileWorld("Collect golden fruits in the jungle and sell them"),
    );
    const map = workspaceFor(plain.world!, plain.assets) as unknown as Record<
      string,
      object
    >;
    const names: string[] = [];
    const walk = (node: object) => {
      for (const [k, v] of Object.entries(node))
        if (!k.startsWith("$") && v && typeof v === "object") {
          names.push(k);
          walk(v);
        }
    };
    walk(map);
    const giants = names.filter((n) => /^Giant\d/.test(n));
    assert.ok(giants.length >= 8);
    assert.ok(
      giants.every((n) => !/Rocks|Bush|Flower/.test(n)),
      giants.join(),
    );
    // Four sides, each without a hole: the pieces overlap along the wall.
    for (let side = 0; side < 4; side++)
      assert.ok(names.filter((n) => n.startsWith(`Cliff${side}_`)).length > 20);
  });
  test("a player inside sees rock, not the edge of the ground", () => {
    project(
      parseSpec(compileWorld("Collect mushrooms in a magic forest")),
      (dir) => {
        const built = writeProject(
          parseSpec(compileWorld("Collect mushrooms in a magic forest")),
          dir,
        );
        assert.ok(rojoGate(built).ok);
        const scene = readScene(built.placeFile, join(dir, "geometry.json"));
        const wall = (i: number) => !scene.parts[i].name.startsWith("Cliff");
        for (let i = 0; i < 90; i++) {
          const t = (i / 90) * Math.PI * 2;
          assert.ok(
            scene.cast([0, 9, 0], [Math.sin(t), 0, Math.cos(t)], 2000, wall),
            "gap towards " + i * 4,
          );
        }
      },
    );
  });
  test("every jump stays inside what a character can reach", () => {
    for (let seed = 1; seed < 40; seed++) {
      const w = compileWorld("Obby, schwer", seed).world;
      for (const r of w.site!.routes.filter((r) => r.kind === "course")) {
        const steps = courseSteps(w.site!, r, w.seed!);
        assert.equal(steps.filter((s) => s.kind === "pad").length, r.gates);
        for (const s of steps.slice(1))
          assert.ok(s.gap <= jumpReach(s.rise)!, r.id + s.name + s.gap);
      }
    }
  });

  test("unplayable layouts are named", () => {
    const broken = (
      change: (w: ReturnType<typeof world>) => void,
      p: string,
    ) => {
      const w = structuredClone(world(p));
      change(w);
      return siteProblems(w).join();
    };
    const race = "Rennspiel im Tal";
    const id = (w: ReturnType<typeof world>, name: string) =>
      w.rooms.find((r) => r.id === name)!;
    assert.match(
      broken((w) => (id(w, "Garage").x = id(w, "Paddock").x), race),
      /studs apart/,
    );
    const track = (w: ReturnType<typeof world>) =>
      w.site!.routes.find((r) => r.kind === "track")!;
    assert.match(
      broken((w) => (track(w).points[4][2] = 90), race),
      /too steep/,
    );
    assert.match(
      broken((w) => {
        const [x, z] = track(w).points[1];
        Object.assign(id(w, "Stand"), { x, z });
      }, race),
      /runs through area/,
    );
    const climb = "Obby im Himmel";
    assert.match(
      broken((w) => (id(w, "Summit").x += 30), climb),
      /cannot be reached/,
    );
    assert.match(
      broken((w) => {
        const r = w.site!.routes[0];
        r.points = r.points.map(([x, z, y], i) => [x, z, i ? y * 6 : y]);
      }, climb),
      /studs at/,
    );
  });

  test("areas that are one place may touch, all others keep a distance", () => {
    const w = structuredClone(world("Obby over lava"));
    const [a, b] = w.rooms;
    // Edge to edge: the second one begins where the first one ends.
    b.x = a.x + (a.area!.width + b.area!.width) / 2 / w.site!.step;
    b.z = a.z;
    const close = () =>
      siteProblems(w).filter((p) => p.includes(`${a.id} and ${b.id} are`));
    assert.equal(close().length, 1);
    a.area!.adjoins = true;
    assert.equal(close().length, 1, "One alone decides nothing");
    b.area!.adjoins = true;
    assert.deepEqual(close(), []);
    b.x -= 1;
    assert.equal(close().length, 1, "Even one place never lies in itself");
  });
  test("a floor high up may have a bridge, the ground may not", () => {
    const w = structuredClone(world("Obby over lava"));
    const goal = w.rooms.at(-1)!.area!;
    w.site!.models = {
      ...w.site!.models,
      Bridge: ["box|0,1,0|8,1,40|c9cdce|Metal"],
    };
    goal.set = [{ model: "Bridge", at: [0, goal.depth / 2] }] as never;
    const edge = () =>
      siteProblems(w).filter((p) => p.includes("edge of the area")).length;
    assert.equal(edge(), 1);
    goal.stands = "drawn";
    assert.equal(edge(), 0);
    // A jetty leaves the last place for the sea, never for the next place.
    delete goal.stands;
    w.site!.surround = "sea";
    assert.equal(edge(), 0);
    const spawn = w.rooms[0].area!;
    spawn.set = [{ model: "Bridge", at: [0, spawn.depth / 2] }] as never;
    goal.set = [];
    w.rooms[1].z = w.rooms[0].z + 1;
    w.rooms[1].x = w.rooms[0].x;
    assert.equal(edge(), 1);
  });
  test("mixed worlds pass every gate and stay in budget", () => {
    const spec = parseSpec(
      compileWorld(
        "Snow kart racing where friends mine crystals and climb an obby",
      ),
    );
    project(spec, (dir) => {
      const gates = runGates(writeProject(spec, dir));
      assert.ok(
        gates.every((g) => g.ok),
        JSON.stringify(gates.filter((g) => !g.ok)),
      );
      const site = gates.find((g) => g.gate === "site")!.evidence!;
      assert.equal(site.vehicles, 6);
      assert.ok(Number(site.routesFinished) >= 3 && Number(site.falls) >= 2);
      assert.ok(
        Number(gates.find((g) => g.gate === "place")!.evidence!.parts) <
          partBudget + 200,
      );
    });
  });

  test("damage in the exported world is found", () => {
    const spec = parseSpec(compileWorld("Rennspiel in der Wüste"));
    project(spec, (dir) => {
      const build = writeProject(spec, dir);
      const file = join(dir, "default.project.json");
      const tree = JSON.parse(readFileSync(file, "utf8"));
      const circuit = tree.tree.Workspace.Map.Circuit;
      delete circuit.S9_Deck;
      circuit.S3_Block = structuredClone(circuit.S3_Deck);
      circuit.S3_Block.$properties.CFrame[1] += 2;
      circuit.Wreck = circuit.S3_Block;
      delete circuit.Gate2;
      writeFileSync(file, JSON.stringify(tree));
      assert.ok(rojoGate(build).ok);
      const found = placeGate(build).findings.join();
      assert.match(found, /Blocked route Circuit by Wreck/);
      assert.match(found, /Missing gate Circuit\/2/);
      assert.match(found, /Open loop|Road seam/);
    });
  });

  test("the server decides about locked goods", () => {
    const spec = parseSpec(compileWorld("Sammle Kristalle und verkaufe sie"));
    project(spec, (dir) => {
      const build = writeProject(spec, dir);
      assert.ok(rojoGate(build).ok);
      assert.ok(siteGate(build).ok, siteGate(build).findings.join());
      const file = join(dir, "src/server/Systems/world/areas.luau");
      const source = readFileSync(file, "utf8");
      const open = source.replace(
        "(area and not hasUnlocked(d, area))",
        "false",
      );
      assert.notEqual(open, source);
      writeFileSync(file, open);
      rojoGate(build);
      assert.match(siteGate(build).findings.join(), /without paying/);
    });
  });

  test("a system that fails while players are in the game is found", () => {
    const spec = parseSpec(compileWorld("Tycoon im Weltraum"));
    project(spec, (dir) => {
      const build = writeProject(spec, dir);
      const file = join(dir, "src/server/Systems/world/areas.luau");
      const source = readFileSync(file, "utf8");
      assert.ok(rojoGate(build).ok);
      assert.ok(bootGate(build).ok, bootGate(build).findings.join());
      writeFileSync(
        file,
        source.replace(
          "function S:Start()",
          "function S:Start()\n\ttask.wait(2)\n\tS.missing.value = 1",
        ),
      );
      rojoGate(build);
      assert.match(bootGate(build).findings.join(), /attempt to index nil/);
    });
  });

  test("the pipeline builds a described world without a model", async () => {
    const base = mkdtempSync(join(tmpdir(), "risebrick-world-"));
    try {
      const { report } = await generate(
        { prompt: "Schwebender Obby im Süßigkeitenland" },
        { base },
      );
      assert.equal(report.mode, "local-world");
      assert.equal(report.cost.usd, 0);
      assert.deepEqual(report.simulation?.gate.findings, []);
      assert.ok(Number(report.simulation?.metrics.routesFinished) >= 2);
      const refused = await generate(
        { prompt: "Racing with sword combat" },
        { base },
      );
      assert.notEqual(refused.report.mode, "local-world");
      assert.equal(refused.report.status, "failed");
    } finally {
      rmSync(base, { recursive: true });
    }
  });

  test("flights pay for gentle landings on the marked strip only", () => {
    const spec = parseSpec(compileWorld("Flugsimulator auf einer Insel"));
    project(spec, (dir) => {
      const build = writeProject(spec, dir);
      assert.ok(rojoGate(build).ok);
      const good = siteGate(build);
      assert.ok(good.ok, good.findings.join());
      assert.ok(Number(good.evidence!.flights) >= 2);
      const file = join(dir, "src/server/Systems/vehicle/flights.luau");
      const source = readFileSync(file, "utf8");
      for (const [from, to, finding] of [
        [
          "S.rules.arrived(job, strip, safe)",
          "S.rules.arrived(job, strip, true)",
          /crash pays/,
        ],
        [
          "S.rules.arrived(job, strip, safe)",
          "S.rules.arrived(job, job.to, safe)",
          /Landing anywhere pays/,
        ],
      ] as const) {
        const changed = source.replace(from, to);
        assert.notEqual(changed, source);
        writeFileSync(file, changed);
        rojoGate(build);
        assert.match(siteGate(build).findings.join(), finding);
      }
    });
  });

  test("a quoted name becomes the title and every upgrade adds a machine", () => {
    const spec = compileWorld('Fabrik im Weltraum namens "Prism Works"');
    assert.equal(spec.meta.title, "Prism Works");
    const tycoon = spec.systems.find((s) => s.id === "economy/tycoon")!
      .config as { levels: number; steps: string[] };
    assert.equal(new Set(tycoon.steps).size, tycoon.levels - 1);
    for (const r of spec.world.rooms.filter((r) => r.area!.role === "plot"))
      assert.equal(r.area!.count, tycoon.levels);
  });
});
