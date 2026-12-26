import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseSpec } from "./spec.ts";
import { audit } from "./quality.ts";
import { measurements, improved, pickupCandidate } from "./visibility.ts";

function views(center: number, across = 9, along = 9) {
  return measurements.parse(
    ["center", "across", "along"].map((view, i) => {
      const visible = [center, across, along][i];
      return {
        view,
        visible,
        blockers: visible === 9 ? {} : { Item_Spare_7: 9 - visible },
      };
    }),
  );
}
function fixture() {
  const raw = JSON.parse(
    readFileSync(new URL("../examples/hospital.json", import.meta.url), "utf8"),
  );
  raw.world = JSON.parse(
    readFileSync(
      new URL("./fixtures/plain-hospital-world.json", import.meta.url),
      "utf8",
    ),
  );
  const game = parseSpec(raw);
  game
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
  return game;
}
test("reject incomplete, duplicated and inconsistent Blender evidence", () => {
  const valid = views(0);
  assert.throws(() => measurements.parse(valid.slice(1)));
  assert.throws(() => measurements.parse([...valid.slice(1), valid[1]]));
  assert.throws(() =>
    measurements.parse([{ ...valid[0], visible: 3 }, ...valid.slice(1)]),
  );
});
test("visibility requires strict gain, sufficient coverage and no regression from either aisle", () => {
  assert.equal(improved(views(0), views(9).reverse()), true);
  assert.equal(improved(views(0), views(6)), false);
  assert.equal(improved(views(0), views(9, 8)), false);
  assert.equal(improved(views(7), views(7)), false);
});
test("only relocate for measured furnishing occlusion, never intentional empty space or unrelated geometry", () => {
  const input = fixture();
  const blocked = views(0);
  blocked[0].blockers = { Wall: 9 };
  assert.equal(pickupCandidate(input, "Records", blocked), undefined);
  assert.equal(pickupCandidate(input, "Records", views(9)), undefined);
  assert.throws(() => pickupCandidate(input, "Recovery", views(0)));
  input.world!.rooms.find((r) => r.id === "Records")!.dressing!.emptyReason =
    "Intentional negative space";
  assert.equal(pickupCandidate(input, "Records", views(0)), undefined);
});
test("the deterministic fix moves a tall cabinet while preserving models, authored clues and other rooms", () => {
  const input = fixture();
  const next = pickupCandidate(input, "Records", views(0))!;
  const before = audit(input);
  const after = audit(parseSpec(next));
  assert.deepEqual(input, fixture());
  assert.deepEqual(after.findings, []);
  assert.equal(before.parts, after.parts);
  for (const [i, row] of after.rooms.entries()) {
    if (row.id !== "Records") assert.deepEqual(row, before.rooms[i]);
    else {
      assert.deepEqual(row.models, before.rooms[i].models);
      assert.notDeepEqual(
        row.positions[0].box,
        before.rooms[i].positions[0].box,
      );
    }
  }
  assert.equal(pickupCandidate(next, "Records", views(0)), undefined);
  assert.deepEqual(
    next.world!.rooms.find((r) => r.id === "Records")!.dressing!.items,
    input.world!.rooms.find((r) => r.id === "Records")!.dressing!.items,
  );
  assert.deepEqual(audit(pickupCandidate(input, "Records", views(0))!), after);
});
