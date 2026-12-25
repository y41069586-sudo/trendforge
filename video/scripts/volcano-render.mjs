// Renders the long video in muted parts as soon as the mascot frames of a part exist, then the sound:
// node scripts/volcano-render.mjs <outDir> [parts=60] [only sound|a-b]   (join with ffmpeg concat, see README)
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { existsSync, readFileSync, renameSync } from "node:fs";
import path from "node:path";
const [out, parts = "60", only = ""] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), symlinkPublicDir: true });
const composition = await selectComposition({ serveUrl, id: "Volcano", inputProps: {}, browserExecutable });
// frames before the voice starts (LEAD in sceneHook.tsx) belong to part 0, so the other parts never move
const LEAD = 156, N = Number(parts), size = (composition.durationInFrames - LEAD) / N, base = { composition, serveUrl, browserExecutable, concurrency: 4 };
if (only === "sound") {
  await renderMedia({ ...base, inputProps: { sound: true, mascot: false }, codec: "wav", outputLocation: path.join(out, "sound.wav") });
  console.log("SOUND DONE");
  process.exit(0);
}
const shows = JSON.parse(readFileSync("src/volcano/shows.json"));
const [lo, hi] = only ? only.split("-").map(Number) : [0, N - 1];
const todo = new Set(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
const ready = (i) => shows.every((s) => { for (let f = Math.max(s.f0, i * size); f < Math.min(s.f1, (i + 1) * size); f++) if (!existsSync(`public/mascot/volcano/m_${String(s.off + f - s.f0 + 1).padStart(4, "0")}.webp`)) return false; return true; });
while (todo.size) {
  const i = [...todo].find(ready);
  if (i === undefined) { await new Promise((r) => setTimeout(r, 3000)); continue; }
  const file = path.join(out, `c${String(i).padStart(2, "0")}.mp4`), t0 = Date.now();
  if (!existsSync(file)) {
    await renderMedia({ ...base, inputProps: { sound: false }, muted: true, codec: "h264", crf: 16, jpegQuality: 95, frameRange: [i ? LEAD + i * size : 0, LEAD + (i + 1) * size - 1], outputLocation: `${file}.tmp.mp4` });
    renameSync(`${file}.tmp.mp4`, file);
  }
  todo.delete(i);
  console.log("part", i, `${((Date.now() - t0) / 1000).toFixed(0)} s, left`, todo.size);
}
