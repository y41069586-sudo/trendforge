/**
 * Engine command line.
 *
 *   npm run build-game -- examples/horror-atmosphaere.json [--out out/<slug>]
 *
 * Validates the spec, writes the Rojo project, runs the gates and builds
 * the place file. Exit code 1 if any gate fails.
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { slugify, writeProject } from "./build.ts";
import { runGates } from "./gates.ts";
import { parseSpec } from "./spec.ts";

const ENGINE_DIR = new URL("../", import.meta.url).pathname;

function main(argv: string[]): number {
  const [command, specPath, ...rest] = argv;
  if (command !== "build" || !specPath) {
    console.error("Aufruf: node src/cli.ts build <spec.json> [--out <ordner>]");
    return 2;
  }
  const spec = parseSpec(JSON.parse(readFileSync(resolve(specPath), "utf8")));
  const outFlag = rest.indexOf("--out");
  const outDir =
    outFlag >= 0 && rest[outFlag + 1] ? resolve(rest[outFlag + 1]) : join(ENGINE_DIR, "out", slugify(spec.meta.title));

  const result = writeProject(spec, outDir);
  console.log(`Spiel: ${spec.meta.title}`);
  console.log(`Systeme (Ladereihenfolge): ${result.order.join(" → ")}`);

  let ok = true;
  for (const gate of runGates(result)) {
    ok &&= gate.ok;
    console.log(`${gate.ok ? "OK    " : "FEHLER"} ${gate.gate}`);
    for (const finding of gate.findings) console.log(`       ${finding}`);
  }
  if (ok) console.log(`Place: ${result.placeFile}`);
  return ok ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
