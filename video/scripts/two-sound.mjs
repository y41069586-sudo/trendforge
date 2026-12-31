// Only the sound of a short: node scripts/two-sound.mjs <out.wav> <composition>
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [out, id] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const inputProps = { sound: true, mascot: false };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), symlinkPublicDir: true });
const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable });
await renderMedia({ composition, serveUrl, browserExecutable, concurrency: 4, inputProps, codec: "wav", outputLocation: out });
