/**
 * Quality gates a generated game must pass before it may leave the engine.
 * Each gate returns findings the repair agent can read; nothing here
 * silently "fixes" code.
 *
 * Today: Selene lint (Roblox standard library) and Rojo build.
 * Next: Luau type check, economy simulation, headless tests via the
 * Open Cloud Luau Execution API, playtest farm with screenshots.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { rojoBuild, type BuildResult } from "./build.ts";

export type GateResult = { gate: string; ok: boolean; findings: string[] };

const ENGINE_DIR = new URL("../", import.meta.url).pathname;

export function seleneGate(projectDir: string): GateResult {
  // roblox.yml is generated from Roblox's own API dump (see engine/README.md),
  // so the lint runs offline and on every machine with the same rules.
  for (const file of ["selene.toml", "roblox.yml"]) copyFileSync(join(ENGINE_DIR, file), join(projectDir, file));
  const run = spawnSync("selene", ["--display-style", "quiet", "src"], {
    cwd: projectDir,
    encoding: "utf8",
  });
  if (run.error) return { gate: "selene", ok: false, findings: [`selene nicht startbar: ${run.error.message}`] };
  const lines = `${run.stdout}${run.stderr}`
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^Results:|^\d+ (errors|warnings|parse errors)$/.test(l));
  // Warnings are findings too, but only errors block the build.
  return { gate: "selene", ok: run.status === 0, findings: lines };
}

export function rojoGate(result: BuildResult): GateResult {
  try {
    rojoBuild(result);
    return { gate: "rojo", ok: true, findings: [] };
  } catch (error) {
    const e = error as { stderr?: Buffer; message: string };
    return { gate: "rojo", ok: false, findings: [e.stderr?.toString().trim() || e.message] };
  }
}

export function runGates(result: BuildResult): GateResult[] {
  const results = [seleneGate(result.projectDir)];
  results.push(rojoGate(result));
  return results;
}
