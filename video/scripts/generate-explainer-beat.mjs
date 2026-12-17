/**
 * Synthesises the music bed for the 16:9 Risebrick explainer
 * (public/sfx/explainer-beat.wav). Bright, light keynote groove: 100 BPM,
 * F major (Fmaj7, Am7, Dm7, Bbmaj7), soft kick, claps, shaker, marimba pluck,
 * warm pad. Times follow src/explainer/timing.ts (voice offset included):
 * sparse hook, full groove on the charts, drop-out + riser on "I'll show you
 * how", groove back on "Step one", calm end card with a final hit.
 * Pure Node, no dependencies. Run: node scripts/generate-explainer-beat.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const LEN = 58;
const N = Math.ceil(LEN * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

const VO = 0.25; // voice offset in the video
const BPM = 100;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const GROOVE = 8.56 + VO; // "And right now, the charts …"
const SHOW = 23.42 + VO; // "I'll show you how in a few seconds"
const STEP1 = 25.32 + VO; // "Step one"
const END = 50.44 + VO; // "Risebrick is launching soon"
const ORIGIN = STEP1 - Math.ceil(STEP1 / BAR) * BAR; // bar grid lands on "Step one"

let seed = 424242;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;
const add = (i, v, pan = 0) => {
  if (i < 0 || i >= N) return;
  L[i] += v * (1 - Math.max(0, pan));
  R[i] += v * (1 + Math.min(0, pan));
};

function mix(t) {
  const hook = t < GROOVE - 0.3;
  const drop = t >= SHOW - 0.1 && t < STEP1;
  const end = t >= END;
  return {
    kick: drop || end ? 0 : hook ? 0.55 : 1,
    clap: drop || end || hook ? 0 : 1,
    hat: drop ? 0 : end ? 0.25 : hook ? 0.5 : 1,
    sub: drop || end ? 0 : hook ? 0.6 : 1,
    pad: drop ? 0.6 : 1,
    pluck: drop ? 0 : end ? 0.5 : hook ? 0.8 : 1,
  };
}

function kick(t0, amp) {
  const len = 0.4 * SR;
  const s0 = Math.round(t0 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = 50 + 120 * Math.exp(-t / 0.025);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.exp(-t / 0.13);
    const click = i < 70 ? noise() * 0.25 * (1 - i / 70) : 0;
    add(s0 + i, (Math.sin(ph) * env + click) * amp * 0.8);
  }
}

function sub(t0, freq, dur, amp) {
  const len = Math.round(dur * SR);
  const s0 = Math.round(t0 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    ph += (2 * Math.PI * freq) / SR;
    const att = Math.min(1, i / 300);
    const rel = Math.min(1, (len - i) / (0.06 * SR));
    const env = att * rel * (0.5 + 0.5 * Math.exp(-t / 0.35));
    add(s0 + i, Math.sin(ph) * env * amp * 0.55);
  }
}

function clap(t0, amp, decay = 0.11) {
  const len = 0.3 * SR;
  const s0 = Math.round(t0 * SR);
  let lp = 0;
  let lp2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const bursts = t < 0.024 ? (Math.floor(t / 0.008) % 2 === 0 ? 1 : 0.3) : 1;
    const env = Math.exp(-Math.max(0, t - 0.016) / decay) * bursts;
    const n = noise();
    lp += 0.42 * (n - lp);
    lp2 += 0.1 * (lp - lp2);
    add(s0 + i, (lp - lp2) * env * amp * 1.3, (rnd() - 0.5) * 0.25);
  }
}

function shaker(t0, amp, pan) {
  const len = 0.06 * SR;
  const s0 = Math.round(t0 * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const n = noise();
    lp += 0.6 * (n - lp);
    const env = Math.min(1, t / 0.006) * Math.exp(-t / 0.018);
    add(s0 + i, (n - lp) * env * amp * 0.4, pan);
  }
}

/** Marimba-ish pluck: sine + octave partial, fast decay, a little wood click. */
function pluck(t0, freq, amp, pan) {
  const len = 0.5 * SR;
  const s0 = Math.round(t0 * SR);
  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    p1 += (2 * Math.PI * freq) / SR;
    p2 += (2 * Math.PI * freq * 3.99) / SR;
    const env = Math.min(1, t / 0.002) * Math.exp(-t / 0.16);
    const env2 = Math.exp(-t / 0.025);
    add(s0 + i, (Math.sin(p1) * env + Math.sin(p2) * env2 * 0.35) * amp * 0.2, pan);
  }
}

function pad(t0, freqs, dur, amp) {
  const len = Math.round(dur * SR);
  const s0 = Math.round(t0 * SR);
  const voices = freqs.flatMap((f) => [f * 0.996, f * 1.004]);
  const phs = voices.map(() => rnd());
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const tt = t0 + t;
    const g = mix(tt).pad;
    let sL = 0;
    let sR = 0;
    voices.forEach((f, k) => {
      phs[k] += f / SR;
      const ph = phs[k] % 1;
      const v = 2 * (ph - Math.floor(ph + 0.5));
      if (k % 2) sR += v;
      else sL += v;
    });
    lpL += 0.018 * (sL - lpL);
    lpR += 0.018 * (sR - lpR);
    // gentle sidechain pump on every beat once the groove runs
    const beatPh = (((tt - ORIGIN) % BEAT) + BEAT) % BEAT;
    const pump = mix(tt).kick > 0.7 ? 0.55 + 0.45 * Math.min(1, beatPh / (BEAT * 0.55)) : 1;
    const env = Math.min(1, t / 0.5) * Math.min(1, (len - i) / (0.4 * SR));
    add(s0 + i, lpL * env * amp * g * pump * 0.14, 0.55);
    add(s0 + i, lpR * env * amp * g * pump * 0.14, -0.55);
  }
}

function riser(t0, t1, amp = 0.8) {
  const s0 = Math.round(t0 * SR);
  const len = Math.round((t1 - t0) * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const p = i / len;
    const n = noise();
    lp += (0.01 + 0.45 * p * p) * (n - lp);
    add(s0 + i, lp * p * p * amp, Math.sin(p * 14) * 0.3);
  }
}

/** Soft bell hit for the end card. */
function bell(t0, freq, amp) {
  const len = 2.6 * SR;
  const s0 = Math.round(t0 * SR);
  const parts = [
    [1, 1, 1.2],
    [2.01, 0.45, 0.6],
    [3.0, 0.25, 0.35],
  ];
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    let v = 0;
    for (const [m, a, d] of parts) v += Math.sin(2 * Math.PI * freq * m * t) * a * Math.exp(-t / d);
    add(s0 + i, v * amp * 0.18 * Math.min(1, t / 0.003));
  }
}

const n2f = (n) => 440 * 2 ** ((n - 69) / 12);
// Fmaj7, Am7, Dm7, Bbmaj7 (MIDI)
const CHORDS = [
  { root: 41, notes: [65, 69, 72, 76] },
  { root: 45, notes: [64, 67, 69, 72] },
  { root: 38, notes: [62, 65, 69, 72] },
  { root: 46, notes: [62, 65, 69, 70] },
];
const ARP = [0, 2, 1, 3, 2, 1, 3, 2];

const firstBar = Math.floor((0 - ORIGIN) / BAR);
const lastBar = Math.ceil((LEN - ORIGIN) / BAR);
for (let b = firstBar; b <= lastBar; b++) {
  const tb = ORIGIN + b * BAR;
  const chord = CHORDS[((b % 4) + 4) % 4];
  pad(Math.max(0, tb), chord.notes.map((n) => n2f(n - 12)), BAR + 0.08, 1);
  for (let s = 0; s < 16; s++) {
    const t = tb + s * (BEAT / 4);
    if (t < 0 || t >= LEN) continue;
    const m = mix(t);
    if ((s === 0 || s === 8 || s === 10) && m.kick) kick(t, (s === 10 ? 0.6 : 0.9) * m.kick);
    if ((s === 4 || s === 12) && m.clap) clap(t, 0.42 * m.clap);
    if (m.hat) shaker(t, (s % 4 === 2 ? 0.6 : s % 2 ? 0.28 : 0.4) * m.hat, s % 2 ? 0.3 : -0.3);
    if ((s === 0 || s === 7 || s === 10) && m.sub) sub(t, n2f(chord.root - 12), s === 0 ? BEAT * 1.6 : BEAT * 0.9, 0.85 * m.sub);
    if (s % 2 === 0 && m.pluck) {
      const note = chord.notes[ARP[s / 2]] + 12;
      pluck(t, n2f(note), 0.55 * m.pluck, s % 4 === 0 ? 0.3 : -0.3);
    }
  }
}

// Hook accents: "81 million", "space", "whole game"
for (const [at, a] of [
  [1.24 + VO, 1],
  [5.98 + VO, 0.8],
  [6.94 + VO, 0.7],
]) {
  kick(at, a);
  sub(at, n2f(29), 0.9, a);
}
// Into the groove
riser(GROOVE - 1.0, GROOVE - 0.02, 0.5);
kick(GROOVE, 1);
// Drop-out + riser into "Step one"
riser(SHOW + 0.2, STEP1 - 0.02, 0.9);
kick(STEP1, 1.1);
sub(STEP1, n2f(29), 1.2, 1);
// Verdict hits: "update", "keep", "kill"
for (const at of [48.32, 48.96, 49.68]) kick(at + VO, 0.7);
// End card
kick(END, 1);
sub(END, n2f(29), 1.6, 0.9);
bell(END, n2f(77), 1);
bell(END + 0.02, n2f(84), 0.5);
bell(53.18 + VO, n2f(81), 0.7);

let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const gain = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + N * 4, 4);
buf.write("WAVEfmt ", 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, (N - i) / (1.2 * SR), i / (0.05 * SR));
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * gain * fade)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * gain * fade)) * 32767), 46 + i * 4);
}
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "sfx", "explainer-beat.wav");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, buf);
console.log(`explainer-beat.wav written (${LEN}s, step one at ${STEP1.toFixed(2)}s)`);
