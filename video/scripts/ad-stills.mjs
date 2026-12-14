// Renders stills of the WaitlistAd at given seconds (one bundle). Usage:
// node scripts/ad-stills.mjs <outDir> 1.5 4.2 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [outDir, ...secs] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const composition = await selectComposition({ serveUrl, id: "WaitlistAd", inputProps: { url: "" }, browserExecutable });
for (const s of secs) {
  const frame = Math.round(Number(s) * 60);
  await renderStill({ composition, serveUrl, frame, output: path.join(outDir, `t${s}.png`), inputProps: { url: "" }, browserExecutable, scale: 0.5 });
  console.log("still", s);
}
