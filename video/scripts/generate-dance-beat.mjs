/**
 * Synthesises the story bed for the "Dance Tower" TikTok (public/sfx/dance-beat.wav).
 * Same instruments as generate-three-beat.mjs, tempo locked to the trend song
 * (155.75 BPM, played half-time) so the cut into the song lands on the grid.
 * The bed only covers the story part (3.4 s to 25.2 s): hook and finale are
 * the trend song itself. Timing follows src/dance/timing.ts (voiceover take A).
 * Pure Node, no dependencies. Run: node scripts/generate-dance-beat.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const LEN = 37;
const N = Math.ceil(LEN * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

/** Half-time pulse of the trend song: its beat is 0.3852 s. */
const BEAT = 0.3852 * 2;
const BAR = BEAT * 4;
/** First downbeat, on the song's grid (song beats land at 25.53 - k * 0.3852). */
const ORIGIN = 3.574;
const START = 3.4; // cut from hook to story ("Every Monday")
const LEO = 13.85; // "Except Leo." – break
const BACK = 15.05; // groove back
const HITS = [18.41, 19.33, 20.21]; // New world / name / items
const MONDAY = 21.29; // drop-out
const NUMBER = 23.53;
const REVEAL = 24.69; // "Leo."
const SONG = 25.2;

// Deterministic noise
let seed = 1234567;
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

function kick(t0, amp) {
  const len = 0.45 * SR;
  const s0 = Math.round(t0 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = 45 + 110 * Math.exp(-t / 0.03);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.exp(-t / 0.16);
    const click = i < 90 ? noise() * 0.4 * (1 - i / 90) : 0;
    add(s0 + i, (Math.sin(ph) * env + click) * amp);
  }
}

function sub(t0, freq, dur, amp) {
  const len = Math.round(dur * SR);
  const s0 = Math.round(t0 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = freq * (1 + 0.6 * Math.exp(-t / 0.02));
    ph += (2 * Math.PI * f) / SR;
    const att = Math.min(1, i / 120);
    const rel = Math.min(1, (len - i) / (0.04 * SR));
    const env = att * rel * (0.55 + 0.45 * Math.exp(-t / 0.5));
    add(s0 + i, Math.tanh(Math.sin(ph) * 1.8) * env * amp * 0.75);
  }
}

function clap(t0, amp, decay = 0.16) {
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
    add(s0 + i, (lp - lp2) * env * amp * 1.6, (rnd() - 0.5) * 0.3);
  }
}

function hat(t0, amp, open = false, pan = 0.25) {
  const len = (open ? 0.18 : 0.05) * SR;
  const s0 = Math.round(t0 * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const n = noise();
    lp += 0.55 * (n - lp);
    const env = Math.exp(-t / (open ? 0.06 : 0.012));
    add(s0 + i, (n - lp) * env * amp * 0.5, pan);
  }
}

const saw = (ph) => 2 * (ph - Math.floor(ph + 0.5));

function pad(t0, freqs, dur, amp) {
  const len = Math.round(dur * SR);
  const s0 = Math.round(t0 * SR);
  const voices = freqs.flatMap((f) => [f * 0.997, f * 1.003]);
  const phs = voices.map(() => rnd());
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const tt = t0 + t;
    const g = mix(tt).pad;
    if (g === 0) continue;
    let sL = 0;
    let sR = 0;
    voices.forEach((f, k) => {
      phs[k] += f / SR;
      const v = saw(phs[k] % 1);
      if (k % 2) sR += v;
      else sL += v;
    });
    const cutoff = 0.02 + 0.015 * Math.sin(tt * 0.9);
    lpL += cutoff * (sL - lpL);
    lpR += cutoff * (sR - lpR);
    const env = Math.min(1, t / 0.4) * Math.min(1, (len - i) / (0.3 * SR));
    add(s0 + i, lpL * env * amp * g * 0.16, 0.6);
    add(s0 + i, lpR * env * amp * g * 0.16, -0.6);
  }
}

function pluck(t0, freq, amp, pan) {
  const len = 0.32 * SR;
  const s0 = Math.round(t0 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    ph += freq / SR;
    const tri = 1 - 4 * Math.abs((ph % 1) - 0.5);
    const sq = (ph % 1) < 0.5 ? 1 : -1;
    const env = Math.exp(-t / 0.09);
    add(s0 + i, (tri * 0.7 + sq * 0.12) * env * amp * 0.22, pan);
  }
}

function riser(t0, t1) {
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
    add(s0 + i, (lp * 0.5 + Math.sin(2 * Math.PI * ph) * 0.12) * env * 0.9, Math.sin(p * 20) * 0.3);
  }
}

function mix(t) {
  if (t < START - 0.05 || t >= SONG) return { kick: 0, clap: 0, hat: 0, sub: 0, pad: 0, pluck: 0 };
  const brk = t >= LEO && t < BACK;
  const out = t >= MONDAY;
  const soft = t >= BACK && t < HITS[0];
  return {
    kick: brk || out ? 0 : soft ? 0.8 : 1,
    clap: brk || out ? 0 : 0.9,
    hat: brk ? 0.25 : out ? 0 : 0.85,
    sub: brk || out ? 0 : 0.9,
    pad: out ? (t < NUMBER ? 0.9 : 0) : 0.8,
    pluck: brk || out ? 0 : soft ? 0.5 : 0.75,
  };
}

// Chords per bar: Am, F, Dm, E
const CHORDS = [
  { root: 55, notes: [220, 261.63, 329.63] },
  { root: 43.65, notes: [174.61, 220, 261.63] },
  { root: 36.71, notes: [146.83, 174.61, 220] },
  { root: 41.2, notes: [164.81, 207.65, 246.94] },
];

for (let b = -1; b * BAR + ORIGIN < SONG; b++) {
  const tb = ORIGIN + b * BAR;
  const chord = CHORDS[((b % 4) + 4) % 4];
  pad(Math.max(START, tb), chord.notes.map((f) => f / 2), BAR + 0.05 - Math.max(0, START - tb), 1);
  for (let s = 0; s < 16; s++) {
    const t = tb + s * (BEAT / 4);
    if (t < START || t >= SONG) continue;
    const m = mix(t);
    if ([0, 6, 10].includes(s) && m.kick) kick(t, 0.9 * m.kick);
    if (s === 8 && m.clap) clap(t, 0.55 * m.clap);
    const roll = b % 2 === 1 && s >= 12;
    if ((s % 2 === 0 || roll) && m.hat) hat(t, (s % 4 === 2 ? 0.55 : 0.38) * m.hat, s === 14 && !roll);
    if (roll && m.hat) hat(t + BEAT / 8, 0.25 * m.hat);
    if ((s === 0 || s === 10) && m.sub) sub(t, chord.root, s === 0 ? BEAT * 2.4 : BEAT * 1.4, 0.75 * m.sub);
    if (s % 2 === 0 && m.pluck) {
      const seq = [0, 1, 2, 1, 2, 0, 1, 2];
      pluck(t, chord.notes[seq[s / 2]] * 2, 0.6 * m.pluck, s % 4 === 0 ? 0.35 : -0.35);
    }
  }
}

// Entry hit on the cut into the story
kick(START, 1);
sub(START, 55, 1.2, 1);
// "Leo." inside the break
kick(14.25, 0.9);
sub(14.25, 41.2, 0.9, 0.8);
// Hits on New world / New name / New items
for (const h of HITS) {
  kick(h, 1);
  sub(h, 55, 0.7, 0.9);
}
// Riser from "The tower" into "Number one", hits on "Number one" and "Leo."
riser(22.2, NUMBER - 0.02);
kick(NUMBER, 1);
sub(NUMBER, 36.71, 1.0, 0.9);
riser(23.95, REVEAL - 0.02);
kick(REVEAL, 1);
sub(REVEAL, 55, 0.5, 1);

// Normalise and write 16-bit stereo WAV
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
  const fade = Math.min(1, (N - i) / (0.6 * SR));
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * gain * fade)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * gain * fade)) * 32767), 46 + i * 4);
}
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "sfx", "dance-beat.wav");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, buf);
console.log(`dance-beat.wav written (${LEN}s)`);
