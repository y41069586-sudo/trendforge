/**
 * Films the scenes of a game with Blender, to look at them before anybody plays:
 *   node scripts/film-scene.ts <spec.json> <info.json> <outdir> <name,name|all> [fps] [width] [samples] [step]
 * info.json: { "<scene>": { name, text, model, scale, strength } }, what the event would say,
 * and "site": { ground, day, low, things }. The numbers of every frame come from the code of
 * the game itself. This is a preview, not a picture from Roblox.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sculptAll, unpack } from "../src/figures.ts";
import { loadLibrary, resolveConfig } from "../src/library.ts";

const [specFile, infoFile, out, which, ...rest] = process.argv.slice(2);
const [fps = 24, width = 960, samples = 8, step = 1] = rest.map(Number);
const spec = JSON.parse(readFileSync(specFile, "utf8"));
const info = JSON.parse(readFileSync(infoFile, "utf8"));
const scenes = resolveConfig(
  loadLibrary().get("fx/scenes")!.config,
  spec.systems.find((s: { id: string }) => s.id === "fx/scenes").config,
  "fx/scenes",
).scenes as { name: string }[];
const made = await sculptAll(spec.world.site.figures ?? {});
if (made.missing) throw Error(made.missing);
mkdirSync(out, { recursive: true });
const run = (command: string, args: string[]) => {
  const r = spawnSync(command, args, { stdio: ["ignore", "inherit", "pipe"] });
  if (r.status) throw Error(r.stderr.toString().slice(-1500));
};
const here = (name: string) => join(import.meta.dirname, name);
writeFileSync(
  join(out, "models.json"),
  JSON.stringify(
    Object.fromEntries(
      Object.entries(made.figures).map(([k, v]) => [k, unpack(v)]),
    ),
  ),
);
for (const scene of scenes) {
  if (which !== "all" && !which.split(",").includes(scene.name)) continue;
  const base = join(out, scene.name.replace(/\W+/g, "-").toLowerCase());
  writeFileSync(
    base + ".job.json",
    JSON.stringify({
      scene,
      figures: made.figures,
      info: info[scene.name] ?? {},
      fps,
    }),
  );
  run("lune", [
    "run",
    here("scene-frames.luau"),
    base + ".job.json",
    base + ".frames.json",
  ]);
  const film = JSON.parse(readFileSync(base + ".frames.json", "utf8"));
  writeFileSync(
    base + ".frames.json",
    JSON.stringify({ ...film, site: info.site }),
  );
  run("python3", [
    here("film-scene.py"),
    join(out, "models.json"),
    base + ".frames.json",
    base,
    "0",
    "99999",
    String(step),
    String(width),
    String(samples),
  ]);
}
