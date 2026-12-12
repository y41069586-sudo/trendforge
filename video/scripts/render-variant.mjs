#!/usr/bin/env node
/**
 * Render one variant (props JSON) in 16:9, 9:16 or both.
 *
 *   npm run render:variant -- variants/space-tycoon.json
 *   npm run render:variant -- variants/space-tycoon.json --format=9:16
 *
 * Output: out/<variant-name>-16x9.mp4 / -9x16.mp4
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { tmpdir } from "node:os";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run render:variant -- <variant.json> [--format=16:9|9:16|both]");
  process.exit(1);
}
const formatArg = (process.argv.find((a) => a.startsWith("--format=")) ?? "--format=both").split("=")[1];
const formats = formatArg === "both" ? ["16:9", "9:16"] : [formatArg];
const props = JSON.parse(readFileSync(file, "utf8"));
const name = basename(file).replace(/\.json$/, "");
mkdirSync("out", { recursive: true });

for (const format of formats) {
  const propsFile = join(tmpdir(), `tf-${name}-${format.replace(":", "x")}.json`);
  writeFileSync(propsFile, JSON.stringify({ ...props, format }));
  const out = `out/${name}-${format.replace(":", "x")}.mp4`;
  console.log(`\n▶ ${out}`);
  const r = spawnSync("npx", ["remotion", "render", "Launch", out, `--props=${propsFile}`], { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
