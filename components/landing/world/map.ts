/* eslint-disable @typescript-eslint/no-unused-expressions -- parts that belong together stand on one line */
/**
 * The map of the themes section, built the way a Roblox map is: out of parts with a
 * place, a size, a turn, a colour and a material. One studded field between high
 * walls, the own base with droppers and belt, buttons to buy, a stall, a pen, neighbours.
 * What a tycoon needs stands in every theme at the same place, the rest is each theme's own.
 */
export type Shape = "block" | "tube" | "ball" | "rock" | "wedge";
/** plain, studs, neon, glass, wood, water */
export const PLAIN = 0, STUDS = 1, NEON = 2, GLASS = 3, WOOD = 4, WATER = 5;
/** still, sways in the wind, floats up and down, turns */
export const STILL = 0, SWAY = 1, FLOAT = 2, SPIN = 3;

export interface Part {
  shape: Shape;
  at: [number, number, number];
  size: [number, number, number];
  /** Quaternion */
  turn: [number, number, number, number];
  color: [number, number, number];
  material: number;
  /** Radius of its edges */
  round: number;
  /** Width of the top against the bottom */
  taper: number;
  motion: number;
  phase: number;
  /** 1: too big to pop up, the new one is uncovered by the wave. 2: stands in every theme. */
  how: number;
}
export interface Label { at: [number, number, number]; high: number; lines: [string, string][] }
export interface Theme { parts: Part[]; labels: Label[]; look: Look }
export interface Look {
  sun: string; ambient: string; ground: string; skyTop: string; skyLow: string; fog: [number, number];
  cargo: string; kind: number;
  /** Shirts and trousers of the others */
  crew: [string, string][];
}

const lin = (v: number) => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92);
export const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];
/** Degrees around y, then x, then z. */
export function euler(y = 0, x = 0, z = 0): [number, number, number, number] {
  const [a, b, c] = [y, x, z].map((d) => (d * Math.PI) / 360);
  const [sy, cy, sx, cx, sz, cz] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)];
  return [cy * sx * cz + sy * cx * sz, sy * cx * cz - cy * sx * sz, cy * cx * sz - sy * sx * cz, cy * cx * cz + sy * sx * sz];
}
type V = [number, number, number];
type More = Partial<Pick<Part, "material" | "round" | "taper" | "motion" | "phase" | "how">> & { y?: number; x?: number; z?: number };

/** A group stands somewhere and is turned as a whole. Places inside it start at its middle on the ground. */
class Builder {
  parts: Part[] = [];
  labels: Label[] = [];
  private seed = 5;
  constructor(private ox = 0, private oy = 0, private oz = 0, private yaw = 0, private how = 0, from?: Builder) {
    if (from) [this.parts, this.labels] = [from.parts, from.labels];
  }
  rnd = () => (this.seed = (this.seed * 16807) % 2147483647) / 2147483647;
  within = (a: number, b: number) => a + (b - a) * this.rnd();
  pick = <T,>(of: T[]) => of[Math.floor(this.rnd() * of.length)];
  group(x: number, y: number, z: number, yaw = 0, how = this.how) {
    const [wx, wy, wz] = this.world([x, y, z]);
    const g = new Builder(wx, wy, wz, this.yaw + yaw, how, this);
    g.seed = Math.abs(Math.round(x * 731 + z * 197 + yaw * 13)) + 11;
    return g;
  }
  private world([x, y, z]: V): V {
    const a = (this.yaw * Math.PI) / 180;
    return [this.ox + x * Math.cos(a) + z * Math.sin(a), this.oy + y, this.oz - x * Math.sin(a) + z * Math.cos(a)];
  }
  add(shape: Shape, at: V, size: V, color: string | string[], more: More = {}) {
    const { y = 0, x = 0, z = 0, ...rest } = more;
    this.parts.push({
      shape, at: this.world(at), size, turn: euler(this.yaw + y, x, z), color: rgb(typeof color === "string" ? color : this.pick(color)),
      material: PLAIN, round: Math.min(0.14, Math.min(...size) * 0.3), taper: 1, motion: STILL, phase: this.rnd(), how: this.how, ...rest,
    });
  }
  /** Stands on y, which is easier to think in than the middle. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string | string[], more?: More) { this.add("block", [x, y + h / 2, z], [w, h, d], color, more); }
  tube(x: number, y: number, z: number, wide: number, h: number, color: string | string[], more?: More) { this.add("tube", [x, y + h / 2, z], [wide, h, wide], color, more); }
  ball(x: number, y: number, z: number, wide: number, color: string | string[], more?: More) { this.add("ball", [x, y, z], [wide, wide, wide], color, more); }
  rock(x: number, y: number, z: number, w: number, h: number, d: number, color: string | string[], more?: More) { this.add("rock", [x, y, z], [w, h, d], color, { y: this.within(0, 360), ...more }); }
  text(x: number, y: number, z: number, high: number, ...lines: [string, string][]) { this.labels.push({ at: this.world([x, y, z]), high, lines }); }
}

interface Colors {
  field: string; wall: string[]; top: string; plot: string; edge: string; carpet: string; carpetEdge: string;
  metal: string; dark: string; body: string; trim: string; belt: string; ore: string; light: string; fence: string; post: string;
  awning: [string, string]; house: string; roof: string; glass: string;
}
const WHITE = "#ffffff", GREEN = "#7dff4a", GOLD = "#ffd83d";

/** The way it is in every theme: this is the game, the rest is its dress. */
function game(b: Builder, c: Colors, de: boolean) {
  const big = b.group(0, 0, 0, 0, 1);
  big.box(0, -2, -10, 190, 2, 190, c.field, { material: STUDS, round: 0 });
  // High walls all around, a step lower in front of the higher one
  for (const [x, z, w, d] of [[0, -84, 200, 14], [-88, -10, 14, 190], [88, -10, 14, 190]]) big.box(x, -1, z, w, 19, d, c.wall[0], { material: STUDS, round: 0.1 });
  for (let i = 0; i < 9; i++) {
    const w = b.within(13, 24);
    big.box(-80 + i * 20, -1, -76 + b.within(-1, 2), w, b.within(7, 14), 9, c.wall, { material: STUDS, round: 0.1 });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) big.box(s * 80, -1, -62 + i * 20, 9, b.within(7, 14), b.within(13, 22), c.wall, { material: STUDS, round: 0.1 });

  const g = b.group(0, 0, 0, 0, 2);
  // Carpet from the start to the base
  g.box(0, 0, -1, 8, 0.14, 26, c.carpet, { round: 0.05 });
  for (const s of [-1, 1]) g.box(s * 4.3, 0, -1, 0.6, 0.22, 26, c.carpetEdge, { round: 0.08 });
  // The own plot
  g.box(0, 0, -32, 52, 1, 34, c.plot, { material: STUDS });
  for (const [x, z, w, d] of [[-26, -32, 1.2, 35.2], [26, -32, 1.2, 35.2], [0, -49, 53.2, 1.2], [-15.5, -15, 22, 1.2], [15.5, -15, 22, 1.2]]) g.box(x, 0, z, w, 1.5, d, c.edge);
  g.add("wedge", [0, 0.5, -13.4], [8.4, 1, 3], c.edge, { y: 0 });
  // The belt with its frame
  g.box(-3, 1, -24, 36, 1, 5.4, c.dark);
  g.box(-3, 2, -24, 36, 0.3, 4, c.belt, { round: 0 });
  for (const s of [-1, 1]) g.box(-3, 1.9, -24 + s * 2.4, 36, 1, 0.6, c.trim);
  // Three droppers behind it
  for (const x of [-17, -10, -3]) {
    g.box(x, 1, -30.4, 4.4, 1, 4.4, c.dark);
    g.box(x, 2, -30.4, 3, 7, 3, c.body);
    g.box(x, 4, -28.8, 2, 0.5, 0.3, c.light, { material: NEON });
    g.box(x, 5.2, -28.8, 2, 0.5, 0.3, c.light, { material: NEON });
    g.box(x, 9, -28.2, 4.2, 2.4, 8, c.body, { round: 0.3 });
    g.box(x, 9.8, -28.2, 4.5, 0.8, 8.3, c.trim, { round: 0.2 });
    g.tube(x, 7.2, -24.2, 2.6, 1.8, c.dark, { taper: 1.35 });
    g.tube(x, 7, -24.2, 1.9, 0.3, c.ore, { material: NEON });
    g.tube(x, 11.4, -29.6, 2.4, 1.6, c.glass, { material: GLASS });
    g.tube(x, 13, -29.6, 2.7, 0.4, c.trim);
  }
  // The gate that makes it worth more
  for (const s of [-1, 1]) {
    g.box(5, 1, -24 + s * 3.6, 2.4, 6.6, 1.6, c.body, { round: 0.25 });
    g.box(5, 2.6, -24 + s * 2.7, 1.2, 4, 0.3, GREEN, { material: NEON });
  }
  g.box(5, 7.4, -24, 3, 2, 9.4, c.trim, { round: 0.3 });
  g.box(6.55, 7.9, -24, 0.2, 1, 6.4, GREEN, { material: NEON });
  g.box(3.45, 7.9, -24, 0.2, 1, 6.4, GREEN, { material: NEON });
  // Where it all ends as money
  g.box(18.6, 1, -24, 9, 1.4, 9, c.dark);
  g.box(18.6, 2.4, -24, 8, 7, 8, c.body, { round: 0.3 });
  g.box(18.6, 9.4, -24, 9, 1.2, 9, c.trim, { round: 0.3 });
  g.box(14.5, 2.4, -24, 0.4, 3.6, 4.4, "#14161c");
  g.box(18.6, 4, -19.9, 5, 3.6, 0.4, c.light, { material: NEON, round: 0.2 });
  for (const x of [-1.4, 0, 1.4]) g.box(18.6 + x, 3.6, -19.7, 0.35, 4.4, 0.4, c.dark);
  g.tube(20.6, 10.4, -26, 3, 6, c.metal), g.tube(20.6, 13.4, -26, 3.4, 1, c.trim), g.tube(20.6, 16.2, -26, 3.6, 0.8, c.dark);
  // The house of the base
  for (const x of [-22, -7.5, 7.5, 22]) g.box(x, 1, -38, 2, 12, 2, c.body, { round: 0.25 }), g.box(x, 1, -38, 2.8, 1.2, 2.8, c.dark);
  g.box(0, 1, -47.6, 46, 12, 1.4, c.house), g.box(-22.4, 1, -42.6, 1.4, 12, 9, c.house), g.box(22.4, 1, -42.6, 1.4, 12, 9, c.house);
  for (const x of [-14.7, 0, 14.7]) {
    g.box(x, 1.4, -42.4, 7, 0.8, 5, c.trim, { round: 0.2 });
    g.tube(x, 2.2, -42.4, 3.2, 0.7, c.light, { material: NEON });
    g.box(x, 8, -46.7, 8, 3, 0.4, c.glass, { material: GLASS });
  }
  g.box(0, 13, -42.6, 49, 1.6, 13, c.roof, { round: 0.3 });
  g.box(0, 13.4, -36, 49.4, 0.8, 0.4, c.light, { material: NEON });
  g.box(0, 14.6, -37.4, 24, 5.4, 1.6, c.dark, { round: 0.5 });
  g.box(0, 15.1, -36.6, 22.8, 4.4, 0.5, c.trim, { round: 0.4 });
  g.text(0, 17.3, -36, 3.4, [de ? "DEINE BASIS" : "YOUR BASE", WHITE]);
  // Buttons to buy, that is how a tycoon grows
  for (const [x, color, name, price] of [[-22, "#35c94a", de ? "Abholen" : "Collect", "$4.2K"], [-10.5, "#ff4d4d", "Dropper 4", "$750"], [11.5, "#ff4d4d", "Upgrader", "$2.5K"], [20, "#ffb52e", de ? "2. Etage" : "2nd floor", "$9K"]] as const) {
    g.tube(x, 1, -17.8, 4.4, 0.5, c.dark), g.tube(x, 1.3, -17.8, 3.7, 0.5, color, { round: 0.2 });
    g.text(x, 5, -17.8, 2.5, [name, WHITE], [price, name === "Dropper 4" || name === "Upgrader" ? "#8dff6a" : GOLD]);
  }
  // The pad the player stands on
  g.box(0, 0, 9, 8, 0.4, 8, c.dark, { round: 0.2 });

  // A stall with a striped roof
  const s = b.group(-31, 0, -3, 38, 2);
  s.box(0, 0, 0, 13, 0.6, 9, c.plot, { material: STUDS });
  s.box(0, 0.6, 2.4, 12, 3.4, 2.4, c.fence, { material: WOOD }), s.box(0, 4, 2.4, 12.8, 0.6, 3.2, c.post, { material: WOOD });
  for (const x of [-6, 6]) for (const z of [-3.6, 3.6]) s.box(x, 0.6, z, 0.9, 9, 0.9, c.post, { material: WOOD });
  s.box(0, 0.6, -3.8, 12, 8, 0.6, c.fence, { material: WOOD });
  for (let i = 0; i < 7; i++) {
    s.box(-6 + i * 2, 9.6, 0.4, 2.02, 0.6, 10.4, c.awning[i % 2], { x: 13, round: 0.1 });
    s.box(-6 + i * 2, 7.1, 5.4, 2.02, 1.7, 0.4, c.awning[i % 2], { round: 0.2 });
  }
  for (const [x, color] of [[-4, "#ff5d8f"], [-1.4, "#46c8ff"], [1.4, "#ffd23f"], [4, "#8f6bff"]] as const) s.add("ball", [x, 5.4, 2.4], [1.5, 1.9, 1.5], color), s.tube(x, 4.6, 2.4, 1.2, 0.3, WHITE);
  s.text(0, 14, 2, 3.4, ["Shop", GOLD]);

  // A pen for what the player collects
  const p = b.group(33, 0, -2, -24, 2);
  for (const [x, z, long, y] of [[0, -9, 20, 0], [-10, 0, 18, 90], [10, 0, 18, 90], [-6.5, 9, 7, 0], [6.5, 9, 7, 0]]) {
    for (const h of [1.2, 2.9]) p.box(x, h, z, long, 0.9, 0.5, c.fence, { material: WOOD, y });
    for (let i = 0; i <= long / 6; i++) {
      const o = -long / 2 + (i * long) / Math.floor(long / 6);
      p.box(y ? x : x + o, 0, y ? z + o : z, 1.2, 4.8, 1.2, c.post, { material: WOOD });
    }
  }
  // The ranking
  const r = b.group(34, 0, -24, -34, 2);
  r.box(-5, 0, 0, 1, 13, 1, c.dark), r.box(5, 0, 0, 1, 13, 1, c.dark), r.box(0, 4, 0.2, 12, 10, 0.8, c.dark, { round: 0.4 }), r.box(0, 12, 0.5, 12.4, 2.4, 1, c.trim, { round: 0.4 });
  for (let i = 0; i < 5; i++) r.box(0, 10.2 - i * 1.4, 0.65, 10.8, 1.1, 0.2, i ? "#39414f" : "#c98f1c", { round: 0.05 }), r.box(3.6, 10.45 - i * 1.4, 0.75, 2.4, 0.5, 0.2, "#7dff4a", { round: 0.05 }), r.box(-3 + (i % 2) * 0.4, 10.45 - i * 1.4, 0.75, 3.2 + (i % 2), 0.5, 0.2, WHITE, { round: 0.05 });
  r.text(0, 13.2, 1.6, 1.9, [de ? "Reichste Spieler" : "Richest players", WHITE]);
  // Neighbours: smaller, in their own colours
  for (const [x, z, yaw, col, name] of [[-58, -34, 50, "#e8553f", ""], [60, -40, -50, "#3f8cff", "Lena"], [-60, 2, 90, "#ffb52e", ""]] as const) {
    const n = b.group(x, 0, z, yaw, 2);
    n.box(0, 0, 0, 26, 0.8, 20, c.plot, { material: STUDS });
    for (const px of [-11, 11]) for (const pz of [-8, 4]) n.box(px, 0.8, pz, 1.6, 9, 1.6, WHITE);
    n.box(0, 0.8, -8.6, 24, 9, 1, col), n.box(0, 9.8, -2, 26, 1.4, 15, col, { round: 0.3 });
    n.box(0, 1, 2, 18, 1.4, 3, c.dark), n.box(0, 2.4, 2, 18, 0.2, 2.2, c.belt);
    for (const px of [-6, 0]) n.box(px, 0.8, -3, 2.4, 6, 2.4, "#dfe5ee"), n.box(px, 6, -1, 2.8, 1.4, 5, col);
    if (name) n.text(0, 14, 5, 2.4, [name, WHITE]);
  }
}

function space(b: Builder, de: boolean): Look {
  game(b, { field: "#a39cce", wall: ["#5d52a0", "#675bae", "#534892"], top: "#8d83cf", plot: "#c4cbe0", edge: "#4b5270", carpet: "#3d7bff", carpetEdge: "#ffffff",
    metal: "#aab3c8", dark: "#30364a", body: "#f3f6fc", trim: "#ff8a2b", belt: "#1d212c", ore: "#6bff4a", light: "#59e2ff", fence: "#dfe5f2", post: "#5f6a8c", awning: ["#ff8a2b", "#ffffff"], house: "#dbe1ee", roof: "#4b5270", glass: "#6fd2ff" }, de);
  // A rocket ready to start
  const r = b.group(-44, 0, -52, 20);
  r.tube(0, 0, 0, 20, 1.2, "#4b5270", { material: PLAIN }), r.tube(0, 1.2, 0, 15, 0.6, "#ffb52e");
  for (const a of [0, 90, 180, 270]) r.group(0, 0, 0, a).add("wedge", [0, 6.6, 6], [1.2, 9, 6], "#ff5a3c", { y: 0 });
  r.tube(0, 3, 0, 5, 3, "#30364a", { taper: 0.7 }), r.tube(0, 5, 0, 8.4, 20, "#f7f9fe"), r.tube(0, 8, 0, 8.7, 2, "#ff8a2b"), r.tube(0, 22, 0, 8.7, 2, "#ff8a2b"), r.tube(0, 25, 0, 8.4, 9, "#ff5a3c", { taper: 0.06 });
  r.add("tube", [0, 17, 4], [4, 1, 4], "#30364a", { x: 90 }), r.add("tube", [0, 17, 4.3], [2.9, 1, 2.9], "#7fe3ff", { x: 90, material: GLASS });
  // Glass domes
  for (const [x, z, w] of [[46, -58, 26], [64, -12, 17]]) {
    const d = b.group(x, 0, z);
    d.tube(0, 0, 0, w + 2, 2, "#dbe1ee"), d.tube(0, 2, 0, w + 0.6, 0.7, "#59e2ff", { material: NEON }), d.ball(0, 2, 0, w, "#7fc4ff", { material: GLASS });
    for (const a of [0, 60, 120]) d.add("tube", [0, 2, 0], [w + 0.5, 0.7, w + 0.5], "#ffffff", { y: a, x: 90 });
    d.tube(0, w / 2 + 1.6, 0, 3, 1, "#ffffff"), d.tube(0, w / 2 + 2, 0, 0.5, 5, "#aab3c8"), d.ball(0, w / 2 + 7, 0, 1.2, "#ff5a3c", { material: NEON });
  }
  const crystals = (x: number, z: number, s: number, color: string) => {
    const g = b.group(x, 0, z, x * 7);
    for (const [dx, dz, h, w, tx, tz] of [[0, 0, 7, 2, 0, 0], [1.6, 0.4, 4.6, 1.5, 4, -16], [-1.5, 0.7, 4, 1.4, 6, 18], [0.3, 1.6, 3, 1.2, 20, 0], [-0.4, -1.4, 4.4, 1.5, -14, 5]]) {
      g.box(dx * s, -0.4, dz * s, w * s, h * s * 0.7, w * s, color, { material: NEON, x: tx, z: tz, y: dx * 40, round: 0.05 });
      g.add("block", [(dx - Math.sin((tz * Math.PI) / 180) * h * 0.5) * s, h * s * 0.84, (dz + Math.sin((tx * Math.PI) / 180) * h * 0.5) * s], [w * s, h * s * 0.32, w * s], color, { material: NEON, x: tx, z: tz, y: dx * 40, taper: 0.05, round: 0.02 });
    }
  };
  crystals(-18, 9, 0.75, "#58f0ff"), crystals(-48, -18, 1.4, "#c86bff"), crystals(22, 13, 0.6, "#c86bff"), crystals(48, 12, 1.2, "#58f0ff"), crystals(38, -44, 1.5, "#c86bff"), crystals(-34, -34, 1, "#58f0ff");
  // Craters
  for (const [x, z, w] of [[-22, 20, 9], [20, 24, 11], [-46, 16, 14], [52, -4, 12]]) {
    const g = b.group(x, 0, z);
    for (let i = 0; i < 14; i++) g.group(0, 0, 0, (i / 14) * 360).rock(0, 0.1, w / 2, w * 0.3, 1.5 + b.rnd() * 0.8, w * 0.2, ["#a59ce0", "#9b91d8"], { y: 0 });
    g.tube(0, 0, 0, w * 0.95, 0.08, "#6b60ad", { round: 0.02 });
  }
  for (let i = 0; i < 18; i++) {
    const s = b.within(3, 9);
    b.rock(b.within(-78, 78), 18, -80 + b.within(-3, 3), s * 1.5, s, s * 1.3, ["#7a6fc0", "#675bae"]);
  }
  // A lunar car
  const v = b.group(17, 0, 3, -36);
  for (const x of [-2.6, 2.6]) for (const z of [-3.4, 0, 3.4]) v.add("tube", [x, 1.2, z], [2.4, 1.2, 2.4], "#23283a", { z: 90 }), v.add("tube", [x * 1.13, 1.2, z], [1.2, 0.9, 1.2], "#ff8a2b", { z: 90 });
  v.box(0, 1.7, 0, 4.6, 1, 9.4, "#f3f6fc", { round: 0.3 }), v.box(0, 2.7, 2.4, 4, 0.5, 3.4, "#ff8a2b"), v.box(0, 2.7, -0.4, 3.6, 1.3, 1.2, "#30364a", { round: 0.3 }), v.box(0, 3.4, -1.2, 3.6, 2, 0.7, "#30364a", { round: 0.3 });
  v.tube(-1.6, 2.7, -3.8, 0.2, 3.6, "#aab3c8"), v.box(-0.9, 5.2, -3.8, 1.4, 1, 0.1, "#8cf03a", { round: 0.02 });
  for (const x of [-1.4, 1.4]) v.ball(x, 2.3, 4.8, 0.9, "#fff3b8", { material: NEON });
  // Sky: a planet with its ring, a moon
  const o = b.group(0, 0, 0, 0, 1);
  o.ball(58, 47, -170, 42, "#ff9f5e"), o.add("tube", [58, 47, -170], [84, 0.6, 84], "#ffd9a8", { x: 16, z: 20, round: 0 }), o.add("ball", [58, 47, -170], [42.8, 10, 42.8], "#f07f45", { x: 16, z: 20 }), o.ball(-10, 52, -170, 12, "#9fe8ff");
  for (const [x, y, z, s] of [[-26, 30, -52, 5], [10, 36, -66, 4], [34, 31, -36, 3.4], [-56, 34, -40, 6]]) b.rock(x, y, z, s * 1.4, s, s * 1.2, ["#7a6fc0", "#8d83cf"], { motion: FLOAT });
  return { sun: "#fff1df", ambient: "#9a9bea", ground: "#6a60b0", skyTop: "#070516", skyLow: "#3b2a8c", fog: [90, 330], cargo: "#6bff4a", kind: 0, crew: [["#ff8a2b", "#f3f6fc"], ["#3d7bff", "#dfe5f2"], ["#e24bd0", "#30364a"]] };
}

function ocean(b: Builder, de: boolean): Look {
  game(b, { field: "#f0d08a", wall: ["#2b8fa6", "#35a0b5", "#247f96"], top: "#f0d08a", plot: "#e9f3f5", edge: "#1d6f88", carpet: "#ff6f61", carpetEdge: "#fff3d6",
    metal: "#c9d8dc", dark: "#1b4e63", body: "#ffd23f", trim: "#ff6f4d", belt: "#133442", ore: "#eafcff", light: "#7ffcff", fence: "#c98d55", post: "#8a5a35", awning: ["#17b8c4", "#ffffff"], house: "#bfeef0", roof: "#ff6f4d", glass: "#8ff3ff" }, de);
  // Branching corals
  const coral = (x: number, z: number, s: number, color: string[]) => {
    const g = b.group(x, 0, z, x * 13 + z * 5);
    const arm = (px: number, py: number, pz: number, long: number, wide: number, tx: number, tz: number, deep: number) => {
      g.add("tube", [px - Math.sin(tz) * long * 0.5, py + Math.cos(tz) * Math.cos(tx) * long * 0.5, pz + Math.sin(tx) * long * 0.5], [wide, long + wide * 0.4, wide], color, { x: (tx * 180) / Math.PI, z: (tz * 180) / Math.PI, taper: 0.8, round: wide * 0.3 });
      const [ex, ey, ez] = [px - Math.sin(tz) * long, py + Math.cos(tz) * Math.cos(tx) * long, pz + Math.sin(tx) * long];
      if (!deep) return g.ball(ex, ey, ez, wide * 1.25, color);
      for (const k of [-1, 1]) arm(ex, ey, ez, long * 0.72, wide * 0.76, tx + k * g.within(0.1, 0.4), tz + k * g.within(0.35, 0.6), deep - 1);
    };
    for (const k of [-1, 0, 1]) arm(k * s * 0.5, -0.3, 0, s * (k ? 1.7 : 2.4), s * 0.72, k * 0.2, -k * 0.42, 2);
  };
  const pink = ["#ff6fa8", "#ff86b7"], orange = ["#ff8f3f", "#ffa257"], purple = ["#a26bff", "#b583ff"], red = ["#ff5757", "#ff6d6d"];
  coral(-18, 9, 1, pink), coral(22, 12, 0.95, orange), coral(-47, -20, 2, purple), coral(-36, -36, 1.9, orange), coral(40, -44, 2.2, pink), coral(50, 8, 1.8, red), coral(-46, 18, 1.7, pink), coral(64, -20, 2.4, purple), coral(-70, -58, 3, red);
  // Fans and brain corals
  for (const [x, z, w, color] of [[-24, 14, 3.4, "#b06bff"], [17, 17, 3, "#ff6fa8"], [-40, -10, 4.4, "#ff8f3f"], [45, -12, 5, "#38d6b0"], [30, -52, 7, "#ffd23f"], [-28, -58, 8, "#ff6fa8"]] as const) b.add("ball", [x, 0.4, z], [w, w * 0.8, w], color), b.add("ball", [x + w * 0.6, 0.2, z + w * 0.3], [w * 0.6, w * 0.5, w * 0.6], color);
  const kelp = (x: number, z: number, h: number) => {
    for (let i = 0; i < h; i++) {
      const lean = Math.sin(i * 0.9 + x) * 0.5;
      b.add("block", [x + lean, i * 2.2 + 1, z], [1.5, 2.6, 0.4], ["#2fae5e", "#3cc26c"], { motion: SWAY, phase: (x * 0.137 + 9) % 1, z: Math.cos(i * 0.9 + x) * 12, round: 0.18 });
      b.add("block", [x + lean + (i % 2 ? 1.3 : -1.3), i * 2.2 + 1.6, z], [2, 0.9, 0.3], "#62da7f", { motion: SWAY, phase: (x * 0.137 + 9) % 1, z: i % 2 ? 28 : -28, round: 0.14 });
    }
  };
  for (const [x, z, h] of [[-52, -44, 11], [-49, -47, 8], [-30, -62, 12], [28, -62, 13], [32, -60, 9], [56, -50, 12], [70, 6, 10], [-68, 20, 9], [-20, 18, 3], [26, 17, 3], [43, 2, 6], [-42, 4, 6]]) kelp(x, z, h);
  // A submarine hangs over the base
  const s = b.group(-34, 27, -46, 18);
  const more: More = { motion: FLOAT, phase: 0.2 };
  s.add("ball", [0, 0, 0], [26, 12, 12], "#ffd23f", more), s.add("tube", [-9, 0, 0], [11.2, 1.6, 11.2], "#ff6f4d", { ...more, z: 90 }), s.add("tube", [8, 0, 0], [11.4, 1.6, 11.4], "#ff6f4d", { ...more, z: 90 });
  s.tube(0, 5, 0, 6, 4, "#ffd23f", more), s.tube(0, 8.6, 0, 6.6, 0.9, "#ff6f4d", more), s.tube(1, 9, 0, 0.7, 4, "#1b4e63", more), s.box(1.8, 12.4, 0, 2.4, 0.9, 0.9, "#1b4e63", more);
  for (const x of [-5, 0, 5]) s.add("tube", [x, 0.8, 5.5], [3.4, 1, 3.4], "#1b4e63", { ...more, x: 90 }), s.add("tube", [x, 0.8, 5.8], [2.4, 1, 2.4], "#b8fbff", { ...more, x: 90, material: NEON });
  s.box(-14, -0.4, 0, 1, 0.9, 9, "#1b4e63", more), s.box(-14, -4.4, 0, 1, 9, 0.9, "#1b4e63", more);
  // A chest of gold and an anchor
  const c = b.group(18, 0, 4, -30);
  c.box(0, 0, 0, 6, 3, 4, "#9a6236", { material: WOOD }), c.add("block", [0, 4.4, -2], [6, 1.2, 4], "#9a6236", { material: WOOD, x: -62 });
  for (const x of [-2.4, 2.4]) c.box(x, -0.05, 0, 0.7, 3.2, 4.3, GOLD);
  for (let i = 0; i < 16; i++) c.add("tube", [c.within(-2.3, 2.3), 3.1 + c.rnd() * 0.5, c.within(-1.4, 1.4)], [1.1, 0.3, 1.1], "#ffcf33", { x: c.within(-40, 40), z: c.within(-40, 40) });
  // A sunken ruin behind
  const t = b.group(48, 0, -60, -16);
  for (const x of [-12, -4, 4, 12]) t.tube(x, 0, 0, 3.6, 16, "#d8f1ee"), t.box(x, 0, 0, 5, 1.4, 5, "#bfe3e0"), t.box(x, 16, 0, 5, 1.4, 5, "#bfe3e0");
  t.box(0, 17.4, 0, 31, 2.4, 6, "#d8f1ee"), t.add("block", [0, 22, 0], [31, 5, 5], "#c9ece8", { taper: 0.1 });
  for (let i = 0; i < 16; i++) b.rock(b.within(-78, 78), 18, -80 + b.within(-3, 3), b.within(5, 13), b.within(4, 9), b.within(5, 10), ["#35a0b5", "#ff86b7", "#48b7c6"]);
  return { sun: "#fff4dc", ambient: "#79d8e8", ground: "#e2c98e", skyTop: "#0b74b5", skyLow: "#36c6d8", fog: [62, 250], cargo: "#f2feff", kind: 1, crew: [["#ff6f4d", "#1b4e63"], ["#17b8c4", "#23344a"], ["#ffd23f", "#8a4bd6"]] };
}

function jungle(b: Builder, de: boolean): Look {
  game(b, { field: "#5cc93c", wall: ["#a06a3e", "#ad764a", "#935f36"], top: "#5cc93c", plot: "#d9c79c", edge: "#8a5a32", carpet: "#e8433f", carpetEdge: "#ffd23f",
    metal: "#b9b39c", dark: "#54382a", body: "#e9dfc3", trim: "#f0a92b", belt: "#33241c", ore: "#ffc62e", light: "#ffb43a", fence: "#b9763f", post: "#7a4a28", awning: ["#ff5148", "#ffffff"], house: "#cdbb8f", roof: "#3f9a45", glass: "#9fe6ff" }, de);
  const leaf = ["#2f9e3c", "#38ad42", "#279036"], light = ["#4fc24a", "#5cd052"];
  const top = b.group(0, 0, 0, 0, 1);
  // Grass hangs over the walls
  for (const [x, z, w, d] of [[0, -84, 200, 15], [-88, -10, 15, 190], [88, -10, 15, 190]]) top.box(x, 17.4, z, w, 1.6, d, "#5cc93c", { material: STUDS });
  for (let i = 0; i < 30; i++) top.box(-86 + i * 6, 17.6 - b.within(1.5, 4.5), -76.7, 5.8, 5, 1, ["#5cc93c", "#55bd37"], { round: 0.1 });
  const tree = (x: number, y: number, z: number, h: number, w: number) => {
    const g = b.group(x, y, z, x * 11);
    g.tube(0, 0, 0, w * 0.24, h * 0.62, "#8a5a35", { taper: 0.75 }), g.tube(0, h * 0.5, 0, w * 0.18, h * 0.4, "#8a5a35", { taper: 0.8 });
    for (const a of [20, 140, 260]) g.group(0, 0, 0, a).add("wedge", [0, h * 0.06, w * 0.17], [w * 0.09, h * 0.12, w * 0.2], "#7b4e2c");
    const sway: More = { motion: SWAY, phase: (x * 0.13 + 9) % 1 };
    g.rock(0, h * 0.86, 0, w * 1.02, w * 0.46, w * 1.02, leaf, sway), g.rock(w * 0.3, h * 0.76, w * 0.2, w * 0.66, w * 0.34, w * 0.66, leaf, sway), g.rock(-w * 0.32, h * 0.8, w * 0.1, w * 0.62, w * 0.32, w * 0.62, light, sway);
    g.rock(0.1 * w, h * 0.78, -w * 0.33, w * 0.6, w * 0.3, w * 0.6, leaf, sway), g.rock(0, h * 0.86 + w * 0.2, 0, w * 0.6, w * 0.34, w * 0.6, light, sway);
  };
  const palm = (x: number, y: number, z: number, h: number, lean: number) => {
    const g = b.group(x, y, z, x * 17);
    let px = 0, py = 0;
    for (let i = 0; i < 7; i++) {
      const a = (lean * i) / 7;
      g.add("tube", [px, py + h / 14, 0], [1.7 - i * 0.1, h / 7 + 0.3, 1.7 - i * 0.1], i % 2 ? "#a8733f" : "#96643a", { z: (-a * 180) / Math.PI, taper: 0.86 });
      px += Math.sin(a) * (h / 7), py += Math.cos(a) * (h / 7);
    }
    const crown = g.group(px, py, 0);
    for (let i = 0; i < 8; i++) {
      const f = crown.group(0, 0, 0, i * 45 + 10);
      for (const [d, y2, tilt, w] of [[1.8, 0.5, -8, 1.5], [4.6, -0.3, 24, 2], [7, -2.1, 48, 1.3]]) f.add("block", [0, y2, d], [w, 0.28, 3.4], i % 2 ? leaf : light, { x: tilt, motion: SWAY, phase: (x * 0.13 + 9) % 1, round: 0.12 });
    }
    for (const [dx, dz] of [[0.8, 0.4], [-0.6, 0.7], [0, -0.9]]) crown.ball(dx, -0.8, dz, 1.3, "#7a4a28");
  };
  tree(-46, 0, -18, 25, 18), tree(-33, 0, -58, 30, 22), tree(42, 0, -52, 28, 20), tree(56, 0, 6, 24, 18), tree(-60, 0, 22, 25, 18), tree(70, 0, -24, 27, 19), tree(-68, 0, -14, 26, 18);
  for (let i = 0; i < 13; i++) tree(-82 + i * 13.5, 18, -83 + b.within(-2, 2), b.within(13, 20), b.within(10, 15));
  for (const [x, z] of [[-86, -50], [-86, -26], [-86, 0], [86, -56], [86, -34], [86, -8]]) tree(x, 18, z, b.within(13, 19), b.within(11, 15));
  palm(-46, 0, 2, 17, 0.45), palm(47, 0, -16, 19, -0.4), palm(-31, 0, -24, 19, -0.35), palm(30, 0, -33, 20, 0.3), palm(-52, 0, -26, 20, 0.3);
  // A temple behind the wall of trees
  const t = b.group(6, 0, -68, 0);
  for (let i = 0; i < 6; i++) t.box(0, i * 4.4, -4, 44 - i * 6.4, 4.4, 20 - i * 1.6, ["#c9bd98", "#bfb38e"], { material: STUDS, round: 0.2 }), t.box(0, i * 4.4 + 3.6, -3.7, 44.6 - i * 6.4, 1, 20.4 - i * 1.6, i % 2 ? "#6fbf4a" : "#d8cda9", { round: 0.2 });
  t.box(0, 26.4, -5, 11, 9, 9, "#c9bd98", { round: 0.2 }), t.box(0, 35.4, -5, 14, 1.6, 12, "#f0a92b", { round: 0.3 }), t.box(0, 26.4, -0.4, 5, 6.6, 0.6, "#2a1c14"), t.box(0, 26.8, -0.1, 3.4, 4.6, 0.4, "#ffb43a", { material: NEON });
  // Water falls from the left wall into a pond
  const w = b.group(-62, 0, -66, 24);
  w.box(0, 0, -4, 24, 24, 9, ["#8f8a78"], { material: STUDS }), w.box(-9, 0, 2, 6, 17, 6, "#9c9784", { material: STUDS }), w.box(9, 0, 2, 6, 11, 6, "#857f6d", { material: STUDS });
  w.box(0, 0, 1.4, 9, 23.6, 1.4, "#5fd0ff", { material: WATER, round: 0.3 }), w.box(0, 22.6, -3, 9, 1.4, 9.6, "#5fd0ff", { material: WATER });
  w.tube(0, 0, 8, 25, 0.35, "#4cc4f5", { material: WATER, round: 0.05 });
  for (let i = 0; i < 13; i++) w.group(0, 0, 8, i * 27.7).rock(0, 0.4, 12.6, 4, 2.6, 3, ["#a09a86", "#8f8a78"]);
  for (let i = 0; i < 7; i++) w.ball(-3.6 + i * 1.2, 0.7, 2.8, 1.8, "#f1fdff", { motion: FLOAT });
  // Bushes, flowers, stones
  for (const [x, z, s] of [[-14.5, 13, 1.1], [15, 15, 1.2], [-25, 6, 1.5], [-24, -12, 1.2], [46, 16, 2], [-50, -4, 2], [33, 14, 1.3]]) b.rock(x, s * 0.9, z, 4 * s, 2.8 * s, 3.6 * s, leaf, { motion: SWAY }), b.rock(x + 1.7 * s, s * 0.6, z + 0.8 * s, 2.7 * s, 2 * s, 2.7 * s, light, { motion: SWAY });
  for (let i = 0; i < 46; i++) {
    const [x, z] = [b.within(-60, 60), b.within(-12, 24)];
    if (Math.abs(x) < 7 || (x > 20 && x < 46 && z < 9) || (x < -20 && x > -42 && z < 6)) continue;
    b.tube(x, 0, z, 0.22, 1.2, "#38ad42", { motion: SWAY }), b.add("ball", [x, 1.4, z], [1, 0.6, 1], ["#ff6fa8", "#ffffff", "#ffd23f", "#ff8f3f"], { motion: SWAY }), b.ball(x, 1.62, z, 0.4, "#ffd23f", { motion: SWAY });
  }
  for (const [x, z] of [[-7.4, -11], [7.4, -11]]) b.tube(x, 0, z, 0.9, 5, "#7a4a28", { taper: 1.2 }), b.tube(x, 5, z, 1.7, 0.8, "#54382a", { taper: 1.3 }), b.add("block", [x, 6.8, z], [1.1, 2.2, 1.1], "#ff9a2e", { material: NEON, taper: 0.15, motion: SPIN }), b.add("block", [x, 6.4, z], [0.7, 1.4, 0.7], "#ffe36b", { material: NEON, taper: 0.2, motion: SPIN });
  return { sun: "#fff2d2", ambient: "#a9d4ff", ground: "#7fc05a", skyTop: "#1f86ee", skyLow: "#a8e0ff", fog: [110, 420], cargo: "#ffc62e", kind: 2, crew: [["#c98d4b", "#5b6b3a"], ["#e8433f", "#3a4a63"], ["#3f8cff", "#cbb78a"]] };
}

export function themes(de: boolean): Theme[] {
  return [space, ocean, jungle].map((make) => {
    const b = new Builder();
    const look = make(b, de);
    return { parts: b.parts, labels: b.labels, look };
  });
}
