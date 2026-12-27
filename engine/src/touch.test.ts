import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { writeProject } from "./build.ts";
import { rojoGate, touchGate } from "./gates.ts";
import { sample } from "./story-sample.ts";
import { apart, storyProblems } from "./story.ts";

// The owner, 27.12.: things float and buttons hang somewhere in the room.
test("things lie on something and buttons sit on their thing", () => {
  const dir = mkdtempSync(join(tmpdir(), "rb-touch-"));
  try {
    const build = writeProject(sample(), dir);
    assert.ok(rojoGate(build).ok);
    const good = touchGate(build);
    assert.deepEqual(good.findings, []);
    assert.ok(Number(good.evidence!.buttons) > 3);
    assert.ok(Number(good.evidence!.farthestButton) <= 1);
    assert.ok(Number(good.evidence!.widestGap) <= 0.1);
    // As it was before: things stand where a person stands, buttons as well.
    const file = join(dir, "src/server/Systems/world/touch.luau");
    const code = readFileSync(file, "utf8");
    const end = code.lastIndexOf("return S");
    assert.ok(end > 0);
    writeFileSync(
      file,
      `${code.slice(0, end)}function S:Rest(model: Model, at: CFrame): boolean
	model:PivotTo(at + Vector3.new(0, 3, 0))
	return true
end
function S:Hold() end
function S:Seat() end
return S
`,
    );
    assert.ok(rojoGate(build).ok);
    const bad = touchGate(build);
    assert.equal(bad.ok, false);
    assert.match(bad.findings.join(), /not where they belong/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a thing of the story needs something drawn below it", () => {
  const table = { Table: ["box|0,1.5,0|4,3,2|8a6a4a|Wood"] };
  const set = [{ model: "Table", at: [10, 0], turn: 90 }];
  const near = apart(table, set, [10, 1.5, 3]);
  assert.ok(near < 0.1, String(near));
  // Turned by a quarter it is only two studs wide in this direction.
  assert.ok(apart(table, set, [12, 0, 3]) > 0.9);
  assert.equal(apart(table, [], [0, 0, 3]), Infinity);
  const spec = sample();
  assert.ok(!storyProblems(spec).some((p) => /nothing is drawn/.test(p)));
});
