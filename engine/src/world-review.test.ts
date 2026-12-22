import { test } from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeProject } from "./build.ts";
import { goalFacing, planCameras } from "./cameras.ts";
import { rojoGate } from "./gates.ts";
import { landscape } from "./landscape.ts";
import { adopt, measureWorld, readScene } from "./measure.ts";
import { generate } from "./pipeline.ts";
import { audit } from "./quality.ts";
import { composeDraft } from "./room-plan.ts";
import { compileRoute } from "./route.ts";
import { Scene, type Part } from "./scene.ts";
import { hull, pose, shapeOf } from "./shapes.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld } from "./world-plan.ts";
import { manifest } from "./world.ts";
import {
  flicker,
  floating,
  similarity,
  type WorldReview,
} from "./world-review.ts";
import { proposals, regressions, repairWorld } from "./world-repair.ts";

/** The exported geometry of a spec, read back from the place file. */
const sceneOf = (spec: GameSpec) => {
  const dir = mkdtempSync(join(tmpdir(), "scene-"));
  try {
    const built = writeProject(spec, dir);
    assert.ok(rojoGate(built).ok);
    return readScene(built.placeFile, join(dir, "geometry.json"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
const example = (name: string) =>
  parseSpec(
    JSON.parse(
      readFileSync(new URL("../examples/" + name, import.meta.url), "utf8"),
    ),
  );
/** The hospital with single objects from groups, before rooms were composed. */
const plainHospital = () => {
  const spec = example("hospital.json");
  const world = JSON.parse(
    readFileSync(
      new URL("./fixtures/plain-hospital-world.json", import.meta.url),
      "utf8",
    ),
  );
  return parseSpec({ ...spec, world });
};
const route = (text: string) => {
  const spec = compileRoute(text);
  return parseSpec(composeDraft(spec)?.draft ?? spec);
};
const part = (
  name: string,
  position: number[],
  size: [number, number, number],
  color: [number, number, number] = [0.5, 0.5, 0.5],
  turn = [1, 0, 0, 0, 1, 0, 0, 0, 1],
): Part => ({
  room: "Yard",
  name,
  size,
  cframe: [...position, ...turn],
  color,
  material: "SmoothPlastic",
  collide: true,
});

test("rays hit the nearest part, respect rotation and distance limits", () => {
  const r = Math.SQRT1_2;
  const scene = new Scene({
    parts: [
      part("Far", [0, 0, -30], [4, 4, 4]),
      part("Near", [0, 0, -10], [4, 4, 4], undefined, [
        r,
        0,
        r,
        0,
        1,
        0,
        -r,
        0,
        r,
      ]),
      part("Side", [20, 0, 0], [2, 2, 2]),
    ],
  });
  const hit = scene.cast([0, 0, 0], [0, 0, -1])!;
  assert.equal(scene.parts[hit.index].name, "Near");
  // A square turned by 45 degrees reaches out by half its diagonal.
  assert.ok(Math.abs(hit.distance - (10 - 2 * Math.SQRT2)) < 0.01);
  assert.equal(scene.cast([0, 0, 0], [0, 0, -1], 5), undefined);
  assert.equal(scene.cast([0, 0, 0], [0, 1, 0]), undefined);
});

test("detect detached parts and surfaces that fight for the same plane", () => {
  const ground = part("Floor", [0, -0.5, 0], [40, 1, 40]);
  const scene = new Scene({
    parts: [
      ground,
      part("Item_Chair_0", [0, 1, 0], [2, 2, 2]),
      part("Item_Cloud_0", [9, 6, 0], [2, 2, 2]),
      // Same top, other color, overlapping.
      part("Item_Rug_0", [-9, 0.05, 0], [4, 0.1, 4], [1, 0, 0]),
      part("Item_Mat_0", [-8, 0.05, 0], [4, 0.1, 4], [0, 0, 1]),
    ],
  });
  assert.deepEqual([...floating(scene).keys()], ["Yard/Cloud"]);
  const pairs = [...flicker(scene).values()].map(({ a, b }) =>
    [a.name, b.name].sort().join(),
  );
  assert.deepEqual(pairs, ["Item_Mat_0,Item_Rug_0"]);
});

test("library models have connected parts and no flickering faces", () => {
  const letters = (s: string) => s.replace(/\d/g, (d) => "abcdefghij"[+d]);
  for (const m of manifest) {
    if (!m.parts) continue;
    const scene = new Scene({
      parts: m.parts.map((p) => {
        const real = pose(p.form, p.size, p.tilt);
        return {
          ...part(
            letters(p.name),
            p.offset,
            real.size as Part["size"],
            p.color as Part["color"],
            real.rotation,
          ),
          shape: shapeOf(p.form, real.shape) as Part["shape"],
        };
      }),
    });
    assert.deepEqual([...flicker(scene).keys()], [], m.key);
    const low = (p: (typeof m.parts)[number]) => p.offset[1] - hull(p)[1] / 2;
    const base = Math.min(...m.parts.map(low));
    const standing = !["wall", "ceiling"].includes(m.mount ?? "floor");
    const open = new Set(m.parts);
    const groups: (typeof m.parts)[] = [];
    for (const start of m.parts) {
      if (!open.delete(start)) continue;
      const group = [start];
      for (const a of group)
        for (const b of open)
          if (
            [0, 1, 2].every(
              (k) =>
                Math.abs(a.offset[k] - b.offset[k]) <=
                (hull(a)[k] + hull(b)[k]) / 2 + 0.2,
            )
          ) {
            open.delete(b);
            group.push(b);
          }
      groups.push(group);
    }
    // Separate pieces may stand on the floor. Hanging models are one piece.
    const loose = standing
      ? groups.filter((g) => Math.min(...g.map(low)) > base + 0.2)
      : groups.slice(1);
    assert.deepEqual(
      loose.map((g) => g[0].name),
      [],
      m.key,
    );
  }
});

test("viewpoints follow the world and need no list per genre", () => {
  const coast = landscape({ natural: true, seed: 7, loops: 2, buildings: 5 });
  const kinds = (s: GameSpec) =>
    new Set(planCameras(s).views.map((v) => v.kind));
  assert.deepEqual(kinds(coast), new Set(["road", "front", "interior"]));
  const plan = route("Lobby → Archive → Workshop → Power");
  assert.deepEqual(kinds(plan), new Set(["arrival"]));
  const { targets, exits } = planCameras(plan);
  assert.ok(targets.some((t) => t.role === "pickup" && t.from.length > 1));
  assert.equal(exits.length, 2 * plan.world!.links.length);
});

test("turned and mirrored copies count as the same room", () => {
  const rows = [
    ["Desk", 5, 3],
    ["Chair", 5, 6],
    ["Shelf", -8, 2],
    ["Plant", -9, -9],
  ] as const;
  const room = (turn: (x: number, z: number) => [number, number]) =>
    ({
      models: rows.map((r) => r[0]),
      positions: rows.map(([, x, z]) => {
        const [a, b] = turn(x, z);
        return { box: { x: a, z: b } };
      }),
    }) as unknown as ReturnType<typeof audit>["rooms"][number];
  const base = room((x, z) => [x, z]);
  assert.equal(
    similarity(
      base,
      room((x, z) => [-z, x]),
    ),
    1,
  );
  assert.equal(
    similarity(
      base,
      room((x, z) => [-x, z]),
    ),
    1,
  );
  assert.ok(
    similarity(
      base,
      room((x, z) => [x * 0.2, z + 9]),
    ) < 0.6,
  );
});

const finding = (rule: string, room: string, subject: string, measure = 0.5) =>
  ({
    rule,
    room,
    subject,
    owner: "level-builder",
    measure,
    evidence: "",
    suggestion: "",
  }) as WorldReview["findings"][number];
const review = (
  findings: WorldReview["findings"],
  targets: WorldReview["targets"] = [],
): WorldReview => ({ findings, targets, views: [], stats: [], shots: [] });

test("candidates that lose or worsen anything are dropped", () => {
  const spec = plainHospital();
  const target = finding("spawn-misses-goal", "Lobby", "spawn");
  const seen = { room: "Records", part: "Card", from: "center", visible: 9 };
  const old = {
    spec,
    review: review([target, finding("bare-view", "Ward", "a")], [seen]),
  };
  const good = proposals(spec, target)[0].spec;
  const clean = [finding("bare-view", "Ward", "a")];
  const check = (next: GameSpec, r: WorldReview) =>
    regressions(target, old, { spec: next, review: r }).join("; ");
  assert.equal(check(good, review(clean, [seen])), "");
  assert.match(
    check(good, review([target, ...clean], [seen])),
    /Finding remains/,
  );
  assert.match(
    check(good, review([...clean, finding("flicker", "ICU", "b")], [seen])),
    /New flicker in ICU/,
  );
  assert.match(
    check(good, review([finding("bare-view", "Ward", "a", 0.9)], [seen])),
    /Worse bare-view/,
  );
  assert.match(check(good, review(clean)), /Lost Card/);
  assert.match(
    check(good, review(clean, [{ ...seen, visible: 4 }])),
    /harder to see/,
  );
  const story = structuredClone(good);
  story.story[0].text += "!";
  assert.match(check(story, review(clean, [seen])), /more than the world plan/);
  const links = structuredClone(good);
  links.world!.patrol.pop();
  assert.match(check(links, review(clean, [seen])), /Changed the routes/);
  const items = structuredClone(good);
  const room = items.world!.rooms.find((r) => r.dressing?.items.length)!;
  room.dressing!.items.pop();
  assert.match(check(items, review(clean, [seen])), /Removed /);
});

test("the repair loop is bounded, keeps the last good version and respects intent", () => {
  const spec = plainHospital();
  const stuck = review([
    finding("repeated-room", "Ward", "ICU"),
    finding("repeated-room", "Basement", "Utilities"),
    finding("spawn-misses-goal", "Lobby", "spawn"),
  ]);
  let builds = 0;
  const result = repairWorld(
    spec,
    () => {
      builds++;
      return stuck;
    },
    4,
  );
  assert.equal(builds, 5);
  assert.equal(result.attempts.length, 4);
  assert.equal(result.changed, false);
  assert.equal(result.spec, spec);
  assert.deepEqual(result.open, stuck.findings);
  let first = true;
  const broken = repairWorld(spec, () => {
    if (first) {
      first = false;
      return stuck;
    }
    throw Error("rojo failed");
  });
  assert.equal(broken.changed, false);
  assert.ok(broken.attempts.every((a) => a.reasons[0] === "rojo failed"));
  const empty = structuredClone(spec);
  for (const r of empty.world!.rooms)
    if (r.dressing) r.dressing.emptyReason = "Silence before the reveal";
  for (const rule of ["bare-view", "repeated-room", "hidden-target"])
    for (const r of empty.world!.rooms)
      assert.deepEqual(proposals(empty, finding(rule, r.id, "Latch")), []);
});

test("measured repairs in a hospital, an unseen route and an open coast", () => {
  const blocked = plainHospital();
  blocked
    .world!.rooms.find((r) => r.id === "Records")!
    .dressing!.items.unshift({
      id: "Spare",
      model: "ToolTower",
      x: -5.5,
      z: -5,
      turn: 0,
      scale: 1,
      mount: "floor",
    });
  const cases: [string, GameSpec, string[]][] = [
    [
      "blocked card",
      blocked,
      ["spawn-misses-goal", "repeated-room", "hidden-target"],
    ],
    ["hospital", plainHospital(), ["spawn-misses-goal", "repeated-room"]],
    [
      "route",
      route(
        "Reception → Pharmacy → Ward → Lounge → Storage → Office → Generator",
      ),
      ["spawn-misses-goal"],
    ],
    [
      "coast",
      landscape({ natural: true, seed: 7, loops: 2, buildings: 5 }),
      ["spawn-misses-goal"],
    ],
  ];
  for (const [name, spec, rules] of cases) {
    const copy = structuredClone(spec);
    const result = repairWorld(spec, measureWorld);
    assert.deepEqual(spec, copy, name + " input changed");
    assert.deepEqual(
      new Set(result.before.findings.map((f) => f.rule)),
      new Set(rules),
      name,
    );
    assert.deepEqual(result.open, [], name);
    assert.equal(result.spec.world!.facing, goalFacing(spec));
    assert.deepEqual(result.spec.world!.links, spec.world!.links);
    assert.deepEqual(result.spec.story, spec.story);
    for (const t of result.before.targets) {
      const now = result.after.targets.find(
        (o) => o.room === t.room && o.part === t.part && o.from === t.from,
      )!;
      assert.ok(now.visible >= Math.min(t.visible, 7), name + " " + t.room);
    }
  }
});

test("the composed hospital is full from every entrance and has no open finding", () => {
  const spec = example("hospital.json");
  const result = measureWorld(spec);
  assert.deepEqual(result.findings, []);
  for (const s of result.stats.filter((s) => s.kind === "arrival"))
    assert.ok(s.objects >= 12 && s.detail >= 0.08, s.id + " " + s.objects);
});

test("an unseen route becomes complete rooms and repairs its open findings", () => {
  const result = repairWorld(
    route("Library → Kitchen → Workshop → Generator → Storage → Office"),
    measureWorld,
  );
  assert.deepEqual(result.open, []);
  for (const s of result.after.stats.filter((s) => s.kind === "arrival"))
    assert.ok(s.objects >= 10, s.id + " " + s.objects);
});

test("a rearranged composed room may swap decor but not lose clues or become empty", () => {
  const spec = example("hospital.json");
  const target = finding("repeated-room", "Records", "ICU");
  const old = { spec, review: review([target]) };
  const check = (next: GameSpec) =>
    regressions(target, old, { spec: next, review: review([]) }).join("; ");
  const records = (next: GameSpec) =>
    next.world!.rooms.find((r) => r.id === "Records")!.dressing!;
  const swapped = structuredClone(spec);
  records(swapped).variant = 1;
  assert.equal(check(swapped), "");
  const lost = structuredClone(spec);
  records(lost).items.pop();
  assert.match(check(lost), /Removed Log from Records/);
  const bare = structuredClone(spec);
  records(bare).scheme = undefined;
  assert.match(check(bare), /Emptied Records/);
});

test("exports of the yard examples contain no loose or flickering geometry", () => {
  for (const name of ["tycoon.json", "flight.json", "horror-intro.json"]) {
    const spec = example(name);
    if (!spec.world) continue;
    const rules = measureWorld(spec).findings.map((f) => f.rule);
    assert.ok(!rules.includes("floating") && !rules.includes("flicker"), name);
  }
});

test("generated open worlds stand firmly and never flicker", () => {
  const prompts = [
    "Throw an egg into space",
    "Launch a bottle rocket from an island",
    "Collect mushrooms in a magic forest",
    "Tycoon with a race track in the snow",
  ];
  for (const prompt of prompts) {
    const scene = sceneOf(parseSpec(compileWorld(prompt)));
    assert.deepEqual([...flicker(scene).keys()], [], prompt);
    // Fish, islands and planets hover on purpose, plants and signs do not.
    const loose = [...floating(scene).keys()].filter((k) =>
      /Scatter|Edge|Way|Sign|Cliff|Giant|Tower/.test(k),
    );
    assert.deepEqual(loose, [], prompt);
  }
});

test(
  "failed gates never replace the working build",
  { skip: !process.env.RISEBRICK_TYPES },
  () => {
    const dir = mkdtempSync(join(tmpdir(), "adopt-"));
    try {
      mkdirSync(join(dir, "project"));
      writeFileSync(join(dir, "project", "marker"), "last good build");
      const spec = example("tycoon.json");
      const denied = adopt(dir, spec, () => [
        { gate: "place", ok: false, findings: ["Blocked doorway"] },
      ]);
      assert.equal(denied.accepted, false);
      assert.match(denied.failures.join(), /Blocked doorway/);
      const thrown = adopt(dir, spec, () => {
        throw Error("tool missing");
      });
      assert.deepEqual(thrown.failures, ["tool missing"]);
      assert.ok(existsSync(join(dir, "project", "marker")));
      assert.ok(!existsSync(join(dir, "project-before")));
      const passed = adopt(dir, spec);
      assert.equal(passed.accepted, true, passed.failures.join());
      assert.ok(existsSync(join(dir, "project", "game.rbxlx")));
      assert.ok(existsSync(join(dir, "project-before", "marker")));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test(
  "a generation run adopts measured improvements and reports the rest",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "visual-"));
    try {
      const { dir, report } = await generate(
        { prompt: "Lobby → Archive → Workshop", maxTokens: 0 },
        { base, route: true, visual: "full" },
      );
      assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
      assert.equal(report.world?.status, "repaired");
      assert.equal(report.world?.studio, "ungesehen");
      assert.equal(report.publishable, false);
      assert.equal(report.cost.usd, 0);
      const spec = JSON.parse(readFileSync(join(dir, "spec.json"), "utf8"));
      assert.equal(spec.world.facing, goalFacing(spec));
      assert.ok(report.gates.every((g) => g.ok));
      const names = report.gates.map((g) => g.gate);
      assert.equal(new Set(names).size, names.length);
      for (const file of [
        "world.png",
        "project/game.rbxlx",
        "project-before/game.rbxlx",
      ])
        assert.ok(existsSync(join(dir, file)), file);
      const plain = await generate(
        { prompt: "Lobby → Archive → Workshop", maxTokens: 0 },
        { base, route: true },
      );
      assert.equal(plain.report.world, undefined);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  },
);
