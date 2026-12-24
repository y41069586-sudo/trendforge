import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeProject } from "./build.ts";
import { rojoGate, startGate } from "./gates.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld } from "./world-plan.ts";

const built = <T>(
  spec: GameSpec,
  run: (b: ReturnType<typeof writeProject>) => T,
) => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-view-"));
  try {
    return run(writeProject(spec, join(dir, "project")));
  } finally {
    rmSync(dir, { recursive: true });
  }
};
const hub = (spec: GameSpec) =>
  spec.world!.rooms.find((r) => r.id === spec.world!.spawn)!.area!;

// The camera once stood inside the stall of the first and the cake of the second.
for (const prompt of [
  "Shelter together from a meteor shower on a ring world",
  "Obby through candy land with pets",
])
  test(
    "the first camera sees the game, not the inside of a thing: " + prompt,
    () => {
      const spec = parseSpec(compileWorld(prompt));
      assert.ok(hub(spec).set!.some((s) => s.model === "Stall"));
      built(spec, (b) => {
        assert.ok(rojoGate(b).ok);
        const gate = startGate(b);
        assert.ok(gate.ok, gate.findings?.join());
        assert.ok(Number(gate.evidence!.firstViewCovered) < 20);
      });
    },
  );

test("long ways leave parts for the trees between the areas", () => {
  // A country road with eight places once spent everything on grass beside it.
  const file = new URL(
    "../concepts/wurf/spiele/sofa/spec.json",
    import.meta.url,
  );
  const spec = parseSpec(JSON.parse(readFileSync(file, "utf8")));
  built(spec, (b) => {
    const { tree } = JSON.parse(
      readFileSync(join(b.projectDir, "default.project.json"), "utf8"),
    );
    const names = Object.keys(tree.Workspace.Map.Landscape);
    const of = (kind: string) => names.filter((n) => n.startsWith(kind)).length;
    assert.ok(of("Scatter") > 500, String(of("Scatter")));
    assert.ok(of("Way") > 200 && of("Edge") > 200);
  });
});
