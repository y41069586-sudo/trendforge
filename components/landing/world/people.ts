/* eslint-disable @typescript-eslint/no-unused-expressions -- parts that belong together stand on one line */
import { GLASS, NEON, PLAIN, rgb, STILL, type Look, type Part, type Shape } from "./map";

/**
 * What lives on the map, set anew for every picture: the own player, three others who
 * go about their business, pets in the pen, the goods on the belt, fish or parrots.
 */
type V = [number, number, number];
type Q = [number, number, number, number];
export type Put = (part: Part) => void;

const mul = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const spin = (q: Q, v: V): V => {
  const [x, y, z, w] = q;
  const t: V = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
  return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]];
};
const around = (axis: 0 | 1 | 2, a: number): Q => { const q: Q = [0, 0, 0, Math.cos(a / 2)]; q[axis] = Math.sin(a / 2); return q; };
const colors = new Map<string, V>();
const tint = (hex: string) => colors.get(hex) ?? (colors.set(hex, rgb(hex)), colors.get(hex)!);

/** A joint: everything put on it moves with it. */
class Joint {
  constructor(private put: Put, readonly at: V, readonly turn: Q, readonly scale: number) {}
  joint(x: number, y: number, z: number, turn: Q = [0, 0, 0, 1]) {
    const p = spin(this.turn, [x * this.scale, y * this.scale, z * this.scale]);
    return new Joint(this.put, [this.at[0] + p[0], this.at[1] + p[1], this.at[2] + p[2]], mul(this.turn, turn), this.scale);
  }
  add(shape: Shape, x: number, y: number, z: number, w: number, h: number, d: number, color: string, round = 0.06, material = PLAIN, taper = 1) {
    const { at } = this.joint(x, y, z);
    const s = this.scale;
    this.put({ shape, at, size: [w * s, h * s, d * s], turn: this.turn, color: tint(color), material, round: round * s, taper, motion: STILL, phase: 0.5, how: 3 });
  }
}

interface Person { x: number; y: number; z: number; yaw: number; /** 0 stands, 1 runs */ run: number; step: number; air: number; shirt: string; legs: string; skin: string; hair: string; style: number; mark?: boolean; time: number }

/** A Roblox character: blocky, five units tall, arms and legs swing from shoulder and hip. */
function person(put: Put, p: Person, kind: number) {
  const breath = Math.sin(p.time * 2.1) * 0.03 * (1 - p.run);
  const bounce = Math.abs(Math.sin(p.step)) * 0.22 * p.run;
  const root = new Joint(put, [p.x, p.y + bounce, p.z], mul(around(1, p.yaw), around(0, 0.13 * p.run)), 1);
  const swing = Math.sin(p.step) * 0.95 * p.run;
  for (const s of [-1, 1]) {
    const leg = root.joint(s * 0.52, 2, 0, around(0, s * swing - p.air * (s > 0 ? 0.55 : -0.25)));
    leg.add("block", 0, -0.86, 0, 0.98, 1.75, 0.98, p.legs, 0.13);
    leg.add("block", 0, -1.8, 0.06, 1.04, 0.42, 1.16, "#f4f6f8", 0.12);
    leg.add("block", 0, -1.96, 0.06, 1.08, 0.13, 1.2, p.shirt === "#1b1d23" ? "#a6ff4d" : "#d5dae0", 0.05);
    const arm = root.joint(s * 1.06, 3.86, 0, mul(around(0, -s * swing * 1.05 - p.air * 2.5), around(2, s * (0.05 + p.air * 0.35))));
    arm.add("block", s * 0.46, -0.62, 0, 0.92, 1.42, 0.98, p.shirt, 0.15);
    arm.add("block", s * 0.46, -1.52, 0, 0.84, 0.62, 0.88, p.skin, 0.16);
    arm.add("block", s * 0.46, -1.27, 0, 0.97, 0.16, 1.03, p.shirt, 0.06);
  }
  const body = root.joint(0, 2, 0);
  body.add("block", 0, 1.02 + breath * 0.5, 0, 2.06, 2.04, 1.06, p.shirt, 0.15);
  body.add("block", 0, 0.14, 0, 2.12, 0.26, 1.12, p.shirt, 0.08);
  if (p.mark) {
    // Our own R on the back: a green arrow that rises, the rest of the letter in white bricks
    const m = body.joint(0, 1.12, -0.54);
    for (const y of [-0.42, -0.21, 0, 0.21]) m.add("block", 0.3, y, 0, 0.2, 0.19, 0.06, "#8cf03a", 0.02);
    m.add("block", 0.3, 0.4, 0, 0.52, 0.13, 0.06, "#8cf03a", 0.02), m.add("block", 0.3, 0.52, 0, 0.3, 0.12, 0.06, "#8cf03a", 0.02);
    for (const [x, y, w] of [[0.04, 0.22, 0.3], [-0.2, 0.08, 0.2], [0.04, -0.05, 0.3], [-0.06, -0.24, 0.24], [-0.24, -0.42, 0.24]]) m.add("block", x, y, 0, w, 0.16, 0.06, "#f4f6f8", 0.02);
    body.add("block", 0, 1.84, -0.42, 1.5, 0.5, 0.62, "#26292f", 0.2); // hood
  }
  const head = root.joint(0, 4.06 + breath, 0, around(1, Math.sin(p.time * 0.6) * 0.22 * (1 - p.run)));
  head.add("block", 0, 0.6, 0, 1.22, 1.2, 1.2, p.skin, 0.27);
  for (const s of [-1, 1]) head.add("block", s * 0.24, 0.66, 0.6, 0.14, 0.27, 0.05, "#15161a", 0.03);
  head.add("block", 0, 0.32, 0.6, 0.42, 0.08, 0.05, "#15161a", 0.03);
  if (kind === 0) {
    // The helmet comes below
  } else if (p.style === 0) {
    head.add("block", 0, 1.08, -0.04, 1.4, 0.5, 1.4, p.hair, 0.2), head.add("block", 0, 0.68, -0.48, 1.38, 0.95, 0.5, p.hair, 0.18);
    for (const s of [-1, 1]) head.add("block", s * 0.64, 0.82, -0.12, 0.2, 0.62, 0.86, p.hair, 0.08);
    for (const [x, y, z, w, a] of [[-0.42, 1.06, 0.56, 0.5, 0.2], [0.02, 1.1, 0.6, 0.52, -0.1], [0.44, 1.04, 0.54, 0.46, -0.3]]) head.joint(x, y, z, around(2, a)).add("block", 0, 0, 0, w, 0.44, 0.34, p.hair, 0.12);
    for (const [x, z, a, b] of [[-0.34, -0.3, 0.4, -0.5], [0.3, -0.12, -0.35, -0.4], [0, 0.2, 0.1, 0.35], [0.08, -0.46, -0.1, -0.8], [-0.4, 0.22, 0.6, 0.2], [0.44, -0.44, -0.6, -0.6]]) head.joint(x, 1.36, z, mul(around(2, a), around(0, b))).add("block", 0, 0, 0, 0.42, 0.5, 0.42, p.hair, 0.1, PLAIN, 0.45);
  } else if (p.style === 1) {
    head.add("block", 0, 1.1, -0.04, 1.38, 0.46, 1.38, p.hair, 0.2), head.add("block", 0, 0.2, -0.56, 1.36, 2, 0.42, p.hair, 0.18);
    for (const s of [-1, 1]) head.add("block", s * 0.66, 0.3, -0.16, 0.22, 1.7, 0.72, p.hair, 0.1);
  } else {
    head.add("block", 0, 1.12, 0, 1.36, 0.42, 1.36, p.hair, 0.16), head.add("block", 0, 0.98, 0.78, 1.2, 0.12, 0.7, p.hair, 0.05);
  }
  // Dressed for the place
  if (kind === 0) {
    head.add("ball", 0, 0.66, -0.04, 2.05, 1.95, 2.05, "#f3f6fc", 0), head.add("ball", 0, 0.64, 0.3, 1.72, 1.5, 1.72, "#ffb648", 0, GLASS), head.add("tube", 0, -0.12, 0, 1.6, 0.3, 1.6, "#5f6a8c", 0.08);
    for (const s of [-1, 1]) head.joint(s * 1.02, 0.66, 0, around(2, Math.PI / 2)).add("tube", 0, 0, 0, 0.7, 0.24, 0.7, p.mark ? "#8cf03a" : "#ff8a2b", 0.06);
    if (!p.mark) body.add("block", 0, 1.1, -0.8, 1.5, 1.5, 0.6, "#dfe5f2", 0.16), body.add("block", 0, 1.1, -1.1, 0.9, 0.3, 0.1, "#ff8a2b", 0.04);
  }
  if (kind === 1) head.add("block", 0, 0.68, 0.62, 1.1, 0.52, 0.2, "#1b4e63", 0.1), head.add("block", 0, 0.68, 0.7, 0.92, 0.36, 0.14, "#8ff3ff", 0.06, GLASS), head.add("tube", 0.74, 0.9, 0.2, 0.16, 1.5, 0.16, "#ff6f4d", 0.04);
  if (kind === 2 && !p.mark) head.add("tube", 0, 1.2, 0, 2.3, 0.14, 2.3, "#c79a5b", 0.05), head.add("tube", 0, 1.5, 0, 1.4, 0.6, 1.4, "#d3a868", 0.12, PLAIN, 0.86);
  if (kind === 2 && p.mark) body.add("block", 0, 0.2, 0, 2.14, 0.2, 1.14, "#c79a5b", 0.05);
}

/** A little animal out of blocks. Which one depends on the place. */
function pet(put: Put, x: number, z: number, yaw: number, hop: number, kind: number, n: number) {
  const up = Math.max(0, Math.sin(hop)) * 0.9;
  const squash = 1 + Math.sin(hop) * 0.05;
  const r = new Joint(put, [x, up, z], around(1, yaw), 1.15);
  const [skin, belly, dark] = ([[["#8df05a", "#d9ffc2", "#4aa82c"], ["#ff86d3", "#ffe0f3", "#c23b92"], ["#7fb4ff", "#e2eeff", "#3f6fd0"]], [["#ff8f3f", "#ffffff", "#e0641c"], ["#5fd0ff", "#eaffff", "#2a8fd0"], ["#ffd23f", "#fff6d0", "#e09a1c"]], [["#ffb03a", "#fff0d0", "#6b3a1c"], ["#b9784a", "#f2d3ad", "#7a4a28"], ["#f1f3f5", "#ffffff", "#2a2d33"]]] as const)[kind][n];
  r.add("block", 0, 1.35 * squash, -0.2, 2.1, 1.7 * squash, 2.6, skin, 0.42), r.add("block", 0, 1, -0.1, 1.7, 1.2, 2.72, belly, 0.4);
  for (const sx of [-1, 1]) for (const sz of [-1, 0.75]) r.add("block", sx * 0.66, 0.34, sz * 0.9, 0.66, 0.72, 0.7, kind === 1 ? skin : dark, 0.2);
  const h = r.joint(0, 2.25, 1.1, around(0, Math.sin(hop * 0.5) * 0.1));
  h.add("block", 0, 0.3, 0.1, 2.3, 1.95, 1.9, skin, 0.5), h.add("block", 0, -0.08, 1.02, 1.05, 0.66, 0.36, belly, 0.16), h.add("block", 0, 0.12, 1.2, 0.36, 0.22, 0.16, "#15161a", 0.08);
  for (const s of [-1, 1]) {
    h.add("block", s * 0.62, 0.5, 1.03, 0.4, 0.56, 0.12, "#15161a", 0.1), h.add("block", s * 0.56, 0.64, 1.1, 0.15, 0.18, 0.06, "#ffffff", 0.03);
    if (kind === 0) h.add("tube", s * 0.6, 1.6, 0, 0.18, 0.9, 0.18, dark, 0.05), h.add("ball", s * 0.6, 2.15, 0, 0.46, 0.46, 0.46, "#fff27a", 0, NEON);
    else if (kind === 1) h.joint(s * 1.25, 0.2, -0.3, around(2, s * -0.5)).add("block", 0, 0, 0, 0.9, 0.22, 1, dark, 0.1);
    else h.add("block", s * 0.78, 1.4, -0.1, 0.62, 0.66, 0.4, dark, 0.18), h.add("block", s * 0.78, 1.36, 0.08, 0.36, 0.4, 0.2, belly, 0.1);
  }
  if (kind === 2) r.joint(0, 1.7, -1.5, around(0, -0.7 + Math.sin(hop) * 0.2)).add("block", 0, 0.6, 0, 0.42, 1.6, 0.42, dark, 0.18);
  if (kind === 1) r.joint(0, 1.5, -1.7, around(1, Math.sin(hop * 2) * 0.4)).add("block", 0, 0.1, -0.5, 0.24, 1.5, 1.2, dark, 0.1);
}

/** Rounds the others run. In all three themes nothing stands in their way. */
export const PATHS: V[][] = [
  [[-11.5, 0, 2.5], [-9, 0, -7.4], [9, 0, -7.4], [11, 0, 2], [6.5, 0, 0], [-6, 0, -3]],
  [[21, 0, -9], [12.6, 0, -4.5], [9.4, 0, 6], [8, 0, 15], [7, 0, 5], [10, 0, -5.5]],
  [[-20, 0, -8.6], [-14.5, 0, -2], [-9.5, 0, 8], [-8.5, 0, 15.5], [-6.8, 0, 6], [-10, 0, -6.5]],
];
export function along(path: V[], way: number) {
  const n = path.length;
  const long = path.map((p, i) => Math.hypot(path[(i + 1) % n][0] - p[0], path[(i + 1) % n][2] - p[2]));
  const at = (w: number): V => {
    let rest = ((w % long.reduce((a, b) => a + b, 0)) + 1e4 * long.reduce((a, b) => a + b, 0)) % long.reduce((a, b) => a + b, 0);
    let i = 0;
    while (rest > long[i]) rest -= long[i++];
    const [a, b] = [path[i], path[(i + 1) % n]];
    return [a[0] + ((b[0] - a[0]) * rest) / long[i], 0, a[2] + ((b[2] - a[2]) * rest) / long[i]];
  };
  // Corners are cut by looking a little back and ahead
  const [p, q] = [at(way - 2.5), at(way + 2.5)];
  return { x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2, yaw: Math.atan2(q[0] - p[0], q[2] - p[2]) };
}

export interface Moment { time: number; /** Seconds since "Build" was pressed */ since: number; look: Look; before: Look; /** How far the wave is */ wave: number; from: [number, number]; first: boolean; face: number }

export function people(put: Put, m: Moment) {
  const at = (x: number, z: number) => (m.first || Math.hypot(x - m.from[0], z - m.from[1]) < m.wave ? m.look : m.before);
  // In a jump the wave starts when both feet land.
  const j = m.first ? 1 : Math.min(1, Math.max(0, m.since / 0.52));
  const up = 4 * j * (1 - j) * 3.6;
  const press = m.first ? 0 : Math.max(0, 1 - Math.abs(m.since - 0.6) / 0.14) * 0.24;
  const pad: Part = { shape: "tube", at: [0, 0.62 - press, 9], size: [6.2, 0.7, 6.2], turn: [0, 0, 0, 1], color: tint("#8cf03a"), material: PLAIN, round: 0.2, taper: 1, motion: STILL, phase: 0.5, how: 3 };
  put(pad);
  put({ ...pad, at: [0, 0.98 - press, 9], size: [4.6, 0.08, 4.6], color: tint("#c9ff8a"), round: 0.03 });
  person(put, { x: 0, y: 1.02 - press + up, z: 9, yaw: Math.PI + m.face, run: 0, step: 0, air: Math.min(1, up / 2.4), shirt: "#1b1d23", legs: "#23262e", skin: "#efb48c", hair: "#4a2c1a", style: 0, mark: true, time: m.time }, at(0, 9).kind);
  const speed = [8.6, 9.4, 7.6];
  PATHS.forEach((path, i) => {
    const w = along(path, m.time * speed[i] + i * 37 + 20);
    const look = at(w.x, w.z);
    person(put, { ...w, y: Math.abs(w.x) < 4.6 && w.z < 12 && w.z > -14 ? 0.14 : 0, run: 1, step: m.time * speed[i] * 0.98, air: 0, shirt: look.crew[i][0], legs: look.crew[i][1], skin: ["#8d5a3b", "#f4c7a3", "#c98a5e"][i], hair: ["#17120f", "#e8b24a", look.crew[i][0]][i], style: [0, 1, 2][i], time: m.time + i * 3 }, look.kind);
  });
  // The pen. It stands turned, so its middle and its turn are taken from the map.
  for (let i = 0; i < 3; i++) {
    const a = m.time * (0.34 + i * 0.07) + i * 2.2;
    const [x, z] = [33 + Math.cos(a) * (3.2 + i * 1.6), -2 + Math.sin(a) * (2.6 + i * 1.3)];
    pet(put, x, z, -a, m.time * 6.4 + i * 1.7, at(x, z).kind, i);
  }
  // Goods: out of a dropper, along the belt, through the gate (worth more: bigger), into the furnace
  for (let i = 0; i < 15; i++) {
    const from = [-17, -10, -3][i % 3];
    const long = 15.2 - from;
    const t = (m.time * 4.2 + i * 6.7) % (long + 6);
    const fall = Math.min(1, t / 1.8);
    const go = Math.max(0, t - 1.8);
    const x = from + go;
    if (x > 15.2) continue;
    const s = (x > 5 ? 1.75 : 1.3) * Math.min(1, t * 2);
    const y = 7 - (7 - 2.3 - s / 2) * fall * fall;
    const look = at(x, -24);
    put({ shape: look.kind === 1 ? "ball" : "block", at: [x, y, -24], size: [s, s, s], turn: around(1, i), color: tint(look.cargo), material: look.kind === 2 ? PLAIN : NEON, round: 0.12, taper: 1, motion: STILL, phase: 0.5, how: 3 });
  }
  // Coins jump out of the furnace
  for (let i = 0; i < 5; i++) {
    const t = (m.time * 0.8 + i / 5) % 1;
    put({ shape: "tube", at: [18.6 + Math.sin(i * 2.6) * 3 * t, 10.6 + 13 * t - 14 * t * t, -19 + t * 3], size: [1.3, 0.3, 1.3], turn: mul(around(1, m.time * 5 + i), around(0, 1.57)), color: tint("#ffcf33"), material: PLAIN, round: 0.08, taper: 1, motion: STILL, phase: 0.5, how: 3 });
  }
  // Something in the sky
  const theme = at(0, -40).kind;
  if (theme === 1)
    for (let i = 0; i < 16; i++) {
      const [cx, cy, r, sp] = i < 9 ? [14, 23, 30, 0.2] : [-16, 11, 24, -0.26];
      const a = m.time * sp + i * 0.13 + Math.sin(i * 5.1) * 0.04;
      const f = new Joint(put, [cx + Math.cos(a) * (r + Math.sin(i * 7) * 3), cy + Math.sin(i * 3.7) * 2.6 + Math.sin(m.time + i) * 0.4, -30 + Math.sin(a) * (r * 0.62 + Math.sin(i * 7) * 3)], around(1, -a + (sp > 0 ? 0 : Math.PI)), i < 9 ? 1.2 : 1);
      const color = i < 9 ? "#ff7a2f" : "#3f8cff";
      f.add("block", 0, 0, 0, 0.8, 1.6, 2.5, color, 0.35), f.add("block", 0, 0, 0.3, 0.86, 1.62, 0.45, "#ffffff", 0.12), f.add("block", 0, 0.9, -0.1, 0.2, 0.7, 1.2, color, 0.08);
      f.joint(0, 0, -1.2, around(1, Math.sin(m.time * 9 + i) * 0.5)).add("block", 0, 0, -0.45, 0.2, 1.5, 0.9, color, 0.08);
      for (const s of [-1, 1]) f.add("block", s * 0.4, 0.25, 0.85, 0.1, 0.34, 0.34, "#15161a", 0.05);
    }
  if (theme === 2)
    for (let i = 0; i < 4; i++) {
      const a = m.time * 0.32 + i * 0.35 + (i > 2 ? 2.6 : 0);
      const color = ["#ff4b3e", "#ff4b3e", "#ffc93a", "#3f8cff"][i];
      const f = new Joint(put, [Math.cos(a) * (34 + i * 3), 25 + i * 1.6 + Math.sin(m.time + i), -34 + Math.sin(a) * 22], mul(around(1, -a), around(2, 0.2)), 1.5);
      f.add("block", 0, 0, 0, 0.9, 0.9, 2.2, color, 0.3), f.add("block", 0, 0.4, 1.2, 0.8, 0.8, 0.8, color, 0.25), f.add("block", 0, 0.3, 1.8, 0.3, 0.34, 0.5, "#ffc93a", 0.08), f.add("block", 0, 0, -1.8, 0.5, 0.16, 1.7, "#3f8cff", 0.06);
      for (const s of [-1, 1]) f.joint(s * 0.4, 0.3, 0, around(2, s * Math.sin(m.time * 7 + i) * 0.7)).add("block", s * 1.2, 0, 0, 2.4, 0.16, 1.2, s > 0 ? color : color, 0.06);
    }
}
