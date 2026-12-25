// Picture of KeyboardEmpire without sound: node scripts/keys-render.mjs <out.mp4>   (sound: sound=true as wav, join with ffmpeg)
import { bundle } from "@remotion/bundler"; import { renderMedia, selectComposition } from "@remotion/renderer"; import path from "node:path";
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), symlinkPublicDir: true });
const composition = await selectComposition({ serveUrl, id: "KeyboardEmpire", inputProps: { sound: false }, browserExecutable });
await renderMedia({ composition, serveUrl, browserExecutable, inputProps: { sound: false }, muted: true, codec: "h264", crf: 15, jpegQuality: 96, concurrency: 4, outputLocation: process.argv[2], onProgress: ({ renderedFrames: f }) => { if (f % 200 === 0) console.log(f); } });
console.log("DONE");
