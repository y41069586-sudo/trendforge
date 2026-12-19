// Blender snapshots are diagnostics only. Never write Studio evidence here.
import { inspectFrame } from "../src/studio.ts";
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
const current = resolve(process.argv[2]);
const previous = process.argv[3] && resolve(process.argv[3]);
const report = [];
for (const file of readdirSync(current)
  .filter((name) => name.endsWith(".png"))
  .sort()) {
  const frame = await inspectFrame(readFileSync(join(current, file)));
  const before =
    previous && existsSync(join(previous, file))
      ? await inspectFrame(readFileSync(join(previous, file)))
      : undefined;
  report.push({
    file,
    frame,
    before,
    changed: before ? frame.sha256 !== before.sha256 : undefined,
    owner: frame.review ? "lighting-artist" : undefined,
  });
}
if (!report.length) throw Error("No frames to review");
writeFileSync(
  join(current, "frames.json"),
  JSON.stringify({ source: "blender", studio: "ungesehen", report }, null, 2),
);
console.log(
  report.length +
    " frames, review: " +
    report
      .filter((x) => x.frame.review)
      .map((x) => x.file)
      .join(", "),
);
