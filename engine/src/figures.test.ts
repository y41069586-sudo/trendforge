import assert from "node:assert/strict";
import test from "node:test";
import { partsWithLimbs, Recipe } from "./figures.ts";

test("as simple parts a figure keeps what one sees, not what was drawn first", () => {
  const lock = (i: number) => ({
    form: "tube" as const,
    color: "3a2418",
    path: [
      [i * 0.01, 5, 0, 0.05],
      [i * 0.01, 4.6, 0.1, 0.05],
      [i * 0.01, 4.2, 0, 0.03],
    ],
  });
  const recipe = Recipe.parse({
    stiff: true,
    bones: { Body: { at: [0, 1, 0] } },
    pieces: [
      {
        bone: "Body",
        kind: "soft",
        shapes: Array.from({ length: 30 }, (_, i) => lock(i)),
      },
      {
        bone: "Body",
        kind: "soft",
        shapes: [
          { form: "egg", at: [0, 3, 0], size: [2, 3, 1], color: "2e5a45" },
          { form: "ball", at: [0, 5, 0], size: [1, 1, 1], color: "eadcc0" },
        ],
      },
    ],
  });
  const lines = partsWithLimbs(recipe).lines;
  assert.ok(lines.length <= 40);
  assert.ok(lines.some((l) => l.includes("eadcc0")));
  assert.ok(lines.some((l) => l.includes("2e5a45")));
});
