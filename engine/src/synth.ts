/**
 * Makes sounds out of a description of what makes them: something is struck, rubbed,
 * falls in many small pieces, blows or hums. No samples, no network, no rights of
 * others. The same recipe always gives the same sound. What nobody can hear here is
 * measured: loud enough, not a bare beep, still there on a phone, no crack in a loop.
 */
import { z } from "zod";

export const rate = 44_100;
const share = z.number().min(0).max(1);
const hz = z.number().min(20).max(12_000);
const body = z
  .enum([
    "wood",
    "metal",
    "glass",
    "stone",
    "earth",
    "cloth",
    "skin",
    "paper",
    "water",
    "gravel",
  ])
  .describe("What the thing is made of");
const base = {
  at: z.number().min(0).max(20).default(0).describe("Second it begins"),
  long: z.number().min(0.02).max(20).describe("Seconds it lasts"),
  loud: share,
  rise: z.number().min(0).max(8).default(0.01).describe("Seconds until full"),
  fall: z.number().min(0).max(8).default(0.05).describe("Seconds at the end"),
};
export const Layer = z.discriminatedUnion("make", [
  z.strictObject({
    make: z
      .literal("air")
      .describe("Wind, breath, rain far off, a motor's fan"),
    ...base,
    low: hz,
    high: hz,
    gust: share.describe("How much it swells and sinks"),
    pace: z.number().min(0.1).max(12).describe("Seconds of one gust"),
  }),
  z.strictObject({
    make: z
      .literal("tone")
      .describe("Hum, horn, organ pipe, voice. Never a bare beep alone"),
    ...base,
    notes: z
      .array(z.strictObject({ hz, to: hz.optional(), loud: share }))
      .min(1)
      .max(8)
      .describe("Partials or notes, with to it glides there"),
    wobble: share.describe("Unsteady pitch, like a worn tape or an old motor"),
    beat: z.number().min(0).max(40).describe("Swells per second, 0 none"),
    rough: share.describe("Clean at 0, rasping at 1"),
  }),
  z.strictObject({
    make: z.literal("strike").describe("Something hits something"),
    ...base,
    body,
    size: share.describe("0 a coin, 1 a gate"),
    hard: share.describe("0 with a felt glove, 1 with a hammer"),
    times: z.number().int().min(1).max(60).default(1),
    gap: z.number().min(0.01).max(5).default(0.3).describe("Seconds between"),
    uneven: share.default(0.15).describe("How much gaps and force vary"),
  }),
  z.strictObject({
    make: z
      .literal("rub")
      .describe("Sticks and slips: a hinge, a rope, a brake, a floorboard"),
    ...base,
    body,
    size: share,
    from: z.number().min(4).max(900).describe("Slips a second at the start"),
    to: z.number().min(4).max(900).describe("Slips a second at the end"),
    uneven: share.default(0.3),
  }),
  z.strictObject({
    make: z
      .literal("grains")
      .describe("Many small hits: gravel, leaves, rain, fire, a ratchet"),
    ...base,
    body,
    size: share,
    each: z.number().min(1).max(600).describe("Hits a second"),
    uneven: share.describe("0 like a machine, 1 like rain"),
  }),
]);
export const Recipe = z.strictObject({
  layers: z.array(Layer).min(1).max(8),
  room: z
    .strictObject({ size: share, wet: share })
    .describe("0 0 is in the open, 0.4 0.3 a room, 1 0.6 a hall"),
});
export type Recipe = z.input<typeof Recipe>;
type Made = z.infer<typeof Recipe>;

const TAU = Math.PI * 2;
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** State variable filter, gives the band around hz. */
function band(center: number, q: number) {
  let low = 0,
    mid = 0;
  const g = Math.tan((Math.PI * Math.min(center, rate * 0.45)) / rate);
  const k = 1 / q,
    a = 1 / (1 + g * (g + k));
  return (x: number) => {
    const v3 = x - low;
    const v1 = a * mid + g * a * v3;
    const v2 = low + g * v1;
    mid = 2 * v1 - mid;
    low = 2 * v2 - low;
    return v1 * k;
  };
}
const smooth = (cut: number) => {
  let y = 0;
  const a = 1 - Math.exp((-TAU * Math.min(cut, rate * 0.45)) / rate);
  return (x: number) => (y += a * (x - y));
};

type Body = {
  /** Frequency of the lowest mode of the smallest and of the largest thing. */
  high: number;
  low: number;
  modes: number[];
  /** Seconds it rings, small and large. */
  ring: [number, number];
  /** Share of the sound that is contact noise, and how bright that is. */
  noise: number;
  bright: number;
};
const bodies: Record<z.infer<typeof body>, Body> = {
  wood: {
    high: 980,
    low: 130,
    modes: [1, 2.57, 4.21, 6.3],
    ring: [0.03, 0.13],
    noise: 0.35,
    bright: 2600,
  },
  metal: {
    high: 2600,
    low: 170,
    modes: [1, 1.51, 2.33, 2.97, 4.13, 5.43, 7.2],
    ring: [0.25, 1.7],
    noise: 0.18,
    bright: 6500,
  },
  glass: {
    high: 4200,
    low: 850,
    modes: [1, 2.13, 3.72, 5.31],
    ring: [0.09, 0.5],
    noise: 0.2,
    bright: 8000,
  },
  stone: {
    high: 1500,
    low: 240,
    modes: [1, 1.93, 3.17],
    ring: [0.012, 0.05],
    noise: 0.7,
    bright: 3600,
  },
  gravel: {
    high: 3800,
    low: 900,
    modes: [1, 1.67, 2.9],
    ring: [0.004, 0.014],
    noise: 0.8,
    bright: 5200,
  },
  earth: {
    high: 210,
    low: 75,
    modes: [1, 1.7],
    ring: [0.025, 0.09],
    noise: 0.75,
    bright: 720,
  },
  cloth: {
    high: 420,
    low: 160,
    modes: [1],
    ring: [0.03, 0.08],
    noise: 0.95,
    bright: 2100,
  },
  skin: {
    high: 150,
    low: 48,
    modes: [1, 1.6, 2.4],
    ring: [0.05, 0.2],
    noise: 0.25,
    bright: 900,
  },
  paper: {
    high: 2600,
    low: 1200,
    modes: [1],
    ring: [0.01, 0.04],
    noise: 0.97,
    bright: 7000,
  },
  water: {
    high: 1500,
    low: 380,
    modes: [1, 1.34],
    ring: [0.03, 0.11],
    noise: 0.3,
    bright: 3200,
  },
};
/** One hit, added to the sound from sample `from` on. */
function hit(
  out: Float32Array,
  from: number,
  kind: Body,
  bubble: boolean,
  o: { size: number; hard: number; loud: number; roll: () => number },
) {
  const { size, hard, loud, roll } = o;
  const f0 =
    kind.high * (kind.low / kind.high) ** size * (0.96 + 0.08 * roll());
  const ring = kind.ring[0] + (kind.ring[1] - kind.ring[0]) * size;
  const n = Math.min(
    out.length - from,
    Math.ceil(rate * Math.min(9, ring * 7)),
  );
  const modes = kind.modes.map((m, i) => ({
    f: Math.min(f0 * m * (0.985 + 0.03 * roll()), 15_000),
    // A soft hit wakes only the low modes, high ones die first.
    g: (0.25 + 0.75 * hard) ** i / (1 + i * 0.4),
    d: 1 / (ring / (1 + i * 0.55)),
    p: roll() * TAU,
  }));
  const dull = smooth(kind.bright * (0.35 + 0.9 * hard));
  const crack = 0.004 + 0.03 * size + (kind.noise > 0.6 ? ring : 0);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let v = 0;
    for (const m of modes) {
      const f = bubble ? m.f * (1 + 2.2 * t) : m.f;
      v += m.g * Math.exp(-t * m.d) * Math.sin(TAU * f * t + m.p);
    }
    const c = dull(roll() * 2 - 1) * Math.exp(-t / crack) * 2.6;
    const start = Math.min(1, t / (0.0004 + 0.004 * (1 - hard)));
    out[from + i] +=
      loud * start * (v * (1 - kind.noise) * 0.6 + c * kind.noise);
  }
}

function layer(l: Made["layers"][number], n: number, roll: () => number) {
  const out = new Float32Array(n);
  const from = Math.round(l.at * rate);
  const to = Math.min(n, from + Math.round(l.long * rate));
  if (l.make === "air") {
    const mid = Math.sqrt(l.low * l.high);
    const q = Math.max(0.35, mid / Math.max(30, l.high - l.low));
    const [a, b] = [band(mid, q), band(mid * 1.02, q)];
    const [p, r] = [roll() * TAU, roll() * TAU];
    const slow = smooth(0.6 / l.pace);
    for (let i = from; i < to; i++) {
      const t = (i - from) / rate;
      const swell =
        0.5 +
        0.28 * Math.sin((TAU * t) / l.pace + p) +
        0.16 * Math.sin((TAU * t) / (l.pace * 0.37) + r) +
        8 * slow(roll() * 2 - 1);
      const g = 1 - l.gust + l.gust * Math.max(0, Math.min(1.3, swell));
      out[i] = b(a(roll() * 2 - 1)) * g * 4;
    }
  } else if (l.make === "tone") {
    const all = l.notes.map((v) => ({ ...v, p: roll() * TAU, s: 0 }));
    const drift = smooth(3);
    for (let i = from; i < to; i++) {
      const t = (i - from) / rate;
      const part = t / l.long;
      const off =
        1 +
        l.wobble *
          (drift(roll() * 2 - 1) * 2.4 + 0.01 * Math.sin(TAU * 5.1 * t));
      let v = 0;
      for (const m of all) {
        const f = m.hz * ((m.to ?? m.hz) / m.hz) ** part * off;
        m.p += (TAU * f) / rate;
        v +=
          m.loud *
          (Math.sin(m.p) +
            l.rough * 0.5 * Math.sin(2 * m.p) +
            l.rough * 0.33 * Math.sin(3 * m.p));
      }
      if (l.rough)
        v =
          v * (1 - l.rough) +
          l.rough *
            Math.tanh(
              v * (1 + 5 * l.rough) + l.rough * 0.25 * (roll() * 2 - 1),
            );
      if (l.beat) v *= 0.62 + 0.38 * Math.sin(TAU * l.beat * t);
      out[i] = v / Math.sqrt(all.length);
    }
  } else if (l.make === "strike") {
    const kind = bodies[l.body];
    let t = l.at;
    for (let k = 0; k < l.times && t < l.at + l.long; k++) {
      hit(
        out,
        Math.min(n - 1, Math.round(t * rate)),
        kind,
        l.body === "water",
        {
          size: Math.min(
            1,
            Math.max(0, l.size + (roll() - 0.5) * 0.12 * l.uneven),
          ),
          hard: l.hard,
          loud: 1 - l.uneven * 0.6 * roll(),
          roll,
        },
      );
      t += l.gap * (1 + (roll() - 0.5) * 1.4 * l.uneven);
    }
  } else if (l.make === "grains") {
    const kind = bodies[l.body];
    let t = l.at + roll() / l.each;
    while (t < l.at + l.long) {
      hit(
        out,
        Math.min(n - 1, Math.round(t * rate)),
        kind,
        l.body === "water",
        {
          size: Math.min(
            1,
            Math.max(0, l.size + (roll() - 0.5) * 0.5 * l.uneven),
          ),
          hard: 0.35 + 0.6 * roll(),
          loud: (1 - l.uneven) * 0.8 + l.uneven * roll() ** 2.2,
          roll,
        },
      );
      const even = 1 / l.each;
      t +=
        even * (1 - l.uneven) + l.uneven * even * -Math.log(1 - roll() * 0.999);
    }
  } else {
    const kind = bodies[l.body];
    const f0 = kind.high * (kind.low / kind.high) ** l.size;
    const modes = kind.modes.slice(0, 5).map((m, i) => ({
      run: band(Math.min(f0 * m * 1.4, 9000), 9 + 10 * roll()),
      g: 1 / (1 + i * 0.35),
    }));
    const wander = smooth(5);
    let phase = 0,
      jump = 1;
    for (let i = from; i < to; i++) {
      const part = (i - from) / Math.max(1, to - from);
      const f =
        l.from *
        (l.to / l.from) ** part *
        Math.max(0.2, 1 + l.uneven * 14 * wander(roll() * 2 - 1));
      phase += (f / rate) * jump;
      let x = phase * 2 - 1;
      if (phase >= 1) {
        phase -= 1;
        jump = 1 + l.uneven * (roll() - 0.5);
        x += 2 + l.uneven * roll();
      }
      x = x * 0.5 + (roll() * 2 - 1) * 0.12;
      let v = 0;
      for (const m of modes) v += m.g * m.run(x);
      out[i] = v * 1.6;
    }
  }
  let top = 1e-9;
  for (const v of out) top = Math.max(top, Math.abs(v));
  // Ringing goes on after the last hit, the ends only take the edge off.
  const rings = l.make === "strike" || l.make === "grains";
  const rise = Math.max(1, l.rise * rate),
    fall = Math.max(1, l.fall * rate),
    end = rings ? n : to;
  for (let i = 0; i < n; i++)
    out[i] *=
      (l.loud / top) *
      Math.min(1, Math.max(0, i - from) / rise) ** (rings ? 0.3 : 1) *
      Math.min(1, Math.max(0, end - i) / fall);
  return out;
}

/** Walls answer: four combs and two all passes after Schroeder. */
function inRoom(dry: Float32Array, size: number, wet: number) {
  if (wet <= 0) return dry;
  const line = (s: number) => ({
    b: new Float32Array(
      Math.max(8, Math.round(s * rate * (0.35 + 1.3 * size))),
    ),
    i: 0,
    y: 0,
  });
  const combs = [0.0297, 0.0371, 0.0411, 0.0437].map(line);
  const passes = [0.005, 0.0017].map(line);
  const back = 0.62 + 0.32 * size;
  const out = new Float32Array(dry.length);
  for (let i = 0; i < dry.length; i++) {
    let v = 0;
    for (const c of combs) {
      const y = c.b[c.i];
      c.y = y * 0.68 + c.y * 0.32;
      c.b[c.i] = dry[i] + c.y * back;
      c.i = (c.i + 1) % c.b.length;
      v += y;
    }
    v /= 4;
    for (const p of passes) {
      const y = p.b[p.i];
      p.b[p.i] = v + y * 0.5;
      v = y - v * 0.5;
      p.i = (p.i + 1) % p.b.length;
    }
    out[i] = dry[i] * (1 - wet * 0.5) + v * wet * 1.4;
  }
  return out;
}

/** The finished sound, between -1 and 1. A loop ends where it begins. */
export function render(
  recipe: Recipe,
  o: { loop?: boolean; seed?: number } = {},
): Float32Array {
  const r = Recipe.parse(recipe);
  const last = Math.max(...r.layers.map((l) => l.at + l.long));
  const seam = o.loop ? Math.min(1.5, last * 0.2) : 0;
  const tail = o.loop ? 0 : 0.35 + r.room.size * r.room.wet * 2.2;
  const n = Math.round((last + tail) * rate);
  let mix = new Float32Array(n);
  r.layers.forEach((l, i) => {
    const one = layer(l, n, dice((o.seed ?? 7) * 1009 + i * 77 + 3));
    for (let k = 0; k < n; k++) mix[k] += one[k];
  });
  mix = inRoom(mix, r.room.size, r.room.wet) as Float32Array<ArrayBuffer>;
  if (seam) {
    // The end is laid over the beginning, so nobody hears where it starts again.
    const s = Math.round(seam * rate);
    const out = mix.slice(0, n - s);
    for (let i = 0; i < s; i++) {
      const a = Math.sin(((i / s) * Math.PI) / 2),
        b = Math.cos(((i / s) * Math.PI) / 2);
      out[i] = mix[i] * a + mix[n - s + i] * b;
    }
    mix = out;
  }
  let top = 1e-9;
  let mean = 0;
  for (const v of mix) mean += v / mix.length;
  for (let i = 0; i < mix.length; i++)
    top = Math.max(top, Math.abs((mix[i] -= mean)));
  for (let i = 0; i < mix.length; i++) mix[i] *= 0.89 / top;
  if (!o.loop) {
    const f = Math.round(0.02 * rate);
    for (let i = 0; i < f; i++) mix[mix.length - 1 - i] *= i / f;
  }
  return mix;
}

export function wav(samples: Float32Array): Buffer {
  const file = Buffer.alloc(44 + 2 * samples.length);
  file.write("RIFF");
  file.writeUInt32LE(file.length - 8, 4);
  file.write("WAVEfmt ", 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(rate, 24);
  file.writeUInt32LE(rate * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36);
  file.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) =>
    file.writeInt16LE(
      Math.round(32767 * Math.max(-1, Math.min(1, v))),
      44 + i * 2,
    ),
  );
  return file;
}

/** Power of the frequencies in one window of 4096 samples. */
function spectrum(x: Float32Array, from: number): Float64Array {
  const n = 4096;
  const re = new Float64Array(n),
    im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let j = 0;
    for (let b = 0; b < 12; b++) j |= ((i >> b) & 1) << (11 - b);
    re[j] = (x[from + i] ?? 0) * (0.5 - 0.5 * Math.cos((TAU * i) / (n - 1)));
  }
  for (let size = 2; size <= n; size *= 2)
    for (let s = 0; s < n; s += size)
      for (let k = 0; k < size / 2; k++) {
        const a = (-TAU * k) / size,
          c = Math.cos(a),
          d = Math.sin(a),
          p = s + k,
          q = p + size / 2;
        const tr = re[q] * c - im[q] * d,
          ti = re[q] * d + im[q] * c;
        re[q] = re[p] - tr;
        im[q] = im[p] - ti;
        re[p] += tr;
        im[p] += ti;
      }
  return Float64Array.from(
    { length: n / 2 },
    (_, i) => re[i] ** 2 + im[i] ** 2,
  );
}
export type Heard = {
  seconds: number;
  /** Loudness of the loud half in decibel, 0 is the most there is. */
  loud: number;
  /** Share of the energy a phone speaker still plays, above 300 Hz. */
  phone: number;
  /** Share in the three strongest frequencies. A beep has nearly all there. */
  bare: number;
  /** Energy in ten octave bands and the way it rises and falls, for comparison. */
  shape: number[];
};
/** What a machine can say about a sound nobody has heard. */
export function hear(x: Float32Array): Heard {
  const step = Math.max(4096, Math.floor(x.length / 40));
  const sum = new Float64Array(2048);
  const levels: number[] = [];
  for (let at = 0; at === 0 || at + 4096 <= x.length; at += step) {
    const s = spectrum(x, at);
    let e = 0;
    s.forEach((v, i) => {
      sum[i] += v;
      e += v;
    });
    levels.push(e);
  }
  const all = sum.reduce((a, b) => a + b, 0) || 1;
  const wide = rate / 4096;
  const above = (f: number) =>
    sum.slice(Math.ceil(f / wide)).reduce((a, b) => a + b, 0) / all;
  const rest = Float64Array.from(sum);
  let bare = 0;
  for (let k = 0; k < 3; k++) {
    const top = rest.indexOf(Math.max(...rest));
    for (let i = Math.max(0, top - 2); i <= Math.min(2047, top + 2); i++) {
      bare += rest[i] / all;
      rest[i] = 0;
    }
  }
  const bands = Array.from(
    { length: 9 },
    (_, i) => above(40 * 2 ** i) - above(40 * 2 ** (i + 1)),
  );
  // Eight moments of its course, against its loudest one.
  const peak = Math.max(...levels, 1e-12);
  const course = Array.from({ length: 8 }, (_, i) =>
    Math.sqrt(
      levels[Math.min(levels.length - 1, Math.floor((i / 8) * levels.length))] /
        peak,
    ),
  );
  const parts: number[] = [];
  const w = 2205;
  for (let i = 0; i < x.length; i += w) {
    let e = 0;
    const end = Math.min(x.length, i + w);
    for (let k = i; k < end; k++) e += x[k] ** 2;
    parts.push(e / (end - i));
  }
  parts.sort((a, b) => b - a);
  const half = parts.slice(0, Math.max(1, Math.ceil(parts.length / 2)));
  return {
    seconds: x.length / rate,
    loud:
      10 * Math.log10(half.reduce((a, b) => a + b, 0) / half.length + 1e-12),
    phone: above(300),
    bare,
    shape: [...bands, ...course.map((v) => v * 0.35)],
  };
}
/** 0 is the same sound, above 0.25 everybody hears a difference by our measure. */
export const unlike = (a: Heard, b: Heard) =>
  Math.hypot(
    ...a.shape.map((v, i) => v - b.shape[i]),
    Math.min(1, Math.abs(Math.log2(a.seconds / b.seconds))) * 0.25,
  );
