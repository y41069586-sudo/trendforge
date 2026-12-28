import {readFileSync} from "node:fs";import {reviewSounds,heardIn,layOut} from "../src/sounds.ts";import {execFileSync} from "node:child_process";
const [spec,list,out]=process.argv.slice(2);const h=heardIn(JSON.parse(readFileSync(spec)));console.log(JSON.stringify(h));
const t=Date.now();const r=reviewSounds(JSON.parse(readFileSync(list)).final,h);console.log(r.findings.join("\n"),Date.now()-t,"ms");
if(r.sounds&&out)console.log(layOut(r.sounds,out,"Letzte Runde",(w)=>({type:"audio/mpeg",data:execFileSync("ffmpeg",["-loglevel","error","-i","-","-b:a","96k","-f","mp3","-"],{input:w,maxBuffer:1e8})})));
