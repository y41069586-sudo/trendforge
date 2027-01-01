// Plays building blocks in one exported game on the emulated server, a few at a time.
//   node scripts/play-blocks.ts npc/pets ui/shelf [--more]   (--more: also boot and the screen checks)
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeProject } from "../src/build.ts";
import { exampleGame } from "../src/examples.ts";
import { bootGate, clientGate, playGate, rojoGate } from "../src/gates.ts";

const args = process.argv.slice(2);
if (args[0] === "--one") {
  const gate = playGate({ placeFile: args[1] } as Parameters<typeof playGate>[0], [args[2]]);
  console.log(gate.ok ? "OK" : "FAILED", args[2], gate.ok ? JSON.stringify(gate.evidence) : gate.findings.join("\n").slice(0, 800));
  process.exit(gate.ok ? 0 : 1);
}
const ids = args.filter((a) => a !== "--more");
const build = writeProject(exampleGame(ids), mkdtempSync(join(tmpdir(), "blocks-")));
const place = rojoGate(build);
if (!place.ok) {
  console.log(place.findings.join("\n"));
  process.exit(1);
}
let failed = false;
if (args.includes("--more")) {
  for (const gate of [bootGate(build), clientGate(build)]) {
    failed ||= !gate.ok;
    console.log(gate.ok ? "OK" : "FAILED", gate.gate, gate.findings.join("\n").slice(0, 1800));
  }
}
const open = [...ids];
async function work(): Promise<void> {
  for (let id = open.shift(); id; id = open.shift()) {
    const code = await new Promise((done) =>
      spawn(process.execPath, [import.meta.filename, "--one", build.placeFile, id as string], { stdio: "inherit", timeout: 60_000 }).on("close", done),
    );
    failed ||= code !== 0;
  }
}
await Promise.all([work(), work(), work()]);
process.exit(failed ? 1 : 0);
