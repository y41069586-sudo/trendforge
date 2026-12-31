// Test pictures of a film (COMP=Host | Cat): node scripts/host-stills.mjs <out dir> <public dir> <scale> 1.5,20,31.2 [blur]
import { bundle } from "@remotion/bundler"; import { renderStill, selectComposition, openBrowser } from "@remotion/renderer"; import path from "node:path"; import fs from "node:fs";
const [out, pub, scale, list, blur = "1"] = process.argv.slice(2), browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE, inputProps = { sound: false, blur: Number(blur) };
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: pub, symlinkPublicDir: true });
const puppeteerInstance = await openBrowser("chrome", { browserExecutable }), composition = await selectComposition({ serveUrl, id: process.env.COMP ?? "Host", inputProps, puppeteerInstance }), q = list.split(",").map(Number);
await Promise.all([0, 1, 2, 3].map(async () => { for (let s; (s = q.shift()) !== undefined;) await renderStill({ composition, serveUrl, puppeteerInstance, inputProps, frame: Math.round(s * 60), scale: Number(scale), imageFormat: "jpeg", jpegQuality: 90, output: path.join(out, `s_${String(Math.round(s * 60)).padStart(5, "0")}.jpg`) }); }));
await puppeteerInstance.close({ silent: true });
