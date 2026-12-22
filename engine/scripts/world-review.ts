import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { writeProject } from "../src/build.ts";
import { runGates } from "../src/gates.ts";
import { measureWorld, readScene } from "../src/measure.ts";
import { audit } from "../src/quality.ts";
import { composeDraft } from "../src/room-plan.ts";
import { parseSpec, type GameSpec } from "../src/spec.ts";
import { reviewWorld, type WorldReview } from "../src/world-review.ts";
import { pictures } from "../src/world-pictures.ts";
import { repairWorld } from "../src/world-repair.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    fix: { type: "boolean" },
    blender: { type: "boolean" },
    views: { type: "string", default: "4" },
  },
});
const limit = Number(values.views);
if (
  positionals.length !== 1 ||
  !Number.isInteger(limit) ||
  limit < 1 ||
  limit > 24
)
  throw Error(
    "Usage: world-review <spec.json> [--fix] [--blender] [--views 1-24]",
  );
const input = JSON.parse(readFileSync(positionals[0], "utf8"));
const spec = parseSpec(composeDraft(input)?.draft ?? input);
if (!spec.world) throw Error("This spec has no world plan to review");
mkdirSync("out", { recursive: true });
const root = mkdtempSync("out/world-review-");
const save = (name: string, data: unknown) =>
  writeFileSync(join(root, name), JSON.stringify(data, null, 2));

function check(version: GameSpec, name: string) {
  const dir = join(root, name);
  const build = writeProject(version, dir);
  const gates = runGates(build);
  save(name + "/spec.json", version);
  if (gates.some((g) => !g.ok)) return { ok: false as const, gates };
  const scene = readScene(build.placeFile, join(dir, "geometry.json"));
  const review = reviewWorld(version, scene, audit(version));
  return { ok: true as const, gates, scene, review, dir };
}
const first = check(spec, "before");
if (!first.ok) {
  save("review.json", { status: "failed", gates: first.gates });
  throw Error("Local gates failed, see " + join(root, "review.json"));
}
const repair = values.fix ? repairWorld(spec, measureWorld) : undefined;
const second = repair?.changed ? check(repair.spec, "after") : undefined;
// The full gates have the last word. The previous version always stays on disk.
const selected = second?.ok ? "after" : "before";
const versions = second?.ok ? [first, second] : [first];
const picked = await pictures(
  versions,
  repair
    ? repair.attempts.filter((a) => a.accepted).map((a) => a.finding)
    : first.review.findings,
  limit,
  join(root, "sheet.png"),
);
if (values.blender)
  for (const v of versions) {
    save(
      v.dir.slice(root.length + 1) + "/views.json",
      picked.map((p) => {
        const same = v.review.views.find((o) => o.id === p.id) ?? p;
        return { ...same, label: p.id };
      }),
    );
    execFileSync(
      "blender",
      [
        "-b",
        "--factory-startup",
        "--python-exit-code",
        "1",
        "--python",
        "scripts/preview.py",
        "--",
        v.dir,
        "--views",
        join(v.dir, "views.json"),
      ],
      {
        timeout: 60000 * (1 + picked.length),
        stdio: ["ignore", "ignore", "inherit"],
      },
    );
  }
save("review.json", {
  status: repair
    ? second && !second.ok
      ? "rejected"
      : "repaired"
    : "reviewed",
  selected,
  source: "exported geometry",
  pictures: "geometry preview, not Roblox",
  studio: "ungesehen",
  publishable: false,
  attempts: repair?.attempts,
  before: first.review,
  after: second?.ok ? second.review : undefined,
  gates: { before: first.gates, after: second?.gates },
});
const show = (r: WorldReview) =>
  r.findings.map(
    (f) => "  " + f.rule + " " + (f.room || f.subject) + ": " + f.evidence,
  );
console.log(root);
console.log(
  first.review.views.length,
  "views,",
  first.review.findings.length,
  "findings",
);
for (const line of show(first.review)) console.log(line);
if (repair) {
  for (const a of repair.attempts)
    console.log(
      a.accepted ? "kept   " : "dropped",
      a.finding.rule,
      a.finding.room,
      a.reasons.join("; "),
    );
  console.log(
    "Selected",
    selected,
    "with",
    (second?.ok ? second : first).review.findings.length,
    "open findings",
  );
}
