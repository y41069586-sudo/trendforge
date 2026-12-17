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
