// Renders a mascot short in muted parts as soon as the mascot frames of a part exist, then the sound:
// node scripts/two-render.mjs <outDir> [composition] [mascot folder] [parts]   (join with ffmpeg concat, see README)
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { existsSync, renameSync } from "node:fs";
import path from "node:path";
const [out, id = "TwoThings", dir = "two", parts = "20"] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), symlinkPublicDir: true });
const composition = await selectComposition({ serveUrl, id, inputProps: {}, browserExecutable });
const N = Number(parts);
const size = composition.durationInFrames / N;
const base = { composition, serveUrl, browserExecutable, concurrency: 4 };
// PARTS="2 3" renders only these, without the sound
const some = process.env.PARTS?.split(" ").map(Number);
const todo = new Set(some ?? Array.from({ length: N }, (_, i) => i));
const ready = (i) => Array.from({ length: size }, (_, k) => `public/mascot/${dir}/m_${String(i * size + k + 1).padStart(4, "0")}.webp`).every((p) => existsSync(p));
while (todo.size) {
  const i = [...todo].find(ready);
  if (i === undefined) {
    await new Promise((r) => setTimeout(r, 3000));
    continue;
  }
  const file = path.join(out, `c${String(i).padStart(2, "0")}.mp4`);
  if (!existsSync(file)) {
    await renderMedia({ ...base, inputProps: { sound: false }, muted: true, codec: "h264", crf: 16, jpegQuality: 95, frameRange: [i * size, (i + 1) * size - 1], outputLocation: `${file}.tmp.mp4` });
    renameSync(`${file}.tmp.mp4`, file);
  }
  todo.delete(i);
  console.log("part", i, "left", todo.size);
}
if (!some) await renderMedia({ ...base, inputProps: { sound: true }, codec: "wav", outputLocation: path.join(out, "sound.wav") });
console.log("SOUND DONE");
