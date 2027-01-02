/**
 * Films the scenes of a game with Blender, to look at them before anybody plays:
 *   node scripts/film-scene.ts <spec.json> <info.json> <outdir> <name,name|all> [fps] [width] [samples] [step]
 * info.json: { "<scene>": { name, text, model, scale, strength } }, what the event would say,
 * and "site": { ground, day, low, things, place, sunny, ambient, font }, place is a map saved by
 * look.py ("save"), the scene then plays at its own "stage": { at, turn } in it. The numbers of every frame come from the code of
 * the game itself. This is a preview, not a picture from Roblox.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sculptAll, unpack } from "../src/figures.ts";
import { loadLibrary, resolveConfig } from "../src/library.ts";
import { partsOf } from "../src/models.ts";
import { pose } from "../src/shapes.ts";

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
/** The parts of a drawn model as one mesh for each material, in the form of a figure. */
function solid(lines: string[]) {
  const ring = Array.from({ length: 24 }, (_, i) => {
    const a = (Math.PI * i) / 12;
    return [Math.cos(a), Math.sin(a)];
  });
  const box = [0, 1, 2].flatMap((axis) =>
    [-1, 1].map((side) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([u, v]) =>
        [0, 1, 2].map((k) =>
          k === axis ? side : k === (axis + 1) % 3 ? u : v,
        ),
      ),
    ),
  );
  const slope = [
    [-1, -1],
    [-1, 1],
    [1, 1],
  ];
  const along = (line: number[][]) => [
    ...[-1, 1].map((x) => line.map((q) => [x, ...q])),
    ...line.map((q, i) => {
      const n = line[(i + 1) % line.length];
      return [
        [-1, ...q],
        [1, ...q],
        [1, ...n],
        [-1, ...n],
      ];
    }),
  ];
  const round = Array.from({ length: 10 }, (_, i) =>
    Array.from({ length: 16 }, (_, j) =>
      [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ].map(([a, b]) => {
        const [s, t] = [(Math.PI * a) / 10, (Math.PI * b) / 8];
        return [
          Math.sin(s) * Math.cos(t),
          Math.cos(s),
          Math.sin(s) * Math.sin(t),
        ];
      }),
    ),
  ).flat();
  const shapes: Record<string, number[][][]> = {
    Block: box,
    Wedge: along(slope),
    Cylinder: along(ring),
    Ball: round,
  };
  const meshes: Record<string, Record<string, unknown>> = {};
  for (const p of partsOf(lines)) {
    const { shape = "Block", size, rotation: r } = pose(p.form, p.size, p.tilt);
    const faces = shapes[p.form === "egg" ? "Ball" : shape] ?? box;
    const material = p.material ?? "SmoothPlastic";
    const m = (meshes[material] ??= {
      bone: "Body",
      material,
      clear: 0,
      at: [],
      normal: [],
      color: [],
      faces: [],
    }) as Record<"at" | "normal" | "color" | "faces", number[]>;
    const tone = p.color.map((v) => Math.round(v * 255));
    const turn = (v: number[]) =>
      [0, 1, 2].map((k) => v.reduce((sum, q, i) => sum + r[k * 3 + i] * q, 0));
    for (const face of faces) {
      const at = face.map((q) => q.map((v, i) => (v * size[i]) / 2));
      const mid = [0, 1, 2].map((k) => at.reduce((s, q) => s + q[k], 0));
      const [a, b] = [1, 2].map((n) =>
        at[n === 1 ? 0 : 1].map(
          (v, k) => at[n === 1 ? 2 : 3 % at.length][k] - v,
        ),
      );
      let n = [0, 1, 2].map(
        (k) =>
          a[(k + 1) % 3] * b[(k + 2) % 3] - a[(k + 2) % 3] * b[(k + 1) % 3],
      );
      if (n.reduce((s, v, k) => s + v * mid[k], 0) < 0) {
        n = n.map((v) => -v);
        at.reverse();
      }
      const long = Math.hypot(...n) || 1;
      const first = m.at.length / 3;
      for (const q of at) {
        m.at.push(...turn(q).map((v, k) => v + p.offset[k]));
        m.normal.push(...turn(n.map((v) => v / long)));
        m.color.push(...tone);
      }
      for (let i = 2; i < at.length; i++)
        m.faces.push(first, first + i - 1, first + i);
    }
  }
  return { bones: { Body: { at: [0, 0, 0] } }, meshes: Object.values(meshes) };
}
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
      Object.entries(spec.world.site.models as Record<string, string[]>).map(
        ([k, lines]) => [
          k,
          made.figures[k] ? unpack(made.figures[k]) : solid(lines),
        ],
      ),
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
    JSON.stringify({
      ...film,
      site: { ...info.site, ...info[scene.name]?.site },
      stage: info[scene.name]?.stage,
    }),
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
