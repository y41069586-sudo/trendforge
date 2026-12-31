// Renders Dog without sound in parts of 10 s: node scripts/dog-render.mjs <outDir> <publicDir> [first-last part] [every nth frame, scale: only for checking]
// Parts that exist are kept, so a stopped run goes on where it was. Join: ffmpeg concat, then add scripts/dog-mix.py's sound (README).
import { bundle } from "@remotion/bundler"; import { renderMedia, selectComposition } from "@remotion/renderer"; import { existsSync, renameSync, mkdirSync } from "node:fs"; import path from "node:path";
const [out, pub, parts = "0-99", nth = "1", scale = "1"] = process.argv.slice(2), browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE, [p0, p1] = parts.split("-").map(Number);
mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: pub, symlinkPublicDir: true });
const composition = await selectComposition({ serveUrl, id: "Dog", inputProps: { sound: false }, browserExecutable });
const size = 600, N = Math.ceil(composition.durationInFrames / size), t0 = Date.now();
for (let i = p0; i < Math.min(N, p1 + 1); i++) {
  const file = path.join(out, `p${String(i).padStart(2, "0")}.mp4`), range = [i * size, Math.min(composition.durationInFrames, (i + 1) * size) - 1];
  if (existsSync(file)) continue;
  await renderMedia({ composition, serveUrl, browserExecutable, concurrency: 4, inputProps: { sound: false }, muted: true, codec: "h264", crf: 15, jpegQuality: 96, everyNthFrame: Number(nth), scale: Number(scale), frameRange: range, outputLocation: `${file}.tmp.mp4` });
  renameSync(`${file}.tmp.mp4`, file); console.log("part", i, "of", N, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
console.log("DONE");
