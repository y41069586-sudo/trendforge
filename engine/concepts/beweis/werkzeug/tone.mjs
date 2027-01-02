import fs from "fs"; const {measureSheet}=await import("/home/user/trendforge/engine/src/stylesheet.ts"); const s=JSON.parse(fs.readFileSync("/home/user/trendforge/engine/concepts/beweis/restaurant/stylesheet.json"));
for(const f of process.argv.slice(2)){const m=await measureSheet(s,f,"x");console.log(m.tone,f.split("/").slice(-3).join("/").slice(-60))}
