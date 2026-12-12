#!/usr/bin/env node
/**
 * Copy the rendered 16:9 video + a poster frame into the Next.js app
 * (../public/video). Afterwards set `heroVideo` / `heroPoster` in ../lib/config.ts.
 *
 * Only do this once the video shows real gameplay – the hero should not loop
 * a "Gameplay folgt" placeholder.
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

const src = process.argv[2] ?? "out/launch-16x9.mp4";
if (!existsSync(src)) {
  console.error(`${src} not found – run npm run render:16x9 first.`);
  process.exit(1);
}
mkdirSync("../public/video", { recursive: true });
copyFileSync(src, "../public/video/launch-16x9.mp4");
const r = spawnSync("npx", ["remotion", "still", "Launch-16x9", "../public/video/launch-16x9.jpg", "--frame=140", "--image-format=jpeg"], { stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);
console.log('✓ Copied. Now set in lib/config.ts:\n  heroVideo: "/video/launch-16x9.mp4",\n  heroPoster: "/video/launch-16x9.jpg",');
