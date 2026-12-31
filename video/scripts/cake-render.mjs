// Renders CakeStreet in muted parts of 10 s: node scripts/cake-render.mjs <outDir> <publicDir> <no3d|3d>
// Only some frames, in one piece: node scripts/cake-render.mjs <outDir> <publicDir> 4800-5930
// "no3d" leaves out the parts that show frames of mascot/cake.py. Join: ffmpeg concat + sound (README).
import { bundle } from "@remotion/bundler"; import { renderMedia, selectComposition } from "@remotion/renderer"; import { existsSync, renameSync, mkdirSync } from "node:fs"; import path from "node:path";
const [out, pub, mode] = process.argv.slice(2), browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const FILM = [[24.2, 31.5], [183.6, 195], [206.2, 222], [233.2, 250.6], [316.6, 332]];
mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: pub, symlinkPublicDir: true });
const composition = await selectComposition({ serveUrl, id: "CakeStreet", inputProps: { sound: false }, browserExecutable });
const size = 600, N = Math.ceil(composition.durationInFrames / size), t0 = Date.now();
const [from, to] = /^\d+-\d+$/.test(mode) ? mode.split("-").map(Number) : [];
for (let i = 0; i < (to ? 1 : N); i++) {
  const a = to ? from : i * size, b = to ?? Math.min(composition.durationInFrames, a + size) - 1, film = !to && FILM.some(([x, y]) => x * 60 <= b && y * 60 >= a), file = path.join(out, `p${String(i).padStart(2, "0")}.mp4`);
  if ((!to && film !== (mode === "3d")) || existsSync(file)) continue;
  await renderMedia({ composition, serveUrl, browserExecutable, concurrency: 4, inputProps: { sound: false }, muted: true, codec: "h264", crf: 15, jpegQuality: 96, frameRange: [a, b], outputLocation: `${file}.tmp.mp4` });
  renameSync(`${file}.tmp.mp4`, file);
  console.log("part", i, "of", N, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
console.log("DONE");
