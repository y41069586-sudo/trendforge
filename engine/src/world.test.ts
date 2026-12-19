import { test } from "node:test";
import assert from "node:assert/strict";
import { World, validateWorld, workspaceFor } from "./world.ts";
const world = World.parse({
  spawn: "A",
  rooms: [
    { id: "A", x: 0, z: 0, kind: "room", pickup: "Card", light: 1 },
    { id: "B", x: 1, z: 0, kind: "hall", light: 2, hide: true },
  ],
  links: [{ from: "A", to: "B", lock: "Card" }],
});
test("key precedes lock and both sides of the dock have openings", () => {
  const { Map: map } = workspaceFor(world, []);
  assert.ok(Object.hasOwn(map.A as object, "EastDoor"));
  assert.ok(Object.hasOwn(map.B as object, "WestLintel"));
  const broken = structuredClone(world);
  delete broken.rooms[0].pickup;
  broken.rooms[1].pickup = "Card";
  assert.throws(() => validateWorld(broken, []), /Unreachable/);
});
test("reject overlap, duplicate docks, isolation, bad references, unsafe spawn and unapproved assets", () => {
  for (const change of [
    { links: [] },
    { links: [...world.links, ...world.links] },
    { patrol: ["A"] },
    { rooms: [world.rooms[0], { ...world.rooms[1], x: 0 }] },
    { spawn: "C" },
    { links: [{ from: "A", to: "X" }] },
  ])
    assert.throws(() => validateWorld({ ...world, ...change }, []));
  assert.throws(() => validateWorld(world, ["Unknown"]), /Unapproved/);
});
test("local sound previews cannot be referenced as approved Roblox assets", () => {
  assert.throws(() => validateWorld(world, ["WardAir"]), /Unapproved/);
});
test(
  "rule gate rejects planes with a rotation speed above top speed",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const { writeProject } = await import("./build.ts");
    const { rulesGate } = await import("./gates.ts");
    const { parseSpec } = await import("./spec.ts");
    const fs = await import("node:fs");
    const path = await import("node:path");
    const temp = fs.mkdtempSync(
      path.join((await import("node:os")).tmpdir(), "rules-"),
    );
    const spec = parseSpec(
      JSON.parse(
        fs.readFileSync(
          new URL("../examples/flight.json", import.meta.url),
          "utf8",
        ),
      ),
    );
    const plane = spec.systems.find((s) => s.id === "vehicle/aircraft")!;
    plane.config = { speed: 60, takeoff: 100 };
    const result = rulesGate(writeProject(spec, temp));
    assert.equal(result.ok, false);
    assert.match(result.findings.join(" "), /takeoff impossible/);
  },
);
test("hospital monitor exports real geometry while the scare image stays local", () => {
  const marked = World.parse({
    ...world,
    rooms: [{ ...world.rooms[0], prop: "Monitor" }, world.rooms[1]],
  });
  const map = workspaceFor(marked, ["Monitor"]).Map;
  assert.ok(Object.hasOwn(map.A as object, "PropGlass"));
  assert.throws(() => validateWorld(marked, ["Monitor", "Mask"]), /Unapproved/);
});

test("signs identify the destination from the inside in all four directions", () => {
  const spokes = [
    ["East", 1, 0, "Left"],
    ["West", -1, 0, "Right"],
    ["North", 0, -1, "Back"],
    ["South", 0, 1, "Front"],
  ] as const;
  const cross = World.parse({
    spawn: "Hub",
    rooms: [
      { id: "Hub", x: 0, z: 0, kind: "room", light: 1 },
      ...spokes.map(([id, x, z]) => ({
        id, x, z, kind: "room", light: 1, sign: id + " Wing",
      })),
    ],
    links: spokes.map(([to]) => ({ from: "Hub", to })),
  });
  const map = workspaceFor(cross, []).Map;
  const hub = map.Hub as Record<string, {
    Sign: { $properties: { Face: string; AlwaysOnTop: boolean };
      Destination: { $properties: { Text: string } } };
  }>;
  for (const [dir, , , face] of spokes) {
    const sign = hub[dir + "Lintel"].Sign;
    assert.equal(sign.$properties.Face, face);
    assert.equal(sign.$properties.AlwaysOnTop, false);
    assert.equal(sign.Destination.$properties.Text, dir + " Wing");
    assert.ok(!JSON.stringify(map[dir]).includes('"Sign"'));
  }
  cross.rooms[1].sign = " ";
  assert.throws(() => World.parse(cross));
});

test(
  "the place inspector rejects a reversed sign in the actual XML export",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const { parseSpec } = await import("./spec.ts");
    const { writeProject, rojoBuild } = await import("./build.ts");
    const { placeGate } = await import("./gates.ts");
    const fs = await import("node:fs");
    const path = await import("node:path");
    const temp = fs.mkdtempSync(path.join((await import("node:os")).tmpdir(), "sign-"));
    try {
      const game = parseSpec(
        JSON.parse(fs.readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8")),
      );
      const result = writeProject(game, temp);
      rojoBuild(result);
      const xml = fs.readFileSync(result.placeFile, "utf8");
      assert.equal(xml.match(/class="SurfaceGui"/g)?.length, game.world!.links.length * 2);
      assert.equal(placeGate(result).ok, true);
      const solid = xml.replace(
        /(<string name="Name">Locker<\/string>[\s\S]*?<Vector3 name="size">[\s\S]*?<Z>)[^<]+/,
        (_, prefix: string) => prefix + "4",
      );
      assert.notEqual(solid, xml);
      fs.writeFileSync(result.placeFile, solid);
      assert.match(placeGate(result).findings.join(" "), /Blocked hiding space/);
      // A top-facing sign is never correct for a horizontal doorway.
      const wrong = xml.replace(
        /(<Item class="SurfaceGui"[\s\S]*?<token name="Face">)\d+/,
        (_, prefix: string) => prefix + "1",
      );
      assert.notEqual(wrong, xml);
      fs.writeFileSync(result.placeFile, wrong);
      assert.match(placeGate(result).findings.join(" "), /Invalid direction sign/);
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  },
);

test("hospital cinematics face built scenery and stay outside solid props", async () => {
  const { readFileSync } = await import("node:fs");
  const spec = JSON.parse(readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8"));
  const map = workspaceFor(World.parse(spec.world), spec.assets).Map;
  const camera = spec.systems.find((s: { id: string }) => s.id === "camera/sequence").config;
  for (const [scene, room, target] of [
    ["Intro", "Lobby", "PropBezel"],
    ["Finale", "Lift", "PropDisplay"],
  ]) {
    const model = map[room] as Record<string, { $properties: { CFrame: number[]; Size: number[]; CanCollide?: boolean } }>;
    const points = camera.points.filter((p: { name: string }) => p.name.startsWith(scene));
    assert.equal(points.length, 2);
    const aim = model[target].$properties.CFrame.slice(0, 3);
    assert.ok(aim.every((v, i) => Math.abs(v - points[1].lookAt[i]) < 0.1));
    for (let t = 0; t <= 20; t++) {
      const eye = points[0].position.map((v: number, i: number) => v + (points[1].position[i] - v) * t / 20);
      for (const { $properties: part } of Object.values(model)) {
        if (!part || part.CanCollide === false) continue;
        assert.ok(part.Size.some((n, i) => Math.abs(part.CFrame[i] - eye[i]) > n / 2 + 0.2));
      }
    }
  }
  assert.ok(Object.hasOwn(map.Records as object, "PropDrawer4"));
});
