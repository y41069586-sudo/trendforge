/**
 * Steps a scene frame by frame in headless Chromium and writes
 * blender/<out>/frames.jsonl + assets.json (meshes, materials, images, lights,
 * per-frame transforms and camera) for blender/build_scene.py.
 *   node blender/export-monster.mjs              MonsterTown -> blender/out
 *   STAGE=howto node blender/export-monster.mjs  how-to video -> blender/out-howto
 */
import { build } from "esbuild";
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync, createWriteStream } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Playwright is preinstalled globally (resolved via NODE_PATH, which ESM import ignores).
const { chromium } = createRequire(import.meta.url)("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const STAGE = process.env.STAGE || "monster";
const out = join(here, STAGE === "monster" ? "out" : `out-${STAGE}`);
mkdirSync(out, { recursive: true });
const limit = process.argv[2] ? Number(process.argv[2]) : Infinity;

await build({
  entryPoints: [join(here, "export-entry.tsx")],
  bundle: true,
  outfile: join(out, "entry.js"),
  format: "iife",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"', ...(process.env.DANCE_BEAT ? { __DANCE_BEAT__: process.env.DANCE_BEAT } : {}) },
  loader: { ".ttf": "dataurl", ".woff2": "dataurl", ".png": "dataurl" },
  alias: { "@stage": join(here, `stage-${STAGE}.tsx`) },
  logLevel: "error",
});
writeFileSync(join(out, "index.html"), '<!doctype html><html><body style="margin:0"><div id="root"></div><script src="entry.js"></script></body></html>');

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on("pageerror", (e) => console.error("pageerror", e.message));
await page.goto("file://" + join(out, "index.html"));
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const frames = Math.min(limit, await page.evaluate(() => window.__frames));

const stream = createWriteStream(join(out, "frames.jsonl"));
const t0 = Date.now();
for (let f = 0; f < frames; f++) {
  const rec = await page.evaluate((fr) => {
    window.setFrame(fr);
    return window.collect(fr);
  }, f);
  stream.write(JSON.stringify(rec) + "\n");
  if (f % 300 === 0) console.log(`frame ${f}/${frames} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await new Promise((r) => stream.end(r));
const fin = await page.evaluate(() => window.finish());
writeFileSync(join(out, "assets.json"), JSON.stringify({ frames, fps: Number(process.env.FPS || 60), profile: STAGE, ...fin }));
console.log("done", frames, "frames,", fin.images.length, "images");
await browser.close();
