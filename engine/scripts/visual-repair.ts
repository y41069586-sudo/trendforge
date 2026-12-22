import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { writeProject } from "../src/build.ts";
import { runGates } from "../src/gates.ts";
import { audit } from "../src/quality.ts";
import { simulate } from "../src/simulation.ts";
import { parseSpec, type GameSpec } from "../src/spec.ts";
import { inspectFrame } from "../src/studio.ts";
import { improved, measurements, pickupCandidate } from "../src/visibility.ts";

const [input, room] = process.argv.slice(2);
if (!input || !room || !process.env.RISEBRICK_TYPES)
  throw Error("Set RISEBRICK_TYPES and pass spec.json and pickup room ID");
const spec = parseSpec(JSON.parse(readFileSync(input, "utf8")));
if (
  spec.world?.outdoor ||
  !spec.world?.rooms.some((r) => r.id === room && r.kind === "room" && r.pickup)
)
  throw Error("Expected indoor pickup room");
mkdirSync("out", { recursive: true });
const root = mkdtempSync("out/visibility-");
console.log(root);
const save = (name: string, data: unknown) =>
  writeFileSync(join(root, name), JSON.stringify(data, null, 2));
async function measure(spec: GameSpec, name: string) {
  const folder = join(root, name);
  const layout = audit(spec);
  if (layout.findings.length) throw Error(layout.findings.join(", "));
  const gates = runGates(writeProject(spec, folder));
  const simulation = simulate(spec, {
    ...gates.find((g) => g.gate === "rules")?.evidence,
    ...gates.find((g) => g.gate === "custom")?.evidence,
  });
  gates.push(simulation.gate);
  save(name + "/spec.json", spec);
  save(name + "/checks.json", { gates, layout, pending: simulation.pending });
  if (gates.some((g) => !g.ok)) throw Error("Failed checks in " + name);
  execFileSync(
    "blender",
    [
      "-b",
      "--factory-startup",
      "-t",
      "2",
      "--python-exit-code",
      "1",
      "--python",
      "scripts/preview.py",
      "--",
      folder,
      "--pickup",
      room,
    ],
    { timeout: 180000, stdio: ["ignore", "ignore", "inherit"] },
  );
  const views = measurements.parse(
    JSON.parse(readFileSync(join(folder, "visibility.json"), "utf8")),
  );
  const frames = await Promise.all(
    views.map((v) =>
      inspectFrame(readFileSync(join(folder, "preview", v.view + ".png"))),
    ),
  );
  return { views, frames };
}
const base = {
  room,
  source: "blender",
  studio: "ungesehen",
  publishable: false,
};
try {
  const before = await measure(spec, "before");
  const candidate = pickupCandidate(spec, room, before.views);
  const after = candidate
    ? await measure(parseSpec(candidate), "after")
    : undefined;
  const accepted =
    !!after &&
    improved(before.views, after.views) &&
    after.frames.every((f) => !f.review);
  const selected = accepted ? "after" : "before";
  const status = accepted
    ? "improved"
    : !after &&
        before.views.every((v) => v.visible >= 7) &&
        before.frames.every((f) => !f.review)
      ? "clear"
      : "review";
  save("review.json", { ...base, status, selected, before, after });
  console.log(status, join(root, selected, "game.rbxlx"));
} catch (e) {
  save("review.json", {
    ...base,
    status: "failed",
    selected: null,
    error: String(e),
  });
  throw e;
}
