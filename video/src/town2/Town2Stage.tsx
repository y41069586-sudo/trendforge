/**
 * 3D stage for "In this town… the music never stops" (Part 2 of the town series).
 *
 * A big bright block town in a valley: a round plaza with a speaker totem, a
 * clock tower, hundreds of houses, streets lined with speakers, and a huge
 * mountain behind it with a sleeping face. Thousands of tiny people dance in
 * the plaza and the streets. When the power goes out the town freezes, the
 * mountain cracks, its eyes open, everyone runs, the hero dances alone and the
 * giant (our purple one from Part 1, now with two eyes) stands up and dances
 * with him.
 *
 * Built for wide, far-away shots of the whole town as well as close-ups.
 * Instanced meshes keep the crowd and the town light; the Blender exporter
 * bakes them (static per instance), so the crowd moves in groups.
 *
 * Own shapes and story, no Roblox meshes, textures or logos.
 */
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { UNIT, canvasTexture, drawFace, tileTexture, useMaterials } from "../three/Stage3D";
import { INOUT, LeoFigure, NpcFigure, REST, bounce, ez, ezio, lerp, mirror, mixRig, rand, smooth, useNpcMats, walkPose, withKnees, type Arm, type NpcMats, type Rig } from "../dance/DanceStage";
import { ChefHat, G_IDLE, GiantFigure, asG, gmix, stompClap, useGiantMats, useProps, type GRig } from "../monster/MonsterStage";
import {
  BREAKS,
  BREAK_END,
  END,
  T_BAKER,
  T_BREAK,
  T_CRACK,
  T_DANCED,
  T_DIDNT,
  T_EYES,
  T_FROZE,
  T_GRANDMA,
  T_HUM,
  T_MAYOR,
  T_MONSTER,
  T_MOUNTAIN,
  T_NEVER,
  T_NIGHT,
  T_NOW,
  T_OUT,
  T_PARTNER,
  T_POWER,
  T_RAN,
  T_SILENCE,
  T_SPEAKER,
  T_STOOD,
  T_STOPS,
  T_TALLER,
  T_WAKES,
  T_WITH,
  breakBeat,
  breakEnd,
  inBreak,
} from "./timing";

const W = 1080;
const H = 1920;
export type V3 = [number, number, number];

/* ================================================================ layout */

const D2R = Math.PI / 180;
const polar = (a: number, r: number, y = 0): V3 => [Math.sin(a * D2R) * r, y, Math.cos(a * D2R) * r];
const yawTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dist2 = (a: number, b: number, x: number, z: number) => Math.hypot(a - x, b - z);
const O: V3 = [0, 0, 0];

export const PLAZA_R = 56;
export const HS: V3 = [18, 0, 14]; // hero spot (off to the side, so the totem never hides the giant behind him)
export const TOWER: V3 = polar(-150, 70); // clock tower, in the plaza ring
const TOWER_YAW = yawTo(TOWER, O);
const TOWER_H = 56;
/** Clock face centre (world), on the side facing the plaza. */
export const CLOCK: V3 = add(TOWER, [Math.sin(TOWER_YAW) * 7.3, 47, Math.cos(TOWER_YAW) * 7.3]);

export const BAKER: V3 = polar(-36, 57);
export const HALL_A = 55;
export const MAYOR: V3 = polar(HALL_A, 56.6, 11.6);
export const GRANDMA: V3 = polar(125, 57.5);
const CHAIR: V3 = polar(129.5, 57.8);
export const TRANSFORMER: V3 = [-10, 12.5, 54];

/** The giant: where it stands once up (feet), and its scale. */
export const GP: V3 = [12, 0, -188];
export const GS = 14;
export const GIANT_HEAD: V3 = [GP[0], 116, GP[2] + 38];

/* mountain: a heightfield behind the town */
const MZ = -470;
export function mountainH(x: number, z: number) {
  const dx = x / 1.15;
  const dz = (z - MZ) / 0.85;
  const r = Math.hypot(dx, dz);
  let h = 320 * Math.pow(Math.max(0, 1 - r / 270), 1.3);
  const peaks: [number, number, number, number][] = [
    [-235, -540, 175, 175],
    [250, -560, 200, 185],
    [-430, -660, 150, 220],
    [450, -690, 165, 230],
    [-40, -720, 240, 220],
  ];
  for (const [cx, cz, hh, rr] of peaks) h = Math.max(h, hh * Math.pow(Math.max(0, 1 - Math.hypot(x - cx, z - cz) / rr), 1.35));
  if (h <= 0) return 0;
  const n = Math.sin(x * 0.045 + z * 0.02) * Math.cos(z * 0.05 - x * 0.013) + 0.5 * Math.sin(x * 0.11 + 1.3) * Math.sin(z * 0.09 + 0.4);
  return h + n * 9 * Math.min(1, h / 40);
}
/** z on the front slope where the mountain is h tall at x. */
function surfaceZ(x: number, h: number) {
  let lo = MZ;
  let hi = -150;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (mountainH(x, m) > h) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
function surfNormal(x: number, z: number) {
  const e = 4;
  const dx = (mountainH(x + e, z) - mountainH(x - e, z)) / (2 * e);
  const dz = (mountainH(x, z + e) - mountainH(x, z - e)) / (2 * e);
  return new THREE.Vector3(-dx, 1, -dz).normalize();
}

/* the face on the front slope */
const FACE_H = 178;
export const FACE: V3 = [0, FACE_H, surfaceZ(0, FACE_H)];
const FACE_N = surfNormal(FACE[0], FACE[2]);
const FACE_Q = (() => {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...FACE).add(FACE_N), new THREE.Vector3(...FACE), new THREE.Vector3(0, 1, 0));
  return new THREE.Quaternion().setFromRotationMatrix(m);
})();
/** Face-local point (x right, y up the slope, z out of the rock) to world. */
export function faceWorld(p: V3): V3 {
  const v = new THREE.Vector3(...p).applyQuaternion(FACE_Q).add(new THREE.Vector3(...FACE));
  return [v.x, v.y, v.z];
}
export const EYES_W: V3 = faceWorld([0, 6, 2]);
const EYE_L: V3 = faceWorld([-30, 6, 2]);
const EYE_R: V3 = faceWorld([30, 6, 2]);

/* ================================================================= music */

const BED = 0.325; // seconds per beat of the speaker song (break 1's groove)
type Style = "bed" | "b1" | "b2" | "b3" | "b4";
const STYLES: Style[] = ["b1", "b2", "b3", "b4"];
/** Segments where the speaker song plays under the voice (start = loop anchor). */
export const BED_SEGS: [number, number][] = [
  [0, BREAKS[0].start],
  [breakEnd(0), BREAKS[1].start],
  [breakEnd(1), T_POWER],
  [T_WITH, BREAKS[3].start],
  [breakEnd(3), END + 1],
];
export function clock(t: number): { bp: number; style: Style; on: boolean; t0: number } {
  for (let i = 0; i < 4; i++) if (inBreak(t, i)) return { bp: breakBeat(t, i), style: STYLES[i], on: true, t0: BREAKS[i].start };
  for (const [a, b] of BED_SEGS) if (t >= a && t < b) return { bp: (t - a) / BED, style: "bed", on: true, t0: a };
  return { bp: 0, style: "bed", on: false, t0: 0 };
}
const frac = (x: number) => x - Math.floor(x);
/** 1 right on a beat, decaying. */
const hit = (bp: number, k = 7) => Math.exp(-frac(bp) * k);

/* ================================================================= moves */

function pumpMove(bp: number, v = 0): Rig {
  const k = Math.floor(bp);
  const f = bp - k;
  const pose = (n: number): Rig => {
    const side = ((n % 2) + 2) % 2 ? 1 : -1;
    const up: Arm = { sx: -2.95, out: 0.3, tw: 0, e: -0.15 };
    const bent: Arm = { sx: -1.85, out: 0.6, tw: 0.4, e: -1.25 };
    const r: Rig = {
      ...REST,
      l: side > 0 ? up : bent,
      r: side > 0 ? bent : up,
      tilt: 0.09 * side,
      twist: 0.12 * side,
      hX: -0.15,
      hZ: 0.08 * side,
      lHip: side > 0 ? -0.3 : 0,
      rHip: side > 0 ? 0 : -0.3,
      lKnee: side > 0 ? 0.55 : 0,
      rKnee: side > 0 ? 0 : 0.55,
    };
    return v ? mirror(r) : r;
  };
  return withKnees(mixRig(pose(k - 1), pose(k), smooth(Math.min(1, f / 0.28))), bounce(bp, 0.3));
}

function grooveMove(bp: number, chin = false): Rig {
  const s = Math.sin(Math.PI * bp);
  const c = Math.cos(Math.PI * bp);
  const r: Rig = {
    ...REST,
    l: { sx: -0.35 - 0.18 * s, out: 0.55, tw: 1.0, e: -1.45 },
    r: chin ? { sx: -1.4, out: 0.05, tw: 1.45, e: -2.35 } : { sx: -0.35 + 0.18 * s, out: 0.55, tw: 1.0, e: -1.45 },
    tilt: 0.17 * s,
    twist: 0.14 * c,
    hZ: -0.13 * s,
    hX: chin ? -0.1 + 0.12 * Math.abs(c) : 0.05,
    hY: chin ? 0.2 : 0,
    lHip: -0.2 * Math.max(0, s),
    rHip: -0.2 * Math.max(0, -s),
    lKnee: 0.4 * Math.max(0, s),
    rKnee: 0.4 * Math.max(0, -s),
  };
  return withKnees(r, bounce(bp, 0.34));
}

function shuffleMove(bp: number): Rig {
  const up = Math.abs(Math.sin(Math.PI * bp));
  const k = Math.floor(bp) % 2 ? 1 : -1;
  return {
    ...REST,
    lHip: k > 0 ? -1.05 * up : 0.45 * up,
    lKnee: k > 0 ? 1.45 * up : 0.15,
    rHip: k > 0 ? 0.45 * up : -1.05 * up,
    rKnee: k > 0 ? 0.15 : 1.45 * up,
    l: { sx: k > 0 ? 0.55 * up - 0.4 : -1.35 * up - 0.2, out: 0.25, tw: 0.3, e: -1.6 },
    r: { sx: k > 0 ? -1.35 * up - 0.2 : 0.55 * up - 0.4, out: 0.25, tw: 0.3, e: -1.6 },
    lean: 0.12,
    twist: 0.14 * k * up,
    tilt: 0.05 * k,
    hX: -0.06,
    hZ: -0.05 * k,
    bob: 0.28 * up,
  };
}

/** The mayor's sleepwalk groove: arms stretched forward, head lolling. */
function sleepMove(bp: number): Rig {
  const s = Math.sin(Math.PI * bp);
  const arm = (o: number): Arm => ({ sx: -1.5 + 0.12 * Math.sin(Math.PI * bp * 2 + o), out: 0.1, tw: 0, e: -0.15 });
  return withKnees({ ...REST, l: arm(0), r: arm(1.5), tilt: 0.12 * s, twist: 0.1 * s, hZ: 0.28 + 0.1 * s, hX: 0.2, lHip: -0.15 * Math.max(0, s), rHip: -0.15 * Math.max(0, -s) }, bounce(bp, 0.22));
}

/** The baker kneads on the beat. */
function kneadMove(bp: number): Rig {
  const p = hit(bp, 5);
  const arm = (o: number): Arm => ({ sx: -0.95 + 0.35 * p * o, out: 0.2, tw: 0.9, e: -0.9 - 0.4 * p });
  const s = Math.sin(Math.PI * bp);
  return withKnees({ ...REST, l: arm(1), r: arm(1), lean: 0.22 + 0.1 * p, tilt: 0.1 * s, twist: 0.12 * s, hX: 0.05 - 0.15 * s * s, hZ: 0.1 * s }, bounce(bp, 0.28));
}

function runRig(t: number, seed: number): Rig {
  const w = walkPose(t / 0.15 + seed * 3);
  return {
    ...w,
    lHip: w.lHip * 2,
    rHip: w.rHip * 2,
    lKnee: w.lKnee * 2.1,
    rKnee: w.rKnee * 2.1,
    l: { ...w.l, sx: w.l.sx * 2.3, e: -1.5, out: 0.2 },
    r: { ...w.r, sx: w.r.sx * 2.3, e: -1.5, out: 0.2 },
    lean: 0.3,
    bob: w.bob * 3.5,
    hX: -0.1,
  };
}

const SCARED: Rig = { ...REST, l: { sx: -1.3, out: 0.3, tw: 0.6, e: -1.75 }, r: { sx: -1.3, out: 0.3, tw: 0.6, e: -1.75 }, lean: -0.16, hX: -0.25, bob: -0.05 };
const AWE: Rig = { ...REST, l: { sx: 0.1, out: 0.25, tw: 0, e: -0.2 }, r: { sx: 0.1, out: 0.25, tw: 0, e: -0.2 }, lean: -0.12, hX: -0.55 };

/** What a townsperson dances to the music at time t (seed picks a variant). */
function danceAt(t: number, seed: number): Rig {
  const c = clock(t);
  if (!c.on) return REST;
  switch (c.style) {
    case "b1":
    case "b4":
      return pumpMove(c.bp, seed % 2);
    case "b2":
      return grooveMove(c.bp, seed % 3 === 0);
    case "b3":
      return shuffleMove(c.bp);
    default:
      return t > T_NOW ? pumpMove(c.bp, seed % 2) : seed % 3 === 1 ? grooveMove(c.bp / 2) : pumpMove(c.bp / 2, seed % 2);
  }
}

/* ======================================================== crowd (instanced) */

const SHIRTS = ["#ff6b5e", "#ffd23f", "#7c5cff", "#2ec4b6", "#ff8fc7", "#a6ff4d", "#4d9bff", "#ff9f40", "#ffffff", "#e04a8a", "#38d07a", "#f25f3a"];
const PANTS = ["#2f3d56", "#3a7d44", "#22252b", "#3d4f6e", "#2a2f38", "#6b4a2f", "#1f3a8a"];
const SKINS = ["#f2c38f", "#e0a872", "#f6d3a8", "#c68b59", "#8d5a3b", "#e8b98a"];
const HAIRS = ["#2b1a10", "#1b1b1b", "#e9c46a", "#4a2c1a", "#a0522d", "#d9d9d9", "#ff6b9e"];
const pick = <T,>(a: T[], s: number) => a[Math.floor(rand(s) * a.length) % a.length];

interface Person {
  x: number;
  z: number;
  yaw: number;
  s: number;
  seed: number;
  sector: number;
  phase: number;
}
const SPOTS: [V3, number][] = [
  [BAKER, 14],
  [GRANDMA, 13],
  [CHAIR, 8],
  [polar(HALL_A, 52), 11],
  [HS, 10.8],
  [O, 9.5],
];
const STREETS = [0, 90, 180, -90];
const sectorOf = (x: number, z: number) => Math.floor(((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * 8) % 8;

export const CROWD: Person[] = (() => {
  const out: Person[] = [];
  const free = (x: number, z: number) => SPOTS.every(([p, r]) => dist2(p[0], p[2], x, z) > r) && dist2(TOWER[0], TOWER[2], x, z) > 12;
  let k = 0;
  const push = (x: number, z: number, yaw: number) => {
    k++;
    out.push({ x, z, yaw, s: 0.92 + 0.14 * rand(k * 7 + 1), seed: k, sector: sectorOf(x, z), phase: rand(k * 13 + 5) < 0.5 ? 0 : 1 });
  };
  // the plaza: dense jittered grid
  const sp = 2.55;
  for (let gx = -PLAZA_R; gx <= PLAZA_R; gx += sp)
    for (let gz = -PLAZA_R; gz <= PLAZA_R; gz += sp) {
      const s = Math.round(gx * 131 + gz * 17);
      const x = gx + (rand(s) - 0.5) * 1.1;
      const z = gz + (rand(s + 3) - 0.5) * 1.1;
      const r = Math.hypot(x, z);
      if (r > PLAZA_R - 4 || !free(x, z)) continue;
      push(x, z, yawTo([x, 0, z], O) + (rand(s + 9) - 0.5) * 0.5);
    }
  // the four streets
  for (const a of STREETS)
    for (let r = PLAZA_R + 2; r < 235; r += 2.8)
      for (let w = -6; w <= 6; w += 2.9) {
        const s = Math.round(r * 37 + w * 11 + a * 3);
        const rr = r + (rand(s) - 0.5) * 1.2;
        const ww = w + (rand(s + 2) - 0.5) * 0.9;
        const x = Math.sin(a * D2R) * rr + Math.cos(a * D2R) * ww;
        const z = Math.cos(a * D2R) * rr - Math.sin(a * D2R) * ww;
        if (!free(x, z) || rand(s + 4) < 0.12) continue;
        push(x, z, a * D2R + Math.PI + (rand(s + 6) - 0.5) * 0.7);
      }
  return out;
})();

interface Part {
  p: V3;
  s: V3;
  rz?: number;
  col: (q: Person) => string;
}
const C_SHIRT = (q: Person) => pick(SHIRTS, q.seed * 3);
const C_PANTS = (q: Person) => pick(PANTS, q.seed * 5 + 1);
const C_SKIN = (q: Person) => pick(SKINS, q.seed * 7 + 2);
const C_HAIR = (q: Person) => pick(HAIRS, q.seed * 11 + 3);
const BODY_PARTS: Part[] = [
  { p: [0, 1, 0], s: [1.9, 2, 0.95], col: C_PANTS },
  { p: [0, 3, 0], s: [2, 2, 1], col: C_SHIRT },
  { p: [0, 4.62, 0], s: [1.2, 1.2, 1.2], col: C_SKIN },
  { p: [0, 5.3, -0.06], s: [1.3, 0.32, 1.32], col: C_HAIR },
  { p: [-0.27, 4.72, 0.6], s: [0.16, 0.3, 0.04], col: () => "#14100e" },
  { p: [0.27, 4.72, 0.6], s: [0.16, 0.3, 0.04], col: () => "#14100e" },
];
const ARMS_DOWN: Part[] = [
  { p: [-1.5, 2.95, 0], s: [0.92, 2, 0.92], col: C_SHIRT },
  { p: [1.5, 2.95, 0], s: [0.92, 2, 0.92], col: C_SHIRT },
];
const ARMS_UP: Part[] = [
  { p: [-1.75, 5.0, 0], s: [0.92, 2.1, 0.92], rz: 0.28, col: C_SHIRT },
  { p: [1.75, 5.0, 0], s: [0.92, 2.1, 0.92], rz: -0.28, col: C_SHIRT },
];

const BOX = new THREE.BoxGeometry(1, 1, 1);

interface InstItem {
  m: THREE.Matrix4;
  c?: string;
}
function Inst({ geo, mat, items, cast = true }: { geo: THREE.BufferGeometry; mat: THREE.Material; items: InstItem[]; cast?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const col = new THREE.Color();
    items.forEach((it, i) => {
      im.setMatrixAt(i, it.m);
      if (it.c) im.setColorAt(i, col.set(it.c));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} castShadow={cast} receiveShadow frustumCulled={false} />;
}

const mtx = (p: V3, s: V3, ry = 0, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s));

function partItems(people: Person[], parts: Part[]): InstItem[] {
  const out: InstItem[] = [];
  for (const q of people) {
    const base = mtx([q.x, 0, q.z], [q.s, q.s, q.s], q.yaw);
    for (const pt of parts) out.push({ m: base.clone().multiply(mtx(pt.p, pt.s, 0, 0, pt.rz ?? 0)), c: pt.col(q) });
  }
  return out;
}

const GROUPS = Array.from({ length: 16 }, (_, i) => ({ sector: i >> 1, phase: i & 1 }));

/** Where a crowd group is and what it does. */
function crowdState(t: number, sector: number, phase: number) {
  const a = ((sector + 0.5) / 8) * 2 * Math.PI;
  const dir = [Math.sin(a), Math.cos(a)];
  let tt = t;
  let frozen = false;
  if (t >= T_OUT && t < T_RAN) {
    tt = T_OUT - 0.001;
    frozen = true;
  }
  const c = clock(tt);
  let y = 0;
  let sway = 0;
  let up = false;
  if (c.on && (t < T_OUT || t >= T_NOW - 0.4)) {
    if (c.style === "b1" || c.style === "b4" || (c.style === "bed" && t > T_NOW)) {
      y = 0.55 * (0.5 - 0.5 * Math.cos(2 * Math.PI * frac(c.bp)));
      up = (Math.floor(c.bp) + phase) % 2 === 0;
    } else if (c.style === "b2") {
      sway = 0.5 * Math.sin(Math.PI * c.bp) * (phase ? 1 : -1);
      y = 0.18 * (0.5 - 0.5 * Math.cos(2 * Math.PI * frac(c.bp)));
      up = tt - c.t0 > 2.3 ? (Math.floor(c.bp * 2) + phase) % 2 === 0 : false;
    } else {
      y = 0.3 * (0.5 - 0.5 * Math.cos(Math.PI * frac(c.bp / 2) * 2));
      up = (Math.floor(c.bp / 2) + phase + sector) % 3 === 0;
    }
  }
  if (frozen) y *= 1;
  // running away, coming back
  let d = 0;
  let visible = true;
  if (t >= T_RAN && t < T_NOW - 0.4) {
    const tau = Math.max(0, t - T_RAN - 0.04 * sector - 0.12 * phase);
    d = 20 * tau + 16 * tau * tau;
    y = Math.abs(Math.sin(t * 20 + phase)) * 0.7;
    up = (Math.floor(t * 6) + phase) % 2 === 0;
    visible = t < T_DIDNT - 0.02;
  } else if (t >= T_NOW - 0.4) {
    d = 90 * Math.pow(1 - ez(t, T_NOW - 0.4, T_NOW + 1.7), 2);
    if (d > 1) y = Math.abs(Math.sin(t * 20 + phase)) * 0.7;
  }
  return { pos: [dir[0] * d + Math.cos(a) * sway, y, dir[1] * d - Math.sin(a) * sway] as V3, up, visible };
}

function Crowd({ t, mats }: { t: number; mats: THREE.Material }) {
  const parts = useMemo(
    () =>
      GROUPS.map(({ sector, phase }) => {
        const ppl = CROWD.filter((q) => q.sector === sector && q.phase === phase);
        return { body: partItems(ppl, BODY_PARTS), down: partItems(ppl, ARMS_DOWN), up: partItems(ppl, ARMS_UP) };
      }),
    [],
  );
  return (
    <>
      {GROUPS.map(({ sector, phase }, i) => {
        const st = crowdState(t, sector, phase);
        return (
          <group key={i} position={st.pos} visible={st.visible}>
            <Inst geo={BOX} mat={mats} items={parts[i].body} />
            <group visible={!st.up}>
              <Inst geo={BOX} mat={mats} items={parts[i].down} />
            </group>
            <group visible={st.up}>
              <Inst geo={BOX} mat={mats} items={parts[i].up} />
            </group>
          </group>
        );
      })}
    </>
  );
}

/* ======================================================= close-up villagers */

interface Folk {
  x: number;
  z: number;
  yaw: number;
  look: number;
  hair: number;
  seed: number;
  delay: number;
}
export const FOLK: Folk[] = (() => {
  const out: Folk[] = [];
  let k = 0;
  for (let gx = -10.5; gx <= 10.5; gx += 2.7)
    for (let gz = -10.5; gz <= 10.5; gz += 2.7) {
      k++;
      const x = HS[0] + gx + (rand(k * 3) - 0.5) * 0.8;
      const z = HS[2] + gz + (rand(k * 3 + 1) - 0.5) * 0.8;
      const r = Math.hypot(x - HS[0], z - HS[2]);
      if (r < 3.6 || r > 10.5) continue;
      out.push({ x, z, yaw: yawTo([x, 0, z], O) + (rand(k + 40) - 0.5) * 0.6, look: k % 8, hair: k % 3, seed: k, delay: rand(k + 70) * 0.35 });
    }
  return out;
})();

function folkState(t: number, f: Folk): { rig: Rig; pos: V3; yaw: number; visible: boolean; face: "happy" | "plain" | "scared" } {
  const out = [f.x - HS[0], f.z - HS[2]];
  const len = Math.hypot(out[0], out[1]) || 1;
  const dir = [out[0] / len, out[1] / len];
  const runYaw = Math.atan2(dir[0], dir[1]);
  if (t < T_OUT) return { rig: danceAt(t, f.seed), pos: [f.x, 0, f.z], yaw: f.yaw, visible: true, face: "happy" };
  if (t < T_RAN + f.delay) {
    const held = danceAt(T_OUT - 0.001, f.seed);
    const sc = ez(t, T_EYES + 0.1 + f.delay * 0.5, T_EYES + 0.45 + f.delay * 0.5);
    const look = ez(t, T_CRACK, T_CRACK + 0.5);
    const rig = mixRig(held, { ...SCARED, hY: 0 }, sc);
    return { rig: { ...rig, hX: lerp(rig.hX, -0.3, look * (1 - sc)) }, pos: [f.x, 0, f.z], yaw: f.yaw, visible: true, face: t > T_EYES + 0.1 ? "scared" : "plain" };
  }
  if (t < T_NOW - 0.4) {
    const tau = t - T_RAN - f.delay;
    const d = 18 * tau + 10 * tau * tau;
    return { rig: runRig(t, f.seed), pos: [f.x + dir[0] * d, 0, f.z + dir[1] * d], yaw: runYaw, visible: t < T_DIDNT - 0.02 && d < 120, face: "scared" };
  }
  const p = ez(t, T_NOW - 0.4, T_NOW + 1.3 + f.delay);
  const d = 60 * Math.pow(1 - p, 2);
  if (d > 0.6) return { rig: runRig(t, f.seed), pos: [f.x + dir[0] * d, 0, f.z + dir[1] * d], yaw: runYaw + Math.PI, visible: true, face: "happy" };
  return { rig: danceAt(t, f.seed), pos: [f.x, 0, f.z], yaw: f.yaw, visible: true, face: "happy" };
}

/* ===================================================== town (instanced) */

const WALLS = ["#f4ead8", "#fbf6ee", "#f6c9a8", "#ffe49a", "#bfe0f5", "#c6efd9", "#e98e6b", "#f7b6b0", "#e8d4ff", "#ffd8a8"];
const ROOFS = ["#c8452f", "#a6332a", "#8a4b2f", "#4a5a78", "#2f7f7a", "#e07b39", "#b8423f", "#5d6b8a"];
const GREENS = ["#4f9e3c", "#5fb547", "#3f8a35", "#6cc24f", "#7bc95a", "#3a7a33"];

interface House {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rh: number;
  yaw: number;
  wall: string;
  roof: string;
}
const ROOF_GEO = (() => {
  const g = new THREE.ConeGeometry(1, 1, 4, 1);
  g.rotateY(Math.PI / 4);
  g.translate(0, 0.5, 0);
  return g;
})();
const TREE_GEO = new THREE.IcosahedronGeometry(1, 0);
const PUFF_GEO = new THREE.IcosahedronGeometry(1, 1);
const PEAK_GEO = new THREE.ConeGeometry(1, 1, 7, 1);
PEAK_GEO.translate(0, 0.5, 0);

export const HOUSES: House[] = (() => {
  const out: House[] = [];
  let k = 0;
  for (let i = -17; i <= 17; i++)
    for (let j = -5; j <= 21; j++) {
      if (i % 4 === 0 || j % 4 === 0) continue;
      k++;
      const x = i * 26 + (rand(k) - 0.5) * 3;
      const z = j * 26 + (rand(k + 1) - 0.5) * 3;
      const r = Math.hypot(x, z);
      if (r < 86 || dist2(TOWER[0], TOWER[2], x, z) < 24) continue;
      if (rand(k + 2) < 0.07) continue;
      if (r > 440 && rand(k + 3) < (r - 440) / 120) continue;
      const tall = rand(k + 4) < 0.08;
      const w = 12 + rand(k + 5) * 5;
      out.push({
        x,
        z,
        w,
        d: 12 + rand(k + 6) * 5,
        h: tall ? 26 + rand(k + 7) * 10 : 9 + rand(k + 7) * 11,
        rh: 5 + rand(k + 8) * 4,
        yaw: rand(k + 9) < 0.5 ? 0 : Math.PI / 2,
        wall: pick(WALLS, k + 10),
        roof: pick(ROOFS, k + 11),
      });
    }
  return out;
})();

function useTownItems() {
  return useMemo(() => {
    const walls: InstItem[] = [];
    const roofs: InstItem[] = [];
    const wins: InstItem[] = [];
    const doors: InstItem[] = [];
    for (const hh of HOUSES) {
      const base = mtx([hh.x, 0, hh.z], [1, 1, 1], hh.yaw);
      const at = (p: V3, s: V3, ry = 0) => base.clone().multiply(mtx(p, s, ry));
      walls.push({ m: at([0, hh.h / 2, 0], [hh.w, hh.h, hh.d]), c: hh.wall });
      roofs.push({ m: at([0, hh.h, 0], [hh.w * 0.75, hh.rh, hh.d * 0.75]), c: hh.roof });
      const rows = Math.max(1, Math.floor((hh.h - 3) / 5.5));
      for (let row = 0; row < rows; row++) {
        const y = 4.6 + row * 5.5;
        for (const sz of [1, -1]) for (const sx of [-0.25, 0.25]) wins.push({ m: at([sx * hh.w, y, sz * (hh.d / 2 + 0.05)], [2.4, 2.8, 0.3]) });
        for (const sx of [1, -1]) wins.push({ m: at([sx * (hh.w / 2 + 0.05), y, 0], [0.3, 2.8, 2.4]) });
      }
      doors.push({ m: at([0, 1.9, hh.d / 2 + 0.06], [2.6, 3.8, 0.3]), c: "#6b4a2f" });
    }
    // trees: gaps in the blocks, the fields and the mountain's foot
    const trees: InstItem[] = [];
    const trunks: InstItem[] = [];
    const tree = (x: number, z: number, y: number, s: number, seed: number) => {
      trunks.push({ m: mtx([x, y + 1.5 * s, z], [0.9 * s, 3 * s, 0.9 * s]), c: "#7a5232" });
      trees.push({ m: mtx([x, y + 5 * s, z], [3.4 * s, 4.4 * s, 3.4 * s], rand(seed) * 3), c: pick(GREENS, seed) });
    };
    let k = 0;
    for (let i = 0; i < 2600 && trees.length < 1500; i++) {
      k++;
      const a = rand(k * 3) * Math.PI * 2;
      const r = 90 + Math.pow(rand(k * 3 + 1), 0.7) * 1100;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      const h = mountainH(x, z);
      if (z < -150 && h < 1) continue; // the valley stays open for the giant
      if (Math.hypot(x - GP[0], z - GP[2]) < 100) continue;
      if (h > 95) continue;
      // keep off houses and streets
      const ci = Math.round(x / 26);
      const cj = Math.round(z / 26);
      const inTown = Math.abs(ci) <= 17 && cj >= -5 && cj <= 21 && Math.hypot(x, z) < 470;
      if (inTown && (Math.abs(x - ci * 26) < 9 || Math.abs(z - cj * 26) < 9) && rand(k + 9) < 0.92) continue;
      if (Math.abs(x) < 12 || Math.abs(z) < 12) continue;
      tree(x, z, h, 0.9 + rand(k * 3 + 2) * 0.9, k);
    }
    // streets (flat strips)
    const roads: InstItem[] = [];
    for (const a of STREETS) {
      const len = 700;
      const mid = polar(a, PLAZA_R + len / 2, 0.06);
      roads.push({ m: mtx(mid, [14, 0.12, len], a * D2R) });
    }
    for (const x of [-416, -312, -208, -104, 104, 208, 312, 416]) roads.push({ m: mtx([x, 0.05, 208], [10, 0.1, 680]) });
    for (const z of [-104, 104, 208, 312, 416, 520]) roads.push({ m: mtx([0, 0.05, z], [920, 0.1, 10]) });
    return { walls, roofs, wins, doors, trees, trunks, roads };
  }, []);
}

/* far hills, distant peaks, clouds */
function useBackdrop() {
  return useMemo(() => {
    const hills: InstItem[] = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 2 * Math.PI + rand(i) * 0.2;
      const r = 1150 + rand(i + 1) * 500;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      if (z < -500) continue;
      hills.push({ m: mtx([x, -40, z], [260 + rand(i + 2) * 200, 120 + rand(i + 3) * 90, 240 + rand(i + 4) * 160], a), c: pick(GREENS, i + 9) });
    }
    const peaks: InstItem[] = [];
    for (let i = 0; i < 12; i++) {
      const x = -1300 + i * 230 + (rand(i + 20) - 0.5) * 90;
      const z = -1150 - rand(i + 21) * 450;
      peaks.push({ m: mtx([x, -10, z], [220 + rand(i + 22) * 160, 300 + rand(i + 23) * 260, 200 + rand(i + 24) * 120], rand(i + 25) * 3), c: i % 2 ? "#93a9c9" : "#a5b8d4" });
    }
    const puffs: InstItem[] = [];
    for (let c = 0; c < 46; c++) {
      const a = rand(c * 5) * 2 * Math.PI;
      const r = 260 + rand(c * 5 + 1) * 1300;
      const cx = Math.sin(a) * r;
      const cz = Math.cos(a) * r - 150;
      const cy = 210 + rand(c * 5 + 2) * 170;
      const s0 = 22 + rand(c * 5 + 3) * 30;
      const n = 5 + Math.floor(rand(c * 5 + 4) * 5);
      for (let j = 0; j < n; j++) {
        const q = c * 31 + j;
        const ox = (j - n / 2) * s0 * 0.7 + (rand(q) - 0.5) * s0 * 0.4;
        const sz = s0 * (0.6 + 0.5 * rand(q + 1)) * (1 - Math.abs(j - n / 2) / n);
        puffs.push({ m: mtx([cx + ox * Math.cos(a), cy + rand(q + 2) * s0 * 0.35, cz - ox * Math.sin(a)], [sz * 1.3, sz * 0.85, sz * 1.15], rand(q + 3) * 3) });
      }
    }
    return { hills, peaks, puffs };
  }, []);
}

/* mountain heightfield split into grass, rock and snow */
function useMountain() {
  return useMemo(() => {
    const buckets: number[][] = [[], [], []];
    const step = 10;
    const xs: number[] = [];
    const zs: number[] = [];
    for (let x = -760; x <= 760; x += step) xs.push(x);
    for (let z = -960; z <= -140; z += step) zs.push(z);
    const hgt = zs.map((z) => xs.map((x) => mountainH(x, z)));
    for (let j = 0; j + 1 < zs.length; j++)
      for (let i = 0; i + 1 < xs.length; i++) {
        const v = (a: number, b: number): V3 => [xs[a], hgt[b][a], zs[b]];
        const quad: V3[][] = [
          [v(i, j), v(i, j + 1), v(i + 1, j)],
          [v(i + 1, j), v(i, j + 1), v(i + 1, j + 1)],
        ];
        for (const tri of quad) {
          const hs = tri.map((p) => p[1]);
          if (Math.max(...hs) < 0.5) continue;
          const avg = (hs[0] + hs[1] + hs[2]) / 3;
          const n = Math.sin(tri[0][0] * 0.07) * 12 + Math.cos(tri[0][2] * 0.05) * 10;
          const b = avg > 215 + n ? 2 : avg > 34 + n * 0.6 ? 1 : 0;
          for (const p of tri) buckets[b].push(p[0], p[1], p[2]);
        }
      }
    return buckets.map((arr) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
      g.computeVertexNormals();
      return g;
    });
  }, []);
}

/* plaza ring buildings */
interface Facade {
  a: number;
  w: number;
  h: number;
  wall: string;
  roof: string;
  kind: "plain" | "bakery" | "hall" | "grandma" | "speaker";
}
const RING: Facade[] = (() => {
  const plain: number[] = [-70, -53, -19, 19, 35, 73, 110, 141, 158, -133, -116];
  const out: Facade[] = plain.map((a, i) => ({
    a,
    w: 15.5,
    h: 14 + rand(i + 300) * 9,
    wall: pick(WALLS, i * 3 + 301),
    roof: pick(ROOFS, i * 5 + 302),
    kind: [-70, 19, 141, -116].includes(a) ? "speaker" : "plain",
  }));
  out.push({ a: -36, w: 16, h: 15, wall: "#ffe2ea", roof: "#e04a8a", kind: "bakery" });
  out.push({ a: HALL_A, w: 24, h: 24, wall: "#efe6d2", roof: "#4a5a78", kind: "hall" });
  out.push({ a: 125, w: 15, h: 12, wall: "#d9b68c", roof: "#8a4b2f", kind: "grandma" });
  return out;
})();
const RING_R = 66;
const RING_D = 14;
/** Speaker on the roof of the ring building at angle 19 (for the rooftop shot). */
export const ROOF_SPK: V3 = (() => {
  const f = RING.find((x) => x.a === 19)!;
  return polar(19, RING_R, f.h + 3);
})();

/* street speakers on poles */
interface Spk {
  p: V3;
  yaw: number;
}
const STREET_SPK: Spk[] = (() => {
  const out: Spk[] = [];
  for (const a of STREETS)
    for (let r = 74; r < 420; r += 30)
      for (const side of [-1, 1]) {
        const off = side * 9.5;
        const p: V3 = [Math.sin(a * D2R) * r + Math.cos(a * D2R) * off, 0, Math.cos(a * D2R) * r - Math.sin(a * D2R) * off];
        out.push({ p, yaw: a * D2R + (side > 0 ? -Math.PI / 2 : Math.PI / 2) });
      }
  return out;
})();

/* bunting from the totem to poles around the plaza */
const BUNT_POLES = Array.from({ length: 12 }, (_, i) => polar(i * 30 + 15, 47));
const FLAG_COLORS = ["#a6ff4d", "#ff6b9e", "#ffd23f", "#4dc8ff", "#ff8f40", "#ffffff", "#9b7cff"];
const FLAG_GEO = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, -1, 0], 3));
  g.setIndex([0, 2, 1]);
  g.computeVertexNormals();
  return g;
})();
function useBunting() {
  return useMemo(() => {
    const out: InstItem[] = [];
    const top = new THREE.Vector3(0, 22.5, 0);
    BUNT_POLES.forEach((pp, i) => {
      const end = new THREE.Vector3(pp[0], 10, pp[2]);
      const n = 22;
      for (let k = 1; k < n; k++) {
        const u = k / n;
        const p = top.clone().lerp(end, u);
        p.y -= Math.sin(Math.PI * u) * 4.5;
        const u2 = (k + 0.5) / n;
        const p2 = top.clone().lerp(end, u2);
        p2.y -= Math.sin(Math.PI * u2) * 4.5;
        const tx = p2.clone().sub(p).normalize();
        const z = new THREE.Vector3().crossVectors(tx, new THREE.Vector3(0, 1, 0)).normalize();
        const y = new THREE.Vector3().crossVectors(z, tx);
        const m = new THREE.Matrix4().makeBasis(tx, y, z).scale(new THREE.Vector3(1.6, 1.9, 1));
        m.setPosition(p);
        out.push({ m, c: FLAG_COLORS[(i + k) % FLAG_COLORS.length] });
      }
    });
    return out;
  }, []);
}

/* ================================================================ props */

function useT2Mats() {
  return useMemo(() => {
    const std = (c: string, r = 0.8, e?: string, ei = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: e ? new THREE.Color(e) : undefined, emissiveIntensity: ei, ...extra });
    const stone = tileTexture(26);
    const signTex = (text: string, bg: string, fg: string) =>
      canvasTexture(512, (g, s) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, s, s);
        g.fillStyle = fg;
        g.font = "900 120px Montserrat, Arial, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(text, s / 2, s / 2 + 6);
      });
    const stripes = (a: string, b: string, n = 8) =>
      canvasTexture(256, (g, s) => {
        for (let i = 0; i < n; i++) {
          g.fillStyle = i % 2 ? a : b;
          g.fillRect((i * s) / n, 0, s / n + 1, s);
        }
      });
    const clockTex = canvasTexture(512, (g, s) => {
      g.fillStyle = "#fbf6e8";
      g.beginPath();
      g.arc(s / 2, s / 2, s * 0.48, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 18;
      g.strokeStyle = "#2b2d38";
      g.stroke();
      g.fillStyle = "#2b2d38";
      for (let i = 0; i < 12; i++) {
        g.save();
        g.translate(s / 2, s / 2);
        g.rotate((i / 12) * Math.PI * 2);
        g.fillRect(-7, -s * 0.43, 14, i % 3 === 0 ? 54 : 30);
        g.restore();
      }
    });
    const webTex = canvasTexture(256, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.strokeStyle = "rgba(255,255,255,0.85)";
      g.lineWidth = 2;
      const cx = 0;
      const cy = 0;
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * (Math.PI / 2);
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a) * s * 1.2, cy + Math.sin(a) * s * 1.2);
        g.stroke();
      }
      for (let r = 30; r < s * 1.2; r += 32) {
        g.beginPath();
        for (let i = 0; i <= 6; i++) {
          const a = (i / 6) * (Math.PI / 2);
          const rr = r * (i % 2 ? 0.92 : 1);
          if (i === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        g.stroke();
      }
    });
    const zTex = canvasTexture(256, (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = "#ffffff";
      g.strokeStyle = "#20304f";
      g.lineWidth = 14;
      g.font = "900 200px Montserrat, Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.strokeText("Z", s / 2, s / 2 + 10);
      g.fillText("Z", s / 2, s / 2 + 10);
    });
    const pj = stripes("#9cc6ff", "#e8f2ff", 10);
    const face = (open: number, blink: number, brow: number) =>
      new THREE.MeshStandardMaterial({ map: canvasTexture(256, (g, s) => drawFace(g, s, open, blink, brow)), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
    return {
      inst: std("#ffffff", 0.75),
      instFlat: std("#ffffff", 0.85, undefined, 0, { flatShading: true }),
      grass: std("#79c24f", 0.95),
      road: std("#a4a6ad", 0.9),
      plaza: std("#ebe2d1", 0.8, undefined, 0, { map: stone }),
      window: std("#2c4466", 0.25, "#3a5a88", 0.15),
      rockLow: std("#5f9a45", 0.95, undefined, 0, { flatShading: true }),
      rock: std("#8b8379", 0.92, undefined, 0, { flatShading: true }),
      rockDark: std("#5e5750", 0.95, undefined, 0, { flatShading: true }),
      snow: std("#f7f9ff", 0.75, undefined, 0, { flatShading: true }),
      cloud: std("#ffffff", 1.0, "#ffffff", 0.12, { flatShading: true }),
      peak: std("#ffffff", 0.95, undefined, 0, { flatShading: true }),
      socket: std("#120d14", 0.9),
      sclera: std("#fff6c2", 0.4, "#fff2a0", 1.4),
      iris: std("#d7ff3a", 0.3, "#c8ff2a", 2.0),
      pupil: std("#0a0a0a", 0.4),
      crack: std("#b6ff5a", 0.3, "#a6ff4d", 3.0),
      dust: std("#ddd6c8", 1.0, undefined, 0, { flatShading: true }),
      cab: std("#1d1f27", 0.55),
      cabEdge: std("#2c2f3a", 0.5),
      cone: std("#3b3e4a", 0.6),
      led: std("#a6ff4d", 0.3, "#8fff3a", 2.2),
      ledOff: std("#2a2d36", 0.6),
      pole: std("#6d7280", 0.6),
      metal: std("#9aa0ad", 0.35, undefined, 0, { metalness: 0.4 }),
      spark: std("#fffbe0", 0.2, "#fff6b0", 6),
      sparkBlue: std("#cfe8ff", 0.2, "#9fd2ff", 6),
      towerWall: std("#e9dcc4", 0.85),
      towerTrim: std("#c9b48e", 0.8),
      towerRoof: std("#3f5f9a", 0.7),
      gold: std("#ffd23f", 0.35, "#ffb800", 0.25),
      clock: std("#ffffff", 0.6, undefined, 0, { map: clockTex }),
      hand: std("#20222c", 0.5),
      bell: std("#d9a33a", 0.3, undefined, 0, { metalness: 0.6 }),
      wood: std("#8a5a34", 0.8),
      woodDark: std("#5e3b22", 0.85),
      awningBakery: std("#ffffff", 0.8, undefined, 0, { map: stripes("#ff7aa8", "#fff4f6") }),
      awningA: std("#ffffff", 0.8, undefined, 0, { map: stripes("#2ec4b6", "#f4fffd") }),
      awningB: std("#ffffff", 0.8, undefined, 0, { map: stripes("#ffb13b", "#fff8ec") }),
      bakerySign: std("#ffffff", 0.7, undefined, 0, { map: signTex("BAKERY", "#e04a8a", "#ffffff") }),
      hallSign: std("#ffffff", 0.7, undefined, 0, { map: signTex("TOWN HALL", "#2b3566", "#ffd23f") }),
      bread: std("#d99a4e", 0.7),
      dough: std("#f4e6cf", 0.8),
      table: std("#c98b55", 0.75),
      column: std("#fbf8f0", 0.7),
      flag: std("#a6ff4d", 0.6, "#a6ff4d", 0.2, { side: THREE.DoubleSide }),
      web: new THREE.MeshStandardMaterial({ map: webTex, transparent: true, roughness: 1, side: THREE.DoubleSide, depthWrite: false }),
      z: new THREE.MeshStandardMaterial({ map: zTex, transparent: true, roughness: 1, side: THREE.DoubleSide, depthWrite: false }),
      pajama: { shirt: std("#ffffff", 0.8, undefined, 0, { map: pj }), pants: std("#ffffff", 0.8, undefined, 0, { map: pj }), skin: std("#f1c79e", 0.5), hair: std("#d9d9d9"), shoe: std("#6a7bd9") } as NpcMats,
      grandma: { shirt: std("#b48ed8"), pants: std("#6b5d7a"), skin: std("#f2c9a8", 0.5), hair: std("#ecebf2", 0.7), shoe: std("#4a3a2a") } as NpcMats,
      capBlue: std("#3d63d9", 0.8),
      capWhite: std("#ffffff", 0.9),
      faceHappy: face(0.35, 0, 0.2),
      facePlain: face(0, 0, 0),
      faceScared: face(0.75, 0, 1),
      faceSleep: face(0.12, 1, -0.3),
    };
  }, []);
}
type T2M = ReturnType<typeof useT2Mats>;

/* ---------------------------------------------------------- speaker cone */

function Cone({ R, m, pulse, on }: { R: number; m: T2M; pulse: number; on: boolean }) {
  return (
    <group>
      <mesh material={m.cabEdge} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.12]}>
        <cylinderGeometry args={[R, R, 0.3, 32]} />
      </mesh>
      <group position={[0, 0, 0.25 + 0.3 * pulse]} scale={[1 + 0.05 * pulse, 1 + 0.05 * pulse, 1]}>
        <mesh material={m.cone} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.05]}>
          <cylinderGeometry args={[R * 0.82, R * 0.22, R * 0.35, 32, 1, true]} />
        </mesh>
        <mesh material={m.cab} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.1]}>
          <cylinderGeometry args={[R * 0.24, R * 0.24, 0.25, 20]} />
        </mesh>
      </group>
      <mesh material={on ? m.led : m.ledOff} position={[0, 0, 0.3]}>
        <torusGeometry args={[R * 0.93, R * 0.06, 8, 40]} />
      </mesh>
    </group>
  );
}

const ledOn = (t: number) => (t < T_POWER ? true : t < T_WITH ? false : !(t < T_WITH + 0.35 && Math.floor(t * 18) % 3 === 0));

function Totem({ t, m }: { t: number; m: T2M }) {
  const c = clock(t);
  const on = ledOn(t);
  const pulse = c.on && t < T_POWER ? hit(c.bp, 6) : c.on && t >= T_WITH ? hit(c.bp, 6) : 0;
  const cabs: [number, number, number][] = [
    [9, 8, 1],
    [7.6, 6.6, 9],
    [6.2, 5.2, 15.6],
  ];
  return (
    <group>
      <mesh material={m.cab} position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[7, 7.4, 1, 48]} />
      </mesh>
      <mesh material={on ? m.led : m.ledOff} position={[0, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[7.05, 0.18, 8, 64]} />
      </mesh>
      {cabs.map(([w, h, y], i) => (
        <group key={i} position={[0, y, 0]}>
          <mesh material={m.cab} position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, w]} />
          </mesh>
          {[0, 1, 2, 3].map((k) => (
            <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
              <group position={[0, h * 0.5, w / 2]}>
                <Cone R={Math.min(w, h) * 0.34} m={m} pulse={pulse * (1 - i * 0.2)} on={on} />
              </group>
            </group>
          ))}
        </group>
      ))}
      <mesh material={on ? m.led : m.ledOff} position={[0, 22.2, 0]} scale={[1 + 0.25 * pulse, 1 + 0.25 * pulse, 1 + 0.25 * pulse]}>
        <icosahedronGeometry args={[1.5, 1]} />
      </mesh>
      <mesh material={m.pole} position={[0, 21.6, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 2, 8]} />
      </mesh>
    </group>
  );
}

function StreetSpeakers({ t, m }: { t: number; m: T2M }) {
  const items = useMemo(() => {
    const poles: InstItem[] = [];
    const cabs: InstItem[] = [];
    const rings: InstItem[] = [];
    const cones: InstItem[] = [];
    for (const s of STREET_SPK) {
      const base = mtx(s.p, [1, 1, 1], s.yaw);
      poles.push({ m: base.clone().multiply(mtx([0, 6, 0], [0.6, 12, 0.6])) });
      cabs.push({ m: base.clone().multiply(mtx([0, 12.5, 0.6], [3.2, 4.6, 3])) });
      cones.push({ m: base.clone().multiply(mtx([0, 12.5, 2.15], [1.15, 1.15, 0.25], 0, Math.PI / 2)) });
      rings.push({ m: base.clone().multiply(mtx([0, 12.5, 2.2], [1.25, 1.25, 1])) });
    }
    return { poles, cabs, rings, cones };
  }, []);
  const ring = useMemo(() => new THREE.TorusGeometry(1, 0.1, 6, 24), []);
  const cyl = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 20), []);
  const on = ledOn(t);
  return (
    <>
      <Inst geo={BOX} mat={m.pole} items={items.poles} />
      <Inst geo={BOX} mat={m.cab} items={items.cabs} />
      <Inst geo={cyl} mat={m.cone} items={items.cones} cast={false} />
      <group visible={on}>
        <Inst geo={ring} mat={m.led} items={items.rings} cast={false} />
      </group>
    </>
  );
}

/* ------------------------------------------------------------ clock tower */

function Tower({ t, m }: { t: number; m: T2M }) {
  const spin = ez(t, T_NIGHT - 0.05, T_BAKER + 0.1, INOUT);
  const minute = -(0.7 + t * 0.03 + spin * Math.PI * 2 * 9);
  const hour = minute / 12 - 1.3;
  const bellSwing = 0.25 * Math.sin(t * 5) * (t < T_POWER ? 1 : 0);
  return (
    <group position={TOWER} rotation={[0, TOWER_YAW, 0]}>
      <mesh material={m.towerWall} position={[0, TOWER_H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[14, TOWER_H, 14]} />
      </mesh>
      {[12, 26, 40].map((y) => (
        <mesh key={y} material={m.towerTrim} position={[0, y, 0]} castShadow>
          <boxGeometry args={[14.8, 1.2, 14.8]} />
        </mesh>
      ))}
      <mesh material={m.cab} position={[0, 3.4, 7.05]}>
        <boxGeometry args={[4.4, 6.8, 0.3]} />
      </mesh>
      {[18, 32].map((y) => (
        <mesh key={y} material={m.window} position={[0, y, 7.05]}>
          <boxGeometry args={[2.6, 5, 0.3]} />
        </mesh>
      ))}
      {/* clock */}
      <group position={[0, 47, 7.25]}>
        <mesh material={m.towerTrim} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]}>
          <cylinderGeometry args={[5.6, 5.6, 0.5, 48]} />
        </mesh>
        <mesh material={m.clock} position={[0, 0, 0.2]}>
          <circleGeometry args={[5.1, 48]} />
        </mesh>
        <group rotation={[0, 0, hour]} position={[0, 0, 0.3]}>
          <mesh material={m.hand} position={[0, 1.4, 0]}>
            <boxGeometry args={[0.55, 3.1, 0.15]} />
          </mesh>
        </group>
        <group rotation={[0, 0, minute]} position={[0, 0, 0.42]}>
          <mesh material={m.hand} position={[0, 2.0, 0]}>
            <boxGeometry args={[0.35, 4.4, 0.15]} />
          </mesh>
        </group>
        <mesh material={m.gold} position={[0, 0, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.2, 16]} />
        </mesh>
      </group>
      {/* belfry */}
      {[
        [-6, -6],
        [6, -6],
        [-6, 6],
        [6, 6],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} material={m.towerWall} position={[x, TOWER_H + 4, z]} castShadow>
          <boxGeometry args={[2, 8, 2]} />
        </mesh>
      ))}
      <mesh material={m.towerTrim} position={[0, TOWER_H + 8.5, 0]} castShadow>
        <boxGeometry args={[15.5, 1.2, 15.5]} />
      </mesh>
      <group position={[0, TOWER_H + 7, 0]} rotation={[bellSwing, 0, 0]}>
        <mesh material={m.bell} position={[0, -2.6, 0]} castShadow>
          <cylinderGeometry args={[1.2, 2.6, 4, 24]} />
        </mesh>
      </group>
      <mesh geometry={ROOF_GEO} material={m.towerRoof} position={[0, TOWER_H + 9, 0]} scale={[11.5, 17, 11.5]} castShadow />
      <mesh material={m.gold} position={[0, TOWER_H + 28, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 5, 8]} />
      </mesh>
      <mesh material={m.gold} position={[0, TOWER_H + 30.6, 0]}>
        <icosahedronGeometry args={[0.8, 1]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------- plaza facades */

function Facades({ t, m }: { t: number; m: T2M }) {
  return (
    <>
      {RING.map((f) => {
        const p = polar(f.a, RING_R);
        const yaw = yawTo(p, O);
        const front = RING_D / 2 + 0.05;
        const flat = f.kind === "speaker" || f.kind === "hall";
        const rows = Math.max(1, Math.floor((f.h - 4) / 5.5));
        return (
          <group key={f.a} position={p} rotation={[0, yaw, 0]}>
            <mesh material={new THREE.MeshStandardMaterial({ color: f.wall, roughness: 0.85 })} position={[0, f.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[f.w, f.h, RING_D]} />
            </mesh>
            {flat ? (
              <mesh material={m.towerTrim} position={[0, f.h + 0.6, 0]} castShadow>
                <boxGeometry args={[f.w + 0.6, 1.2, RING_D + 0.6]} />
              </mesh>
            ) : (
              <mesh geometry={ROOF_GEO} material={new THREE.MeshStandardMaterial({ color: f.roof, roughness: 0.8 })} position={[0, f.h, 0]} scale={[f.w * 0.75, 7, RING_D * 0.75]} castShadow />
            )}
            {Array.from({ length: rows }, (_, r) =>
              [-0.28, 0.28].map((sx) =>
                f.kind === "hall" && r === 0 ? null : (
                  <mesh key={`${r}${sx}`} material={m.window} position={[sx * f.w, 8.6 + r * 5.5, front]}>
                    <boxGeometry args={[2.6, 3, 0.3]} />
                  </mesh>
                ),
              ),
            )}
            {f.kind !== "hall" && (
              <mesh material={m.woodDark} position={[0, 2.1, front]}>
                <boxGeometry args={[3, 4.2, 0.3]} />
              </mesh>
            )}
            {f.kind === "plain" && (
              <mesh material={f.a % 2 ? m.awningA : m.awningB} position={[0, 5.4, front + 1.3]} rotation={[0.45, 0, 0]}>
                <boxGeometry args={[f.w * 0.8, 0.25, 3]} />
              </mesh>
            )}
            {f.kind === "speaker" && (
              <group position={[0, f.h + 1.2, 1]}>
                <mesh material={m.cab} position={[0, 2.6, 0]} castShadow>
                  <boxGeometry args={[6, 5.2, 4]} />
                </mesh>
                <group position={[0, 2.6, 2]}>
                  <Cone R={1.9} m={m} pulse={0} on={ledOn(t)} />
                </group>
              </group>
            )}
            {f.kind === "bakery" && (
              <>
                <mesh material={m.awningBakery} position={[0, 7.4, front + 1.6]} rotation={[0.42, 0, 0]}>
                  <boxGeometry args={[f.w * 0.92, 0.25, 3.6]} />
                </mesh>
                <mesh material={m.bakerySign} position={[0, 10.6, front + 0.05]}>
                  <planeGeometry args={[9, 2.4]} />
                </mesh>
                <mesh material={m.window} position={[-4.8, 2.6, front]}>
                  <boxGeometry args={[4, 3.6, 0.3]} />
                </mesh>
                <mesh material={m.window} position={[4.8, 2.6, front]}>
                  <boxGeometry args={[4, 3.6, 0.3]} />
                </mesh>
              </>
            )}
            {f.kind === "hall" && (
              <>
                {[-8.5, -3, 3, 8.5].map((x) => (
                  <mesh key={x} material={m.column} position={[x, 5, front + 1.2]} castShadow>
                    <cylinderGeometry args={[0.75, 0.85, 10, 16]} />
                  </mesh>
                ))}
                <mesh material={m.cab} position={[0, 2.8, front]}>
                  <boxGeometry args={[4, 5.6, 0.3]} />
                </mesh>
                {/* balcony */}
                <mesh material={m.column} position={[0, 10.9, front + 2.4]} castShadow receiveShadow>
                  <boxGeometry args={[12, 0.8, 4.8]} />
                </mesh>
                {[-5.5, -3.3, -1.1, 1.1, 3.3, 5.5].map((x) => (
                  <mesh key={x} material={m.gold} position={[x, 12.4, front + 4.6]} castShadow>
                    <boxGeometry args={[0.35, 2.2, 0.35]} />
                  </mesh>
                ))}
                <mesh material={m.gold} position={[0, 13.5, front + 4.6]}>
                  <boxGeometry args={[11.4, 0.35, 0.4]} />
                </mesh>
                <mesh material={m.window} position={[0, 14, front]}>
                  <boxGeometry args={[3.4, 5, 0.3]} />
                </mesh>
                <mesh material={m.hallSign} position={[0, 19.6, front + 0.05]}>
                  <planeGeometry args={[12, 3]} />
                </mesh>
                <mesh material={m.pole} position={[0, f.h + 6, 0]}>
                  <cylinderGeometry args={[0.2, 0.2, 10, 8]} />
                </mesh>
                <mesh material={m.flag} position={[2.4, f.h + 9.5, 0]} rotation={[0, 0, Math.sin(t * 6) * 0.05]}>
                  <planeGeometry args={[4.6, 2.8]} />
                </mesh>
              </>
            )}
            {f.kind === "grandma" && (
              <>
                <mesh material={m.wood} position={[0, 0.4, front + 2.5]} receiveShadow castShadow>
                  <boxGeometry args={[f.w, 0.8, 5]} />
                </mesh>
                {[-6.5, 6.5].map((x) => (
                  <mesh key={x} material={m.wood} position={[x, 3.6, front + 4.6]} castShadow>
                    <boxGeometry args={[0.6, 6.4, 0.6]} />
                  </mesh>
                ))}
                <mesh material={m.woodDark} position={[0, 7, front + 2.6]} rotation={[0.25, 0, 0]} castShadow>
                  <boxGeometry args={[f.w + 1, 0.5, 5.8]} />
                </mesh>
                <mesh material={m.window} position={[-4.4, 3.8, front]}>
                  <boxGeometry args={[3, 3, 0.3]} />
                </mesh>
              </>
            )}
          </group>
        );
      })}
    </>
  );
}

function BakeryCounter({ m }: { m: T2M }) {
  const p = polar(-36, 53.8);
  return (
    <group position={p} rotation={[0, yawTo(p, O), 0]}>
      <mesh material={m.table} position={[0, 1.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[8, 3.2, 2.6]} />
      </mesh>
      <mesh material={m.dough} position={[0, 3.45, -0.2]} scale={[1.3, 0.45, 0.95]} castShadow>
        <sphereGeometry args={[1, 20, 12]} />
      </mesh>
      {[-3, -2, 2.2, 3.1].map((x, i) => (
        <mesh key={x} material={m.bread} position={[x, 3.6, 0.3 * (i % 2 ? 1 : -1)]} rotation={[0, 0.3 * i, Math.PI / 2]} scale={[0.6, 1.3, 0.6]} castShadow>
          <capsuleGeometry args={[0.6, 0.8, 4, 10]} />
        </mesh>
      ))}
    </group>
  );
}

function RockingChair({ t, m }: { t: number; m: T2M }) {
  return (
    <group position={CHAIR} rotation={[0, yawTo(CHAIR, O) + 0.5, 0]}>
      <group rotation={[0.04 * Math.sin(t * 0.4), 0, 0]}>
        {[-1.3, 1.3].map((x) => (
          <mesh key={x} material={m.woodDark} position={[x, 2.2, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[2.4, 0.16, 6, 20, 1.6]} />
          </mesh>
        ))}
        <mesh material={m.wood} position={[0, 2.2, 0]} castShadow>
          <boxGeometry args={[3, 0.35, 2.8]} />
        </mesh>
        {[-1.3, 1.3].map((x) => (
          <mesh key={x} material={m.wood} position={[x, 4.3, -1.35]} rotation={[-0.15, 0, 0]} castShadow>
            <boxGeometry args={[0.35, 4.6, 0.35]} />
          </mesh>
        ))}
        {[3.2, 4.4, 5.6].map((y) => (
          <mesh key={y} material={m.wood} position={[0, y, -1.35 - (y - 2.2) * 0.15]} rotation={[-0.15, 0, 0]} castShadow>
            <boxGeometry args={[2.6, 0.3, 0.2]} />
          </mesh>
        ))}
        {[-1.3, 1.3].map((x) => (
          <mesh key={x} material={m.wood} position={[x, 2.9, 1.2]}>
            <boxGeometry args={[0.3, 1.4, 0.3]} />
          </mesh>
        ))}
        <mesh material={m.web} position={[1.25, 4.6, -0.55]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[2.0, 2.0]} />
        </mesh>
        <mesh material={m.web} position={[-0.6, 5.85, -1.6]} rotation={[-0.15, 0, Math.PI]}>
          <planeGeometry args={[1.5, 1.5]} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------- mountain */

const CRACKS: [number, number, number, number][] = [
  // x, y, angle, length (face-local)
  [-14, 18, 0.6, 16],
  [-4, 24, -0.4, 12],
  [8, 20, 0.9, 14],
  [18, 26, -0.7, 12],
  [-30, -4, 1.2, 14],
  [30, -6, -1.1, 14],
  [0, -10, 1.57, 14],
  [-6, -22, 0.5, 12],
  [6, -26, -0.6, 12],
  [-46, 12, 0.3, 14],
  [46, 14, -0.35, 14],
  [-20, -32, 0.9, 16],
  [22, -34, -0.8, 16],
];
const ROCKS = Array.from({ length: 30 }, (_, i) => ({
  p: [(rand(i * 7) - 0.5) * 120, (rand(i * 7 + 1) - 0.5) * 80, 1] as V3,
  s: 4 + rand(i * 7 + 2) * 9,
  v: (rand(i * 7 + 3) - 0.5) * 18,
  delay: rand(i * 7 + 4) * 0.5,
  spin: (rand(i * 7 + 5) - 0.5) * 4,
}));

function lidAngle(t: number) {
  // a peek on "he wakes up", then wide open on "two eyes opened", shut again once he stands
  const peek = ez(t, T_WAKES + 0.2, T_WAKES + 0.4) * (1 - ez(t, T_WAKES + 1.0, T_WAKES + 1.3));
  const open = ez(t, T_EYES - 0.05, T_EYES + 0.25) * (1 - ez(t, T_STOOD + 0.2, T_STOOD + 0.6));
  return -Math.max(0.42 * peek, open);
}

function Mountain({ t, m }: { t: number; m: T2M }) {
  const geos = useMountain();
  const lid = lidAngle(t);
  const crackT = t - T_CRACK;
  const look = t > T_EYES ? Math.sin((t - T_EYES) * 2.4) * 2.2 : 0;
  const snore = t < T_POWER;
  return (
    <>
      <mesh geometry={geos[0]} material={m.rockLow} receiveShadow castShadow />
      <mesh geometry={geos[1]} material={m.rock} receiveShadow castShadow />
      <mesh geometry={geos[2]} material={m.snow} receiveShadow castShadow />
      <group position={FACE} quaternion={FACE_Q}>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 30, 6, 0]}>
            <mesh material={m.socket} position={[0, 0, -1]}>
              <boxGeometry args={[27, 13, 8]} />
            </mesh>
            <group visible={t < T_STOOD + 0.6}>
              <mesh material={m.sclera} position={[0, 0, 1.2]} scale={[11.5, 5.4, 3]}>
                <sphereGeometry args={[1, 24, 12]} />
              </mesh>
              <mesh material={m.iris} position={[look, -0.4, 3.6]} scale={[4.2, 4.2, 1.2]}>
                <sphereGeometry args={[1, 20, 12]} />
              </mesh>
              <mesh material={m.pupil} position={[look, -0.4, 4.6]} scale={[1.3, 3.4, 0.6]}>
                <sphereGeometry args={[1, 12, 8]} />
              </mesh>
            </group>
            <group position={[0, 6.8 - lid * 9.5, 2.5 + lid * 2.2]}>
              <mesh material={m.rockDark} position={[0, -6.8, 0.6]} castShadow>
                <boxGeometry args={[28.5, 14, 5]} />
              </mesh>
            </group>
            <mesh material={m.rock} position={[side * 1.5, 15, 2.5]} rotation={[0, 0, side * (t > T_EYES ? -0.18 : 0.12)]} castShadow>
              <boxGeometry args={[34, 6, 9]} />
            </mesh>
          </group>
        ))}
        <mesh material={m.rock} position={[0, -12, 3]} castShadow>
          <boxGeometry args={[12, 14, 8]} />
        </mesh>
        <mesh material={m.socket} position={[0, -30, 1]} scale={[1, t > T_EYES ? 1.8 : 1, 1]}>
          <boxGeometry args={[34, 3, 4]} />
        </mesh>
        {CRACKS.map(([x, y, a, l], i) => {
          const g = ez(crackT, i * 0.05, i * 0.05 + 0.3);
          return (
            <mesh key={i} material={m.crack} position={[x, y, 3.2]} rotation={[0, 0, a]} scale={[Math.max(0.001, g) * l, 1.3, 1.6]} visible={g > 0}>
              <boxGeometry args={[1, 1, 1]} />
            </mesh>
          );
        })}
        {snore &&
          [0, 1, 2].map((i) => {
            const s = frac(t / 2.6 + i / 3);
            const sleeping = t < T_WAKES + 0.1 || t > T_WAKES + 1.4;
            return (
              <mesh key={i} material={m.cloud} position={[3 + s * 4, -22 - s * 6, 8 + s * 34]} scale={(2 + s * 6) * (sleeping ? 1 : 0.001)} visible={s < 0.92}>
                <icosahedronGeometry args={[1, 1]} />
              </mesh>
            );
          })}
      </group>
      {/* rock chunks falling off the face when he stands up */}
      {ROCKS.map((r, i) => {
        const tau = t - T_STOOD - r.delay;
        if (tau < 0 || tau > 4) return null;
        const p0 = faceWorld(r.p);
        const y = p0[1] - 30 * tau * tau;
        if (y < -20) return null;
        return (
          <mesh key={i} material={i % 3 ? m.rock : m.rockDark} position={[p0[0] + r.v * tau, y, p0[2] + 22 * tau]} rotation={[r.spin * tau, r.spin * tau * 0.7, 0]} scale={r.s} castShadow>
            <icosahedronGeometry args={[1, 0]} />
          </mesh>
        );
      })}
    </>
  );
}

/* --------------------------------------------------------------- giant */

const GIANT_FUR = ["#250c41", "#2d1154", "#19072f", "#3c1866", "#280f4c"];

function giantRise(t: number) {
  const p = ez(t, T_STOOD - 0.15, T_STOOD + 1.25, INOUT);
  return lerp(-130, 0, p) + 4 * Math.sin(Math.PI * ez(t, T_STOOD + 0.9, T_STOOD + 1.7));
}

function giantRig(t: number): GRig {
  const idle = G_IDLE(t);
  const c = clock(t);
  if (t < T_STOOD + 1.0) {
    const up = asG({ ...REST, l: { sx: -2.7, out: 0.6, tw: 0, e: -0.6 }, r: { sx: -2.7, out: 0.6, tw: 0, e: -0.6 }, hX: -0.25, lean: -0.05 }, { jaw: 0.7, lid: -0.4 });
    return up;
  }
  if (t < T_WITH - 0.15) {
    const look = asG({ ...idle, hX: 0.38, lean: 0.12 }, { jaw: 0.25, lid: -0.2, look: 0 });
    return gmix(asG({ ...REST, l: { sx: -2.7, out: 0.6, tw: 0, e: -0.6 }, r: { sx: -2.7, out: 0.6, tw: 0, e: -0.6 }, hX: -0.25 }, { jaw: 0.7, lid: -0.4 }), look, ez(t, T_STOOD + 1.0, T_STOOD + 1.8));
  }
  if (t >= T_NEVER - 0.1 && t < T_NOW - 0.1) {
    const tender = asG({ ...idle, hX: 0.42, hZ: 0.14, lean: 0.14, l: { sx: -0.6, out: 0.35, tw: 1.0, e: -1.2 }, r: { sx: -0.6, out: 0.35, tw: 1.0, e: -1.2 } }, { jaw: 0.08, lid: 0.45 });
    return gmix(asG(stompClap(c.bp), { jaw: 0.35 }), tender, ez(t, T_NEVER - 0.1, T_NEVER + 0.4));
  }
  const dance = asG(stompClap(c.on ? c.bp : 0), { jaw: 0.45, lid: 0 });
  return gmix(asG({ ...idle, hX: 0.38 }, { jaw: 0.25 }), dance, ez(t, T_WITH - 0.15, T_WITH + 0.3));
}

/* ---------------------------------------------------------------- hero */

function heroState(t: number): { rig: Rig; yaw: number; face: [number, number] } {
  const c = clock(t);
  const toGiant = Math.atan2(GP[0] - HS[0], GP[2] - HS[2]);
  if (t < T_OUT) return { rig: danceAt(t, 1), yaw: 0, face: [0.35, 0] };
  if (t < T_HUM) {
    const held = danceAt(T_OUT - 0.001, 1);
    const sc = ez(t, T_EYES + 0.2, T_EYES + 0.5);
    const rig = mixRig(held, { ...SCARED, hX: -0.3 }, sc * (1 - ez(t, T_RAN + 0.6, T_DIDNT)));
    const lookAround = t > T_RAN ? 0.6 * Math.sin((t - T_RAN) * 3.2) : 0;
    return { rig: { ...rig, hY: lookAround }, yaw: 0, face: t > T_EYES ? [0.6, 1] : [0, 0.3] };
  }
  if (t < T_DANCED) {
    const s = Math.sin((t - T_HUM) * 3.6);
    return { rig: withKnees({ ...REST, l: { sx: 0.05, out: 0.15, tw: 0, e: -0.3 }, r: { sx: 0.05, out: 0.15, tw: 0, e: -0.3 }, tilt: 0.06 * s, hZ: -0.12 * s, hX: 0.08 }, 0.08 + 0.06 * s), yaw: 0, face: [0.05, -0.2] };
  }
  if (t < T_STOOD - 0.05) {
    const bp = inBreak(t, 2) ? c.bp : (t - BREAKS[2].start) / BREAKS[2].beat;
    return { rig: mixRig(REST, shuffleMove(bp), ez(t, T_DANCED, T_DANCED + 0.25)), yaw: 0, face: [0.3, 0] };
  }
  if (t < T_WITH - 0.1) {
    const turn = ez(t, T_STOOD + 0.2, T_STOOD + 0.9);
    return { rig: mixRig(REST, AWE, ez(t, T_STOOD, T_STOOD + 0.5)), yaw: lerp(0, toGiant + 0.35, turn), face: [0.7, 1] };
  }
  if (t >= T_NEVER && t < T_NOW - 0.2) {
    const look = { ...REST, hX: -0.5, l: { sx: 0.05, out: 0.2, tw: 0, e: -0.25 }, r: { sx: 0.05, out: 0.2, tw: 0, e: -0.25 } };
    return { rig: mixRig(stompClap(c.bp), look, ez(t, T_NEVER, T_NEVER + 0.4)), yaw: lerp(0, toGiant + 0.35, ez(t, T_NEVER, T_NEVER + 0.6)), face: [0.3, 0.1] };
  }
  const back = ez(t, T_WITH - 0.1, T_WITH + 0.4);
  const yaw = t < T_NOW ? lerp(toGiant + 0.35, 0, back) : 0;
  return { rig: t > T_NOW ? pumpMove(c.bp, 1) : stompClap(c.on ? c.bp : 0), yaw, face: [0.4, 0] };
}

/* ===================================================================== camera */

interface Shot {
  at: number;
  pos: V3;
  look: V3;
  fov: number;
  pos2?: V3;
  look2?: V3;
  push?: number;
  f?: number; // f-stop for depth of field (none on wide shots)
  focus?: V3;
  dark?: boolean;
}

const B = (i: number, beats = 0) => BREAKS[i].start + BREAKS[i].first + beats * BREAKS[i].beat;
const head = (p: V3, y = 4.6): V3 => [p[0], p[1] + y, p[2]];
const toward = (p: V3, to: V3, d: number, y: number, side = 0): V3 => {
  const a = Math.atan2(to[0] - p[0], to[2] - p[2]);
  return [p[0] + Math.sin(a) * d + Math.cos(a) * side, p[1] + y, p[2] + Math.cos(a) * d - Math.sin(a) * side];
};
const HH = head(HS);
const GH = GIANT_HEAD;
const CONE_F: V3 = [0, 5, 4.6];

export const SHOTS: Shot[] = [
  // In this town… — the whole town from the air, mountain behind
  { at: 0, pos: [120, 175, 360], look: [0, 40, -140], fov: 50, pos2: [70, 165, 320], push: 0.03 },
  // …the music — the speaker totem from low
  { at: 1.38, pos: [6, 2.2, 15], look: [0, 12, 0], fov: 62, push: 0.12, f: 5, focus: CONE_F },
  // never stops. — straight down on the dancing crowd
  { at: 2.15, pos: [0, 95, 14], look: [0, 0, 0], fov: 46, push: 0.1 },
  // break 1: drone dive over the plaza
  { at: B(0, -0.2), pos: [-80, 46, 140], look: [0, 6, 0], fov: 58, pos2: [-20, 30, 52], look2: [0, 4, -30] },
  { at: B(0, 3), pos: [HS[0] - 6.5, 3.2, HS[2] - 4], look: [HS[0] - 6, 4.6, HS[2] + 14], fov: 64, f: 4.5, focus: [HS[0] - 6, 4.6, HS[2] + 3] },
  { at: B(0, 5), pos: [6, 72, 30], look: [0, 0, 0], fov: 42, push: 0.16 },
  // Because under the mountain — down the street to the mountain
  { at: BREAKS[0].start + BREAKS[0].dur, pos: [-30, 16, 46], look: [0, 120, -420], fov: 56, push: 0.08 },
  // …sleeps a monster — the mountain, wide
  { at: T_MOUNTAIN + 0.3, pos: [95, 70, -60], look: [0, 150, -420], fov: 46, pos2: [70, 70, -70] },
  // monster. — the sleeping face, snoring
  { at: T_MONSTER, pos: add(FACE, [14, 60, 250]), look: add(FACE, [0, -6, 0]), fov: 44, push: 0.14 },
  // And if the music stops… — speaker cone, close
  { at: T_STOPS - 0.36, pos: [2.5, 6, 13], look: CONE_F, fov: 46, push: 0.1, f: 4, focus: CONE_F },
  // he wakes up — push into the eyes
  { at: T_WAKES - 0.14, pos: add(EYE_L, [-6, 20, 120]), look: EYE_L, fov: 38, pos2: add(EYE_L, [-3, 12, 72]) },
  // Every speaker plays the same song — speakers lining the street
  { at: T_SPEAKER - 0.05, pos: [6, 10, 175], look: [0, 9, 70], fov: 50, pos2: [4, 10, 150] },
  { at: T_SPEAKER + 0.9, pos: toward(ROOF_SPK, O, 15, 4.5, 6), look: add(ROOF_SPK, [0, 1.5, 0]), fov: 50, f: 6, push: 0.08 },
  // Day and night. — the clock spins
  { at: T_NIGHT - 0.05, pos: toward(CLOCK, O, 22, 2, -4), look: CLOCK, fov: 42, push: 0.12, f: 8 },
  // The baker dances while he bakes.
  { at: T_BAKER - 0.08, pos: toward(BAKER, O, 12, 8.2, 5), look: head(BAKER, 3.0), fov: 50, f: 4.5, pos2: toward(BAKER, O, 11, 8, 1) },
  { at: 16.2, pos: toward(BAKER, O, 7.5, 7.6, -2.5), look: toward(BAKER, O, 1.4, 3.9), fov: 46, f: 3.5, push: 0.1 },
  // The mayor dances in his sleep.
  { at: T_MAYOR - 0.08, pos: toward(MAYOR, O, 11, -4.2, 2.5), look: head(MAYOR, 3.0), fov: 52, f: 6 },
  { at: 18.0, pos: toward(MAYOR, O, 6.5, 4.8, -1), look: head(MAYOR, 4.9), fov: 44, f: 3.5, push: 0.08 },
  // Grandma hasn't sat down — the chair in focus, grandma behind
  { at: T_GRANDMA - 0.08, pos: toward(CHAIR, O, 7, 4, 3), look: head(CHAIR, 3.4), fov: 48, f: 2.8, focus: head(CHAIR, 3.6) },
  // …in forty years. — grandma
  { at: 20.08, pos: toward(GRANDMA, O, 7.5, 4.2, -1.5), look: head(GRANDMA, 4.4), fov: 46, f: 3.5, push: 0.1 },
  // break 2: groove
  { at: B(1, -0.07), pos: toward(GRANDMA, O, 10, 1.4, 2), look: head(GRANDMA, 3.2), fov: 58, f: 5 },
  { at: B(1, 0.96), pos: toward(BAKER, O, 10, 7.5, -4), look: head(BAKER, 2.8), fov: 54, f: 5 },
  { at: B(1, 1.96), pos: toward(MAYOR, O, 9, -3.6, -2.5), look: head(MAYOR, 3), fov: 52, f: 6 },
  { at: B(1, 3.0), pos: [-70, 60, 95], look: [0, 4, 0], fov: 48 },
  { at: BREAKS[1].start + 2.35, pos: [3, 3.5, 13], look: [0, 11, 0], fov: 60, f: 6 },
  { at: BREAKS[1].start + 2.53, pos: toward(GRANDMA, O, 6.5, 4.6, 1), look: head(GRANDMA, 4.6), fov: 46, f: 3.5 },
  { at: BREAKS[1].start + 2.69, pos: [HS[0] - 5, 2.4, HS[2] + 9], look: [HS[0] + 2, 4.5, HS[2] - 4], fov: 62, f: 4.5 },
  { at: BREAKS[1].start + 2.88, pos: [0, 85, 40], look: [0, 0, 0], fov: 50 },
  { at: BREAKS[1].start + 3.23, pos: toward(GRANDMA, O, 8, 3.5, -2), look: head(GRANDMA, 3.6), fov: 50, f: 4 },
  // the break card: a frozen wide over the town
  { at: T_BREAK - 0.26, pos: [-150, 120, 230], look: [0, 30, -80], fov: 46 },
  // Then, on Tuesday…
  { at: BREAK_END, pos: [-80, 62, 100], look: [0, 4, 0], fov: 50, pos2: [-60, 54, 92] },
  // the power went out. — transformer sparks, then the totem dies
  { at: T_POWER - 0.2, pos: add(TRANSFORMER, [5, -5, -15]), look: add(TRANSFORMER, [0, 0.5, 0]), fov: 46, f: 7, push: 0.08 },
  { at: T_OUT - 0.04, pos: [4, 7, 17], look: [0, 12, 0], fov: 60, dark: true },
  // Silence. — straight down on the frozen crowd
  { at: T_SILENCE - 0.05, pos: [4, 82, 30], look: [0, 0, 2], fov: 46, dark: true },
  // The whole town froze. — frozen faces, then the frozen town
  { at: 34.25, pos: [HS[0] + 2, 4.8, HS[2] - 7], look: [HS[0] - 5, 4.4, HS[2] + 4], fov: 50, f: 4, dark: true, pos2: [HS[0] + 3.5, 4.8, HS[2] - 5.5] },
  { at: T_FROZE - 0.05, pos: [-130, 115, 250], look: [0, 25, -100], fov: 48, dark: true },
  // The mountain cracked.
  { at: T_CRACK - 0.18, pos: [8, 6, 46], look: [0, 150, -400], fov: 52, dark: true },
  { at: T_CRACK + 0.45, pos: add(FACE, [-20, 26, 120]), look: FACE, fov: 44, dark: true },
  // Two eyes opened.
  { at: T_EYES - 0.12, pos: add(EYES_W, [0, 45, 270]), look: EYES_W, fov: 40, pos2: add(EYES_W, [0, 34, 210]), dark: true },
  { at: T_EYES + 0.42, pos: add(EYE_R, [3, 8, 55]), look: EYE_R, fov: 36, push: 0.2, dark: true },
  { at: T_EYES + 0.85, pos: [HS[0] + 1, 5.4, HS[2] + 7.5], look: [HS[0] - 1, 6.5, HS[2] - 8], fov: 56, f: 4, dark: true },
  // Everyone ran.
  { at: T_RAN - 0.04, pos: [45, 115, 150], look: [0, 0, 0], fov: 56, dark: true },
  { at: T_RAN + 0.62, pos: [HS[0] + 4, 3.2, 70], look: [HS[0], 4, 30], fov: 50, dark: true },
  // I didn't. — the hero alone in the empty plaza
  { at: T_DIDNT - 0.04, pos: [HS[0] + 16, 60, HS[2] + 52], look: HS, fov: 40, push: 0.1, dark: true },
  // I hummed the song…
  { at: T_HUM - 0.04, pos: toward(HS, [0, 0, 100], 7.5, 5, 0.6), look: head(HS, 5.0), fov: 40, f: 3, push: 0.08 },
  // …and I danced.
  { at: T_DANCED - 0.04, pos: [HS[0] - 3, 3.6, HS[2] + 14], look: [HS[0], 3.2, HS[2]], fov: 46, f: 5 },
  // break 3: the hero's shuffle
  { at: B(2, -0.1), pos: [HS[0] + 2, 1.1, HS[2] + 9], look: [HS[0], 4.2, HS[2]], fov: 60, f: 4 },
  { at: B(2, 2), pos: [HS[0], 150, HS[2] + 10], look: HS, fov: 38, push: 0.12 },
  { at: B(2, 4), pos: [HS[0] + 1.5, 0.9, HS[2] + 5.5], look: [HS[0], 0.9, HS[2]], fov: 48, f: 3 },
  { at: B(2, 5), pos: [6, 12, 52], look: [0, 150, -400], fov: 50 },
  // He stood up.
  { at: T_STOOD - 0.04, pos: [62, 48, 105], look: [GP[0], 62, GP[2]], fov: 56 },
  // Taller than the clock tower. — far back, giant beside the tower
  { at: T_TALLER - 0.05, pos: [-30, 40, 360], look: [-12, 66, -120], fov: 34, pos2: [-30, 38, 335] },
  // Then he started dancing… — giant face
  { at: T_WITH - 0.08, pos: add(GH, [12, -6, 175]), look: GH, fov: 36, push: 0.06 },
  // …with me. — the hero in front, the giant towering behind
  { at: 50.12, pos: [HS[0] + 3, 1.6, HS[2] + 15], look: [HS[0] + 4, 40, -100], fov: 62, f: 5, focus: HH },
  // break 4: both dancing
  { at: B(3, -0.4), pos: [70, 55, 250], look: [6, 55, -80], fov: 48 },
  { at: B(3, 1), pos: [GP[0] - 10, 14, GP[2] + 98], look: [GP[0], 20, GP[2]], fov: 54 },
  { at: B(3, 3), pos: [-130, 150, 130], look: [5, 35, -60], fov: 50, pos2: [-70, 150, 170] },
  // He was never sleeping.
  { at: T_NEVER - 0.05, pos: add(GH, [-10, -22, 190]), look: add(GH, [0, -6, 10]), fov: 36, push: 0.06 },
  // He was waiting for a partner.
  { at: T_PARTNER - 0.05, pos: add(GH, [32, 26, -30]), look: HS, fov: 40, push: 0.1 },
  // Now nobody in this town dances alone.
  { at: T_NOW - 0.05, pos: [60, 70, 125], look: [0, 0, 0], fov: 52, pos2: [45, 60, 105] },
  { at: 58.05, pos: [70, 120, 330], look: [0, 50, -150], fov: 52, pos2: [110, 230, 600] },
];

const PUNCH = [1.38, 2.15, B(0, 3), T_MONSTER, T_STOPS - 0.36, T_WAKES - 0.14, T_POWER - 0.2, T_CRACK - 0.18, T_EYES - 0.12, T_RAN - 0.04, T_STOOD - 0.04, T_WITH - 0.08, ...[2.35, 2.53, 2.69, 2.88, 3.23].map((x) => BREAKS[1].start + x)];

function shakeAmp(t: number) {
  const win = (a: number, dur: number, amp: number) => (t >= a && t < a + dur ? amp * (1 - (t - a) / dur) ** 2 : 0);
  let amp = win(T_CRACK, 1.0, 1.4) + win(T_EYES, 0.6, 0.9) + win(T_STOOD, 1.6, 1.8) + win(T_POWER, 0.25, 0.3);
  // the mountain shakes to the hero's beat, the giant's stomps shake the town
  if (inBreak(t, 2)) amp += 0.35 * hit(breakBeat(t, 2), 9);
  const c = clock(t);
  if (c.on && t > T_WITH && (t < T_NEVER - 0.1 || t > T_NOW)) {
    const k = c.bp / 2;
    amp += 0.6 * Math.exp(-frac(k) * 8);
  }
  return amp;
}

/** Time the 3D scene shows: the break card freezes it. */
export const sceneTime = (t: number) => (t >= T_BREAK && t < BREAK_END ? T_BREAK - 0.01 : t);

export interface CamState {
  pos: V3;
  look: V3;
  fov: number;
  focus: number;
  fstop: number;
  dark: boolean;
}
export function camState(t: number, raw: number): CamState {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].at) i++;
  const s = SHOTS[i];
  const end = SHOTS[i + 1]?.at ?? s.at + 3;
  const p = ezio(t, s.at, end);
  const pos = s.pos2 ? s.pos.map((v, k) => lerp(v, s.pos2![k], p)) : [...s.pos];
  const look = s.look2 ? s.look.map((v, k) => lerp(v, s.look2![k], p)) : [...s.look];
  const inCard = raw >= T_BREAK && raw < BREAK_END;
  const brk = inCard ? 0.08 * ez(raw, T_BREAK, BREAK_END, INOUT) : 0;
  const k = 1 - (s.push ?? 0.04) * ez(t, s.at, end + 0.6, INOUT) - brk;
  const d = Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]);
  const amp = inCard ? 0 : shakeAmp(t);
  const j = d * 0.0045 * amp;
  const sx = Math.sin(t * 61) * j + Math.sin(t * 0.5) * d * 0.0008;
  const sy = Math.cos(t * 47) * j * 0.7 + Math.cos(t * 0.6) * d * 0.0005;
  const punch = PUNCH.reduce((a, q) => a + (t >= q - 0.02 ? ez(t, q - 0.02, q + 0.07) * (1 - ez(t, q + 0.1, q + 0.6)) : 0), 0);
  const c = clock(t);
  const beatPunch = c.on && c.style !== "bed" && !inCard ? 0.03 * hit(c.bp, 8) : 0;
  const camPos: V3 = [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k];
  const focusP = s.focus ?? (look as V3);
  return {
    pos: camPos,
    look: [look[0] + sx, look[1] + sy, look[2]],
    fov: s.fov * (1 - 0.07 * Math.min(1, punch) - beatPunch),
    focus: s.f ? Math.hypot(camPos[0] - focusP[0], camPos[1] - focusP[1], camPos[2] - focusP[2]) : 0,
    fstop: s.f ?? 0,
    dark: !!s.dark,
  };
}

/** Exposure for Blender (Standard view transform): darker once the power is out. */
const EXPO = -0.55;
const EXPO_DARK = -1.05;

function blocksLens(x: number, z: number, c: { pos: V3; look: V3 }) {
  if (c.pos[1] > 8.5) return false;
  const vx = c.look[0] - c.pos[0];
  const vz = c.look[2] - c.pos[2];
  const len = Math.hypot(vx, vz) || 1;
  const ux = x - c.pos[0];
  const uz = z - c.pos[2];
  const along = (ux * vx + uz * vz) / len;
  const side = Math.abs(ux * vz - uz * vx) / len;
  return Math.hypot(ux, uz) < 2.6 || (along > -0.8 && along < 6 && side < 1.7 + along * 0.4);
}

function Camera({ c }: { c: CamState }) {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(...c.pos);
    camera.lookAt(...c.look);
    const pc = camera as THREE.PerspectiveCamera;
    pc.fov = c.fov;
    pc.near = 0.3;
    pc.far = 9000;
    pc.updateProjectionMatrix();
    camera.userData.focus = c.focus;
    camera.userData.fstop = c.fstop;
    camera.userData.exposure = c.dark ? EXPO_DARK : EXPO;
  }, [camera, c]);
  return null;
}

/* ===================================================================== scene */

function useFace(open: number, blink: number, brow: number) {
  const f = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { c, tex, mat: new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }) };
  }, []);
  useLayoutEffect(() => {
    drawFace(f.c.getContext("2d")!, 512, open, blink, brow);
    f.tex.needsUpdate = true;
  }, [f, open, blink, brow]);
  return f.mat;
}

function SkyDome() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color("#1f6fe8") }, bottom: { value: new THREE.Color("#bfe6ff") } },
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.6 + 0.05, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.7)), 1.0); }",
      }),
    [],
  );
  return (
    <mesh material={mat}>
      <sphereGeometry args={[8000, 32, 16]} />
    </mesh>
  );
}

export function Scene({ t, raw }: { t: number; raw: number }) {
  const m = useMaterials();
  const tm = useT2Mats();
  const npc = useNpcMats();
  const pm = useProps();
  const gm = useGiantMats();
  useMemo(() => {
    gm.body.color.set("#1e0630");
    gm.skin.color.set("#2c0a40");
    gm.dark.color.set("#0d0414");
  }, [gm]);
  const palmRef = useRef<THREE.Group>(null);
  const town = useTownItems();
  const back = useBackdrop();
  const bunting = useBunting();
  const cam = camState(t, raw);
  const hero = heroState(t);
  const blinkPhase = (t + 0.4) % 3.1;
  const blink = blinkPhase < 0.13 ? Math.sin((blinkPhase / 0.13) * Math.PI) : 0;
  const heroFace = useFace(hero.face[0], Math.max(blink, 0), hero.face[1]);
  const leoMats = useMemo(
    () => ({
      ...m,
      hoodie: new THREE.MeshStandardMaterial({ color: "#e6e9ee", roughness: 0.8 }),
      hoodieDark: new THREE.MeshStandardMaterial({ color: "#d2d6dd", roughness: 0.8 }),
      hoodieLight: new THREE.MeshStandardMaterial({ color: "#f5f6f8", roughness: 0.8 }),
    }),
    [m],
  );
  const c = clock(t);
  const frozen = t >= T_OUT && t < T_NOW - 0.4;
  const charT = frozen ? T_OUT - 0.001 : t;
  const cc = clock(charT);
  const bakerRig = cc.style === "b2" ? grooveMove(cc.bp) : kneadMove(cc.style === "bed" ? cc.bp / 2 : cc.bp);
  const mayorRig = cc.style === "b2" ? mixRig(grooveMove(cc.bp), sleepMove(cc.bp), 0.5) : sleepMove(cc.style === "bed" ? cc.bp / 2 : cc.bp);
  const grandmaRig = cc.style === "b2" ? grooveMove(cc.bp, true) : grooveMove(cc.style === "bed" ? cc.bp / 2 : cc.bp, Math.floor(cc.bp / 8) % 2 === 1);
  const yawB = yawTo(BAKER, O);
  const yawM = yawTo(MAYOR, O);
  const yawG = yawTo(GRANDMA, O) - 0.25;
  const giantY = giantRise(t);
  const giantOn = t > T_STOOD - 0.2;
  const sparkT = t - T_POWER;
  const ground = ez(t, T_STOOD - 0.3, T_STOOD);

  return (
    <>
      <Camera c={cam} />
      <fog attach="fog" args={[new THREE.Color("#cfe6ff"), 700, 3200]} />
      <SkyDome />
      <hemisphereLight args={[new THREE.Color("#e3f0ff"), new THREE.Color("#7c86c8"), 1.25]} />
      <directionalLight
        position={[-160, 260, 220]}
        intensity={2.4}
        color="#fff4e0"
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-left={-220}
        shadow-camera-right={220}
        shadow-camera-top={220}
        shadow-camera-bottom={-220}
        shadow-camera-near={1}
        shadow-camera-far={900}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
      />
      {/* ground, plaza, streets */}
      <mesh material={tm.grass} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[9000, 9000]} />
      </mesh>
      <Inst geo={BOX} mat={tm.road} items={town.roads} cast={false} />
      <mesh material={tm.plaza} position={[0, 0.15, 0]} receiveShadow>
        <cylinderGeometry args={[PLAZA_R, PLAZA_R, 0.3, 96]} />
      </mesh>
      {/* town */}
      <Inst geo={BOX} mat={tm.inst} items={town.walls} />
      <Inst geo={ROOF_GEO} mat={tm.instFlat} items={town.roofs} />
      <Inst geo={BOX} mat={tm.window} items={town.wins} cast={false} />
      <Inst geo={BOX} mat={tm.inst} items={town.doors} cast={false} />
      <Inst geo={BOX} mat={tm.inst} items={town.trunks} />
      <Inst geo={TREE_GEO} mat={tm.instFlat} items={town.trees} />
      <Inst geo={PEAK_GEO} mat={tm.instFlat} items={back.hills} cast={false} />
      <Inst geo={PEAK_GEO} mat={tm.instFlat} items={back.peaks} cast={false} />
      <Inst geo={PUFF_GEO} mat={tm.cloud} items={back.puffs} cast={false} />
      <Facades t={t} m={tm} />
      <Tower t={t} m={tm} />
      <Totem t={t} m={tm} />
      <StreetSpeakers t={t} m={tm} />
      <Inst geo={FLAG_GEO} mat={tm.instFlat} items={bunting} cast={false} />
      {BUNT_POLES.map((p, i) => (
        <mesh key={i} material={tm.pole} position={[p[0], 5.2, p[2]]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 10.4, 8]} />
        </mesh>
      ))}
      <Mountain t={t} m={tm} />
      {/* transformer on a pole, sparks when the power goes out */}
      <group position={[TRANSFORMER[0], 0, TRANSFORMER[2]]}>
        <mesh material={tm.pole} position={[0, 8, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.4, 16, 10]} />
        </mesh>
        <mesh material={tm.metal} position={[0, 12.5, 0.9]} castShadow>
          <cylinderGeometry args={[1.1, 1.1, 2.8, 16]} />
        </mesh>
        <mesh material={tm.cab} position={[0, 15.5, 0]}>
          <boxGeometry args={[5, 0.4, 0.4]} />
        </mesh>
      </group>
      {sparkT >= 0 && sparkT < 0.55 && (
        <group position={add(TRANSFORMER, [0, 1.4, 1.8])}>
          <mesh material={tm.spark} scale={0.9 * (1 - sparkT / 0.55) + 0.15}>
            <icosahedronGeometry args={[1, 1]} />
          </mesh>
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            const d = sparkT * (14 + 8 * rand(i));
            return (
              <mesh key={i} material={i % 2 ? tm.spark : tm.sparkBlue} position={[Math.cos(a) * d, Math.sin(a) * d * 0.7 - 10 * sparkT * sparkT, 1 + d * 0.3]} rotation={[0, 0, a]} scale={[0.8, 0.09, 0.09]}>
                <boxGeometry args={[1, 1, 1]} />
              </mesh>
            );
          })}
          <pointLight color="#dff0ff" intensity={4000 * (1 - sparkT / 0.55)} distance={60} decay={2} />
        </group>
      )}
      {/* the crowd */}
      <Crowd t={t} mats={tm.inst} />
      {FOLK.map((f, i) => {
        const st = folkState(t, f);
        if (!st.visible || blocksLens(st.pos[0], st.pos[2], cam)) return null;
        return (
          <group key={i} position={st.pos} rotation={[0, st.yaw, 0]}>
            <NpcFigure rig={st.rig} mats={npc[f.look]} faceMat={st.face === "happy" ? tm.faceHappy : st.face === "scared" ? tm.faceScared : tm.facePlain} hair={f.hair} />
          </group>
        );
      })}
      {/* the baker, the mayor, grandma */}
      <BakeryCounter m={tm} />
      <group position={BAKER} rotation={[0, yawB, 0]}>
        <NpcFigure
          rig={bakerRig}
          mats={pm.baker}
          faceMat={frozen ? tm.facePlain : tm.faceHappy}
          hair={0}
          hat={
            <>
              <ChefHat m={pm} />
              <mesh geometry={UNIT} material={pm.baker.hair} position={[0, 0.34, 0.63]} scale={[0.62, 0.13, 0.08]} />
            </>
          }
          body={<mesh geometry={UNIT} material={pm.white} position={[0, 0.8, 0.51]} scale={[1.55, 1.6, 0.02]} />}
        />
      </group>
      <group position={MAYOR} rotation={[0, yawM, 0]}>
        <NpcFigure
          rig={mayorRig}
          mats={tm.pajama}
          faceMat={tm.faceSleep}
          hair={0}
          hat={
            <group position={[0, 1.35, 0]} rotation={[-0.35, 0, -0.45]}>
              <mesh material={tm.capWhite} position={[0, 0, 0]}>
                <cylinderGeometry args={[0.72, 0.72, 0.25, 16]} />
              </mesh>
              <mesh material={tm.capBlue} position={[0, 0.9, 0]}>
                <coneGeometry args={[0.7, 1.8, 16]} />
              </mesh>
              <mesh material={tm.capWhite} position={[0, 1.85, 0]}>
                <icosahedronGeometry args={[0.28, 1]} />
              </mesh>
            </group>
          }
        />
        {!frozen &&
          [0, 1, 2].map((i) => {
            const s = frac(t * 0.55 + i / 3);
            return (
              <mesh key={i} material={tm.z} position={[1.2 + s * 1.5, 6.3 + s * 3, 0.2]} scale={0.6 + s * 0.9} visible={s < 0.9}>
                <planeGeometry args={[1, 1]} />
              </mesh>
            );
          })}
      </group>
      <RockingChair t={t} m={tm} />
      <group position={GRANDMA} rotation={[0, yawG, 0]}>
        <NpcFigure
          rig={grandmaRig}
          mats={tm.grandma}
          faceMat={frozen ? tm.facePlain : tm.faceHappy}
          hair={0}
          hat={<mesh geometry={UNIT} material={tm.grandma.hair} position={[0, 1.55, -0.45]} scale={[0.75, 0.62, 0.62]} castShadow />}
        />
      </group>
      {/* the hero */}
      <group position={HS} rotation={[0, hero.yaw, 0]}>
        <LeoFigure rig={hero.rig} m={leoMats} faceMat={heroFace} />
      </group>
      {/* the giant, rising out of the valley */}
      <mesh material={tm.socket} position={[GP[0], 0.08, GP[2]]} scale={[ground * 1, 1, ground * 1]} visible={ground > 0}>
        <cylinderGeometry args={[46, 46, 0.1, 40]} />
      </mesh>
      {giantOn && (
        <group position={[GP[0], giantY, GP[2]]} scale={GS}>
          <GiantFigure rig={giantRig(t)} gm={gm} palmRef={palmRef} eyes={2} fur={GIANT_FUR} />
        </group>
      )}
      <GroundBurst t={t} m={tm} />
    </>
  );
}

/* debris and dust where the giant breaks out of the ground */
const BURST = Array.from({ length: 26 }, (_, i) => ({
  a: rand(i * 5) * Math.PI * 2,
  r: 18 + rand(i * 5 + 1) * 26,
  vy: 40 + rand(i * 5 + 2) * 45,
  vo: 10 + rand(i * 5 + 3) * 22,
  s: 3 + rand(i * 5 + 4) * 6,
}));
const DUST = Array.from({ length: 16 }, (_, i) => ({
  a: rand(i * 9 + 100) * Math.PI * 2,
  r: 20 + rand(i * 9 + 101) * 30,
  y: 3 + rand(i * 9 + 102) * 20,
  s: 5 + rand(i * 9 + 103) * 9,
  d: rand(i * 9 + 104) * 0.5,
}));
function GroundBurst({ t, m }: { t: number; m: T2M }) {
  const tau = t - (T_STOOD - 0.1);
  if (tau < 0 || tau > 4.5) return null;
  return (
    <>
      {BURST.map((b, i) => {
        const y = b.vy * tau - 30 * tau * tau;
        if (y < -3) return null;
        const r = b.r + b.vo * tau;
        return (
          <mesh key={i} material={i % 2 ? m.rock : m.rockDark} position={[GP[0] + Math.sin(b.a) * r, y, GP[2] + Math.cos(b.a) * r]} rotation={[tau * 3, tau * 2, 0]} scale={b.s} castShadow>
            <icosahedronGeometry args={[1, 0]} />
          </mesh>
        );
      })}
      {DUST.map((q, i) => {
        const g = ez(tau, q.d, q.d + 2.4);
        const fade = 1 - ez(tau, 2.4 + q.d, 4.4);
        const r = q.r + 30 * g;
        return (
          <mesh key={`d${i}`} material={m.dust} position={[GP[0] + Math.sin(q.a) * r, q.y + 22 * g, GP[2] + Math.cos(q.a) * r * 0.7]} rotation={[q.a, q.a * 2, 0]} scale={[(q.s + 10 * g) * fade + 0.01, (q.s * 0.7 + 7 * g) * fade + 0.01, (q.s + 9 * g) * fade + 0.01]}>
            <icosahedronGeometry args={[1, 1]} />
          </mesh>
        );
      })}
    </>
  );
}

const DPR = 2;

export function Town2Stage({ t, width = W, height = H }: { t: number; width?: number; height?: number }) {
  return (
    <ThreeCanvas width={width} height={height} shadows="soft" dpr={DPR} flat gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ position: [0, 50, 200], fov: 50, near: 0.3, far: 9000 }}>
      <Scene t={sceneTime(t)} raw={t} />
    </ThreeCanvas>
  );
}

