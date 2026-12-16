/**
 * Synthesises music and story sounds for "The Giant" TikTok:
 *   public/sfx/monster-beat.wav  music bed (dark groove, lofi break, tension,
 *                                the hero's dance, silence on "froze", drop)
 *   public/sfx/monster-fx.wav    giant stomps, roar, gulps, pause blip, drop boom
 * Tempo 155.75 BPM on the hero dance's grid. Times follow src/monster/timing.ts
 * and MonsterStage.tsx (voiceover take A, sped up 1.12 with pitch).
 * Pure Node, no dependencies. Run: node scripts/generate-monster-beat.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;

// Voiceover take A, sped up by TEMPO (with pitch, like a CapCut speed-up).
// Raw word starts from src/monster/timing.ts; keep TEMPO in sync with it.
const TEMPO = 1.12;
const v = (raw) => raw / TEMPO;
const BEAT = 0.3852;
const POINTS = v(2.0);
const SHOWS = v(4.56);
const MISS = v(6.56);
const EATS = v(8.4);
const GULP1 = v(12.2) + 0.08;
const GULP2 = v(15.36) + 0.06;
const BREAK = v(16.38);
const BREAK_END = v(24.0) - 0.05;
const ORIGIN = v(28.8) - 0.2 + 0.33; // hero dance grid (a downbeat)
const FREEZE = ORIGIN + Math.round((v(30.64) - ORIGIN) / BEAT) * BEAT;
const DROP = ORIGIN + Math.round((v(32.38) + 0.24 - ORIGIN) / BEAT) * BEAT;
const END = v(38.56) + 2.6;
const LEN = END + 0.6;
const N = Math.ceil(LEN * SR);

let seed = 98765;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;

function track() {
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const add = (i, v, pan = 0) => {
    if (i < 0 || i >= N) return;
    L[i] += v * (1 - Math.max(0, pan));
    R[i] += v * (1 + Math.min(0, pan));
  };
  return { L, R, add };
}

const music = track();
const fx = track();

/* ------------------------------------------------------------ instruments */

function kick(tr, t0, amp, low = 45) {
  const len = 0.5 * SR;
  const s0 = Math.round(t0 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = low + 115 * Math.exp(-t / 0.03);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.exp(-t / 0.17);
    const click = i < 90 ? noise() * 0.4 * (1 - i / 90) : 0;
    tr.add(s0 + i, (Math.sin(ph) * env + click) * amp);
  }
}

function sub(tr, t0, freq, dur, amp) {
  const len = Math.round(dur * SR);
  const s0 = Math.round(t0 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = freq * (1 + 0.5 * Math.exp(-t / 0.02));
    ph += (2 * Math.PI * f) / SR;
    const att = Math.min(1, i / 120);
    const rel = Math.min(1, (len - i) / (0.05 * SR));
    const env = att * rel * (0.55 + 0.45 * Math.exp(-t / 0.5));
    tr.add(s0 + i, Math.tanh(Math.sin(ph) * 2) * env * amp * 0.75);
  }
}

function clap(tr, t0, amp, decay = 0.15) {
  const len = 0.35 * SR;
  const s0 = Math.round(t0 * SR);
  let lp = 0;
  let lp2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const bursts = t < 0.03 ? (Math.floor(t / 0.01) % 2 === 0 ? 1 : 0.35) : 1;
    const env = Math.exp(-Math.max(0, t - 0.02) / decay) * bursts;
    const n = noise();
    lp += 0.35 * (n - lp);
    lp2 += 0.08 * (lp - lp2);
    tr.add(s0 + i, (lp - lp2) * env * amp * 1.6, (rnd() - 0.5) * 0.3);
  }
}

function hat(tr, t0, amp, open = false, pan = 0.25, dark = false) {
  const len = (open ? 0.18 : 0.05) * SR;
  const s0 = Math.round(t0 * SR);
  let lp = 0;
  let lp2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const n = noise();
    lp += 0.55 * (n - lp);
    lp2 += 0.25 * ((n - lp) - lp2);
    const env = Math.exp(-t / (open ? 0.06 : 0.012));
    tr.add(s0 + i, (dark ? lp2 : n - lp) * env * amp * 0.5, pan);
  }
}

const saw = (ph) => 2 * (ph - Math.floor(ph + 0.5));

function pad(tr, t0, freqs, dur, amp, cut = 0.02) {
  const len = Math.round(dur * SR);
  const s0 = Math.round(t0 * SR);
  const voices = freqs.flatMap((f) => [f * 0.996, f * 1.004]);
  const phs = voices.map(() => rnd());
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    let sL = 0;
    let sR = 0;
    voices.forEach((f, k) => {
      phs[k] += f / SR;
      const v = saw(phs[k] % 1);
      if (k % 2) sR += v;
      else sL += v;
    });
    const c = cut * (1 + 0.4 * Math.sin((t0 + t) * 0.8));
    lpL += c * (sL - lpL);
    lpR += c * (sR - lpR);
    const env = Math.min(1, t / 0.35) * Math.min(1, (len - i) / (0.25 * SR));
    tr.add(s0 + i, lpL * env * amp * 0.16, 0.6);
    tr.add(s0 + i, lpR * env * amp * 0.16, -0.6);
  }
}

function pluck(tr, t0, freq, amp, pan) {
  const len = 0.32 * SR;
  const s0 = Math.round(t0 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    ph += freq / SR;
    const tri = 1 - 4 * Math.abs((ph % 1) - 0.5);
    const sq = ph % 1 < 0.5 ? 1 : -1;
    const env = Math.exp(-t / 0.09);
    tr.add(s0 + i, (tri * 0.7 + sq * 0.12) * env * amp * 0.22, pan);
  }
}

function riser(tr, t0, t1, amp = 0.9) {
  const s0 = Math.round(t0 * SR);
  const len = Math.round((t1 - t0) * SR);
  let lp = 0;
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const p = i / len;
    const n = noise();
    lp += (0.02 + 0.5 * p * p) * (n - lp);
    ph += (200 + 1400 * p * p) / SR;
    const env = p * p * (1 - Math.max(0, (p - 0.97) / 0.03));
    tr.add(s0 + i, (lp * 0.5 + Math.sin(2 * Math.PI * ph) * 0.12) * env * amp, Math.sin(p * 20) * 0.3);
  }
}

function drone(tr, t0, t1, freq, amp) {
  const s0 = Math.round(t0 * SR);
  const len = Math.round((t1 - t0) * SR);
  let p1 = 0;
  let p2 = 0;
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    p1 += freq / SR;
    p2 += (freq * 1.498) / SR;
    const v = saw(p1 % 1) + 0.5 * saw(p2 % 1);
    lp += 0.01 * (v - lp);
    const env = Math.min(1, t / 0.4) * Math.min(1, (len - i) / (0.3 * SR));
    tr.add(s0 + i, lp * env * amp);
  }
}

/* ------------------------------------------------------------------ music */

const M = music;
const beats = [];
for (let k = -80; ORIGIN + k * BEAT < END + 0.5; k++) beats.push({ k, t: ORIGIN + k * BEAT });

const DARK = [
  { root: 36.71, notes: [146.83, 174.61, 220] }, // Dm
  { root: 29.14, notes: [116.54, 146.83, 174.61] }, // Bb
  { root: 49.0, notes: [196, 233.08, 293.66] }, // Gm
  { root: 55.0, notes: [220, 277.18, 329.63] }, // A
];
const BRIGHT = [
  { root: 55.0, notes: [220, 261.63, 329.63] }, // Am
  { root: 43.65, notes: [174.61, 220, 261.63] }, // F
  { root: 65.41, notes: [261.63, 329.63, 392] }, // C
  { root: 49.0, notes: [196, 246.94, 293.66] }, // G
];
const LOFI = [
  [174.61, 220, 261.63, 329.63], // Fmaj7
  [164.81, 196, 246.94, 293.66], // Em7
];

// A: dark groove under the story (0 → break), ducked under the roar
for (const { k, t } of beats) {
  if (t < 0 || t >= BREAK) continue;
  const roar = t >= EATS - 0.1 && t < EATS + 1.0 ? 0.3 : 1;
  const bar = Math.floor(k / 8);
  const ch = DARK[((bar % 4) + 4) % 4];
  const pos = ((k % 8) + 8) % 8;
  if (pos === 0) pad(M, t, ch.notes.map((f) => f / 2), BEAT * 8 + 0.05, 0.9 * roar);
  if (pos % 2 === 0) kick(M, t, (pos === 0 ? 0.95 : 0.7) * roar);
  if (pos === 2 || pos === 6) clap(M, t, 0.5 * roar);
  hat(M, t + BEAT / 2, 0.35 * roar, pos === 7);
  hat(M, t, 0.22 * roar);
  if (pos === 0 || pos === 3 || pos === 6) sub(M, t, ch.root, BEAT * 1.6, 0.7 * roar);
  if (pos % 2 === 1) pluck(M, t, ch.notes[(pos >> 1) % 3] * 2, 0.45 * roar, pos % 4 === 1 ? 0.3 : -0.3);
}

// Break: lofi pad and a soft groove
for (let b = 0; BREAK + 0.25 + b * BEAT * 8 < BREAK_END; b++) {
  const t = BREAK + 0.25 + b * BEAT * 8;
  pad(M, t, LOFI[b % 2].map((f) => f / 2), Math.min(BEAT * 8 + 0.05, BREAK_END - t), 0.85, 0.012);
  for (let s = 0; s < 8; s++) {
    const ts = t + s * BEAT;
    if (ts >= BREAK_END - 0.05) break;
    if (s === 0 || s === 5) kick(M, ts, 0.38, 50);
    if (s === 2 || s === 6) clap(M, ts, 0.2, 0.08);
    hat(M, ts + BEAT / 2, 0.16, false, 0.2, true);
  }
}

// C: tension (pointed at me → I danced): drone, heartbeat, ticking hats, riser into the dance
drone(M, BREAK_END, ORIGIN - 0.1, 36.71, 0.22);
for (const { t } of beats) {
  if (t < BREAK_END + 0.05 || t >= ORIGIN - 0.05) continue;
  hat(M, t, 0.22, false, 0.15);
}
for (let t = BREAK_END + 0.1; t < ORIGIN - 0.3; t += BEAT * 2) {
  kick(M, t, 0.55, 40);
  kick(M, t + 0.18, 0.35, 40);
}
riser(M, ORIGIN - 1.6, ORIGIN - 0.02, 0.6);

// D: the hero's dance (bright groove) until the freeze
function groove(from, to, chords, energy) {
  for (const { k, t } of beats) {
    if (t < from - 0.001 || t >= to) continue;
    const bar = Math.floor(k / 8);
    const ch = chords[((bar % 4) + 4) % 4];
    const pos = ((k % 8) + 8) % 8;
    if (pos === 0) pad(M, t, ch.notes.map((f) => f / 2), Math.min(BEAT * 8 + 0.05, to - t + 0.05), 0.8);
    kick(M, t, pos % 2 === 0 ? 0.95 : 0.55 * energy);
    if (pos % 2 === 1) clap(M, t, 0.55);
    hat(M, t + BEAT / 2, 0.38, pos === 7);
    if (energy > 1) hat(M, t + BEAT / 4, 0.18);
    sub(M, t, ch.root * (pos === 6 ? 1.5 : 1), BEAT * 0.9, 0.62);
    pluck(M, t + (pos % 2 ? BEAT / 2 : 0), ch.notes[[0, 1, 2, 1][pos % 4]] * 2, 0.5 * energy, pos % 2 ? 0.35 : -0.35);
  }
}
kick(M, ORIGIN, 1);
groove(ORIGIN, FREEZE, BRIGHT, 1);

// E: froze – near silence, a low drone and one heartbeat
drone(M, FREEZE, DROP - 0.05, 27.5, 0.18);
kick(M, FREEZE + 0.55, 0.5, 38);
kick(M, FREEZE + 0.73, 0.3, 38);
riser(M, DROP - 0.9, DROP - 0.02, 0.7);

// F: drop – full groove to the end
kick(M, DROP, 1.1);
sub(M, DROP, 55, 1.2, 1);
groove(DROP, END + 0.3, BRIGHT, 1.3);

/* -------------------------------------------------------------------- fx */

const F = fx;
function stomp(t0, amp) {
  kick(F, t0, amp, 32);
  const s0 = Math.round(t0 * SR);
  let lp = 0;
  for (let i = 0; i < 0.35 * SR; i++) {
    const t = i / SR;
    lp += 0.06 * (noise() - lp);
    F.add(s0 + i, lp * Math.exp(-t / 0.09) * amp * 2.2);
  }
}

function roar(t0, dur) {
  const s0 = Math.round(t0 * SR);
  const len = Math.round(dur * SR);
  let ph = 0;
  let ph2 = 0;
  let bp = 0;
  let bp2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const p = t / dur;
    const f = 62 + 22 * Math.sin(Math.PI * p) + 3 * Math.sin(t * 31);
    ph += f / SR;
    ph2 += (f * 1.51) / SR;
    const growl = saw(ph % 1) + 0.6 * saw(ph2 % 1);
    const trem = 0.65 + 0.35 * Math.sin(t * 2 * Math.PI * 23);
    const n = noise();
    bp += 0.12 * (n - bp);
    bp2 += 0.03 * (bp - bp2);
    const env = Math.min(1, t / 0.08) * Math.pow(1 - p, 0.6);
    F.add(s0 + i, Math.tanh((growl * 0.7 + (bp - bp2) * 2.4) * 1.6 * trem) * env * 0.9, Math.sin(t * 3) * 0.2);
  }
}

function gulp(t0) {
  const s0 = Math.round(t0 * SR);
  // wet click, then a falling "gulp" and a low thump
  for (let i = 0; i < 0.03 * SR; i++) F.add(s0 + i, noise() * 0.5 * (1 - i / (0.03 * SR)));
  let ph = 0;
  const len = 0.32 * SR;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = 340 * Math.exp(-t / 0.08) + 70;
    ph += f / SR;
    const env = Math.sin(Math.PI * Math.min(1, t / 0.3)) * Math.exp(-t / 0.2);
    F.add(s0 + 0.02 * SR + i, Math.sin(2 * Math.PI * ph) * env * 0.85);
  }
  kick(F, t0 + 0.14, 0.7, 40);
}

function pauseBlip(t0) {
  // tape stop: a falling tone
  const s0 = Math.round(t0 * SR);
  let ph = 0;
  const len = 0.35 * SR;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = 420 * Math.pow(1 - t / 0.36, 2) + 40;
    ph += f / SR;
    F.add(s0 + i, (saw(ph % 1) * 0.5 + Math.sin(2 * Math.PI * ph) * 0.5) * (1 - t / 0.35) * 0.4);
  }
}

// giant's own move: a stomp every second beat in the hook and in the demo
for (const { k, t } of beats) {
  if (k % 2 !== 0) continue;
  if ((t >= 0 && t < POINTS - 0.15) || (t >= SHOWS && t < MISS)) stomp(t, 0.85);
}
roar(EATS - 0.05, 1.05);
gulp(GULP1);
gulp(GULP2);
pauseBlip(BREAK - 0.01);
stomp(DROP, 1);
// the copied dance: heavy footfalls on every second beat
for (const { k, t } of beats) if (t >= DROP + 0.01 && t < END - 0.3 && k % 2 === 0) stomp(t, 0.45);

/* ----------------------------------------------------------------- output */

function write(tr, name, fadeEnd = true) {
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(tr.L[i]), Math.abs(tr.R[i]));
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
  const endS = END * SR;
  for (let i = 0; i < N; i++) {
    const fade = fadeEnd ? Math.max(0, Math.min(1, (endS - i) / (0.7 * SR))) : 1;
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, tr.L[i] * gain * fade)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, tr.R[i] * gain * fade)) * 32767), 46 + i * 4);
  }
  const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "sfx", name);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buf);
  console.log(`${name} written (${LEN}s)`);
}

write(music, "monster-beat.wav");
write(fx, "monster-fx.wav");
