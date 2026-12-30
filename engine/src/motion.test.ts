import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  type Motion,
  Motion as Shape,
  reviewMotion,
  stilts,
} from "./motion.ts";
import type { GameSpec } from "./spec.ts";

const ant: Motion = {
  thing: "Kitchen ant",
  real: "A garden ant: three feet stand while the other three swing to the front, the body hardly rises, the feelers tap ahead",
  by: "legs",
  count: 6,
  weight: 0.1,
  starts: "The feelers point there first, then the front leg on one side lifts",
  turns:
    "The outer legs reach further than the inner ones, on the spot it sets all six round",
  stops: "Two feet still come up to the others, the back end swings after",
  loaded:
    "Under a crumb the body sinks, steps get short and the front legs hold on",
  limit:
    "On wet glass the claws lose their hold, one leg after the other slips before it falls",
  heard: "A quick ticking of claws, only on wood and paper",
};
const spec = JSON.parse(
  readFileSync(
    new URL("../concepts/beweis/ameise/spiel/spec.json", import.meta.url),
    "utf8",
  ),
) as GameSpec;

test("whatever walks before everybody's eyes is thought of first", () => {
  assert.deepEqual(reviewMotion([Shape.parse(ant)], ["player/creature"]), []);
  assert.deepEqual(reviewMotion([], ["ui/hud", "core/save"]), []);
  assert.match(
    reviewMotion([], ["player/creature", "npc/hunter"]).join(),
    /who one is.*who hunts/,
  );
});

test("a wish is no movement", () => {
  const says = (more: Partial<Motion>) =>
    reviewMotion([{ ...ant, ...more }], []).join("\n");
  assert.match(
    says({ real: "It walks in a realistic way like a real ant" }),
    /realistic/,
  );
  assert.match(
    says({ turns: "It just turns around" }),
    /only says that it moves/,
  );
  assert.match(says({ stops: ant.starts }), /stops repeats/);
  assert.match(says({ count: 0 }), /how many legs/);
});

test("the ant has six legs with knees, stilts are found", () => {
  assert.deepEqual(stilts(spec, [ant]), []);
  assert.match(stilts(spec, [{ ...ant, count: 8 }]).join(), /counts 8 legs, 6/);
  const stiff = structuredClone(spec);
  const lines = stiff.world!.site!.models!.KitchenAnt as string[];
  // The middle leg on the left as one straight pole.
  lines[20] = "roundY|-1,1,0|0.3,2,0.3|5f231a|SmoothPlastic";
  lines[21] = lines[22] = "ball|-1,1,0|0.3,0.3,0.3|5f231a|SmoothPlastic";
  assert.match(stilts(stiff, [ant]).join(), /LegL is one stiff piece/);
});
