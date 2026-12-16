/**
 * 3D stage for "Dance Tower" (In this town, the charts decide who dances).
 *
 * A block town square with a chart tower and its leaderboard, a crowd of
 * block figures and Leo (the hoodie avatar of Stage3D.tsx, rebuilt here on a
 * full dance rig: shoulders, upper-arm twist, elbows, hips and knees, feet
 * stay on the floor). The crowd dances the trend dance on the song's beat
 * grid (walk in, chest rolls with a point, alternating waves, alternating
 * arm crosses with a knee bounce), a different "old" dance on the bed, holds
 * up copy signs that get stamped and crumble, and turns to the tower.
 * Leo's new game is a space world with its own name sign and items.
 *
 * Own shapes, own game names (Block Tycoon, Neon Orbit are fictional), no
 * Roblox meshes, textures or logos.
 */
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import type React from "react";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Easing, interpolate, spring } from "remotion";
import { Cloud, Desk, NPC_LOOKS, UNIT, canvasTexture, clampOpts, drawFace, rb, tileTexture, useAvatarGeo, useMaterials, type Mats } from "../three/Stage3D";
import {
  FPS,
  SONG_AT,
  SONG_BEAT,
  SONG_PHASE,
  T_BUT,
  T_CHANGED,
  T_COPIED,
  T_COPIES,
  T_ELSE,
  T_EXCEPT,
  T_ITEMS,
  T_KEPT,
  T_LEO1,
  T_LEO2,
  T_MONDAY1,
  T_MONDAY2,
  T_NAME,
  T_NEVER,
  T_NUMBER1,
  T_NUMBER2,
  T_TOWER,
  T_TURNED,
  T_WHOLE,
  T_WORLD,
  songTime,
} from "./timing";

const W = 1080;
const H = 1920;

/* ---------------------------------------------------------------- helpers */

export const INOUT = Easing.bezier(0.65, 0, 0.35, 1);
export const OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const ez = (t: number, a: number, b: number, fn = OUT) => interpolate(t, [a, b], [0, 1], { ...clampOpts, easing: fn });
export const ezio = (t: number, a: number, b: number) => ez(t, a, b, INOUT);
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const spr = (t: number, at: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  t < at ? 0 : spring({ frame: (t - at) * FPS, fps: FPS, config: { damping: 14, stiffness: 160, mass: 1, ...cfg } });
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Story moments in Leo's new world (space) and the Monday reveal. */
const SPACE_FROM = 18.38;
const SPACE_TO = 21.27;
/** Bed grid (story), on the song's grid. */
const BED0 = 3.574;
const bedBeat = (t: number) => (t - BED0) / SONG_BEAT;
const songBeat = (s: number) => (s - SONG_PHASE) / SONG_BEAT;

export type Env = "day" | "dusk" | "space";
export const envAt = (t: number): Env => (t < T_MONDAY1 || t >= SPACE_TO ? "dusk" : t >= SPACE_FROM ? "space" : "day");

/* ---------------------------------------------------------------- the rig */

export interface Arm {
  sx: number; // shoulder pitch (- = forward/up)
  out: number; // shoulder roll away from the body
  tw: number; // upper-arm twist: + turns the elbow bend toward the body's centre
  e: number; // elbow (- = forearm forward)
  sy?: number; // shoulder yaw toward the centre (applied after pitch)
  fx?: number; // shoulder shifted toward the centre (crossed-arm poses)
  fz?: number; // shoulder shifted forward
}
export interface Rig {
  l: Arm; // arm on the figure's -x side (screen left when it faces the camera)
  r: Arm;
  lHip: number; // leg pitch (- = forward)
  rHip: number;
  lKnee: number; // knee (+ = shin back)
  rKnee: number;
  lean: number;
  tilt: number;
  twist: number;
  hX: number;
  hY: number;
  hZ: number;
  bob: number;
}

export const ARM0: Arm = { sx: 0.02, out: 0.07, tw: 0, e: -0.12 };
export const REST: Rig = { l: ARM0, r: ARM0, lHip: 0, rHip: 0, lKnee: 0, rKnee: 0, lean: 0, tilt: 0, twist: 0, hX: 0, hY: 0, hZ: 0, bob: 0 };

const mixArm = (a: Arm, b: Arm, p: number): Arm => ({
  sx: lerp(a.sx, b.sx, p),
  out: lerp(a.out, b.out, p),
  tw: lerp(a.tw, b.tw, p),
  e: lerp(a.e, b.e, p),
  sy: lerp(a.sy ?? 0, b.sy ?? 0, p),
  fx: lerp(a.fx ?? 0, b.fx ?? 0, p),
  fz: lerp(a.fz ?? 0, b.fz ?? 0, p),
});
export function mixRig(a: Rig, b: Rig, p: number): Rig {
  if (p <= 0) return a;
  if (p >= 1) return b;
  const o = { ...a, l: mixArm(a.l, b.l, p), r: mixArm(a.r, b.r, p) };
  (["lHip", "rHip", "lKnee", "rKnee", "lean", "tilt", "twist", "hX", "hY", "hZ", "bob"] as const).forEach((k) => (o[k] = lerp(a[k], b[k], p)));
  return o;
}
export const mirror = (r: Rig): Rig => ({ ...r, l: r.r, r: r.l, lHip: r.rHip, rHip: r.lHip, lKnee: r.rKnee, rKnee: r.lKnee, tilt: -r.tilt, twist: -r.twist, hY: -r.hY, hZ: -r.hZ });
export const withKnees = (r: Rig, k: number): Rig => ({ ...r, lHip: r.lHip - k, rHip: r.rHip - k, lKnee: r.lKnee + 2 * k, rKnee: r.rKnee + 2 * k, lean: r.lean + k * 0.35 });

/** Knee bounce: lowest on the beat, smooth in between. */
export const bounce = (bp: number, amt = 0.26) => amt * (0.5 + 0.5 * Math.cos(2 * Math.PI * (bp - Math.floor(bp))));

/* --- trend dance (song time s) --- */

export function walkPose(bp: number): Rig {
  const ph = Math.PI * bp; // one step per beat
  const sw = Math.sin(ph);
  const lift = (x: number) => Math.max(0, x) * 0.7;
  return {
    ...REST,
    lHip: -0.42 * sw,
    rHip: 0.42 * sw,
    lKnee: lift(sw),
    rKnee: lift(-sw),
    l: { sx: 0.42 * sw, out: 0.1, tw: 0.2, e: -0.35 },
    r: { sx: -0.42 * sw, out: 0.1, tw: 0.2, e: -0.35 },
    twist: 0.1 * sw,
    tilt: 0.04 * sw,
    hZ: -0.05 * sw,
    hX: -0.04,
    bob: 0.06 * Math.abs(Math.cos(ph)),
  };
}

export function rollPose(bp: number, b0: number): Rig {
  const om = 2 * Math.PI * bp;
  const k = Math.floor(bp - b0);
  const f = bp - b0 - k;
  const roll = (o: number): Arm => ({ sx: -0.78 + 0.16 * Math.sin(om + o), out: 0.32, tw: 1.4, e: -1.8 + 0.3 * Math.cos(om + o) });
  const base: Rig = { ...REST, l: roll(0), r: roll(Math.PI), twist: 0.08 * Math.sin(om / 2), hZ: 0.04 * Math.sin(om / 2) };
  // every 4 beats one arm sweeps out to the side and points, alternating sides
  const sweep = k % 4 === 0 ? smooth(Math.min(1, f / 0.35)) : k % 4 === 1 ? 1 - smooth(Math.min(1, f / 0.45)) : 0;
  const side = Math.floor(k / 4) % 2;
  const pointed: Rig = { ...base, r: { sx: -0.45, out: 1.3, tw: 0, e: -0.08 }, tilt: 0.07, twist: -0.18, hY: -0.25 };
  const p = mixRig(base, side ? mirror(pointed) : pointed, sweep);
  return withKnees(p, bounce(bp, 0.18));
}

export function wavePose(bp: number, b0: number): Rig {
  const k = Math.floor((bp - b0) / 2);
  const f = (bp - b0) / 2 - k;
  const wave = Math.sin(2 * Math.PI * (bp - b0) * 2) * 0.28;
  const up = (near: boolean): Rig => ({
    ...REST,
    r: { sx: near ? -0.5 : -0.2, out: near ? 1.0 : 1.45, tw: -1.57, e: (near ? -2.15 : -1.45) + wave },
    l: { sx: -0.15, out: 1.42, tw: 0, e: -0.12 },
    tilt: -0.06,
    twist: 0.12,
    hZ: -0.07,
    hY: 0.15,
  });
  const cur = k % 2 === 0 ? up(false) : mirror(up(true));
  const prev = k % 2 === 0 ? mirror(up(true)) : up(false);
  return withKnees(mixRig(prev, cur, smooth(Math.min(1, f / 0.22))), bounce(bp, 0.2));
}

export function crossPose(bp: number): Rig {
  const pose = (k: number): Rig => {
    const high = Math.floor(k / 4) % 2 === 1 ? 1 : 0;
    const x: Rig = {
      ...REST,
      l: { sx: -0.48 - 0.35 * high, out: 0.08, sy: 0.22, fx: 0.42, fz: 0.72, tw: 1.3, e: -2.3 },
      r: { sx: -0.24 - 0.35 * high, out: 0.08, sy: 0.18, fx: 0.42, fz: 0.34, tw: 1.3, e: -2.2 },
      twist: 0.14,
      tilt: 0.05,
      hZ: 0.08,
      hY: -0.1,
      hX: -0.05,
    };
    return k % 2 === 0 ? x : mirror(x);
  };
  const k = Math.floor(bp);
  const f = bp - k;
  const p = mixRig(pose(k - 1), pose(k), smooth(Math.min(1, f / 0.28)));
  // arms punch forward on the beat
  const push = 0.14 * Math.exp(-f * 6);
  const pushed = { ...p, l: { ...p.l, sx: p.l.sx - push }, r: { ...p.r, sx: p.r.sx - push } };
  return withKnees(pushed, bounce(bp, 0.3));
}

export const DANCE = { walk: 1.85, roll: 3.45, wave: 5.35 };

export function trendDance(s: number): Rig {
  const bp = songBeat(s);
  const blend = (a: Rig, b: Rig, at: number) => mixRig(a, b, smooth(Math.min(1, Math.max(0, (s - at) / 0.16))));
  if (s < DANCE.walk) return walkPose(bp);
  const b1 = songBeat(DANCE.walk);
  if (s < DANCE.roll) return blend(walkPose(bp), rollPose(bp, b1), DANCE.walk);
  const b2 = Math.round(songBeat(DANCE.roll));
  if (s < DANCE.wave) return blend(rollPose(bp, b1), wavePose(bp, b2), DANCE.roll);
  return blend(wavePose(bp, b2), crossPose(bp), DANCE.wave);
}

/* --- story poses --- */

export function idlePose(t: number, seed: number): Rig {
  const b = Math.sin(t * 1.6 + seed * 3);
  return { ...REST, l: { ...ARM0, sx: 0.03 * b, out: 0.09 }, r: { ...ARM0, sx: -0.03 * b, out: 0.09 }, tilt: 0.02 * b, hY: 0.12 * Math.sin(t * 0.7 + seed * 5), hZ: 0.03 * b };
}

/** The "old" number-one dance: raise the roof, on the story bed. */
function roofPose(t: number, seed: number): Rig {
  const bp = bedBeat(t) + seed * 0.04;
  const pump = 0.5 + 0.5 * Math.cos(2 * Math.PI * bp);
  const arm: Arm = { sx: -0.12, out: 1.25 + 0.3 * pump, tw: -1.57, e: -1.45 - 0.25 * pump };
  const sway = Math.sin(Math.PI * bp);
  return withKnees({ ...REST, l: arm, r: arm, tilt: 0.06 * sway, hZ: -0.08 * sway, hX: -0.1 * pump }, bounce(bp, 0.22));
}

const HOLD_SIGN: Rig = { ...REST, r: { sx: -2.95, out: 0.14, tw: 0, e: -0.06 }, l: { ...ARM0, out: 0.12 }, hX: -0.12, tilt: -0.03 };
export const SLUMP: Rig = { ...REST, l: { ...ARM0, out: 0.03, sx: 0.1 }, r: { ...ARM0, out: 0.03, sx: 0.1 }, hX: 0.3, lean: 0.1 };
export const CHEER: Rig = { ...REST, l: { sx: -2.9, out: 0.45, tw: 0, e: -0.25 }, r: { sx: -2.9, out: 0.45, tw: 0, e: -0.25 }, hX: -0.15 };

/* ----------------------------------------------------------------- crowd */

interface CrowdMember {
  x: number;
  z: number;
  look: number;
  seed: number;
  hair: number;
  sign: number; // copy-sign variant, -1 = none
}

const SIGN_TITLES = ["BLOCK TYCOON 2", "BLOK TYCOON", "BLOCK TYCOON!!", "BLOCK TYCOON X", "BL0CK TYC00N", "TYCOON BLOCK", "BLOCK TYCOON 3"];
const SIGN_TITLES_N = 7;

const ROWS: { z: number; n: number }[] = [
  { z: -1.2, n: 5 },
  { z: -4.7, n: 6 },
  { z: -8.2, n: 7 },
  { z: -11.7, n: 8 },
];
export const CROWD: CrowdMember[] = ROWS.flatMap((row, ri) =>
  Array.from({ length: row.n }, (_, i) => {
    const seed = ri * 10 + i + 1;
    const span = (row.n - 1) * 3.4;
    return {
      x: -span / 2 + i * 3.4 + (rand(seed) - 0.5) * 0.5,
      z: row.z + (rand(seed + 50) - 0.5) * 0.6,
      look: (ri * 3 + i * 5) % NPC_LOOKS.length,
      seed,
      hair: Math.floor(rand(seed + 9) * 3),
      sign: ri < 3 ? (ri * 7 + i) % SIGN_TITLES_N : -1,
    };
  }),
);


const SIGN_UP = (m: CrowdMember) => T_COPIED - 0.25 + (m.seed % 9) * 0.11;
const STAMP_AT = (m: CrowdMember) => T_COPIES - 0.02 + (m.seed % 7) * 0.035;
const CRUMBLE_AT = (m: CrowdMember) => STAMP_AT(m) + 0.22;
/** Crowd turns to the tower on "The tower" (and faces the camera again from the finale cut). */
const TURN_AT = T_TOWER - 0.05;

function crowdRig(t: number, c: CrowdMember): Rig {
  const s = songTime(t);
  if (s !== null) {
    const off = (rand(c.seed + 3) - 0.5) * 0.05;
    return trendDance(s + off);
  }
  if (t < T_WHOLE - 0.1) return idlePose(t, c.seed);
  if (t < T_COPIED - 0.3) return mixRig(idlePose(t, c.seed), roofPose(t, c.seed), ezio(t, T_WHOLE - 0.1, T_WHOLE + 0.25));
  if (c.sign >= 0 && t < CRUMBLE_AT(c)) {
    const up = SIGN_UP(c);
    if (t < up) return mixRig(roofPose(t, c.seed), idlePose(t, c.seed), ezio(t, T_COPIED - 0.3, T_COPIED));
    return mixRig(idlePose(t, c.seed), HOLD_SIGN, ezio(t, up - 0.15, up + 0.2));
  }
  if (c.sign < 0 && t < T_COPIES) return mixRig(roofPose(t, c.seed), idlePose(t, c.seed), ezio(t, T_COPIED - 0.3, T_COPIED));
  if (t < TURN_AT) {
    const from = c.sign >= 0 ? HOLD_SIGN : idlePose(t, c.seed);
    return mixRig(from, SLUMP, ezio(t, c.sign >= 0 ? CRUMBLE_AT(c) : T_COPIES, (c.sign >= 0 ? CRUMBLE_AT(c) : T_COPIES) + 0.4));
  }
  const look = { ...idlePose(t, c.seed), hX: -0.3 };
  const base = mixRig(SLUMP, look, ezio(t, TURN_AT, TURN_AT + 0.5));
  if (t < T_LEO2 + 0.02) return base;
  const jump = Math.max(0, Math.sin(Math.min(1, (t - T_LEO2 - 0.02) / 0.4) * Math.PI)) * 0.6;
  return { ...mixRig(base, CHEER, ezio(t, T_LEO2 + 0.02, T_LEO2 + 0.22)), bob: jump };
}

function crowdYaw(t: number) {
  if (t < TURN_AT || t >= SONG_AT) return 0;
  return Math.PI * ezio(t, TURN_AT, TURN_AT + 0.6);
}

/* --------------------------------------------------------------- figures */

const NPC_THIGH = 1;
const NPC_SHIN = 1;
const LEO_THIGH = 0.9;
const LEO_SHIN = 1.32;

/** Body drop so the stance foot stays on the floor. */
export function legDrop(r: Rig, a: number, b: number) {
  const d = (h: number, n: number) => a + b - (a * Math.cos(h) + b * Math.cos(h + n));
  return Math.min(d(r.lHip, r.lKnee), d(r.rHip, r.rKnee));
}

export function ArmJoint({
  side,
  arm,
  x,
  y,
  elbowY,
  upper,
  lower,
}: {
  side: -1 | 1;
  arm: Arm;
  x: number;
  y: number;
  elbowY: number;
  upper: React.ReactNode;
  lower: React.ReactNode;
}) {
  return (
    <group position={[x - side * (arm.fx ?? 0), y, arm.fz ?? 0]} rotation={[arm.sx, -side * (arm.sy ?? 0), side * arm.out, "YXZ"]}>
      <group rotation={[0, -side * arm.tw, 0]}>
        {upper}
        <group position={[0, elbowY, 0]} rotation={[arm.e, 0, 0]}>
          {lower}
        </group>
      </group>
    </group>
  );
}

export interface NpcMats {
  shirt: THREE.Material;
  pants: THREE.Material;
  skin: THREE.Material;
  hair: THREE.Material;
  shoe: THREE.Material;
}

export function useNpcMats() {
  return useMemo(
    () =>
      NPC_LOOKS.map((l) => ({
        shirt: new THREE.MeshStandardMaterial({ color: l.shirt, roughness: 0.6 }),
        pants: new THREE.MeshStandardMaterial({ color: l.pants, roughness: 0.7 }),
        skin: new THREE.MeshStandardMaterial({ color: l.skin, roughness: 0.5 }),
        hair: new THREE.MeshStandardMaterial({ color: l.hair ?? "#2b1a10", roughness: 0.65 }),
        shoe: new THREE.MeshStandardMaterial({ color: "#23262d", roughness: 0.6 }),
      })),
    [],
  );
}

export function NpcFigure({ rig, mats, faceMat, hair, hat, body }: { rig: Rig; mats: NpcMats; faceMat: THREE.Material; hair: number; hat?: React.ReactNode; body?: React.ReactNode }) {
  const hipY = 2 - legDrop(rig, NPC_THIGH, NPC_SHIN) + rig.bob;
  return (
    <group>
      {(
        [
          [-0.5, rig.lHip, rig.lKnee],
          [0.5, rig.rHip, rig.rKnee],
        ] as const
      ).map(([lx, h, k]) => (
        <group key={lx} position={[lx, hipY, 0]} rotation={[h, 0, 0]}>
          <mesh geometry={UNIT} material={mats.pants} position={[0, -0.5, 0]} scale={[0.97, 1.02, 0.97]} castShadow />
          <group position={[0, -1, 0]} rotation={[k, 0, 0]}>
            <mesh geometry={UNIT} material={mats.pants} position={[0, -0.36, 0]} scale={[0.95, 0.74, 0.95]} castShadow />
            <mesh geometry={UNIT} material={mats.shoe} position={[0, -0.86, 0.04]} scale={[0.98, 0.28, 1.08]} castShadow />
          </group>
        </group>
      ))}
      <group position={[0, hipY, 0]} rotation={[rig.lean, rig.twist, rig.tilt]}>
        <mesh geometry={UNIT} material={mats.shirt} position={[0, 1, 0]} scale={[2, 2, 1]} castShadow receiveShadow />
        {body}
        {(
          [
            [-1, rig.l],
            [1, rig.r],
          ] as const
        ).map(([side, arm]) => (
          <ArmJoint
            key={side}
            side={side}
            arm={arm}
            x={side * 1.5}
            y={1.9}
            elbowY={-0.98}
            upper={<mesh geometry={UNIT} material={mats.shirt} position={[0, -0.48, 0]} scale={[0.97, 1.0, 0.97]} castShadow />}
            lower={
              <>
                <mesh geometry={UNIT} material={mats.shirt} position={[0, -0.26, 0]} scale={[0.95, 0.52, 0.95]} castShadow />
                <mesh geometry={UNIT} material={mats.skin} position={[0, -0.78, 0]} scale={[0.92, 0.56, 0.92]} castShadow />
              </>
            }
          />
        ))}
        <group position={[0, 2.02, 0]} rotation={[rig.hX, rig.hY, rig.hZ]}>
          <mesh geometry={UNIT} material={mats.skin} position={[0, 0.6, 0]} scale={[1.2, 1.2, 1.2]} castShadow />
          <mesh material={faceMat} position={[0, 0.58, 0.605]}>
            <planeGeometry args={[1.05, 1.05]} />
          </mesh>
          {hair === 0 && <mesh geometry={UNIT} material={mats.hair} position={[0, 1.28, -0.08]} scale={[1.3, 0.34, 1.32]} castShadow />}
          {hair === 1 && (
            <>
              <mesh geometry={UNIT} material={mats.hair} position={[0, 1.26, -0.05]} scale={[1.32, 0.3, 1.34]} castShadow />
              <mesh geometry={UNIT} material={mats.hair} position={[0, 0.75, -0.6]} scale={[1.3, 1.1, 0.24]} castShadow />
            </>
          )}
          {hair === 2 && (
            <>
              <mesh geometry={UNIT} material={mats.shirt} position={[0, 1.27, 0]} scale={[1.34, 0.36, 1.34]} castShadow />
              <mesh geometry={UNIT} material={mats.shirt} position={[0, 1.15, 0.72]} scale={[1.2, 0.12, 0.55]} castShadow />
            </>
          )}
          {hat}
        </group>
      </group>
    </group>
  );
}

/** Leo: the hoodie avatar (geometry from Stage3D), on the dance rig. */
export function LeoFigure({ rig, m, faceMat }: { rig: Rig; m: Mats; faceMat: THREE.Material }) {
  const geo = useAvatarGeo();
  const hipY = 2.22 - legDrop(rig, LEO_THIGH, LEO_SHIN) + rig.bob;
  return (
    <group>
      {(
        [
          [-0.5, rig.lHip, rig.lKnee],
          [0.5, rig.rHip, rig.rKnee],
        ] as const
      ).map(([x, h, k]) => (
        <group key={x} position={[x, hipY, 0]} rotation={[h, 0, 0]}>
          <mesh geometry={geo.upperLeg} material={m.jeansDark} position={[0, -0.44, 0]} castShadow receiveShadow />
          <group position={[0, -LEO_THIGH, 0]} rotation={[k, 0, 0]}>
            <mesh geometry={geo.lowerLeg} material={m.jeans} position={[0, -0.36, 0]} castShadow receiveShadow />
            <mesh geometry={geo.shoe} material={m.shoe} position={[0, -1.02, 0.07]} castShadow receiveShadow />
            <mesh geometry={geo.sole} material={m.sole} position={[0, -1.25, 0.07]} castShadow />
          </group>
        </group>
      ))}
      <group position={[0, hipY, 0]} rotation={[rig.lean, rig.twist, rig.tilt]}>
        <mesh geometry={geo.lowerTorso} material={m.hoodieDark} position={[0, 0.25, 0]} castShadow receiveShadow />
        <mesh geometry={geo.upperTorso} material={m.hoodie} position={[0, 1.3, 0]} castShadow receiveShadow />
        <mesh geometry={geo.pocket} material={m.hoodieLight} position={[0, 0.78, 0.53]} />
        <mesh geometry={geo.logo} material={m.lime} position={[0, 1.55, 0.54]} />
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} geometry={geo.stud} material={m.lime} position={[x, 1.72, 0.54]} />
        ))}
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} geometry={geo.cordG} material={m.cord} position={[x, 1.75, 0.54]} rotation={[0, 0, x * 0.2]} />
        ))}
        <mesh geometry={geo.hoodCollar} material={m.hoodieLight} position={[0, 2.08, 0]} castShadow />
        <mesh geometry={geo.hoodBack} material={m.hoodieLight} position={[0, 2.2, -0.56]} rotation={[0.25, 0, 0]} castShadow />
        <mesh geometry={geo.phoneBand} material={m.phones} position={[0, 2.12, 0.05]} rotation={[-Math.PI / 2 + 0.25, 0, Math.PI * 1.43]} castShadow />
        {[-0.82, 0.82].map((x) => (
          <group key={x} position={[x, 2.05, 0.25]} rotation={[0, 0, Math.PI / 2]}>
            <mesh geometry={geo.phoneCup} material={m.phones} castShadow />
            <mesh geometry={geo.stud} material={m.lime} position={[0, x > 0 ? 0.1 : -0.1, 0]} scale={[2.6, 1, 2.6]} />
          </group>
        ))}
        {(
          [
            [-1, rig.l],
            [1, rig.r],
          ] as const
        ).map(([side, arm]) => (
          <ArmJoint
            key={side}
            side={side}
            arm={arm}
            x={side * 1.52}
            y={1.8}
            elbowY={-0.95}
            upper={<mesh geometry={geo.upperArm} material={m.hoodie} position={[0, -0.46, 0]} castShadow receiveShadow />}
            lower={
              <>
                <mesh geometry={geo.lowerArm} material={m.hoodie} position={[0, -0.42, 0]} castShadow receiveShadow />
                <mesh geometry={geo.cuff} material={m.hoodieLight} position={[0, -0.82, 0]} castShadow />
                <mesh geometry={geo.hand} material={m.skin} position={[0, -1.1, 0]} castShadow receiveShadow />
              </>
            }
          />
        ))}
        <group position={[0, 2.2, 0]} rotation={[rig.hX, rig.hY, rig.hZ]}>
          <mesh geometry={geo.head} material={m.skin} position={[0, 0.66, 0]} castShadow receiveShadow />
          <mesh material={faceMat} position={[0, 0.62, 0.625]}>
            <planeGeometry args={[1.12, 1.12]} />
          </mesh>
          <mesh geometry={geo.hairCap} material={m.hair} position={[0, 1.32, -0.02]} castShadow />
          <mesh geometry={geo.hairBack} material={m.hairDark} position={[0, 0.95, -0.56]} castShadow />
          {[-0.66, 0.66].map((x) => (
            <mesh key={x} geometry={geo.hairSide} material={m.hairDark} position={[x, 1.05, -0.08]} castShadow />
          ))}
          {(
            [
              [-0.45, 1.55, 0.25, 0.5, -0.3],
              [0.05, 1.62, 0.2, 0.2, 0.1],
              [0.48, 1.52, 0.1, -0.4, 0.4],
              [-0.2, 1.58, -0.35, 0.6, 0.7],
              [0.3, 1.55, -0.4, -0.3, -0.6],
              [0.0, 1.5, 0.48, 0.3, 0.0],
            ] as const
          ).map(([x, y, z, rx, rz], i) => (
            <mesh key={i} geometry={geo.spike} material={i % 2 ? m.hair : m.hairDark} position={[x, y, z]} rotation={[rx, 0.4 * i, rz]} castShadow />
          ))}
          {(
            [
              [-0.38, 1.14, 0.62, 0.35],
              [0.02, 1.18, 0.64, -0.15],
              [0.4, 1.12, 0.62, -0.4],
            ] as const
          ).map(([x, y, z, rz], i) => (
            <mesh key={i} geometry={geo.fringe} material={m.hair} position={[x, y, z]} rotation={[0.25, 0, rz]} castShadow />
          ))}
        </group>
      </group>
    </group>
  );
}

/* ---------------------------------------------------------- Leo's timeline */

/** Leo's desk on the edge of the square, facing the camera side. */
export const DESK_ZONE = { x: 19, z: 13, yaw: 0.5 };
const LEO_WALK_FROM = 1.2;
const LEO_SPOT = 5.2;

const TYPE: Rig = { ...REST, l: { sx: -0.75, out: -0.08, tw: 0, e: -0.75 }, r: { sx: -0.75, out: -0.08, tw: 0, e: -0.75 }, hX: 0.22, lean: 0.06 };
const LOOK_UP: Rig = { ...TYPE, hX: -0.02, hY: 0.05, hZ: 0.05 };
const PRESS_UP: Rig = { ...TYPE, r: { sx: -2.2, out: 0.2, tw: 0, e: -0.9 }, hX: 0.15, lean: -0.04 };
const PRESS: Rig = { ...TYPE, r: { sx: -0.95, out: -0.05, tw: 0, e: -0.45 }, hX: 0.25, lean: 0.1 };
const SMUG: Rig = { ...REST, l: { sx: -0.5, out: 0.0, tw: 1.5, e: -1.6 }, r: { sx: -0.55, out: 0.0, tw: 1.5, e: -1.55 }, hX: -0.08, hY: 0.15, hZ: 0.08, lean: -0.06 };
const PRESENT: Rig = { ...REST, l: { sx: -1.0, out: 0.9, tw: 0, e: -0.4 }, r: { sx: -1.0, out: 0.9, tw: 0, e: -0.4 }, hX: -0.12 };
const POINT_SIGN: Rig = { ...REST, l: { ...ARM0, out: 0.15 }, r: { sx: -2.2, out: 0.25, tw: 0, e: -0.1 }, hX: -0.2, hY: -0.15, twist: -0.1 };

const LEO_KEYS: [number, Rig][] = [
  [T_EXCEPT - 0.3, TYPE],
  [T_LEO1 + 0.02, LOOK_UP],
  [T_KEPT - 0.1, TYPE],
  [T_CHANGED - 0.32, PRESS_UP],
  [T_CHANGED - 0.04, PRESS],
  [T_CHANGED + 0.35, SMUG],
  [SPACE_FROM, PRESENT],
  [T_NAME - 0.1, POINT_SIGN],
  [T_ITEMS - 0.05, CHEER],
];

function leoKeyed(t: number): Rig {
  let i = 0;
  while (i + 1 < LEO_KEYS.length && t >= LEO_KEYS[i + 1][0]) i++;
  const [at, to] = LEO_KEYS[i];
  const from = i > 0 ? LEO_KEYS[i - 1][1] : to;
  const dur = to === PRESS ? 0.12 : to === PRESS_UP ? 0.22 : 0.38;
  return mixRig(from, to, ezio(t, at, at + dur));
}

function leoState(t: number): { rig: Rig; x: number; z: number; yaw: number; space: boolean } | null {
  const s = songTime(t);
  if (s !== null) {
    const walkP = Math.min(1, s / DANCE.walk);
    const z = t < T_MONDAY1 ? LEO_SPOT : lerp(LEO_WALK_FROM, LEO_SPOT, walkP < 1 ? walkP * 0.9 + 0.1 * smooth(walkP) : 1);
    return { rig: trendDance(s), x: 0, z, yaw: 0, space: false };
  }
  if (t >= SPACE_FROM && t < SPACE_TO) {
    const rig = leoKeyed(t);
    const cheerHop = t >= T_ITEMS ? Math.max(0, Math.sin(Math.min(1, (t - T_ITEMS) / 0.42) * Math.PI)) * 0.7 : 0;
    const idle = Math.sin(t * 2) * 0.02;
    return { rig: { ...rig, bob: rig.bob + cheerHop, tilt: rig.tilt + idle }, x: 0, z: 2.5, yaw: 0, space: true };
  }
  const tap = Math.sin(t * 13) * 0.05;
  const r = leoKeyed(Math.max(t, T_EXCEPT - 0.3));
  const typing = t < T_LEO1 || (t >= T_KEPT && t < T_CHANGED - 0.32);
  const rig = typing ? { ...r, l: { ...r.l, sx: r.l.sx + tap }, r: { ...r.r, sx: r.r.sx - tap } } : r;
  return { rig, x: DESK_ZONE.x, z: DESK_ZONE.z, yaw: DESK_ZONE.yaw, space: false };
}

/* --------------------------------------------------------------- textures */

const FONT = "Nunito, ui-rounded, sans-serif";

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function crown(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(cx - s, cy + s * 0.55);
  g.lineTo(cx - s, cy - s * 0.35);
  g.lineTo(cx - s * 0.5, cy + s * 0.1);
  g.lineTo(cx, cy - s * 0.6);
  g.lineTo(cx + s * 0.5, cy + s * 0.1);
  g.lineTo(cx + s, cy - s * 0.35);
  g.lineTo(cx + s, cy + s * 0.55);
  g.closePath();
  g.fill();
}

function fitText(g: CanvasRenderingContext2D, text: string, size: number, maxW: number, weight = 900) {
  let s = size;
  g.font = `${weight} ${s}px ${FONT}`;
  while (g.measureText(text).width > maxW && s > 10) {
    s -= 2;
    g.font = `${weight} ${s}px ${FONT}`;
  }
  return s;
}

type BoardState = { kind: "top"; copies: number; rejected: number } | { kind: "leo"; reveal: boolean };

const BW = 640;
const BH = 720;

/** Leaderboard on the tower. Fictional games only. */
function drawBoard(g: CanvasRenderingContext2D, st: BoardState) {
  g.clearRect(0, 0, BW, BH);
  g.fillStyle = "#0d1124";
  roundRect(g, 0, 0, BW, BH, 36);
  g.fill();
  g.fillStyle = "#151b36";
  roundRect(g, 18, 18, BW - 36, 96, 24);
  g.fill();
  g.fillStyle = "#a6ff4d";
  g.font = `900 46px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("TOP GAMES", BW / 2, 56);
  g.fillStyle = "rgba(255,255,255,0.6)";
  g.font = `800 24px ${FONT}`;
  g.fillText("THIS WEEK", BW / 2, 92);

  if (st.kind === "leo") {
    g.fillStyle = "#a6ff4d";
    roundRect(g, 30, 140, BW - 60, 330, 30);
    g.fill();
    crown(g, BW / 2, 214, 50, "#0b1404");
    g.fillStyle = "#0b1404";
    g.font = `900 64px ${FONT}`;
    g.fillText("#1", BW / 2, 300);
    if (st.reveal) {
      fitText(g, "NEON ORBIT", 78, BW - 120);
      g.fillText("NEON ORBIT", BW / 2, 372);
      g.font = `900 38px ${FONT}`;
      g.fillStyle = "#2f5e0c";
      g.fillText("by Leo", BW / 2, 430);
    } else {
      g.fillStyle = "rgba(11,20,4,0.22)";
      roundRect(g, 110, 340, BW - 220, 64, 16);
      g.fill();
      roundRect(g, 200, 414, BW - 400, 34, 12);
      g.fill();
    }
    const rows = ["Block Tycoon", "Pet Rush", "Speed Obby"];
    rows.forEach((r, i) => {
      const y = 510 + i * 66;
      g.fillStyle = "#151b36";
      roundRect(g, 30, y - 28, BW - 60, 56, 16);
      g.fill();
      g.fillStyle = "rgba(255,255,255,0.55)";
      g.font = `900 30px ${FONT}`;
      g.textAlign = "left";
      g.fillText(`#${i + 2}`, 58, y + 2);
      g.fillStyle = "rgba(255,255,255,0.8)";
      g.fillText(r, 140, y + 2);
      g.textAlign = "center";
    });
    return;
  }

  const base = ["Block Tycoon", "Pet Rush", "Speed Obby", "Lava Run", "Fish Sim"];
  const copies = ["Block Tycoon 2", "Blok Tycoon", "Block Tycoon!!", "Block Tycoon X"];
  for (let i = 0; i < 5; i++) {
    const y = 140 + i * 112;
    const isCopy = i >= 1 && i <= st.copies;
    const title = isCopy ? copies[i - 1] : base[i];
    const top = i === 0;
    g.fillStyle = top ? "#a6ff4d" : "#151b36";
    roundRect(g, 30, y, BW - 60, 96, 22);
    g.fill();
    g.textAlign = "left";
    g.fillStyle = top ? "#0b1404" : "rgba(255,255,255,0.6)";
    g.font = `900 40px ${FONT}`;
    g.fillText(`#${i + 1}`, 58, y + 50);
    if (top) crown(g, 548, y + 48, 26, "#0b1404");
    g.fillStyle = top ? "#0b1404" : isCopy ? "rgba(255,255,255,0.7)" : "#ffffff";
    fitText(g, title, 44, 360);
    g.fillText(title, 146, y + 50);
    if (isCopy && i <= st.rejected) {
      g.strokeStyle = "#ff4d5e";
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(140, y + 50);
      g.lineTo(140 + Math.min(360, g.measureText(title).width + 12), y + 50);
      g.stroke();
      g.save();
      g.translate(520, y + 48);
      g.rotate(-0.14);
      g.strokeStyle = "#ff4d5e";
      g.lineWidth = 5;
      roundRect(g, -62, -26, 124, 52, 10);
      g.stroke();
      g.fillStyle = "#ff4d5e";
      g.font = `900 32px ${FONT}`;
      g.textAlign = "center";
      g.fillText("COPY", 0, 2);
      g.restore();
    }
  }
  g.textAlign = "center";
}

function useBoard(st: BoardState) {
  const key = JSON.stringify(st);
  const res = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = BW;
    c.height = BH;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.75, roughness: 0.5, transparent: true });
    return { c, tex, mat };
  }, []);
  useLayoutEffect(() => {
    drawBoard(res.c.getContext("2d")!, JSON.parse(key) as BoardState);
    res.tex.needsUpdate = true;
  }, [res, key]);
  return res.mat;
}

function drawSign(g: CanvasRenderingContext2D, s: number, title: string, stamped: boolean) {
  g.clearRect(0, 0, s, s);
  const h = s * 0.62;
  const y0 = (s - h) / 2;
  g.fillStyle = "#fff6d6";
  roundRect(g, 4, y0, s - 8, h, 22);
  g.fill();
  g.strokeStyle = "#d9b24a";
  g.lineWidth = 8;
  roundRect(g, 10, y0 + 6, s - 20, h - 12, 18);
  g.stroke();
  g.fillStyle = "#24201a";
  g.textAlign = "center";
  g.textBaseline = "middle";
  fitText(g, title, 66, s - 60);
  g.fillText(title, s / 2, s / 2);
  if (stamped) {
    g.save();
    g.translate(s / 2, s / 2);
    g.rotate(-0.22);
    g.fillStyle = "rgba(255,77,94,0.18)";
    roundRect(g, -150, -56, 300, 112, 14);
    g.fill();
    g.strokeStyle = "#ff3b4e";
    g.lineWidth = 12;
    roundRect(g, -150, -56, 300, 112, 14);
    g.stroke();
    g.fillStyle = "#ff3b4e";
    g.font = `900 86px ${FONT}`;
    g.fillText("COPY", 0, 6);
    g.restore();
  }
}

function useSignMats() {
  return useMemo(
    () =>
      SIGN_TITLES.map((title) =>
        [false, true].map((stamped) => {
          const tex = canvasTexture(512, (g, s) => drawSign(g, s, title, stamped));
          return new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, side: THREE.DoubleSide, alphaTest: 0.05 });
        }),
      ),
    [],
  );
}

/** Sign tiles for the crumble: 4×3 pieces, each with its part of the texture (square canvas, sign in the middle 62 %). */
const TILE_COLS = 4;
const TILE_ROWS = 3;
function useSignTiles() {
  return useMemo(() => {
    const out: THREE.PlaneGeometry[] = [];
    for (let r = 0; r < TILE_ROWS; r++)
      for (let c = 0; c < TILE_COLS; c++) {
        const geo = new THREE.PlaneGeometry(SIGN_W / TILE_COLS, SIGN_H / TILE_ROWS);
        const uv = geo.attributes.uv as THREE.BufferAttribute;
        const u0 = c / TILE_COLS;
        const u1 = (c + 1) / TILE_COLS;
        const v0 = 0.19 + 0.62 * (r / TILE_ROWS);
        const v1 = 0.19 + 0.62 * ((r + 1) / TILE_ROWS);
        // PlaneGeometry uv order: (0,1) (1,1) (0,0) (1,0)
        uv.setXY(0, u0, v1);
        uv.setXY(1, u1, v1);
        uv.setXY(2, u0, v0);
        uv.setXY(3, u1, v0);
        uv.needsUpdate = true;
        out.push(geo);
      }
    return out;
  }, []);
}

const SIGN_W = 3.0;
const SIGN_H = 1.86;

/* ----------------------------------------------------------------- props */

function CopySign({ t, c, mats, tiles, pole }: { t: number; c: CrowdMember; mats: THREE.Material[]; tiles: THREE.PlaneGeometry[]; pole: THREE.Material }) {
  const up = SIGN_UP(c);
  if (c.sign < 0 || t < up) return null;
  const pop = spr(t, up, { damping: 11, stiffness: 260 });
  const stamped = t >= STAMP_AT(c);
  const mat = mats[stamped ? 1 : 0];
  const crumble = CRUMBLE_AT(c);
  const x = c.x + 1.5;
  const y = 7.35;
  const z = c.z + 0.15;
  const stampKick = stamped ? Math.exp(-(t - STAMP_AT(c)) * 18) * 0.12 : 0;
  if (t < crumble) {
    return (
      <group position={[x, y, z]} scale={pop * (1 + stampKick)} rotation={[0, 0, (rand(c.seed) - 0.5) * 0.12]}>
        <mesh geometry={UNIT} material={pole} position={[0, -1.25, -0.06]} scale={[0.14, 1.5, 0.14]} castShadow />
        <mesh material={mat} castShadow>
          <planeGeometry args={[SIGN_W, SIGN_H]} />
        </mesh>
      </group>
    );
  }
  const dt = t - crumble;
  return (
    <group>
      {tiles.map((geo, i) => {
        const col = i % TILE_COLS;
        const row = Math.floor(i / TILE_COLS);
        const sd = c.seed * 31 + i;
        const lx = (col + 0.5 - TILE_COLS / 2) * (SIGN_W / TILE_COLS);
        const ly = (row + 0.5 - TILE_ROWS / 2) * (SIGN_H / TILE_ROWS);
        const vx = lx * 1.6 + (rand(sd) - 0.5) * 2.2;
        const vz = 1.0 + rand(sd + 1) * 2.4;
        const vy = 1.5 + rand(sd + 2) * 3;
        const py = Math.max(0.05, y + ly + vy * dt - 0.5 * 26 * dt * dt);
        const landed = py <= 0.05;
        const tl = landed ? Math.sqrt((2 * (vy + Math.sqrt(vy * vy + 2 * 26 * (y + ly)))) / 26) : dt;
        const k = Math.min(dt, tl);
        return (
          <mesh
            key={i}
            geometry={geo}
            material={mat}
            position={[x + lx + vx * k, py, z + vz * k]}
            rotation={landed ? [-Math.PI / 2, 0, rand(sd + 3) * 6] : [k * (4 + rand(sd + 4) * 6), k * (3 - rand(sd + 5) * 6), k * (rand(sd + 6) - 0.5) * 8]}
            castShadow
          />
        );
      })}
    </group>
  );
}

function Tower({ t, m }: { t: number; m: Mats }) {
  const front = useBoard(
    t < T_COPIED
      ? { kind: "top", copies: 0, rejected: 0 }
      : { kind: "top", copies: Math.min(4, Math.floor((t - T_COPIED) / 0.32) + 1), rejected: t < T_NEVER ? 0 : Math.min(4, Math.floor((t - T_NEVER) / 0.18) + 1) },
  );
  const back = useBoard({ kind: "leo", reveal: t < T_MONDAY1 || t >= T_LEO2 - 0.02 });
  const g = useMemo(
    () => ({
      plinth: rb(16, 1.2, 16, 0.2),
      step: rb(19, 0.6, 19, 0.15),
      layer: rb(10, 2.4, 10, 0.18),
      band: rb(10.4, 0.5, 10.4, 0.12),
      stud: new THREE.CylinderGeometry(1.15, 1.15, 0.9, 32),
      frame: rb(9.4, 10.4, 0.6, 0.25),
      cap: rb(11, 1.2, 11, 0.25),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      white: new THREE.MeshStandardMaterial({ color: "#eef1f8", roughness: 0.55 }),
      grey: new THREE.MeshStandardMaterial({ color: "#c9cfdb", roughness: 0.6 }),
      dark: new THREE.MeshStandardMaterial({ color: "#1d2233", roughness: 0.5 }),
      gold: new THREE.MeshStandardMaterial({ color: "#ffc93c", roughness: 0.35, metalness: 0.2, emissive: new THREE.Color("#7a4d00"), emissiveIntensity: 0.35 }),
    }),
    [],
  );
  const env = envAt(t);
  const turn = t < T_MONDAY1 ? 1 : t < T_TURNED - 0.05 ? 0 : spr(t, T_TURNED - 0.05, { damping: 13, stiffness: 55 });
  const rumble = t >= T_TURNED - 0.1 && t < T_TURNED + 1.1 ? Math.sin(t * 70) * 0.06 * (1 - ez(t, T_TURNED + 0.3, T_TURNED + 1.1)) : 0;
  const glow = env === "dusk" ? 1 : 0.7;
  front.emissiveIntensity = 0.75 * glow;
  back.emissiveIntensity = 0.85 * glow;
  const layers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  return (
    <group position={[0, 0, -24]}>
      <mesh geometry={g.step} material={mats.grey} position={[0, 0.3, 0]} receiveShadow castShadow />
      <mesh geometry={g.plinth} material={mats.white} position={[0, 1.2, 0]} receiveShadow castShadow />
      <group position={[rumble, 0, 0]} rotation={[0, Math.PI * turn, 0]}>
        {layers.map((i) => (
          <group key={i}>
            <mesh geometry={g.layer} material={i % 3 === 2 ? m.lime : i % 2 ? mats.grey : mats.white} position={[0, 3.0 + i * 2.4, 0]} castShadow receiveShadow />
            {i % 3 === 2 && <mesh geometry={g.band} material={mats.dark} position={[0, 1.8 + i * 2.4, 0]} castShadow />}
          </group>
        ))}
        <mesh geometry={g.cap} material={mats.dark} position={[0, 27.0, 0]} castShadow />
        {[
          [-2.5, -2.5],
          [2.5, -2.5],
          [-2.5, 2.5],
          [2.5, 2.5],
        ].map(([x, z], i) => (
          <mesh key={i} geometry={g.stud} material={mats.gold} position={[x, 28.05, z]} castShadow />
        ))}
        {/* screens: front shows the week's chart, back shows Leo on #1 */}
        <mesh geometry={g.frame} material={mats.dark} position={[0, 18.0, 5.05]} castShadow />
        <mesh material={front} position={[0, 18.0, 5.37]}>
          <planeGeometry args={[8.6, 9.68]} />
        </mesh>
        <mesh geometry={g.frame} material={mats.dark} position={[0, 18.0, -5.05]} castShadow />
        <mesh material={back} position={[0, 18.0, -5.37]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[8.6, 9.68]} />
        </mesh>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------- town */

export function useTownMats() {
  return useMemo(() => {
    const windows = canvasTexture(128, (g, s) => {
      g.fillStyle = "#000000";
      g.fillRect(0, 0, s, s);
      g.fillStyle = "#ffffff";
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) g.fillRect(18 + x * 58, 18 + y * 58, 34, 34);
    });
    windows.wrapS = THREE.RepeatWrapping;
    windows.wrapT = THREE.RepeatWrapping;
    const wall = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, emissive: new THREE.Color("#ffd28a"), emissiveMap: windows, emissiveIntensity: 0 });
    return {
      walls: ["#ff8a65", "#7cc6ff", "#ffd166", "#b39ddb", "#80cbc4", "#f48fb1"].map(wall),
      roof: new THREE.MeshStandardMaterial({ color: "#3b3f58", roughness: 0.6 }),
      roofRed: new THREE.MeshStandardMaterial({ color: "#c8463d", roughness: 0.6 }),
      trunk: new THREE.MeshStandardMaterial({ color: "#7a4b2a", roughness: 0.8 }),
      leaf: new THREE.MeshStandardMaterial({ color: "#4caf50", roughness: 0.75 }),
      leafDark: new THREE.MeshStandardMaterial({ color: "#3b8f3f", roughness: 0.75 }),
      pole: new THREE.MeshStandardMaterial({ color: "#2b2f3a", roughness: 0.5 }),
      bulb: new THREE.MeshStandardMaterial({ color: "#fff3c4", roughness: 0.3, emissive: new THREE.Color("#ffd27a"), emissiveIntensity: 0 }),
      windows,
    };
  }, []);
}
export type TownMats = ReturnType<typeof useTownMats>;

const HOUSES: { x: number; z: number; w: number; h: number; d: number; c: number; ry: number }[] = [
  { x: -24, z: -6, w: 9, h: 9, d: 8, c: 0, ry: 0.15 },
  { x: -26, z: -18, w: 10, h: 12, d: 9, c: 1, ry: 0.1 },
  { x: -22, z: -32, w: 9, h: 10, d: 9, c: 2, ry: 0.2 },
  { x: -27, z: 6, w: 8, h: 8, d: 8, c: 3, ry: 0.25 },
  { x: 24, z: -6, w: 9, h: 10, d: 8, c: 4, ry: -0.15 },
  { x: 27, z: -19, w: 10, h: 13, d: 9, c: 5, ry: -0.1 },
  { x: 22, z: -33, w: 9, h: 9, d: 9, c: 0, ry: -0.2 },
  { x: 30, z: 3, w: 8, h: 9, d: 8, c: 2, ry: -0.3 },
  { x: -10, z: -40, w: 10, h: 11, d: 8, c: 4, ry: 0 },
  { x: 11, z: -41, w: 9, h: 13, d: 8, c: 1, ry: 0 },
];
const TREES: [number, number, number][] = [
  [-15, 2, 1],
  [-16, -14, 1.2],
  [15, -13, 1.1],
  [17, -3, 0.9],
  [-18, -27, 1.3],
  [18, -28, 1.2],
];
const LAMPS: [number, number][] = [
  [-12, -4],
  [-12, -16],
  [12, -16],
];

export function Town({ tm, env }: { tm: TownMats; env: Env }) {
  const night = env === "dusk" ? 1 : 0;
  tm.walls.forEach((w) => (w.emissiveIntensity = 0.85 * night));
  tm.bulb.emissiveIntensity = 1.6 * night;
  return (
    <>
      {HOUSES.map((h, i) => {
        const wall = tm.walls[h.c];
        return (
          <group key={i} position={[h.x, 0, h.z]} rotation={[0, h.ry, 0]}>
            <mesh geometry={UNIT} material={wall} position={[0, h.h / 2, 0]} scale={[h.w, h.h, h.d]} castShadow receiveShadow />
            <mesh geometry={UNIT} material={i % 2 ? tm.roof : tm.roofRed} position={[0, h.h + 0.5, 0]} scale={[h.w + 0.8, 1, h.d + 0.8]} castShadow />
            <mesh geometry={UNIT} material={i % 2 ? tm.roof : tm.roofRed} position={[0, h.h + 1.4, 0]} scale={[h.w * 0.6, 0.9, h.d * 0.6]} castShadow />
          </group>
        );
      })}
      {TREES.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh geometry={UNIT} material={tm.trunk} position={[0, 1.5, 0]} scale={[0.9, 3, 0.9]} castShadow />
          <mesh geometry={UNIT} material={tm.leaf} position={[0, 4.2, 0]} scale={[3.6, 2.6, 3.6]} castShadow receiveShadow />
          <mesh geometry={UNIT} material={tm.leafDark} position={[0, 5.9, 0]} scale={[2.4, 1.6, 2.4]} castShadow />
        </group>
      ))}
      {LAMPS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh geometry={UNIT} material={tm.pole} position={[0, 3, 0]} scale={[0.3, 6, 0.3]} castShadow />
          <mesh geometry={UNIT} material={tm.bulb} position={[0, 6.3, 0]} scale={[0.9, 0.9, 0.9]} />
        </group>
      ))}
    </>
  );
}

/* ----------------------------------------------------------- space world */

const SPACE_PROPS: { kind: "crystal" | "rock"; x: number; z: number; s: number; ry: number }[] = [
  { kind: "crystal", x: -7, z: -2, s: 1.5, ry: 0.4 },
  { kind: "rock", x: 7.5, z: -1, s: 1.8, ry: 0.2 },
  { kind: "crystal", x: 9, z: -9, s: 2.2, ry: -0.3 },
  { kind: "rock", x: -11, z: -11, s: 2.4, ry: 0.7 },
  { kind: "crystal", x: -4, z: -15, s: 2.6, ry: 0.1 },
  { kind: "crystal", x: 5, z: -19, s: 3, ry: -0.6 },
  { kind: "rock", x: 14, z: -16, s: 2.8, ry: 0.3 },
  { kind: "crystal", x: -15, z: -22, s: 3.2, ry: 0.5 },
  { kind: "crystal", x: 12, z: 5, s: 1.3, ry: 0.9 },
  { kind: "rock", x: -12, z: 4, s: 1.4, ry: 0.1 },
];

function useSpaceMats() {
  return useMemo(() => {
    const sign = canvasTexture(1024, (g, s) => {
      g.clearRect(0, 0, s, s);
      const h = s * 0.34;
      const y0 = (s - h) / 2;
      g.fillStyle = "#120c2e";
      roundRect(g, 8, y0, s - 16, h, 46);
      g.fill();
      g.strokeStyle = "#a6ff4d";
      g.lineWidth = 16;
      roundRect(g, 24, y0 + 16, s - 48, h - 32, 34);
      g.stroke();
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `900 176px ${FONT}`;
      g.lineWidth = 22;
      g.strokeStyle = "#2f5e0c";
      g.strokeText("NEON ORBIT", s / 2, s / 2 + 8);
      g.fillStyle = "#c8ff8a";
      g.fillText("NEON ORBIT", s / 2, s / 2 + 8);
    });
    return {
      sign: new THREE.MeshStandardMaterial({ map: sign, emissiveMap: sign, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.9, transparent: true, alphaTest: 0.05 }),
      post: new THREE.MeshStandardMaterial({ color: "#2a2347", roughness: 0.5 }),
      crystal: new THREE.MeshStandardMaterial({ color: "#a6ff4d", roughness: 0.25, emissive: new THREE.Color("#7fff2a"), emissiveIntensity: 0.9, transparent: true, opacity: 0.92 }),
      crystalPink: new THREE.MeshStandardMaterial({ color: "#ff7ad9", roughness: 0.25, emissive: new THREE.Color("#ff3ccf"), emissiveIntensity: 0.8 }),
      rock: new THREE.MeshStandardMaterial({ color: "#4a4560", roughness: 0.85 }),
      rockDark: new THREE.MeshStandardMaterial({ color: "#34304a", roughness: 0.85 }),
      planet: new THREE.MeshStandardMaterial({ color: "#7d5ad6", roughness: 0.7, emissive: new THREE.Color("#2b1a66"), emissiveIntensity: 0.4 }),
      ring: new THREE.MeshStandardMaterial({ color: "#c9b8ff", roughness: 0.6, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
      pedestal: new THREE.MeshStandardMaterial({ color: "#221c3d", roughness: 0.5 }),
      halo: new THREE.MeshBasicMaterial({ color: "#a6ff4d", transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
      white: new THREE.MeshStandardMaterial({ color: "#f4f6fb", roughness: 0.45 }),
      glass: new THREE.MeshStandardMaterial({ color: "#7fd3ff", roughness: 0.15, emissive: new THREE.Color("#2a7fb8"), emissiveIntensity: 0.5 }),
    };
  }, []);
}

function Item({ kind, sm, m }: { kind: number; sm: ReturnType<typeof useSpaceMats>; m: Mats }) {
  if (kind === 0)
    return (
      <group scale={0.55}>
        <mesh geometry={UNIT} material={sm.white} position={[0, 1.2, 0]} scale={[1.4, 2.4, 1.4]} castShadow />
        <mesh geometry={UNIT} material={m.lime} position={[0, 2.8, 0]} scale={[1, 0.8, 1]} castShadow />
        <mesh geometry={UNIT} material={sm.glass} position={[0, 1.6, 0.72]} scale={[0.6, 0.6, 0.08]} />
        {[0, 1, 2, 3].map((k) => {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          return <mesh key={k} geometry={UNIT} material={m.lime} position={[Math.sin(a) * 0.85, 0.35, Math.cos(a) * 0.85]} rotation={[0, a, 0]} scale={[0.2, 0.9, 0.7]} castShadow />;
        })}
      </group>
    );
  if (kind === 1)
    return (
      <group scale={0.6} rotation={[0, 0, 0.5]}>
        <mesh geometry={UNIT} material={sm.crystalPink} position={[0, 1.9, 0]} scale={[0.45, 2.8, 0.18]} castShadow />
        <mesh geometry={UNIT} material={sm.post} position={[0, 0.35, 0]} scale={[1.3, 0.25, 0.3]} castShadow />
        <mesh geometry={UNIT} material={sm.post} position={[0, -0.25, 0]} scale={[0.3, 1.0, 0.3]} castShadow />
      </group>
    );
  return (
    <group scale={0.62}>
      <mesh geometry={UNIT} material={m.lime} position={[0, 0.8, 0]} scale={[1.6, 1.6, 1.6]} castShadow />
      <mesh geometry={UNIT} material={sm.post} position={[-0.38, 1.0, 0.81]} scale={[0.25, 0.4, 0.04]} />
      <mesh geometry={UNIT} material={sm.post} position={[0.38, 1.0, 0.81]} scale={[0.25, 0.4, 0.04]} />
      <mesh geometry={UNIT} material={m.lime} position={[-0.55, 1.85, 0]} scale={[0.4, 0.5, 0.4]} castShadow />
      <mesh geometry={UNIT} material={m.lime} position={[0.55, 1.85, 0]} scale={[0.4, 0.5, 0.4]} castShadow />
    </group>
  );
}

function SpaceWorld({ t, m }: { t: number; m: Mats }) {
  const sm = useSpaceMats();
  const ring = useMemo(() => new THREE.RingGeometry(1.25, 1.5, 48), []);
  const ped = useMemo(() => new THREE.CylinderGeometry(1.2, 1.4, 1.0, 32), []);
  const planetP = spr(t, SPACE_FROM + 0.1, { damping: 16, stiffness: 60 });
  const signDrop = t < T_NAME - 0.05 ? null : lerp(16, 0, Math.min(1.03, spr(t, T_NAME - 0.05, { damping: 11, stiffness: 170 })));
  const items: [number, number, number][] = [
    [-5.5, 4.5, 0],
    [5.5, 4.5, 1],
    [0, -2.5, 2],
  ];
  return (
    <>
      <group position={[-34, lerp(-10, 44, Math.min(1, planetP)), -120]} rotation={[0.35, 0, 0.3]}>
        <mesh material={sm.planet}>
          <sphereGeometry args={[18, 48, 32]} />
        </mesh>
        <mesh material={sm.ring} rotation={[Math.PI / 2.3, 0, 0]}>
          <ringGeometry args={[23, 31, 64]} />
        </mesh>
      </group>
      {SPACE_PROPS.map((p, i) => {
        const at = SPACE_FROM + 0.02 + i * 0.07;
        const land = spr(t, at, { damping: 11, stiffness: 150 });
        const y = lerp(24, 0, Math.min(1.04, land));
        return (
          <group key={i} position={[p.x, y, p.z]} rotation={[0, p.ry, 0]} scale={p.s}>
            {p.kind === "crystal" ? (
              <>
                <mesh geometry={UNIT} material={sm.crystal} position={[0, 1.2, 0]} scale={[0.6, 2.4, 0.6]} rotation={[0, 0, 0.12]} castShadow />
                <mesh geometry={UNIT} material={sm.crystal} position={[0.55, 0.8, 0.2]} scale={[0.45, 1.6, 0.45]} rotation={[0.2, 0, -0.4]} castShadow />
                <mesh geometry={UNIT} material={sm.crystal} position={[-0.5, 0.6, -0.1]} scale={[0.4, 1.2, 0.4]} rotation={[-0.1, 0, 0.45]} castShadow />
                <mesh geometry={UNIT} material={sm.rockDark} position={[0, 0.2, 0]} scale={[1.6, 0.4, 1.3]} castShadow receiveShadow />
              </>
            ) : (
              <>
                <mesh geometry={UNIT} material={sm.rock} position={[0, 0.6, 0]} scale={[1.6, 1.2, 1.4]} castShadow receiveShadow />
                <mesh geometry={UNIT} material={sm.rockDark} position={[0.5, 1.4, 0.1]} scale={[0.9, 0.8, 0.9]} castShadow receiveShadow />
              </>
            )}
          </group>
        );
      })}
      {signDrop !== null && (
        <group position={[0, signDrop, -7]}>
          {[-5, 5].map((x) => (
            <mesh key={x} geometry={UNIT} material={sm.post} position={[x, 3, 0]} scale={[0.6, 6, 0.6]} castShadow />
          ))}
          <mesh material={sm.sign} position={[0, 8.0, 0]}>
            <planeGeometry args={[13, 13]} />
          </mesh>
        </group>
      )}
      {items.map(([x, z, kind], i) => {
        const at = T_ITEMS - 0.05 + i * 0.12;
        if (t < at) return null;
        const pop = spr(t, at, { damping: 10, stiffness: 240 });
        const fl = Math.sin(t * 3 + i) * 0.2;
        return (
          <group key={i} position={[x, 0, z]} scale={[1, Math.min(1.1, pop), 1]}>
            <mesh geometry={ped} material={sm.pedestal} position={[0, 0.5, 0]} castShadow receiveShadow />
            <mesh geometry={ring} material={sm.halo} position={[0, 1.04, 0]} rotation={[-Math.PI / 2, 0, 0]} />
            <group position={[0, 1.9 + fl, 0]} rotation={[0, t * 1.6 + i, 0]} scale={pop}>
              <Item kind={kind} sm={sm} m={m} />
            </group>
          </group>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------------- sky */

export const SKY: Record<Env, { top: string; bottom: string; fog: string; hemiTop: string; hemiBottom: string; sun: string; sunI: number; floor: string }> = {
  day: { top: "#1677f2", bottom: "#cdeeff", fog: "#bfe0ff", hemiTop: "#e3f0ff", hemiBottom: "#7c86c8", sun: "#fff4e0", sunI: 2.2, floor: "#b7bdc9" },
  dusk: { top: "#24124f", bottom: "#ff9a6b", fog: "#9a5a82", hemiTop: "#ffcfb0", hemiBottom: "#3c2a66", sun: "#ffb07a", sunI: 2.0, floor: "#9a93ad" },
  space: { top: "#0b0820", bottom: "#3a2470", fog: "#2c1c5a", hemiTop: "#a99cff", hemiBottom: "#3a2f5c", sun: "#c9d0ff", sunI: 1.9, floor: "#2e2948" },
};

export function Sky({ env }: { env: Env }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader:
          "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.5 + 0.12, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.75)), 1.0); }",
      }),
    [],
  );
  mat.uniforms.top.value.set(SKY[env].top);
  mat.uniforms.bottom.value.set(SKY[env].bottom);
  return (
    <mesh material={mat}>
      <sphereGeometry args={[320, 32, 16]} />
    </mesh>
  );
}

export function Stars({ on }: { on: boolean }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pts: number[] = [];
    for (let i = 0; i < 1100; i++) {
      const th = rand(i) * Math.PI * 2;
      const ph = 0.05 + rand(i + 999) * 1.3;
      pts.push(Math.cos(th) * Math.cos(ph) * 280, Math.sin(ph) * 280, Math.sin(th) * Math.cos(ph) * 280);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  if (!on) return null;
  return (
    <points geometry={geo}>
      <pointsMaterial color="#ffffff" size={1.6} sizeAttenuation={false} transparent opacity={0.9} depthWrite={false} fog={false} />
    </points>
  );
}

export function Floor({ env }: { env: Env }) {
  const tex = useMemo(() => tileTexture(160), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 }), [tex]);
  mat.color.set(SKY[env].floor);
  return (
    <mesh material={mat} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[320, 320]} />
    </mesh>
  );
}

/* --------------------------------------------------------------- confetti */

const CONFETTI_N = 220;
const CONFETTI_COLORS = ["#a6ff4d", "#ffffff", "#ffd23f", "#ff6b9e", "#5ec8ff"];

function Confetti({ t }: { t: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(0.34, 0.06, 0.22), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), []);
  const parts = useMemo(
    () =>
      Array.from({ length: CONFETTI_N }, (_, i) => ({
        x: (rand(i * 3) - 0.5) * 34,
        z: -14 + (rand(i * 3 + 1) - 0.2) * 26,
        y: 18 + rand(i * 3 + 2) * 14,
        delay: rand(i * 7) * 1.8,
        fall: 2.2 + rand(i * 11) * 1.6,
        spin: 2 + rand(i * 13) * 6,
        sway: rand(i * 17) * 6,
        c: i % CONFETTI_COLORS.length,
      })),
    [],
  );
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const start = T_LEO2 - 0.02;
    parts.forEach((p, i) => {
      const dt = t - start - p.delay * 0.4;
      if (dt < 0 || t < start) {
        o.position.set(0, -50, 0);
      } else {
        const burst = Math.min(1, dt / 0.35);
        o.position.set(p.x + Math.sin(dt * 1.5 + p.sway) * 0.8, Math.max(0.05, p.y + 4 * burst - p.fall * dt), p.z + Math.cos(dt * 1.2 + p.sway) * 0.6);
        o.rotation.set(dt * p.spin, dt * p.spin * 0.7, p.sway);
      }
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set(CONFETTI_COLORS[p.c]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [t, parts]);
  return <instancedMesh ref={ref} args={[geo, mat, CONFETTI_N]} castShadow frustumCulled={false} />;
}

/* ----------------------------------------------------------------- camera */

interface Shot {
  at: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** optional end position/target: the shot moves from pos to pos2 over its length */
  pos2?: [number, number, number];
  look2?: [number, number, number];
  push?: number;
}

const DZ = DESK_ZONE;
const deskLocal = (x: number, y: number, z: number): [number, number, number] => [DZ.x + x * Math.cos(DZ.yaw) + z * Math.sin(DZ.yaw), y, DZ.z - x * Math.sin(DZ.yaw) + z * Math.cos(DZ.yaw)];

export const SHOTS: Shot[] = [
  // hook (flash-forward)
  { at: 0, pos: [1.2, 4.6, 20], look: [0, 4.0, LEO_SPOT], fov: 36, push: 0.08 },
  { at: 1.25, pos: [0, 15, 34], look: [0, 6, -8], fov: 44, pos2: [0, 19, 31] },
  { at: 2.35, pos: [-15, 2.6, 23], look: [0, 6.5, -5], fov: 40, pos2: [-12, 3.0, 24] },
  // Every Monday, the number one game gets a dance
  { at: T_MONDAY1, pos: [7, 3.0, 16], look: [0, 16, -24], fov: 48, pos2: [5.5, 3.4, 14] },
  { at: T_NUMBER1 - 0.04, pos: [0, 18, 1], look: [0, 18, -23.5], fov: 40, push: 0.12 },
  // And the whole town has to do it
  { at: T_WHOLE, pos: [0, 6.5, 21], look: [0, 4, -5], fov: 42, push: 0.08 },
  { at: 7.65, pos: [23, 5.5, 9], look: [0, 4, -5], fov: 38, pos2: [21, 5.5, 12] },
  // So everyone copied the number one game
  { at: 8.73, pos: [-11, 6.2, 10], look: [-4, 6.4, -2], fov: 42, pos2: [-2, 6.2, 10.5], look2: [4, 6.4, -2] },
  { at: 10.02, pos: [0, 18, 1], look: [0, 18, -23.5], fov: 38, push: 0.08 },
  // But the tower never dances for copies
  { at: T_BUT, pos: [2.5, 1.3, -13.4], look: [0, 21, -24], fov: 64, push: 0.05 },
  { at: T_NEVER + 0.25, pos: [0, 18, 0], look: [0, 18, -23.5], fov: 36, push: 0.08 },
  { at: 13.18, pos: [0, 9.5, 23], look: [0, 5.5, -3], fov: 46, push: 0.06 },
  // Except Leo
  { at: T_EXCEPT, pos: deskLocal(0, 7.2, 17), look: deskLocal(0, 4.9, 0), fov: 32, push: 0.12 },
  // Leo kept the mechanic… and changed everything else
  { at: T_KEPT, pos: deskLocal(4.5, 7.6, 14), look: deskLocal(0, 4.6, 0.5), fov: 36, pos2: deskLocal(3.2, 7.3, 13) },
  { at: T_CHANGED - 0.4, pos: deskLocal(0, 6.4, 11.5), look: deskLocal(0, 5.2, 0), fov: 34, push: 0.16 },
  // New world. New name. New items.
  { at: SPACE_FROM, pos: [0, 8, 24], look: [0, 5, -2], fov: 46, pos2: [0, 6.5, 20] },
  { at: T_NAME - 0.08, pos: [-5, 5.5, 27], look: [0, 7.0, -7], fov: 40, push: 0.06 },
  { at: T_ITEMS - 0.1, pos: [9, 5.5, 19], look: [0, 4.0, 3], fov: 42, pos2: [-7, 6, 19] },
  // Monday. The tower turned.
  { at: SPACE_TO, pos: [0, 5, 27], look: [0, 11, -20], fov: 44, push: 0.06 },
  { at: T_TOWER - 0.06, pos: [22, 6.5, 6], look: [0, 17, -24], fov: 48, pos2: [19, 7, 4] },
  // Number one… Leo.
  { at: T_NUMBER2 - 0.03, pos: [0, 8, 8], look: [0, 18, -24], fov: 42, push: 0.25 },
  { at: T_LEO2 - 0.04, pos: [0, 18, 0], look: [0, 18, -24], fov: 38, push: 0.08 },
  // finale
  { at: SONG_AT, pos: [0, 3.4, 23], look: [0, 5.2, 0], fov: 40, pos2: [0, 3.8, 25] },
  { at: SONG_AT + 1.85, pos: [-4, 5.2, 20], look: [0, 4.4, LEO_SPOT - 1], fov: 34, push: 0.06 },
  { at: SONG_AT + 3.45, pos: [20, 9, 19], look: [0, 4.5, -3], fov: 40, pos2: [16, 9.5, 23] },
  { at: SONG_AT + 5.35, pos: [0, 4.8, 19.5], look: [0, 4.3, LEO_SPOT], fov: 34, push: 0.06 },
  { at: SONG_AT + 6.6, pos: [-12, 2.2, 19], look: [0, 6, -4], fov: 42, pos2: [-9, 2.6, 20] },
  { at: SONG_AT + 7.95, pos: [0, 13, 30], look: [0, 6, -7], fov: 46, pos2: [0, 17, 33] },
];

/** Cuts on the song beat get a small FOV punch. */
const PUNCH = [0.02, 1.25, 2.35, T_LEO2, SONG_AT + 5.35, SONG_AT + 6.6];

function shake(t: number) {
  const win = (a: number, dur: number, amp: number) => (t >= a && t < a + dur ? amp * (1 - (t - a) / dur) ** 2 : 0);
  const amp = win(T_TURNED - 0.05, 1.0, 0.25) + win(T_COPIES, 0.4, 0.12) + win(T_LEO2, 0.45, 0.18) + win(T_NAME, 0.35, 0.12);
  return [Math.sin(t * 61) * amp, Math.cos(t * 47) * amp * 0.7] as const;
}

function Camera({ t }: { t: number }) {
  const { camera } = useThree();
  useLayoutEffect(() => {
    let i = 0;
    while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].at) i++;
    const s = SHOTS[i];
    const end = SHOTS[i + 1]?.at ?? s.at + 4;
    const p = ezio(t, s.at, end);
    const pos = s.pos2 ? s.pos.map((v, k) => lerp(v, s.pos2![k], p)) : [...s.pos];
    const look = s.look2 ? s.look.map((v, k) => lerp(v, s.look2![k], p)) : [...s.look];
    const push = 1 - (s.push ?? 0.05) * ez(t, s.at, end + 0.6, INOUT);
    const [sx, sy] = shake(t);
    const dx = Math.sin(t * 0.5) * 0.03 + sx;
    const dy = Math.cos(t * 0.6) * 0.02 + sy;
    camera.position.set(look[0] + (pos[0] - look[0]) * push + dx, look[1] + (pos[1] - look[1]) * push + dy, look[2] + (pos[2] - look[2]) * push);
    camera.lookAt(look[0] + dx * 0.3, look[1] + dy * 0.3, look[2]);
    const cam = camera as THREE.PerspectiveCamera;
    const punch = PUNCH.reduce((a, q) => a + (t >= q - 0.02 ? ez(t, q - 0.02, q + 0.07) * (1 - ez(t, q + 0.1, q + 0.6)) : 0), 0);
    const s2 = songTime(t);
    const beatPunch = s2 !== null && s2 >= DANCE.wave ? 0.025 * Math.exp(-(songBeat(s2) - Math.floor(songBeat(s2))) * 7) : 0;
    cam.fov = s.fov * (1 - 0.08 * Math.min(1, punch) - beatPunch);
    cam.updateProjectionMatrix();
  }, [camera, t]);
  return null;
}

/* ------------------------------------------------------------------ scene */

function Scene({ t }: { t: number }) {
  const m = useMaterials();
  const npcMats = useNpcMats();
  const tm = useTownMats();
  const signMats = useSignMats();
  const tiles = useSignTiles();
  const npcFace = useMemo(() => {
    const tex = canvasTexture(256, (g, s) => drawFace(g, s, 0, 0, 0));
    return new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  }, []);
  const leoFace = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { c, tex, mat: new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }) };
  }, []);
  const blinkPhase = (t + 0.4) % 3.1;
  const blink = blinkPhase < 0.13 ? Math.sin((blinkPhase / 0.13) * Math.PI) : 0;
  const brow = t >= T_LEO1 && t < T_LEO1 + 0.9 ? 1 - ez(t, T_LEO1 + 0.4, T_LEO1 + 0.9) : t >= T_ELSE - 0.6 && t < T_ELSE + 0.4 ? 0.7 : 0;
  const grin = t >= T_ITEMS && t < SPACE_TO ? 0.55 : 0;
  useLayoutEffect(() => {
    drawFace(leoFace.c.getContext("2d")!, 512, grin, blink, brow);
    leoFace.tex.needsUpdate = true;
  }, [leoFace, grin, blink, brow]);

  const env = envAt(t);
  const sky = SKY[env];
  const space = env === "space";
  const leo = leoState(t);
  const yaw = crowdYaw(t);
  const pole = tm.pole;
  const leoMats = useMemo(
    () => ({
      ...m,
      hoodie: new THREE.MeshStandardMaterial({ color: "#e6e9ee", roughness: 0.8 }),
      hoodieDark: new THREE.MeshStandardMaterial({ color: "#d2d6dd", roughness: 0.8 }),
      hoodieLight: new THREE.MeshStandardMaterial({ color: "#f5f6f8", roughness: 0.8 }),
    }),
    [m],
  );
  return (
    <>
      <Camera t={t} />
      <fog attach="fog" args={[new THREE.Color(sky.fog), space ? 60 : 55, space ? 220 : 190]} />
      <Sky env={env} />
      <Stars on={env !== "day"} />
      <hemisphereLight args={[new THREE.Color(sky.hemiTop), new THREE.Color(sky.hemiBottom), env === "dusk" ? 1.15 : 1.3]} />
      <directionalLight
        position={env === "dusk" ? [-22, 18, 20] : [14, 26, 18]}
        intensity={sky.sunI}
        color={sky.sun}
        castShadow
        shadow-mapSize-width={3072}
        shadow-mapSize-height={3072}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-near={1}
        shadow-camera-far={110}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
      />
      <directionalLight position={[-6, 10, -14]} intensity={env === "dusk" ? 1.1 : 0.8} color={env === "dusk" ? "#a6ff4d" : space ? "#8fff5a" : "#ffffff"} />
      <Floor env={env} />
      {!space && (
        <>
          <Town tm={tm} env={env} />
          <Tower t={t} m={m} />
          {CROWD.map((c, i) => {
            const mats = npcMats[c.look];
            const st = songTime(t);
            const step = st === null ? 0 : t >= SONG_AT && st < DANCE.walk ? (st / DANCE.walk) * 1.2 : 1.2;
            return (
              <group key={i} position={[c.x, 0, c.z + step]} rotation={[0, yaw + (rand(c.seed + 7) - 0.5) * 0.12, 0]}>
                <NpcFigure rig={crowdRig(t, c)} mats={mats} faceMat={npcFace} hair={c.hair} />
              </group>
            );
          })}
          {t >= T_COPIED - 0.3 && t < SPACE_TO && CROWD.map((c, i) => <CopySign key={i} t={t} c={c} mats={signMats[Math.max(0, c.sign)]} tiles={tiles} pole={pole} />)}
          <group position={[DZ.x, 0, DZ.z]} rotation={[0, DZ.yaw, 0]}>
            <Desk m={m} />
          </group>
          {(t < T_MONDAY1 || t >= 24.6) && <Confetti t={t < T_MONDAY1 ? t + 26.7 : t} />}
          {(
            [
              [-30, 20, -90, 2.0],
              [26, 24, -110, 2.5],
              [4, 32, -150, 2.8],
              [-56, 24, -125, 2.4],
              [50, 16, -95, 2.0],
            ] as const
          ).map(([x, y, z, s], i) => (
            <group key={i} visible={env === "day"}>
              <Cloud x={x} y={y} z={z} s={s} t={t} m={m} seed={i * 1.3} />
            </group>
          ))}
        </>
      )}
      {space && <SpaceWorld t={t} m={m} />}
      {leo && (
        <group position={[leo.x, 0, leo.z]} rotation={[0, leo.yaw, 0]}>
          <LeoFigure rig={leo.rig} m={leoMats} faceMat={leoFace.mat} />
        </group>
      )}
    </>
  );
}

const DPR = 2;

export function DanceStage({ t }: { t: number }) {
  return (
    <ThreeCanvas
      width={W}
      height={H}
      shadows="soft"
      dpr={DPR}
      flat
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ position: [0, 5, 20], fov: 44, near: 0.1, far: 1000 }}
    >
      <Scene t={t} />
    </ThreeCanvas>
  );
}
