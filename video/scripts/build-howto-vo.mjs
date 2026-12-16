#!/usr/bin/env node
/**
 * Assembles the voiceover of "How to make a Roblox game" (src/howto): cuts the
 * ElevenLabs take (public/voiceover/howto-raw.mp3, James, eleven_v4) into its
 * sentences, speeds them up by TEMPO with pitch (like a CapCut speed-up) and
 * places them on the video timeline (SEGMENTS in src/howto/timing.ts). Also
 * writes the mouth envelope (src/howto/mouth.json, one value per frame).
 *   node scripts/build-howto-vo.mjs
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const TEMPO = 1.1;
const FPS = 60;
// raw [from, to] of the take -> video start (keep in sync with src/howto/timing.ts)
const SEGMENTS = JSON.parse(readFileSync(new URL("../src/howto/segments.json", import.meta.url)));
const END = SEGMENTS.end;
const parts = SEGMENTS.segments;
const filters = parts.map(
  (s, i) => `[0:a]atrim=${s.from}:${s.to},asetpts=PTS-STARTPTS,asetrate=44100*${TEMPO},aresample=44100,afade=t=in:d=0.01,afade=t=out:st=${((s.to - s.from) / TEMPO - 0.03).toFixed(3)}:d=0.03,adelay=${Math.round(s.at * 1000)}|${Math.round(s.at * 1000)}[s${i}]`,
);
const mix = `${parts.map((_, i) => `[s${i}]`).join("")}amix=inputs=${parts.length}:normalize=0:duration=longest,apad=whole_dur=${END},atrim=0:${END}[a]`;
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "public/voiceover/howto-raw.mp3", "-filter_complex", [...filters, mix].join(";"), "-map", "[a]", "-ac", "2", "-ar", "44100", "public/voiceover/howto.wav"]);

// mouth envelope: RMS per frame, smoothed, normalised
const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", "public/voiceover/howto.wav", "-ac", "1", "-ar", "48000", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
const x = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
const hop = 48000 / FPS;
const env = [];
for (let f = 0; f < Math.round(END * FPS); f++) {
  let s = 0;
  for (let i = f * hop; i < (f + 1) * hop && i < x.length; i++) s += (x[i] / 32768) ** 2;
  env.push(Math.sqrt(s / hop));
}
const peak = [...env].sort((a, b) => a - b)[Math.floor(env.length * 0.97)] || 1;
const mouth = env.map((v, i) => {
  const a = Math.min(1, v / peak);
  return a < 0.12 ? 0 : a;
});
writeFileSync("src/howto/mouth.json", JSON.stringify(mouth.map((v) => Math.round(v * 100) / 100)));
console.log("voiceover", END, "s,", parts.length, "segments");
