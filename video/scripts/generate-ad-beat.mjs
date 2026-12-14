/**
 * Synthesises the music bed for the TikTok waitlist ad (public/sfx/ad-beat.wav).
 * Dark minimal trap, 140 BPM half-time, A minor. Sections follow the
 * voiceover: hook line (groove, deflates on "but", silent beat, hit on
 * "Here's why"), then the main voiceover from HOOK s on: drop-out on "one
 * mistake", riser into the drop on "Trendforge", breakdown before "will it
 * be you?", second drop. Times below the hook are main-voiceover times.
 * Pure Node, no dependencies. Run: node scripts/generate-ad-beat.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
/** Length of the hook line; the main voiceover starts here. */
const HOOK = 5.45;
const LEN = 47.2 + HOOK;
const N = Math.ceil(LEN * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

const BPM = 140;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const DROP = 17.28 + HOOK;
const DROP2 = 42.24 + HOOK;
const ORIGIN = DROP - Math.ceil(DROP / BAR) * BAR; // bar grid lands on the drop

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

/** Section gains per instrument at time t. */
function mix(tt) {
  if (tt < HOOK) {
    const groove = tt < 2.4;
    const deflate = tt >= 2.4 && tt < 4.15;
    return {
      kick: groove ? 0.8 : 0,
      clap: groove ? 0.6 : 0,
      hat: groove ? 0.6 : deflate ? 0.25 : 0,
      sub: groove ? 0.7 : deflate ? 0.4 : 0,
      pad: groove ? 0.8 : deflate ? 0.7 : tt >= 4.72 ? 0.8 : 0,
      pluck: 0,
    };
  }
  const t = tt - HOOK;
  const full = (t >= 17.28 && t < 37.1) || (t >= 42.24 && t < 46.0);
  const intro = t < 6.2;
  const build = t >= 7.95 && t < 15.85;
  const breakdown = t >= 37.1 && t < 42.0;
  return {
    kick: full ? 1 : intro ? 0.75 : build ? 0.55 : 0,
    clap: full ? 1 : intro ? 0.5 : 0,
    hat: full ? 1 : intro ? 0.55 : build ? 0.6 : breakdown ? 0.35 : 0,
    sub: full ? 1 : intro ? 0.7 : build ? 0.6 : breakdown ? 0.5 : 0,
    pad: full ? 0.8 : intro ? 0.8 : build ? 1 : breakdown ? 1.1 : t >= 6.2 && t < 7.95 ? 0.6 : t >= 46 ? 0.9 : 0,
    pluck: full ? 1 : 0,
  };
}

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

// Chords per bar: Am, F, Dm, E
const CHORDS = [
  { root: 55, notes: [220, 261.63, 329.63] },
  { root: 43.65, notes: [174.61, 220, 261.63] },
  { root: 36.71, notes: [146.83, 174.61, 220] },
  { root: 41.2, notes: [164.81, 207.65, 246.94] },
];

const firstBar = Math.floor((0 - ORIGIN) / BAR);
const lastBar = Math.ceil((LEN - ORIGIN) / BAR);
for (let b = firstBar; b <= lastBar; b++) {
  const tb = ORIGIN + b * BAR;
  const chord = CHORDS[((b % 4) + 4) % 4];
  // Pad: whole bar
  pad(Math.max(0, tb), chord.notes.map((f) => f / 2), BAR + 0.05, 1);

  for (let s = 0; s < 16; s++) {
    const t = tb + s * (BEAT / 4);
    if (t < 0 || t >= LEN) continue;
    const m = mix(t);
    // Kick: half-time pattern
    if ([0, 6, 10].includes(s) && m.kick) kick(t, 0.9 * m.kick);
    // Clap on beat 3
    if (s === 8 && m.clap) clap(t, 0.55 * m.clap);
    // Hats: 8ths, with 16th rolls at the end of every second bar
    const roll = b % 2 === 1 && s >= 12;
    if ((s % 2 === 0 || roll) && m.hat) hat(t, (s % 4 === 2 ? 0.55 : 0.38) * m.hat, s === 14 && !roll);
    if (roll && m.hat) hat(t + BEAT / 8, 0.25 * m.hat);
    // 808 on chord root
    if ((s === 0 || s === 10) && m.sub) sub(t, chord.root, s === 0 ? BEAT * 2.4 : BEAT * 1.4, 0.75 * m.sub);
    // Pluck arpeggio on 8ths
    if (s % 2 === 0 && m.pluck) {
      const seq = [0, 1, 2, 1, 2, 0, 1, 2];
      pluck(t, chord.notes[seq[s / 2]] * 2, 0.6 * m.pluck, s % 4 === 0 ? 0.35 : -0.35);
    }
  }
}

// Hook: hit on "Here's why"
kick(4.72, 1);
sub(4.72, 41.2, 0.9, 0.9);
// One heavy sub on "one mistake" (6.72) during the drop-out
sub(HOOK + 6.72, 41.2, 1.2, 0.9);
// Snare roll + riser into the drop
riser(HOOK + 15.9, HOOK + 17.2);
{
  let t = HOOK + 15.9;
  while (t < HOOK + 17.15) {
    const p = (t - HOOK - 15.9) / 1.25;
    clap(t, 0.15 + 0.35 * p, 0.05);
    t += p < 0.4 ? BEAT / 2 : p < 0.75 ? BEAT / 4 : BEAT / 8;
  }
}
// Drops: big 808 + kick
kick(DROP, 1);
sub(DROP, 55, BAR, 1);
riser(HOOK + 41.0, HOOK + 42.0);
kick(DROP2, 1);
sub(DROP2, 55, BAR, 1);
// End hit
kick(HOOK + 46.0, 1);
sub(HOOK + 46.0, 55, 1.15, 1);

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
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "sfx", "ad-beat.wav");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, buf);
console.log(`ad-beat.wav written (${LEN}s, drop at ${DROP.toFixed(2)}s)`);
