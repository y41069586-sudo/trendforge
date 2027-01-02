import { nature } from "./nature.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  applyChange,
  outside,
  shownAgain,
  shownModels,
  wantedModels,
} from "./drawing.ts";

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

test("things only the rules show are drawn too, places and words are not", () => {
  const plan = {
    rooms: [{ id: "Field", area: { spots: { StandA: [1, 2] } } }],
    site: { models: {} },
  };
  const missing = [
    {
      title: "Climb in and fly",
      tune: {
        machines: {
          value: ["StandA;RedPlane"],
          says: "stand and what stands there",
        },
        jar: { value: "LightJar", says: "what fills up" },
        speed: { value: 40, says: "how fast" },
      },
    },
  ];
  const draw = "RedPlane is a small plane. StandA is where it stands.";
  const shown = shownModels(missing, draw, plan);
  // LightJar is described nowhere, StandA is a place and no thing.
  assert.deepEqual(Object.keys(shown), ["RedPlane"]);
  assert.match(shown.RedPlane, /Climb in and fly/);
  assert.match(JSON.stringify(wantedModels(plan, [], {}, shown)), /RedPlane/);
});
test("a map outside needs no kinds, light and doors of rooms", () => {
  const got = outside({
    site: {},
    rooms: [{ id: "A" }, { id: "B", kind: "hall" }],
  });
  assert.deepEqual(got, {
    site: {},
    links: [],
    rooms: [
      { kind: "yard", light: 1, id: "A" },
      { kind: "hall", light: 1, id: "B" },
    ],
  });
  const house = { rooms: [{ id: "A" }] };
  assert.equal(outside(house), house);
});
test("what grows all over the land is asked for like everything else", () => {
  const plan = {
    rooms: [],
    site: { models: {}, scatter: ["CoastPine"], cover: ["DuneGrass"] },
  };
  const [wild] = wantedModels(plan);
  assert.deepEqual(
    wild.things.map((t) => t.name),
    ["CoastPine", "DuneGrass"],
  );
  // The engine draws its own plants, nobody is asked for those.
  const own = { rooms: [], site: { models: {}, scatter: [nature[0].key] } };
  assert.deepEqual(wantedModels(own), []);
});
