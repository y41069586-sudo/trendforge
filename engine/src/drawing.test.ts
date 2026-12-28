import assert from "node:assert/strict";
import test from "node:test";
import { applyChange, shownAgain } from "./drawing.ts";

const line = "block|0,4,0|4,8,3|5a3a26|WoodPlanks";
const map = (lines: number) => ({
  rooms: [{ id: "Hall" }],
  site: {
    models: {
      Lamp: Array(lines).fill(line),
      LampPost: Array(lines).fill(line),
      Doll: { figure: { bones: {} } },
    },
  },
});
test("a large map comes back for correction with the models in question only", () => {
  const drawn = map(4000);
  const short = shownAgain(drawn, ["Lamp stands in a wall"]) as ReturnType<
    typeof map
  >;
  assert.deepEqual(short.site.models.Lamp, drawn.site.models.Lamp);
  assert.match(String(short.site.models.LampPost), /stays as it is, 4000/);
  assert.match(String(short.site.models.Doll), /stays as it is, figure/);
  // Nothing is lost: a change goes onto the whole map.
  const after = applyChange(drawn, {
    models: { Lamp: [line] },
  }) as typeof drawn;
  assert.equal(after.site.models.Lamp.length, 1);
  assert.equal(after.site.models.LampPost.length, 4000);
  // Two new heaps under site must not empty the whole book of models.
  const more = applyChange(drawn, {
    site: { models: { LeafHeap: [line] } },
  }) as typeof drawn;
  assert.equal(more.site.models.LampPost.length, 4000);
  assert.ok("LeafHeap" in more.site.models);
});
test("a small map is shown as it is", () => {
  const drawn = map(3);
  assert.equal(shownAgain(drawn, []), drawn);
});
