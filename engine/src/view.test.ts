import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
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

test("a picture of a far place shows it with its own lamps", () => {
  // Phones only draw the nearest lamps. The pictures measured from where the
  // player had started, and every far place came out pitch dark.
  const spec = parseSpec(compileWorld("Obby through candy land with pets"));
  const model = ["round|0,2,0|0.4,4,0.4|333333|Metal"];
  model.push("ball|0,4.4,0|1,1,1|ffd890|Neon");
  spec.world!.site!.models!.Glow = model;
  const [start] = [hub(spec)];
  const away = spec.world!.rooms.filter((r) => r.area && r.area !== start);
  const last = away.at(-1)!;
  const row = (n: number, z: number) =>
    Array.from({ length: n }, (_, i) => ({
      model: "Glow",
      at: [i * 2 - n, z] as [number, number],
      y: 0,
      turn: 0,
      scale: 1,
      shine: 20,
    }));
  start.set = [...(start.set ?? []), ...row(34, 14)];
  last.area!.set = [...(last.area!.set ?? []), ...row(3, 6)];
  built(spec, (b) => {
    assert.ok(rojoGate(b).ok);
    const place = join(b.projectDir, "game.rbxlx");
    const file = join(b.projectDir, "spec.json");
    writeFileSync(file, JSON.stringify(spec));
    const out = join(b.projectDir, "view.json");
    const eye = [last.x * 8, 8, last.z * 8 + 16, last.x * 8, 3, last.z * 8];
    const run = spawnSync(
      "lune",
      ["run", "scripts/live.luau", place, out, "1", "eye:" + eye.join("_")],
      { encoding: "utf8", env: { ...process.env, SPEC: file } },
    );
    assert.equal(run.status, 0, run.stderr.slice(-600));
    const { parts } = JSON.parse(
      readFileSync(
        out.replace(".json", "-eye-" + eye.join("_") + ".json"),
        "utf8",
      ),
    ) as { parts: { room: string; lamp?: { bright: number } }[] };
    const lit = parts.filter((p) => p.lamp && p.room === last.id);
    assert.equal(lit.length, 3, JSON.stringify(lit));
    assert.ok(
      lit.every((p) => p.lamp!.bright > 0.5),
      JSON.stringify(lit),
    );
  });
});
