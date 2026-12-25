// Stills of the TwoThings short at given mascot frame numbers (one bundle, 3 at a time):
// node scripts/two-stills.mjs <outDir> <scale> 64 104 ...
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [outDir, scale, ...frames] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), symlinkPublicDir: true });
const puppeteerInstance = await openBrowser("chrome", { browserExecutable });
const inputProps = { sound: false, mascot: process.env.MASCOT !== "0" };
const composition = await selectComposition({ serveUrl, id: process.env.COMP ?? "TwoThings", inputProps, browserExecutable, puppeteerInstance });
const queue = [...frames];
const work = async () => {
  for (let f = queue.shift(); f; f = queue.shift()) {
    try {
      await renderStill({ composition, serveUrl, frame: Number(f) - 1, output: path.join(outDir, `f${f.padStart(4, "0")}.png`), inputProps, browserExecutable, puppeteerInstance, scale: Number(scale) });
    } catch (e) {
      console.log("FAIL", f, String(e.message).slice(0, 300));
    }
  }
};
await Promise.all([work(), work(), work()]);
await puppeteerInstance.close({ silent: true });
