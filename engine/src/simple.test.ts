import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fitted, lacking } from "./simple.ts";
import type { GameSpec } from "./spec.ts";

const spec = JSON.parse(
  readFileSync(
    new URL(
      "../concepts/schneider/spiele/dont-get-measured/spec.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as GameSpec;
const recipe = spec.world!.site!.figures!.InfoCounter;
const lines = spec.world!.site!.models!.InfoCounter;

test("what only the sculpted counter shows is found, a complete one lacks nothing", () => {
  const book = lacking(lines, recipe).find((l) => l.includes("e2d8c0"));
  assert.ok(book, "the guest book lies on the sculpted counter only");
  assert.equal(
    lacking([...lines, ...lacking(lines, recipe)], recipe).some((l) =>
      l.includes("e2d8c0"),
    ),
    false,
  );
});
test("the simple version gets the pieces, the plan itself stays as it was", () => {
  const { spec: full } = fitted(spec, () => 1);
  assert.ok(full.world!.site!.models!.InfoCounter.length > lines.length);
  assert.equal(spec.world!.site!.models!.InfoCounter, lines);
});
test("a full map takes fewer pieces instead of breaking", () => {
  const sizes: number[] = [];
  const count = (s: GameSpec) =>
    Object.values(s.world!.site!.models!).reduce((n, m) => n + m.length, 0);
  const before = count(spec);
  const { spec: least } = fitted(spec, (s) => {
    sizes.push(count(s));
    if (count(s) > before) throw Error("Building X uses 4300 parts of 4200");
    return 1;
  });
  assert.equal(least, spec);
  assert.ok(sizes.length > 2 && sizes[0] > sizes[1]);
  // Any other mistake is told and not hidden.
  assert.throws(
    () =>
      fitted(spec, () => {
        throw Error("No floor");
      }),
    /No floor/,
  );
});
