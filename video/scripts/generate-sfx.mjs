#!/usr/bin/env node
/**
 * Synthesises all sound effects and the music bed as WAV files into
 * public/sfx. Everything is generated from code, so there are no
 * third-party sample licenses to worry about. Deterministic output.
 *
 *   node scripts/generate-sfx.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "sfx");
mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- helpers
let seed = 1234567;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;
const buf = (seconds) => new Float32Array(Math.ceil(seconds * SR));

/** Chamberlin state-variable filter, returns { lp, bp, hp } per sample. */
function svf() {
  let low = 0;
  let band = 0;
  return (x, cutoff, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * Math.min(cutoff, SR / 6)) / SR);
    low += f * band;
    const high = x - low - (1 / q) * band;
    band += f * high;
    return { lp: low, bp: band, hp: high };
  };
}

function normalize(data, peak = 0.9) {
  let max = 0;
  for (const v of data) max = Math.max(max, Math.abs(v));
  if (max > 0) for (let i = 0; i < data.length; i++) data[i] = (data[i] / max) * peak;
  return data;
}

function fadeEdges(data, ms = 4) {
  const n = Math.floor((ms / 1000) * SR);
  for (let i = 0; i < n && i < data.length; i++) {
    data[i] *= i / n;
    data[data.length - 1 - i] *= i / n;
  }
  return data;
}

function writeWav(name, data) {
  const pcm = Buffer.alloc(data.length * 2);
  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    pcm.writeInt16LE(Math.round(s * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  writeFileSync(join(OUT, name), Buffer.concat([header, pcm]));
  console.log(`  ${name} (${(data.length / SR).toFixed(2)} s)`);
}

// ---------------------------------------------------------------- sounds
function key(variant) {
  const d = buf(0.07);
  const f = svf();
  const tone = 140 + variant * 35;
  const bright = 2600 + variant * 700;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR;
    const click = noise() * Math.exp(-t / 0.004);
    const body = Math.sin(2 * Math.PI * tone * t) * Math.exp(-t / 0.018) * 0.6;
    d[i] = f(click, bright, 1.2).bp * 1.4 + body;
  }
  return fadeEdges(normalize(d, 0.8), 2);
}

function mouseClick() {
  const d = buf(0.12);
  const f = svf();
  for (let i = 0; i < d.length; i++) {
    const t = i / SR;
    const down = noise() * Math.exp(-t / 0.003);
    const t2 = t - 0.055;
    const up = t2 > 0 ? noise() * Math.exp(-t2 / 0.0025) * 0.6 : 0;
    d[i] = f(down + up, 4200, 1.6).bp;
  }
  return fadeEdges(normalize(d, 0.85), 1);
}

function whoosh(seconds = 0.75) {
  const d = buf(seconds);
  const f = svf();
  for (let i = 0; i < d.length; i++) {
    const p = i / d.length;
    const cutoff = 300 + 3200 * Math.sin(Math.PI * Math.pow(p, 0.7));
    const env = Math.pow(Math.sin(Math.PI * Math.pow(p, 0.6)), 2);
    d[i] = f(noise(), cutoff, 2.2).bp * env;
  }
  return fadeEdges(normalize(d, 0.85));
}

function riser(seconds = 2.2) {
  const d = buf(seconds);
  const f = svf();
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const p = i / d.length;
    const cutoff = 200 + 7000 * p * p;
    const freq = 180 + 900 * p * p;
    phase += (2 * Math.PI * freq) / SR;
    const env = Math.pow(p, 2.2);
    d[i] = (f(noise(), cutoff, 3).bp * 0.8 + Math.sin(phase) * 0.35) * env;
  }
  return fadeEdges(normalize(d, 0.8), 3);
}

function impact(seconds = 1.4) {
  const d = buf(seconds);
  const f = svf();
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR;
    const freq = 40 + 70 * Math.exp(-t / 0.08);
    phase += (2 * Math.PI * freq) / SR;
    const boom = Math.sin(phase) * Math.exp(-t / 0.35);
    const crack = f(noise(), 1800, 0.8).lp * Math.exp(-t / 0.05) * 0.5;
    d[i] = boom + crack;
  }
  return fadeEdges(normalize(d, 0.9));
}

function tick() {
  const d = buf(0.4);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR;
    const env = Math.exp(-t / 0.09) * Math.min(1, t / 0.004);
    d[i] = (Math.sin(2 * Math.PI * 1318.5 * t) + 0.45 * Math.sin(2 * Math.PI * 1975.5 * t)) * env;
  }
  return fadeEdges(normalize(d, 0.6));
}

/**
 * 18 s music bed, 120 bpm, Am–F–C–G. Arranged to the video timeline:
 * 0–5 s pad only, 5–9 s + hats/soft kick, 9–16 s full, 16–18 s pad tail.
 */
function music(seconds = 18.5) {
  const d = buf(seconds);
  const beat = 0.5;
  const chords = [
    [57, 60, 64], // Am
    [53, 57, 60], // F
    [48, 55, 64], // C
    [55, 59, 62], // G
  ];
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const padLp = svf();
  const bassLp = svf();
  const hatF = svf();
  const phases = new Float64Array(12);
  let bassPhase = 0;

  for (let i = 0; i < d.length; i++) {
    const t = i / SR;
    const bar = Math.floor(t / 2) % 4;
    const chord = chords[bar];
    const intensity = t < 5 ? 0 : t < 9 ? 0.5 : t < 16 ? 1 : 0;

    // Pad: detuned saws, slow filter swell
    let pad = 0;
    chord.forEach((note, n) => {
      for (let k = 0; k < 3; k++) {
        const idx = n * 3 + k;
        const detune = [-0.08, 0, 0.08][k];
        phases[idx] = (phases[idx] + mtof(note + detune) / SR) % 1;
        pad += phases[idx] * 2 - 1;
      }
    });
    const padCut = 700 + 900 * (0.5 + 0.5 * Math.sin(t * 0.7)) + intensity * 900;
    const padOut = padLp(pad / 9, padCut, 0.6).lp * 0.55;

    // Kick on every beat
    const tb = t % beat;
    const kickEnv = Math.exp(-tb / 0.12);
    const kick = Math.sin(2 * Math.PI * (45 + 90 * Math.exp(-tb / 0.03)) * tb) * kickEnv;

    // Hats on the off-beat
    const th = (t + beat / 2) % beat;
    const hat = hatF(noise(), 8000, 0.9).hp * Math.exp(-th / 0.025);

    // Bass: chord root, 8th notes
    const root = chord[0] - 24;
    bassPhase = (bassPhase + mtof(root) / SR) % 1;
    const t8 = t % (beat / 2);
    const bass = bassLp(Math.sin(2 * Math.PI * bassPhase) + 0.3 * (bassPhase * 2 - 1), 380, 0.8).lp * Math.exp(-t8 / 0.18);

    const fadeIn = Math.min(1, t / 1.2);
    const fadeOut = Math.min(1, Math.max(0, (seconds - t) / 1.5));
    d[i] =
      (padOut + kick * 0.55 * intensity + hat * 0.12 * intensity + bass * 0.5 * intensity * (t >= 9 ? 1 : 0)) *
      fadeIn *
      fadeOut;
  }
  return normalize(d, 0.8);
}

/** Camera shutter: two short filtered clicks */
function shutter() {
  const d = new Float32Array(Math.floor(0.28 * SR));
  const f = svf();
  for (let i = 0; i < d.length; i++) {
    const t = i / SR;
    const e = Math.exp(-t / 0.012) + (t > 0.09 ? 0.8 * Math.exp(-(t - 0.09) / 0.022) : 0);
    d[i] = f(noise(), 2600, 1.4).bp * e;
  }
  return fadeEdges(normalize(d, 0.8));
}

/** Coin pickup: two quick bell notes */
function coin() {
  const d = new Float32Array(Math.floor(0.5 * SR));
  for (let i = 0; i < d.length; i++) {
    const t = i / SR;
    const tone = (hz, a) => (t < a ? 0 : (Math.sin(2 * Math.PI * hz * t) + 0.25 * Math.sin(4 * Math.PI * hz * t)) * Math.exp(-(t - a) / 0.11));
    d[i] = 0.7 * tone(1318.5, 0) * (t < 0.07 ? 1 : 0.25) + tone(1975.5, 0.07);
  }
  return fadeEdges(normalize(d, 0.6));
}

console.log(`Generating SFX into ${OUT}`);
for (let v = 1; v <= 4; v++) writeWav(`key-${v}.wav`, key(v));
writeWav("click.wav", mouseClick());
writeWav("whoosh.wav", whoosh());
writeWav("whoosh-long.wav", whoosh(1.1));
writeWav("riser.wav", riser());
writeWav("impact.wav", impact());
writeWav("tick.wav", tick());
writeWav("music.wav", music());
writeWav("shutter.wav", shutter());
writeWav("coin.wav", coin());
