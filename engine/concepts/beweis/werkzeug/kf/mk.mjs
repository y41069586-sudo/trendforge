import fs from "node:fs";const R="/home/user/trendforge/engine/src/";const {parseSpec}=await import(R+"spec.ts");const b=await import(R+"build.ts");const g=await import(R+"gates.ts");
const [,,f,o]=process.argv;const s=parseSpec(JSON.parse(fs.readFileSync(f)));fs.mkdirSync(o,{recursive:true});console.log(g.rojoGate(b.writeProject(s,o)).ok);
