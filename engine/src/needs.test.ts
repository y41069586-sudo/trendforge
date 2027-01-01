import assert from "node:assert/strict";
import test from "node:test";
import { loadLibrary } from "./library.ts";
import { covered, needs } from "./needs.ts";

test("every need is countable, unique and only names blocks that exist", () => {
  const library = loadLibrary();
  const all = needs(library);
  assert.equal(new Set(all.map((n) => n.id)).size, all.length);
  for (const n of all) {
    for (const id of n.by) assert.ok(library.has(id), `${n.id}: ${id}`);
    assert.ok(n.games >= 0 && n.games <= 500, n.id);
    assert.ok(n.tokens > 0, n.id);
  }
  // Nothing may fall out again that a block once covered.
  assert.ok(covered(all).share >= 0.52);
});
