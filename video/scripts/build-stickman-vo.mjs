#!/usr/bin/env node
/**
 * Voice track of the stickman video (src/stickman): two ElevenLabs takes
 * (eleven_v4; Brick = James, Stick = Sheldon) cut into lines, each line
 * levelled, sped up by TEMPO with pitch and placed on the video timeline
 * (src/stickman/segments.json). Writes public/voiceover/stickman.wav and one
 * mouth envelope per character (src/stickman/mouth.json, 60 values a second).
 *   node scripts/build-stickman-vo.mjs
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const FPS = 60;
const SEG = JSON.parse(readFileSync(new URL("../src/stickman/segments.json", import.meta.url)));
const { end: END, tempo: TEMPO, segments } = SEG;
const SRC = { brick: "public/voiceover/stick-brick-raw.mp3", stick: "public/voiceover/stick-stick-raw.mp3" };
const GAIN = { brick: 1.0, stick: 1.0 };

const pcm = (file, extra = []) => {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", file, ...extra, "-ac", "1", "-ar", "48000", "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
  return new Int16Array(b.buffer, b.byteOffset, b.length / 2);
};
// per-line level: RMS of the loud part, brought to a common target
const raw = { brick: pcm(SRC.brick), stick: pcm(SRC.stick) };
const level = (s) => {
  const x = raw[s.v];
  const a = Math.floor(s.from * 48000);
  const b = Math.floor(s.to * 48000);
  const hop = 2400;
  const rms = [];
  for (let i = a; i + hop < b; i += hop) {
    let q = 0;
    for (let k = i; k < i + hop; k++) q += (x[k] / 32768) ** 2;
    rms.push(Math.sqrt(q / hop));
  }
  rms.sort((p, q) => q - p);
  const top = rms.slice(0, Math.max(1, Math.ceil(rms.length * 0.3)));
  return top.reduce((p, q) => p + q, 0) / top.length;
};
const TARGET = 0.16;
const inputs = ["-i", SRC.brick, "-i", SRC.stick];
const filters = segments.map((s, i) => {
  const g = Math.min(3.2, Math.max(0.6, TARGET / level(s))) * GAIN[s.v];
  const src = s.v === "brick" ? 0 : 1;
  const d = ((s.to - s.from) / TEMPO).toFixed(3);
  return `[${src}:a]atrim=${s.from}:${s.to},asetpts=PTS-STARTPTS,aresample=44100,asetrate=44100*${TEMPO},aresample=44100,volume=${g.toFixed(3)},afade=t=in:d=0.012,afade=t=out:st=${(d - 0.035).toFixed(3)}:d=0.035,adelay=${Math.round(s.at * 1000)}|${Math.round(s.at * 1000)}[s${i}]`;
});
const mix = `${segments.map((_, i) => `[s${i}]`).join("")}amix=inputs=${segments.length}:normalize=0:duration=longest,acompressor=threshold=0.12:ratio=3:attack=5:release=120:makeup=1.4,apad=whole_dur=${END},atrim=0:${END}[a]`;
execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", [...filters, mix].join(";"), "-map", "[a]", "-ac", "2", "-ar", "44100", "public/voiceover/stickman.wav"]);

// mouth envelopes: one per character, from its own lines placed on the timeline
const env = (who) => {
  const n = Math.round(END * FPS);
  const out = new Float32Array(n);
  const x = raw[who];
  for (const s of segments.filter((q) => q.v === who)) {
    const dur = (s.to - s.from) / TEMPO;
    for (let f = Math.ceil(s.at * FPS); f < Math.min(n, (s.at + dur) * FPS); f++) {
      const rt = s.from + (f / FPS - s.at) * TEMPO; // raw time
      const a = Math.floor(rt * 48000);
      const hop = Math.floor((48000 / FPS) * TEMPO);
      let q = 0;
      for (let k = a; k < a + hop && k < x.length; k++) q += (x[k] / 32768) ** 2;
      out[f] = Math.sqrt(q / hop) * (TARGET / level(s));
    }
  }
  const sorted = [...out].filter((v) => v > 0).sort((a, b) => a - b);
  const peak = sorted[Math.floor(sorted.length * 0.95)] || 1;
  return [...out].map((v) => {
    const a = Math.min(1, v / peak);
    return a < 0.14 ? 0 : Math.round(a * 100) / 100;
  });
};
writeFileSync("src/stickman/mouth.json", JSON.stringify({ brick: env("brick"), stick: env("stick") }));
console.log("voice", END, "s,", segments.length, "lines");
