// Test pictures of CakeStreet: node scripts/cake-stills.mjs <out dir> <public dir> <scale> 1.5,20,31.2
import { bundle } from "@remotion/bundler"; import { renderStill, selectComposition, openBrowser } from "@remotion/renderer"; import path from "node:path"; import fs from "node:fs";
const [out, pub, scale, list, id = "CakeStreet"] = process.argv.slice(2), browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: pub, symlinkPublicDir: true });
const puppeteerInstance = await openBrowser("chrome", { browserExecutable });
const composition = await selectComposition({ serveUrl, id, inputProps: { sound: false }, puppeteerInstance });
const q = list.split(",").map(Number);
await Promise.all([0, 1, 2, 3].map(async () => { for (let s; (s = q.shift()) !== undefined;) await renderStill({ composition, serveUrl, puppeteerInstance, inputProps: { sound: false }, frame: id === "CakeStreet" ? Math.round(s * 60) : s, scale: Number(scale), imageFormat: "jpeg", jpegQuality: 88, output: path.join(out, `s_${String(Math.round(id === "CakeStreet" ? s * 60 : s * 60)).padStart(5, "0")}.jpg`) }); }));
await puppeteerInstance.close({ silent: true });
