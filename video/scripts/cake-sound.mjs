// Prints the sound list of CakeStreet as JSON: node scripts/cake-sound.mjs > events.json
import { build } from "esbuild"; import path from "node:path"; import os from "node:os"; import fs from "node:fs";
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "cake-")), "s.cjs");
await build({ entryPoints: ["src/cake/sounds.ts"], bundle: true, platform: "node", format: "cjs", outfile: out, jsx: "automatic", logLevel: "error", nodePaths: [path.resolve("node_modules")] });
const { createRequire } = await import("node:module"); console.log(JSON.stringify(createRequire(import.meta.url)(out).EVENTS));
