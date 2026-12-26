/**
 * Makes a test copy of any built game:
 *
 *   npm run studio-check -- out/<game>/game.rbxlx
 *
 * Open check.rbxlx in Roblox Studio, press Play, start the check and copy the
 * report. The game itself stays untouched.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function studioCheck(place: string): string {
  if (!place.endsWith(".rbxlx") || !existsSync(place))
    throw Error("Expected a built game.rbxlx");
  const here = dirname(fileURLToPath(import.meta.url));
  const target = join(dirname(resolve(place)), "check.rbxlx");
  const run = spawnSync(
    "lune",
    [
      "run",
      join(here, "add-check.luau"),
      resolve(place),
      target,
      join(here, "studio"),
    ],
    { encoding: "utf8", timeout: 60000 },
  );
  if (run.status !== 0) throw Error(run.stderr || String(run.error));
  return target;
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  console.log(studioCheck(process.argv[2] ?? ""));
