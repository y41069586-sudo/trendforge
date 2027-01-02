import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { libraryGates } from "./gates.ts";

test("the library is proved once a build, and again as soon as a file changes", async () => {
  const first = await libraryGates();
  assert.deepEqual(
    first.map((r) => [r.gate, r.ok, r.findings]),
    [
      ["selene (Bibliothek)", true, []],
      ["luau-tests", true, []],
    ],
  );
  assert.ok((first[1] as { passed?: number }).passed! > 400);
  assert.equal(await libraryGates(), first);
  const file = fileURLToPath(
    new URL("../scripts/zz-library-gates.tmp", import.meta.url),
  );
  writeFileSync(file, "");
  try {
    assert.notEqual(await libraryGates(), first);
  } finally {
    rmSync(file, { force: true });
  }
});
