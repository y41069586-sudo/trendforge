import { fileURLToPath } from "node:url";
/**
 * Engine command line.
 *
 *   npm run build-game -- examples/<spec>.json [--out out/<slug>]
 *     Validates the spec, writes the Rojo project, runs the gates and
 *     builds the place file.
 *   npm run check-library
 *     Lints the building blocks and runs their Luau tests (Lune).
 *
 * Exit code 1 if any gate fails.
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { slugify, writeProject } from "./build.ts";
import {
  libraryLintGate,
  libraryTestGate,
  runGates,
  typeGate,
  type GateResult,
} from "./gates.ts";
import { unvetted } from "./outside.ts";
import { openEyes } from "./eyes.ts";
import { playerView } from "./player-view.ts";
import { parseSpec } from "./spec.ts";

const ENGINE_DIR = fileURLToPath(new URL("../", import.meta.url));

const papers = (): GateResult => {
  const wrong = unvetted();
  return { gate: "papers", ok: !wrong.length, findings: wrong };
};
function report(gates: GateResult[]): boolean {
  let ok = true;
  for (const gate of gates) {
    ok &&= gate.ok;
    console.log(`${gate.ok ? "OK    " : "FEHLER"} ${gate.gate}`);
    for (const finding of gate.findings) console.log(`       ${finding}`);
  }
  return ok;
}

async function main(argv: string[]): Promise<number> {
  const [command, specPath, ...rest] = argv;
  if (command === "check-library") {
    const tests = libraryTestGate(specPath);
    const ok = report([
      libraryLintGate(),
      papers(),
      ...(process.env.RISEBRICK_TYPES
        ? [typeGate(ENGINE_DIR, "library", "runtime")]
        : []),
      tests,
    ]);
    console.log(`${tests.passed} Luau-Tests bestanden`);
    return ok ? 0 : 1;
  }
  if (command !== "build" || !specPath) {
    console.error(
      "Aufruf: node src/cli.ts build <spec.json> [--out <ordner>] | check-library [filter]",
    );
    return 2;
  }
  const spec = parseSpec(JSON.parse(readFileSync(resolve(specPath), "utf8")));
  const outFlag = rest.indexOf("--out");
  const outDir =
    outFlag >= 0 && rest[outFlag + 1]
      ? resolve(rest[outFlag + 1])
      : join(ENGINE_DIR, "out", slugify(spec.meta.title));

  const result = writeProject(spec, outDir);
  console.log(`Spiel: ${spec.meta.title}`);
  console.log(`Systeme (Ladereihenfolge): ${result.order.join(" → ")}`);

  const ok = report(runGates(result));
  if (ok) {
    console.log(`Place: ${result.placeFile}`);
    if (spec.world) {
      await openEyes();
      const view = await playerView(outDir, spec);
      console.log(view.says.de);
      if (view.picture) console.log(`Bild: ${view.picture}`);
    }
  }
  return ok ? 0 : 1;
}

process.exitCode = await main(process.argv.slice(2));
