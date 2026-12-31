// Renders one part of a film (COMP=Host | Cat) without sound: node scripts/host-render.mjs <outDir> <publicDir> <part> <of> [blur] [first-last frame, only for checking]
// All parts together run on GitHub (.github/workflows/host-film.yml), which also joins them. Sound: scripts/host-mix.py.
import { bundle } from "@remotion/bundler"; import { renderMedia, selectComposition, ensureBrowser } from "@remotion/renderer"; import { mkdirSync } from "node:fs"; import path from "node:path";
const [out, pub, part, of, blur = "5", only] = process.argv.slice(2), browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE ?? null, inputProps = { sound: false, blur: Number(blur) };
mkdirSync(out, { recursive: true }); if (!browserExecutable) await ensureBrowser();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve(pub), symlinkPublicDir: true });
const composition = await selectComposition({ serveUrl, id: process.env.COMP ?? "Host", inputProps, browserExecutable });
const N = composition.durationInFrames, p = Number(part), n = Number(of), frameRange = only ? only.split("-").map(Number) : [Math.floor((p * N) / n), Math.floor(((p + 1) * N) / n) - 1], t0 = Date.now();
await renderMedia({ composition, serveUrl, browserExecutable, concurrency: 4, inputProps, muted: true, codec: "h264", crf: 14, jpegQuality: 97, colorSpace: "bt709", frameRange, timeoutInMilliseconds: 120000, outputLocation: path.join(out, `p${String(p).padStart(2, "0")}.mp4`) });
console.log("DONE", frameRange, "of", N, ((Date.now() - t0) / 1000).toFixed(0), "s");
