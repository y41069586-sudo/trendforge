/** The film's stages as numbers: node scripts/cat-cuts.mjs  ->  [{"t": seconds, "tr": "left", "n": "Opening"}, …] (used by cat-mix.py) */
import { build } from "esbuild";
import { createRequire } from "node:module";
const src = new URL("../src/cat/", import.meta.url).pathname;
const out = await build({ stdin: { contents: 'import {ONE} from "./partOne"; import {TWO} from "./partTwo"; import {THREE} from "./partThree"; module.exports = [...ONE, ...TWO, ...THREE];', resolveDir: src, loader: "ts" }, bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic", external: ["react", "react/jsx-runtime", "remotion"] });
const m = { exports: {} };
new Function("module", "exports", "require", out.outputFiles[0].text)(m, m.exports, createRequire(src));
console.log(JSON.stringify(m.exports.map((s) => ({ t: +s.a.toFixed(3), tr: s.tr, n: s.C.name }))));
