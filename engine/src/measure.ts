import { spawnSync } from "node:child_process";
import { mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { timeout } from "./deadline.ts";
import { writeProject } from "./build.ts";
import { ENGINE_DIR, rojoGate, runGates } from "./gates.ts";
import { reviewExperience } from "./experience-review.ts";
import { simulate } from "./simulation.ts";
import { audit } from "./quality.ts";
import { Scene } from "./scene.ts";
import type { GameSpec } from "./spec.ts";
import { reviewWorld } from "./world-review.ts";

/** Reads the parts back out of a built place file. */
export function readScene(place: string, out: string) {
  const run = spawnSync("lune", ["run", "scripts/geometry.luau", place, out], {
    cwd: ENGINE_DIR,
    encoding: "utf8",
    timeout: timeout(60000),
  });
  if (run.status !== 0)
    throw Error(
      "Geometry export failed: " +
        (run.error?.message ?? run.stderr).slice(0, 600),
    );
  return Scene.read(out);
}
/** Builds only the place file and reviews its geometry. Full gates run separately. */
export function measureWorld(spec: GameSpec) {
  const dir = mkdtempSync(join(tmpdir(), "world-"));
  try {
    const build = writeProject(spec, join(dir, "project"));
    const rojo = rojoGate(build);
    if (!rojo.ok) throw Error(rojo.findings.join(", ").slice(0, 600));
    const scene = readScene(build.placeFile, join(dir, "geometry.json"));
    return reviewWorld(spec, scene, audit(spec));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Builds a changed world next to the working project and swaps it in only when
 * every place gate and the simulation pass. The previous build stays on disk.
 */
export function adopt(dir: string, spec: GameSpec, check = runGates) {
  const folder = join(dir, "project"),
    candidate = join(dir, "candidate"),
    kept = join(dir, "project-before");
  try {
    const place = check(writeProject(spec, candidate));
    const simulation = simulate(spec, {
      ...place.find((g) => g.gate === "rules")?.evidence,
      ...place.find((g) => g.gate === "custom")?.evidence,
    });
    const gates = [...place, simulation.gate];
    const layout = audit(spec);
    const review = reviewExperience(
      spec,
      layout,
      gates.find((g) => g.gate === "start")?.evidence,
    );
    const failures = [
      ...gates
        .filter((g) => !g.ok)
        .map((g) => g.gate + ": " + (g.findings[0] ?? "No result")),
      ...layout.findings,
      ...review.notes
        .filter((n) => n.severity === "block")
        .map((n) => n.path + ": " + n.evidence),
    ];
    if (failures.length) return { accepted: false as const, failures };
    renameSync(folder, kept);
    try {
      renameSync(candidate, folder);
    } catch (error) {
      renameSync(kept, folder);
      throw error;
    }
    return {
      accepted: true as const,
      failures,
      gates,
      simulation,
      layout,
      review,
    };
  } catch (error) {
    return {
      accepted: false as const,
      failures: [error instanceof Error ? error.message : "Candidate failed"],
    };
  }
}
