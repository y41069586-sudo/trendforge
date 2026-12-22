import { test } from "node:test";
import assert from "node:assert/strict";
import { World, validateWorld } from "./world.ts";
import { planRooms, composeDraft } from "./room-plan.ts";
import { audit } from "./quality.ts";
import { parseSpec } from "./spec.ts";
import { readFileSync } from "node:fs";
const room = { id: "Lobby", kind: "room", x: 0, z: 0, light: 1 };
function input(extra: object, seed = 0) {
  return World.parse({
    seed,
    spawn: "Lobby",
    rooms: [{ ...room, ...extra }],
    links: [],
  });
}
test("functional plans reserve pickups, hiding and exits across all spot rotations", () => {
  for (const sign of [
    "Apotheke",
    "Workshop",
    "Archive",
    "Reception",
    "Power",
    "Ward",
    "ICU",
    "Office",
    "Lounge",
    "Rest",
    "Dispatch",
  ]) {
    for (let seed = 0; seed < 8; seed++) {
      const w = input({ sign, pickup: "Card", hide: true }, seed);
      const result = planRooms(w);
      assert.ok(result.changes[0].after.length >= 3);
      assert.deepEqual(result, planRooms(w));
      assert.equal(w.rooms[0].dressing, undefined);
      validateWorld(result.world, []);
      assert.deepEqual(planRooms(result.world).changes, []);
    }
  }
});
test("preserves authored clues, negative space and legacy drafts", () => {
  const w = input({
    dressing: {
      purpose: "Archiv",
      items: [{ id: "Memo", model: "Cot", x: 0, z: 0, clue: "Read the date" }],
    },
  });
  const result = planRooms(w);
  assert.deepEqual(
    result.world.rooms[0].dressing?.items,
    w.rooms[0].dressing?.items,
  );
  assert.equal(result.changes[0].group, "storage");
  for (const version of [1, 2])
    assert.equal(composeDraft({ version, world: w }), undefined);
  for (const dressing of [
    { purpose: "Lobby", emptyReason: "Evacuation zone" },
    { purpose: "Volcanic shaft" },
  ])
    assert.deepEqual(planRooms(input({ dressing })).changes, []);
});
test("missing plans are flagged before composition and checked again afterwards", () => {
  const h = parseSpec(
    JSON.parse(
      readFileSync(
        new URL("../examples/hospital.json", import.meta.url),
        "utf8",
      ),
    ),
  );
  delete h.world!.rooms[0].dressing;
  assert.match(audit(h).findings.join(" "), /Sparse room Lobby/);
  const result = composeDraft(h)!;
  assert.deepEqual(result.changes[0].before, ["Reception"]);
  assert.deepEqual(audit(parseSpec(result.draft)).findings, []);
});
test("composed rooms are full, keep the card approach clear and props supported for every rotation", () => {
  for (const sign of [
    "Apotheke",
    "Workshop",
    "Archive",
    "Reception",
    "Power",
    "Ward",
    "ICU",
    "Office",
    "Lounge",
    "Rest",
    "Dispatch",
  ]) {
    for (let seed = 0; seed < 8; seed++) {
      const { world, changes } = planRooms(
        input({ sign, pickup: "Card" }, seed),
      );
      validateWorld(world, []);
      const positions = changes[0].positions;
      assert.ok(positions.length >= 25, sign + " " + positions.length);
      const floor = positions.filter((p) => p.box.y === 0 && p.box.h > 0.3);
      assert.ok(floor.length >= 10, sign);
      for (const quarter of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ])
        assert.ok(
          floor.filter(
            (p) => p.box.x * quarter[0] > 1 && p.box.z * quarter[1] > 1,
          ).length >= 1,
          sign + " leaves a corner empty",
        );
      for (const { box: b } of positions) {
        assert.ok(
          b.y >= 6 ||
            b.h <= 0.3 ||
            Math.abs(b.x + 5) * 2 >= 5 + b.w - 1e-5 ||
            Math.abs(b.z + 9) * 2 >= 3 + b.d - 1e-5,
        );
      }
    }
  }
});
