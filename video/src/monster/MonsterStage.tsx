/**
 * 3D stage for "The Giant" (In this town, if the giant points at you… you dance).
 *
 * A block town square at dusk with a round dance stage, the town around it and
 * the giant behind it: our own creature (shaggy midnight fur, one glowing eye,
 * hinged jaw with block teeth, lime crystals on its back, long arms with three
 * claws). It dances, points, grabs whoever misses a step and gulps them down.
 * The hero (the hoodie avatar) dances his own dance, the giant copies it and
 * the whole town has to dance it too.
 *
 * Reuses the dance rig, figures and town of ../dance/DanceStage. Own shapes and
 * story, no Roblox meshes, textures or logos.
 */
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { generationDance } from "./generationDance";
import { UNIT, NPC_LOOKS, canvasTexture, drawFace, useMaterials } from "../three/Stage3D";
import {
  ARM0,
  Floor,
  INOUT,
  LeoFigure,
  NpcFigure,
  REST,
  SKY,
  Sky,
  Stars,
  Town,
  ez,
  ezio,
  legDrop,
  lerp,
  mirror,
  mixRig,
  rand,
  smooth,
  useNpcMats,
  useTownMats,
  withKnees,
  type Arm,
  type NpcMats,
  type Rig,
} from "../dance/DanceStage";
import {
  BEAT,
  DANCE_BEAT,
  BREAK_END,
  DANCE_FROM,
  T_BAKER,
  T_BREAK,
  T_COPY,
  T_COPYING,
  T_DANCE1,
  T_DIDNT,
  T_EATS,
  T_FROZE,
  T_GULP1,
  T_GULP2,
  T_LAST,
  T_MAYOR,
  T_MAYOR_STEP,
  T_ME,
  T_MISS,
  T_NOW,
  T_OWN,
  T_POINTS,
  T_SHOWS,
  T_SORRY,
  T_SPIN,
  T_YELL,
} from "./timing";

const W = 1080;
const H = 1920;
type V3 = [number, number, number];

/* --------------------------------------------------------------- layout */

/** Giant: position, scale. Faces +z (the town). */
export const G: V3 = [0, 0, -18];
export const S = 3.2;
/** Dance stage in front of the giant. */
export const STAGE = { x: 0, z: -5, r: 3.5, h: 0.45 };
/** Hero in the crowd's front row until he steps onto the stage. */
export const HERO_SPOT: V3 = [3.6, 0, 3.4];

/** Music grid (own bed): beats on the hero dance's grid. */
export const ORIGIN = DANCE_FROM + 0.33;
export const beatAt = (t: number) => (t - ORIGIN) / BEAT;
/** Beat count on the dance clock (from DROP on the giant dances to it). */
const danceBeatAt = (t: number) => (t - ORIGIN) / DANCE_BEAT;
/** Music drops on "started" (on the grid), the freeze cuts on the grid too. */
export const DROP = ORIGIN + Math.round((T_COPYING + 0.24 - ORIGIN) / BEAT) * BEAT;
export const FREEZE = ORIGIN + Math.round((T_FROZE - ORIGIN) / BEAT) * BEAT;

/** Grab and gulp moments. */
const GRAB1 = T_MAYOR_STEP + 0.42;
const GRAB2 = T_SPIN + 0.5;
const CHEF_FALL = T_BREAK - 0.63;

/* ------------------------------------------------------------- the giant */

const THIGH = 1.35;
const SHIN = 1.2;
const HIP0 = THIGH + SHIN + 0.4;
const SH_X = 2.55;
const SH_Y = 3.3;
const UPPER = 2.0;
const LOWER = 2.25; // elbow to palm centre
const NECK: V3 = [0, 3.85, 0.85];

export interface GRig extends Rig {
  jaw: number; // 0 closed, 1 wide open
  lid: number; // 0 open eye, 1 squint
  look: number; // pupil x
  point: number; // 0 claws, 1 index finger out (right hand)
}

export const G_IDLE = (t: number): GRig => {
  const b = Math.sin(t * 1.3);
  return {
    ...REST,
    l: { sx: 0.12 + 0.03 * b, out: 0.28, tw: 0.3, e: -0.35 },
    r: { sx: 0.12 - 0.03 * b, out: 0.28, tw: 0.3, e: -0.35 },
    lean: 0.18,
    hX: 0.12 + 0.02 * b,
    hY: 0.08 * Math.sin(t * 0.6),
    hZ: 0.03 * b,
    bob: 0.04 * b,
    jaw: 0.08,
    lid: 0.15,
    look: 0,
    point: 0,
  };
};

export const gmix = (a: GRig, b: GRig, p: number): GRig => {
  const r = mixRig(a, b, p) as GRig;
  return { ...r, jaw: lerp(a.jaw, b.jaw, p), lid: lerp(a.lid, b.lid, p), look: lerp(a.look, b.look, p), point: lerp(a.point, b.point, p) };
};

/** The giant's own move: heavy knee lift, arms swing up and clap overhead, stomp. Two beats per side. */
export function stompClap(bp: number): Rig {
  const k = Math.floor(bp / 2);
  const f = bp / 2 - k;
  const side = k % 2 === 0 ? 1 : -1;
  const lift = Math.pow(Math.sin(Math.PI * f), 1.4);
  const up = 0.5 - 0.5 * Math.cos(2 * Math.PI * f);
  const arm = (o: number): Arm => ({ sx: lerp(0.35, -2.75, up), out: lerp(0.65, 0.22 + o, up), tw: 0, e: lerp(-0.25, -0.7, up) });
  const base: Rig = {
    ...REST,
    l: arm(0),
    r: arm(0),
    rHip: -0.95 * lift,
    rKnee: 1.25 * lift,
    lHip: 0.05 * lift,
    lean: 0.12 - 0.12 * up,
    twist: 0.16 * lift,
    tilt: -0.06 * lift,
    hX: lerp(0.15, -0.18, up),
    hZ: 0.06 * lift,
    bob: 0.05 * lift,
  };
  return side > 0 ? base : mirror(base);
}

export const asG = (r: Rig, extra: Partial<GRig> = {}): GRig => ({ jaw: 0.15, lid: 0.1, look: 0, point: 0, ...r, ...extra });

const clamp1 = (x: number) => Math.max(-1, Math.min(1, x));
/** Two-bone arm IK in torso space (no twist, no roll): yaw toward the target, pitch, elbow bend. */
function aimArm(side: -1 | 1, target: V3, a = UPPER, b = LOWER): Arm {
  const sh: V3 = [side * SH_X, SH_Y, 0];
  const dx = target[0] - sh[0];
  const dy = target[1] - sh[1];
  const dz = target[2] - sh[2];
  const h = Math.hypot(dx, dz);
  const D = Math.min(a + b - 0.02, Math.hypot(h, dy));
  const theta = Math.atan2(dx, dz);
  const phi = Math.atan2(h, -dy);
  const alpha = Math.acos(clamp1((a * a + D * D - b * b) / (2 * a * D)));
  const gamma = Math.acos(clamp1((a * a + b * b - D * D) / (2 * a * b)));
  return { sx: -(phi - alpha), out: 0, tw: 0, e: -(Math.PI - gamma), sy: -theta * side };
}

/** World point to the giant's torso space for a rig (hip height and lean). */
function toTorso(w: V3, r: Rig): V3 {
  const lx = (w[0] - G[0]) / S;
  const ly = (w[1] - G[1]) / S - (HIP0 - legDrop(r, THIGH, SHIN) + r.bob);
  const lz = (w[2] - G[2]) / S;
  const c = Math.cos(-r.lean);
  const s = Math.sin(-r.lean);
  return [lx, ly * c - lz * s, ly * s + lz * c];
}

function pointAt(w: V3, t: number): GRig {
  const base: GRig = { ...G_IDLE(t), lean: 0.05, hX: 0.32, lid: 0.35, jaw: 0.22, point: 1 };
  const tgt = toTorso(w, base);
  // a far point along the line, so the arm is straight
  const sh: V3 = [SH_X, SH_Y, 0];
  const far: V3 = [sh[0] + (tgt[0] - sh[0]) * 4, sh[1] + (tgt[1] - sh[1]) * 4, sh[2] + (tgt[2] - sh[2]) * 4];
  return { ...base, r: aimArm(1, far), hY: -0.12 };
}

/** Hand in front of the mouth (torso space), for lifting a victim. */
const MOUTH_FRONT: V3 = [0.35, 3.15, 3.55];
const MOUTH_IN: V3 = [0.2, 3.55, 2.75];
const REACH_DOWN: V3 = [0.6, -2.6, 4.2];

function liftPose(p: number, into: number, t: number): GRig {
  const base: GRig = { ...G_IDLE(t), lean: 0.1, hX: lerp(0.2, -0.05, p), jaw: lerp(0.3, 1, smooth(p)), lid: 0.05 };
  const tgt: V3 = [lerp(REACH_DOWN[0], MOUTH_FRONT[0], p), lerp(REACH_DOWN[1], MOUTH_FRONT[1], p), lerp(REACH_DOWN[2], MOUTH_FRONT[2], p)];
  const to: V3 = [lerp(tgt[0], MOUTH_IN[0], into), lerp(tgt[1], MOUTH_IN[1], into), lerp(tgt[2], MOUTH_IN[2], into)];
  return { ...base, r: aimArm(1, to) };
}

function gulpAt(t: number, at: number) {
  // jaw snaps shut at `at`, a swallow follows
  const into = ezio(t, at - 0.25, at);
  const shut = ez(t, at - 0.06, at + 0.05);
  return { into, shut };
}

export function giantRig(t: number): GRig {
  const bp = beatAt(t);
  const idle = G_IDLE(t);
  const dance = (from: number, to: number) => (t >= from && t < to ? Math.min(ezio(t, from - 0.15, from + 0.1), 1 - ezio(t, to - 0.12, to + 0.12)) : 0);
  // hook + "It shows you the moves once"
  if (t < T_POINTS - 0.15) return gmix(idle, asG(stompClap(bp), { jaw: 0.35 + 0.2 * Math.sin(bp * Math.PI), lid: 0.1 }), dance(-1, T_POINTS - 0.15));
  if (t < T_DANCE1) return gmix(idle, pointAt([1.6, 3.4, 1.2], t), ezio(t, T_POINTS - 0.15, T_POINTS + 0.12));
  if (t < T_SHOWS - 0.2) {
    const judge = { ...idle, hZ: 0.18, hX: 0.3, lid: 0.45 };
    return gmix(pointAt([1.6, 3.4, 1.2], t), judge, ezio(t, T_DANCE1, T_DANCE1 + 0.4));
  }
  if (t < T_MISS) return gmix({ ...idle, hZ: 0.18, hX: 0.3, lid: 0.45 }, asG(stompClap(bp), { jaw: 0.3, lid: 0.1 }), ezio(t, T_SHOWS - 0.2, T_SHOWS + 0.05));
  if (t < T_EATS - 0.12) {
    const watch = { ...idle, hX: 0.34, lid: 0.55, look: -0.15 };
    return gmix(asG(stompClap(bp), { jaw: 0.3 }), watch, ezio(t, T_MISS - 0.05, T_MISS + 0.3));
  }
  if (t < T_MAYOR - 0.1) {
    // roar
    const roar: GRig = { ...idle, lean: 0.32, hX: -0.12, jaw: 1, lid: 0, l: { sx: -1.3, out: 1.05, tw: 0, e: -0.9 }, r: { sx: -1.3, out: 1.05, tw: 0, e: -0.9 }, bob: 0 };
    const shakeH = Math.sin(t * 40) * 0.03;
    return gmix({ ...idle, hX: 0.34, lid: 0.55 }, { ...roar, hZ: shakeH }, ezio(t, T_EATS - 0.12, T_EATS + 0.15));
  }
  if (t < T_MAYOR_STEP) return { ...idle, hX: 0.34, lid: 0.45, hY: 0.05 * Math.sin(bp * Math.PI) };
  if (t < GRAB1) return gmix({ ...idle, hX: 0.34, lid: 0.45 }, { ...idle, hX: 0.38, lid: 0, jaw: 0.4, lean: 0.25 }, ezio(t, T_MAYOR_STEP, T_MAYOR_STEP + 0.15));
  if (t < T_BAKER - 0.2) {
    const g = gulpAt(t, T_GULP1 + 0.08);
    const lifted = liftPose(ezio(t, GRAB1, T_GULP1 - 0.25), g.into, t);
    const swallow = ez(t, T_GULP1 + 0.08, T_GULP1 + 0.5) * (1 - ez(t, T_GULP1 + 0.5, T_GULP1 + 0.9));
    const closed = { ...lifted, jaw: lerp(lifted.jaw, 0, g.shut), hX: lifted.hX - 0.25 * swallow, lid: 0.3 * swallow };
    const back = ezio(t, T_GULP1 + 0.45, T_GULP1 + 0.95);
    return gmix(closed, { ...idle, lid: 0.6, jaw: 0.05 }, back);
  }
  if (t < T_SPIN) return { ...idle, hX: 0.34, lid: 0.4 };
  if (t < GRAB2) return gmix({ ...idle, hX: 0.34, lid: 0.4 }, { ...idle, hX: 0.36, hZ: -0.2, lid: 0.7, jaw: 0.2 }, ezio(t, T_SPIN + 0.05, T_SPIN + 0.35));
  if (t < BREAK_END) {
    const tt = Math.min(t, T_BREAK);
    const g = gulpAt(tt, T_GULP2 + 0.06);
    const lifted = liftPose(ezio(tt, GRAB2, T_GULP2 - 0.25), g.into, tt);
    const swallow = ez(tt, T_GULP2 + 0.06, T_GULP2 + 0.45);
    return { ...lifted, jaw: lerp(lifted.jaw, 0, g.shut), hX: lifted.hX - 0.22 * swallow * (1 - ez(tt, T_GULP2 + 0.5, T_GULP2 + 0.9)), lid: 0.25 * swallow };
  }
  const hero: V3 = [HERO_SPOT[0], 3.6, HERO_SPOT[2]];
  if (t < T_YELL) return gmix(idle, pointAt(hero, t), ezio(t, T_ME - 0.05, T_ME + 0.2));
  if (t < T_OWN) {
    const loom: GRig = { ...idle, lean: 0.4, hX: 0.42, jaw: 0.45 + 0.1 * Math.sin(t * 3), lid: 0.5, l: { sx: -0.7, out: 0.6, tw: 0.3, e: -0.8 }, r: { sx: -0.75, out: 0.55, tw: 0.3, e: -0.85 } };
    return gmix(pointAt(hero, t), loom, ezio(t, T_YELL - 0.1, T_YELL + 0.5));
  }
  if (t < FREEZE) {
    const tilt: GRig = { ...idle, lean: 0.3, hX: 0.38, hZ: 0.25 * Math.sin((t - T_OWN) * 2.2), lid: 0.2, jaw: 0.25, look: 0.1 * Math.sin(t * 2) };
    return gmix({ ...idle, lean: 0.4, hX: 0.42, jaw: 0.45, lid: 0.5 }, tilt, ezio(t, T_OWN - 0.1, T_OWN + 0.4));
  }
  if (t < DROP) {
    // froze: holds the tilt, eye wide
    const tt = FREEZE;
    return { ...idle, lean: 0.3, hX: 0.3, hZ: 0.25 * Math.sin((tt - T_OWN) * 2.2), lid: -0.25, jaw: 0.6 * ez(t, FREEZE, FREEZE + 0.3), look: 0, bob: 0 };
  }
  // copies the hero's dance, then dances it with the town
  const s = t - DANCE_FROM;
  return gmix({ ...idle, lid: -0.25, jaw: 0.6 }, asG(withKnees(generationDance(s), 0.05), { jaw: 0.35, lid: 0.05 }), ezio(t, DROP - 0.12, DROP + 0.08));
}

/* ------------------------------------------------------------ giant mesh */

export function useGiantMats() {
  return useMemo(() => {
    const std = (c: string, r = 0.75, e?: string, ei = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: e ? new THREE.Color(e) : undefined, emissiveIntensity: ei });
    return {
      body: std("#2a2050", 0.9),
      skin: std("#3b3168", 0.7),
      dark: std("#120d22", 0.9),
      mouth: std("#2a0b18", 0.8, "#5a0f28", 0.35),
      tongue: std("#b23a5a", 0.6),
      tooth: std("#f2ecd8", 0.45),
      claw: std("#e9e2cc", 0.4),
      sclera: std("#fbf6d8", 0.4, "#fff4b0", 0.35),
      iris: std("#d7ff3a", 0.3, "#c8ff2a", 1.6),
      pupil: std("#0a0a0a", 0.4),
      crystal: std("#a6ff4d", 0.25, "#8fff3a", 1.1),
      fur: new THREE.MeshStandardMaterial({ roughness: 0.95, color: "#ffffff" }),
    };
  }, []);
}
export type GMats = ReturnType<typeof useGiantMats>;

const FUR_COLORS = ["#2b2152", "#35296a", "#1e173c", "#45367f", "#2f2560"];

/** Shaggy fur: cone shards hanging off the faces of a box (part-local space). */
function Fur({ size, at, n, seed, mat, len = 1, flat = false, colors = FUR_COLORS }: { size: V3; at: V3; n: number; seed: number; mat: THREE.Material; len?: number; flat?: boolean; colors?: string[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.5, 1, 5);
    g.rotateX(Math.PI); // tip down
    return g;
  }, []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const [w, h, d] = size;
    const faces: { a: number; f: (u: number, v: number) => V3; nrm: V3 }[] = [
      { a: w * h, f: (u, v) => [(u - 0.5) * w, (v - 0.5) * h, d / 2], nrm: [0, 0, 1] },
      { a: w * h, f: (u, v) => [(u - 0.5) * w, (v - 0.5) * h, -d / 2], nrm: [0, 0, -1] },
      { a: d * h, f: (u, v) => [w / 2, (v - 0.5) * h, (u - 0.5) * d], nrm: [1, 0, 0] },
      { a: d * h, f: (u, v) => [-w / 2, (v - 0.5) * h, (u - 0.5) * d], nrm: [-1, 0, 0] },
      { a: w * d * (flat ? 0 : 1), f: (u, v) => [(u - 0.5) * w, h / 2, (v - 0.5) * d], nrm: [0, 1, 0] },
    ];
    const total = faces.reduce((s, f) => s + f.a, 0);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const down = new THREE.Vector3(0, -1, 0);
    for (let i = 0; i < n; i++) {
      let r = rand(seed * 31 + i * 7.3) * total;
      let face = faces[0];
      for (const f of faces) {
        if (r < f.a) {
          face = f;
          break;
        }
        r -= f.a;
      }
      const u = rand(seed * 17 + i * 3.1);
      const v = rand(seed * 13 + i * 5.7);
      const p = face.f(u, v);
      const nrm = new THREE.Vector3(...face.nrm);
      const dir = new THREE.Vector3();
      if (face.nrm[1] === 1) {
        dir.set(p[0] + (rand(i + seed) - 0.5) * 0.6, -0.6, p[2] + (rand(i * 2 + seed) - 0.5) * 0.6).normalize();
      } else {
        const tiltOut = 0.35 + rand(i * 11 + seed) * 0.35;
        dir.copy(down).multiplyScalar(Math.cos(tiltOut)).addScaledVector(nrm, Math.sin(tiltOut));
        dir.x += (rand(i * 19 + seed) - 0.5) * 0.35;
        dir.z += (rand(i * 23 + seed) - 0.5) * 0.35;
        dir.normalize();
      }
      const L = (0.65 + rand(i * 29 + seed) * 0.7) * len;
      const rad = 0.22 + rand(i * 37 + seed) * 0.22;
      o.quaternion.setFromUnitVectors(down, dir);
      o.position.set(at[0] + p[0] - nrm.x * 0.08 + dir.x * L * 0.45, at[1] + p[1] - nrm.y * 0.08 + dir.y * L * 0.45, at[2] + p[2] - nrm.z * 0.08 + dir.z * L * 0.45);
      o.scale.set(rad, L, rad);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set(colors[Math.floor(rand(i * 41 + seed) * colors.length)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [size, at, n, seed, len, flat, colors]);
  return <instancedMesh ref={ref} args={[geo, mat, n]} castShadow frustumCulled={false} />;
}

function Teeth({ n, y, z, w, up, mat }: { n: number; y: number; z: number; w: number; up: boolean; mat: THREE.Material }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = -w / 2 + (i + 0.5) * (w / n);
        const big = i === 1 || i === n - 2;
        const h = big ? 0.62 : 0.38;
        return (
          <mesh key={i} material={mat} position={[x, y + (up ? h / 2 : -h / 2), z]} rotation={[up ? 0 : Math.PI, 0.6, 0]} castShadow>
            <coneGeometry args={[big ? 0.17 : 0.13, h, 4]} />
          </mesh>
        );
      })}
    </>
  );
}

function Claws({ y, mat, curl = 0 }: { y: number; mat: THREE.Material; curl?: number }) {
  return (
    <>
      {[-0.42, 0, 0.42].map((x, i) => (
        <mesh key={i} material={mat} position={[x, y - 0.32 * (1 - curl), 0.2 + 0.2 * curl]} rotation={[Math.PI + 0.35 + curl * 1.2, 0, 0]} castShadow>
          <coneGeometry args={[0.14, 0.75 * (1 - 0.45 * curl), 4]} />
        </mesh>
      ))}
    </>
  );
}

const CRYSTALS: [number, number, number, number, number][] = [
  [-1.6, 3.9, -0.7, 0.55, 0.3],
  [1.5, 4.0, -0.6, 0.6, -0.3],
  [-0.6, 4.25, -1.0, 0.75, 0.15],
  [0.7, 4.2, -1.05, 0.7, -0.2],
  [0, 3.5, -1.3, 0.6, 0],
  [-2.3, 3.6, -0.2, 0.42, 0.6],
  [2.3, 3.55, -0.2, 0.42, -0.6],
];

/** `eyes`: 1 (the cyclops of The Giant) or 2. `fur`: palette of the fur shards. */
export function GiantFigure({ rig, gm, palmRef, eyes = 1, fur }: { rig: GRig; gm: GMats; palmRef: React.RefObject<THREE.Group | null>; eyes?: 1 | 2; fur?: string[] }) {
  const hipY = HIP0 - legDrop(rig, THIGH, SHIN) + rig.bob;
  const lidH = Math.max(0.05, 0.12 + 0.55 * rig.lid);
  const eyeScale = rig.lid < 0 ? 1 - rig.lid * 0.35 : 1;
  return (
    <group>
      {(
        [
          [-0.95, rig.lHip, rig.lKnee, 1],
          [0.95, rig.rHip, rig.rKnee, 2],
        ] as const
      ).map(([x, h, k, sd]) => (
        <group key={x} position={[x, hipY, 0]} rotation={[h, 0, 0]}>
          <mesh geometry={UNIT} material={gm.body} position={[0, -THIGH / 2, 0]} scale={[1.3, THIGH + 0.2, 1.3]} castShadow />
          <Fur size={[1.3, THIGH, 1.3]} at={[0, -THIGH / 2, 0]} n={70} seed={sd} mat={gm.fur} colors={fur} len={0.9} />
          <group position={[0, -THIGH, 0]} rotation={[k, 0, 0]}>
            <mesh geometry={UNIT} material={gm.body} position={[0, -SHIN / 2, 0]} scale={[1.2, SHIN, 1.2]} castShadow />
            <Fur size={[1.2, SHIN * 0.9, 1.2]} at={[0, -SHIN * 0.42, 0]} n={55} seed={sd + 10} mat={gm.fur} colors={fur} len={0.75} />
            <mesh geometry={UNIT} material={gm.skin} position={[0, -SHIN - 0.18, 0.3]} scale={[1.5, 0.42, 2.0]} castShadow />
            <group position={[0, -SHIN - 0.2, 1.3]} rotation={[-Math.PI / 2 - 0.35, 0, 0]}>
              <Claws y={0} mat={gm.claw} />
            </group>
          </group>
        </group>
      ))}
      <group position={[0, hipY, 0]} rotation={[rig.lean, rig.twist, rig.tilt]}>
        <mesh geometry={UNIT} material={gm.body} position={[0, 0.8, 0]} scale={[3.0, 1.7, 2.2]} castShadow />
        <mesh geometry={UNIT} material={gm.body} position={[0, 2.6, 0.1]} scale={[4.0, 2.4, 2.7]} castShadow />
        <mesh geometry={UNIT} material={gm.body} position={[0, 3.55, -0.1]} scale={[4.7, 0.9, 2.3]} castShadow />
        <Fur size={[3.0, 1.6, 2.2]} at={[0, 0.8, 0]} n={150} seed={20} mat={gm.fur} colors={fur} len={1.0} />
        <Fur size={[4.0, 2.3, 2.7]} at={[0, 2.6, 0.1]} n={260} seed={21} mat={gm.fur} colors={fur} len={1.15} />
        <Fur size={[4.7, 0.8, 2.3]} at={[0, 3.55, -0.1]} n={150} seed={22} mat={gm.fur} colors={fur} len={1.05} />
        {CRYSTALS.map(([x, y, z, s, rz], i) => (
          <mesh key={i} material={gm.crystal} position={[x, y, z]} rotation={[-0.35, i * 0.7, rz]} scale={[s * 0.7, s * 1.6, s * 0.7]} castShadow>
            <octahedronGeometry args={[0.6, 0]} />
          </mesh>
        ))}
        {(
          [
            [-1, rig.l, 30],
            [1, rig.r, 40],
          ] as const
        ).map(([side, arm, sd]) => {
          const pointing = side === 1 ? rig.point : 0;
          return (
            <group key={side} position={[side * SH_X - side * (arm.fx ?? 0), SH_Y, arm.fz ?? 0]} rotation={[arm.sx, -side * (arm.sy ?? 0), side * arm.out, "YXZ"]}>
              <group rotation={[0, -side * arm.tw, 0]}>
                <mesh geometry={UNIT} material={gm.body} position={[0, -UPPER / 2, 0]} scale={[1.25, UPPER + 0.2, 1.25]} castShadow />
                <Fur size={[1.25, UPPER, 1.25]} at={[0, -UPPER / 2, 0]} n={80} seed={sd} mat={gm.fur} colors={fur} len={0.95} />
                <group position={[0, -UPPER, 0]} rotation={[arm.e, 0, 0]}>
                  <mesh geometry={UNIT} material={gm.body} position={[0, -0.95, 0]} scale={[1.15, 1.95, 1.15]} castShadow />
                  <Fur size={[1.15, 1.7, 1.15]} at={[0, -0.85, 0]} n={70} seed={sd + 1} mat={gm.fur} colors={fur} len={0.85} />
                  <group ref={side === 1 ? palmRef : undefined} position={[0, -LOWER, 0]}>
                    <mesh geometry={UNIT} material={gm.skin} position={[0, 0, 0]} scale={[1.45, 0.95, 1.05]} castShadow />
                    <Claws y={-0.48} mat={gm.claw} curl={pointing > 0.5 ? 0.9 : 0} />
                    {pointing > 0.5 && (
                      <>
                        <mesh geometry={UNIT} material={gm.skin} position={[0.1, -0.95, 0.12]} scale={[0.34, 1.05, 0.34]} castShadow />
                        <mesh material={gm.claw} position={[0.1, -1.6, 0.12]} rotation={[Math.PI, 0, 0]} castShadow>
                          <coneGeometry args={[0.15, 0.4, 4]} />
                        </mesh>
                      </>
                    )}
                  </group>
                </group>
              </group>
            </group>
          );
        })}
        <group position={NECK} rotation={[rig.hX, rig.hY, rig.hZ]}>
          {/* skull */}
          <mesh geometry={UNIT} material={gm.skin} position={[0, 0.95, 0.6]} scale={[2.9, 1.8, 2.5]} castShadow />
          <Fur size={[2.9, 0.9, 2.5]} at={[0, 1.5, 0.45]} n={120} seed={50} mat={gm.fur} colors={fur} len={0.9} />
          <mesh geometry={UNIT} material={gm.dark} position={[0, 1.58, 1.72]} rotation={[0.25 + rig.lid * 0.25, 0, 0]} scale={[3.1, 0.45, 0.7]} castShadow />
          {/* eye(s) */}
          {(eyes === 1 ? [0] : [-0.78, 0.78]).map((ex) => {
            const w = eyes === 1 ? 1 : 0.6;
            return (
              <group key={ex}>
                <mesh geometry={UNIT} material={gm.dark} position={[ex, 1.0, 1.82]} scale={[1.7 * w, 1.15, 0.1]} />
                <group position={[ex, 1.0, 1.86]} scale={[eyeScale, eyeScale, 1]}>
                  <mesh geometry={UNIT} material={gm.sclera} scale={[1.45 * w, 0.92, 0.12]} />
                  <mesh geometry={UNIT} material={gm.iris} position={[rig.look * 0.4 * w, -0.02, 0.07]} scale={[0.62 * w, 0.62, 0.05]} />
                  <mesh geometry={UNIT} material={gm.pupil} position={[rig.look * 0.4 * w, -0.02, 0.1]} scale={[0.15, 0.5 - 0.25 * Math.max(0, rig.lid), 0.03]} />
                </group>
                <mesh geometry={UNIT} material={gm.skin} position={[ex, 1.47 - lidH / 2, 1.94]} scale={[1.6 * w, lidH, 0.14]} />
              </group>
            );
          })}
          {/* mouth */}
          <mesh geometry={UNIT} material={gm.mouth} position={[0, 0.0, 0.75]} scale={[2.55, 0.8, 2.0]} />
          <Teeth n={8} y={0.1} z={1.78} w={2.5} up={false} mat={gm.tooth} />
          <group position={[0, 0.12, -0.45]} rotation={[rig.jaw * 0.85, 0, 0]}>
            <mesh geometry={UNIT} material={gm.skin} position={[0, -0.38, 1.05]} scale={[2.75, 0.65, 2.55]} castShadow />
            <Fur size={[2.6, 0.3, 2.3]} at={[0, -0.6, 1.0]} n={60} seed={51} mat={gm.fur} colors={fur} len={0.8} flat />
            <mesh geometry={UNIT} material={gm.tongue} position={[0, -0.02, 1.0]} scale={[1.6, 0.18, 1.5]} />
            <Teeth n={7} y={-0.06} z={2.18} w={2.4} up mat={gm.tooth} />
          </group>
        </group>
      </group>
    </group>
  );
}

/* ---------------------------------------------------------- the townsfolk */

const SHOCK: Rig = { ...REST, l: { sx: -2.55, out: 0.55, tw: 0, e: -1.95 }, r: { sx: -2.55, out: 0.55, tw: 0, e: -1.95 }, lean: -0.1, hX: -0.1 };
const YELL: Rig = { ...REST, l: { sx: -2.3, out: 0.7, tw: 0, e: -0.5 }, r: { sx: -1.4, out: 0.4, tw: 0, e: -0.3 }, hX: -0.05, lean: 0.08 };
const SCARED: Rig = { ...REST, l: { sx: -1.2, out: 0.3, tw: 0.6, e: -1.7 }, r: { sx: -1.2, out: 0.3, tw: 0.6, e: -1.7 }, lean: -0.14, hX: -0.18, bob: -0.05 };
const SMUG: Rig = { ...REST, l: { sx: -0.5, out: 0.0, tw: 1.5, e: -1.6 }, r: { sx: -0.55, out: 0.0, tw: 1.5, e: -1.55 }, hX: -0.08, hY: 0.15, hZ: 0.08, lean: -0.06 };
const SHRUG: Rig = { ...REST, l: { sx: -0.5, out: 0.75, tw: -1.4, e: -1.6 }, r: { sx: -0.5, out: 0.75, tw: -1.4, e: -1.6 }, hZ: 0.2, hX: 0.05 };
const FLAIL = (t: number): Rig => ({
  ...REST,
  l: { sx: -2.4 + 0.5 * Math.sin(t * 19), out: 0.9 + 0.3 * Math.sin(t * 13), tw: 0, e: -0.6 },
  r: { sx: -2.2 + 0.5 * Math.sin(t * 17 + 1), out: 0.9 + 0.3 * Math.cos(t * 15), tw: 0, e: -0.5 },
  lHip: -0.5 * Math.sin(t * 21),
  rHip: 0.5 * Math.sin(t * 21),
  lKnee: 0.5,
  rKnee: 0.5,
  hX: -0.25,
});

function idle(t: number, seed: number): Rig {
  const b = Math.sin(t * 1.6 + seed * 3);
  return { ...REST, l: { ...ARM0, sx: 0.03 * b, out: 0.09 }, r: { ...ARM0, sx: -0.03 * b, out: 0.09 }, tilt: 0.02 * b, hX: -0.18, hY: 0.1 * Math.sin(t * 0.7 + seed * 5), hZ: 0.03 * b };
}

/** A human copying the giant's move (smaller, a little late). */
const copyMove = (t: number, late = 0.05): Rig => {
  const r = stompClap(beatAt(t - late));
  return { ...r, l: { ...r.l, sx: r.l.sx * 0.85 }, r: { ...r.r, sx: r.r.sx * 0.85 }, rHip: r.rHip * 0.8, lHip: r.lHip * 0.8, rKnee: r.rKnee * 0.8, lKnee: r.lKnee * 0.8 };
};

interface Folk {
  x: number;
  z: number;
  look: number;
  seed: number;
  hair: number;
}

const RINGS = [
  { r: 10.0, n: 8 },
  { r: 13.2, n: 10 },
  { r: 16.4, n: 12 },
  { r: 19.6, n: 13 },
];
export const FOLK: Folk[] = RINGS.flatMap((ring, ri) =>
  Array.from({ length: ring.n }, (_, i) => {
    const seed = ri * 20 + i + 3;
    const a = lerp(-1.2, 1.2, (i + 0.5) / ring.n) + (rand(seed) - 0.5) * 0.12;
    const r = ring.r + (rand(seed + 9) - 0.5) * 1.0;
    return { x: STAGE.x + Math.sin(a) * r, z: STAGE.z + Math.cos(a) * r, look: (ri * 3 + i * 5) % NPC_LOOKS.length, seed, hair: Math.floor(rand(seed + 4) * 3) };
  }),
).filter((f) => Math.hypot(f.x - HERO_SPOT[0], f.z - HERO_SPOT[2]) > 2.6);

const SHOCKS = [T_GULP1 + 0.12, T_GULP2 + 0.1];
const inShock = (t: number) => SHOCKS.some((a) => t >= a && t < a + 1.1);

function folkRig(t: number, f: Folk): Rig {
  const base = idle(t, f.seed);
  if (t >= T_NOW - 0.2) {
    const s = t - DANCE_FROM + (rand(f.seed + 3) - 0.5) * 0.06;
    const panic = Math.sin(t * 23 + f.seed) * 0.03;
    return mixRig(base, { ...generationDance(s), hX: generationDance(s).hX + panic }, ezio(t, T_NOW - 0.2, T_NOW + 0.05 + (f.seed % 5) * 0.03));
  }
  if (t >= T_YELL && t < T_DIDNT + 0.3) {
    const y = { ...YELL, bob: 0.12 * Math.max(0, Math.sin((t - T_YELL) * 9 + f.seed)), hY: 0 };
    return mixRig(base, f.seed % 2 ? y : mirror(y), ezio(t, T_YELL - 0.05 + (f.seed % 4) * 0.04, T_YELL + 0.2));
  }
  if (t >= T_POINTS - 0.1 && t < T_POINTS + 0.8) return mixRig(base, { ...SCARED, bob: 0 }, ezio(t, T_POINTS - 0.1, T_POINTS + 0.1) * (1 - ezio(t, T_POINTS + 0.5, T_POINTS + 0.8)));
  for (const a of SHOCKS) {
    if (t >= a - 0.05 && t < a + 1.25) return mixRig(base, SHOCK, ezio(t, a - 0.05, a + 0.12 + (f.seed % 3) * 0.03) * (1 - ezio(t, a + 0.9, a + 1.25)));
  }
  if (t >= DROP && t < T_NOW - 0.2) return { ...base, hX: -0.32, lean: -0.06 };
  return base;
}

/** Folk face the giant; during the yelling they turn to the hero. */
function folkYaw(t: number, f: Folk) {
  const toGiant = Math.atan2(G[0] - f.x, G[2] - f.z);
  if (t >= T_YELL && t < T_DIDNT + 0.3) {
    const toHero = Math.atan2(HERO_SPOT[0] - f.x, HERO_SPOT[2] - f.z);
    let d = toHero - toGiant;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return toGiant + d * ezio(t, T_YELL - 0.1, T_YELL + 0.3) * (1 - ezio(t, T_DIDNT, T_DIDNT + 0.3));
  }
  return toGiant;
}

/* --------------------------------------------------------- stage dancers */

type Who = "villager" | "mayor" | "baker";

/** Who is on the stage, and their rig. Victims are carried by the giant after the grab. */
function stageDancer(t: number): { who: Who; rig: Rig; held: boolean; spin: number; shrink: number } | null {
  if (t >= T_DANCE1 - 0.2 && t < T_MAYOR - 0.12) {
    const nervous = { ...copyMove(t, 0.08), hX: 0.05 };
    const miss = t >= T_MISS && t < T_MISS + 0.6 ? { ...nervous, rHip: nervous.rHip - 0.4, lean: nervous.lean - 0.1 } : nervous;
    return { who: "villager", rig: mixRig(idle(t, 2), miss, ezio(t, T_DANCE1 - 0.2, T_DANCE1 + 0.1)), held: false, spin: 0, shrink: 1 };
  }
  if (t >= T_MAYOR - 0.12 && t < T_GULP1 + 0.25) {
    if (t >= GRAB1) return { who: "mayor", rig: FLAIL(t), held: true, spin: 0, shrink: 1 - ez(t, T_GULP1 - 0.02, T_GULP1 + 0.1) };
    const dance = copyMove(t, 0.03);
    const trip: Rig = { ...REST, rHip: -1.15, rKnee: 0.1, lKnee: 0.7, lHip: 0.15, lean: -0.38, l: { sx: -2.5, out: 1.2, tw: 0, e: -0.4 }, r: { sx: -2.0, out: 1.3, tw: 0, e: -0.3 }, hX: -0.35, bob: -0.25 };
    return { who: "mayor", rig: mixRig(dance, trip, ezio(t, T_MAYOR_STEP - 0.05, T_MAYOR_STEP + 0.18)), held: false, spin: 0, shrink: 1 };
  }
  if (t >= T_BAKER - 0.12 && t < Math.min(T_GULP2 + 0.25, T_BREAK)) {
    if (t >= GRAB2) return { who: "baker", rig: FLAIL(t), held: true, spin: 0, shrink: 1 - ez(t, T_GULP2 - 0.02, T_GULP2 + 0.1) };
    const dance = copyMove(t, 0.0);
    const arms: Rig = { ...REST, l: { sx: -1.2, out: 1.3, tw: 0, e: -0.2 }, r: { sx: -1.2, out: 1.3, tw: 0, e: -0.2 }, hX: -0.1, rHip: -0.35, rKnee: 0.6 };
    const sp = ezio(t, T_SPIN - 0.08, T_SPIN + 0.45);
    return { who: "baker", rig: mixRig(dance, arms, ezio(t, T_SPIN - 0.12, T_SPIN) * (1 - ezio(t, T_SPIN + 0.4, T_SPIN + 0.55))), held: false, spin: sp * Math.PI * 2, shrink: 1 };
  }
  return null;
}

/* -------------------------------------------------------------------- hero */

function heroState(t: number): { rig: Rig; pos: V3; yaw: number; grin: number; brow: number; open: number } {
  const onStage = t >= T_DIDNT;
  const pos: V3 = onStage ? [STAGE.x, STAGE.h, STAGE.z] : HERO_SPOT;
  const yawGiant = Math.atan2(G[0] - pos[0], G[2] - pos[2]);
  const base = idle(t, 9);
  if (t < T_ME) return { rig: base, pos, yaw: yawGiant, grin: 0, brow: 0, open: 0 };
  if (t < T_DIDNT) {
    const scared = mixRig(base, SCARED, ezio(t, T_ME + 0.05, T_ME + 0.35));
    const lookBack = t >= T_YELL ? { ...scared, hY: 0.5 * Math.sin((t - T_YELL) * 2.4) } : scared;
    return { rig: lookBack, pos, yaw: yawGiant, grin: 0, brow: 1, open: t > T_ME + 0.1 ? 0.5 : 0 };
  }
  if (t < DANCE_FROM) return { rig: mixRig(base, SMUG, ezio(t, T_DIDNT - 0.05, T_DIDNT + 0.25)), pos, yaw: yawGiant, grin: 0.4, brow: 0.3, open: 0 };
  const s = t - DANCE_FROM;
  const d = mixRig(SMUG, generationDance(s), ezio(t, DANCE_FROM, DANCE_FROM + 0.2));
  if (t >= T_SORRY - 0.1 && t < T_LAST + 0.15) {
    const shrug = mixRig(d, SHRUG, ezio(t, T_SORRY - 0.1, T_SORRY + 0.15) * (1 - ezio(t, T_LAST - 0.15, T_LAST + 0.15)));
    return { rig: shrug, pos, yaw: yawGiant, grin: 0.5, brow: 0.6, open: 0.2 };
  }
  return { rig: d, pos, yaw: yawGiant, grin: 0.55, brow: 0, open: 0.35 };
}

/* -------------------------------------------------------------------- props */

export function TopHat({ m }: { m: { black: THREE.Material; red: THREE.Material } }) {
  return (
    <group>
      <mesh geometry={UNIT} material={m.black} position={[0, 1.42, 0]} scale={[1.75, 0.12, 1.75]} castShadow />
      <mesh geometry={UNIT} material={m.black} position={[0, 2.0, 0]} scale={[1.15, 1.05, 1.15]} castShadow />
      <mesh geometry={UNIT} material={m.red} position={[0, 1.6, 0]} scale={[1.18, 0.18, 1.18]} />
    </group>
  );
}

export function ChefHat({ m }: { m: { white: THREE.Material } }) {
  return (
    <group>
      <mesh geometry={UNIT} material={m.white} position={[0, 1.5, 0]} scale={[1.3, 0.38, 1.3]} castShadow />
      <mesh geometry={UNIT} material={m.white} position={[0, 2.05, 0]} scale={[1.7, 0.78, 1.7]} castShadow />
      <mesh geometry={UNIT} material={m.white} position={[0, 2.5, 0]} scale={[1.2, 0.35, 1.2]} castShadow />
    </group>
  );
}

export function useProps() {
  return useMemo(() => {
    const std = (c: string, r = 0.7, e?: string, ei = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: e ? new THREE.Color(e) : undefined, emissiveIntensity: ei });
    const mayor: NpcMats = { shirt: std("#2b3566"), pants: std("#1c2140"), skin: std("#f1c79e", 0.5), hair: std("#d9d9d9"), shoe: std("#15161b") };
    const baker: NpcMats = { shirt: std("#f4f1ea"), pants: std("#7d828e"), skin: std("#d9a07a", 0.5), hair: std("#5a3a22"), shoe: std("#23262d") };
    return {
      mayor,
      baker,
      black: std("#17181d", 0.45),
      red: std("#d33a3a", 0.6),
      gold: std("#ffd23f", 0.35, "#ffb800", 0.3),
      white: std("#fbfaf6", 0.8),
      stage: std("#2a2d3c", 0.6),
      stageTop: std("#343850", 0.55),
      ring: std("#a6ff4d", 0.3, "#8fff3a", 1.4),
      beam: new THREE.MeshBasicMaterial({ color: "#fff6cf", transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    };
  }, []);
}

function Stage({ pm, beam = true }: { pm: ReturnType<typeof useProps>; beam?: boolean }) {
  return (
    <group position={[STAGE.x, 0, STAGE.z]}>
      <mesh material={pm.stage} position={[0, STAGE.h / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[STAGE.r, STAGE.r + 0.25, STAGE.h, 40]} />
      </mesh>
      <mesh material={pm.stageTop} position={[0, STAGE.h + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[STAGE.r - 0.3, 40]} />
      </mesh>
      <mesh material={pm.ring} position={[0, STAGE.h + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[STAGE.r - 0.32, STAGE.r - 0.08, 48]} />
      </mesh>
      {beam && (
        <mesh material={pm.beam} position={[0, 9, 0]}>
          <cylinderGeometry args={[0.6, STAGE.r - 0.2, 18, 32, 1, true]} />
        </mesh>
      )}
    </group>
  );
}

/** A hat falls onto the stage after a gulp. */
function FallingHat({ t, from, kind, pm, x }: { t: number; from: number; kind: "top" | "chef"; pm: ReturnType<typeof useProps>; x: number }) {
  if (t < from) return null;
  const dt = t - from;
  const land = 0.75;
  const p = Math.min(1, dt / land);
  const y = lerp(14, STAGE.h - 1.4, p * p);
  const bounceY = dt > land ? Math.abs(Math.sin((dt - land) * 9)) * 0.25 * Math.exp(-(dt - land) * 5) : 0;
  const wob = dt < land ? Math.sin(dt * 9) * 0.5 * (1 - p) : 0;
  const settle = dt > land ? Math.min(1, (dt - land) / 0.2) : 0;
  return (
    <group position={[STAGE.x + x + Math.sin(dt * 4) * 0.4 * (1 - p), y + bounceY, STAGE.z + 0.4]} rotation={[wob + settle * 0.35, dt * 1.5 * (1 - p), wob * 0.6 + settle * 0.15]}>
      {kind === "top" ? <TopHat m={pm} /> : <ChefHat m={pm} />}
    </group>
  );
}

/* ------------------------------------------------------------------ camera */

interface Shot {
  at: number;
  pos: V3;
  look: V3;
  fov: number;
  pos2?: V3;
  look2?: V3;
  push?: number;
}

/** Height of the giant's eye (world), for face shots. Its face hangs over the stage at z ≈ -6. */
const FACE_Y = 21;
const FACE: V3 = [0, FACE_Y - 2.5, -7];
const HS = HERO_SPOT;

// Cameras stay inside the free ring around the stage (r < 8) or above the crowd (y > 8).
export const SHOTS: Shot[] = [
  // In this town, if the giant…
  // wide: the whole giant in the town, crowd small at its feet, slow push in
  { at: 0, pos: [-7, 6.5, 31], look: [0, 12, -8], fov: 50, pos2: [-4, 7.5, 23], push: 0.03 },
  // …points at you
  { at: T_POINTS - 0.06, pos: [-2.2, 3.5, 6], look: [0.3, 10.5, -8], fov: 72, push: 0.12 },
  // you dance.
  { at: T_DANCE1 - 0.12, pos: [-1.8, 4.6, 7], look: [0, 7, STAGE.z], fov: 66, push: 0.06 },
  // It shows you the moves once.
  { at: T_SHOWS - 0.04, pos: [9, 7, 23], look: [0, 12, -8], fov: 54, pos2: [-8, 7.5, 23] },
  // Miss one step…
  { at: T_MISS - 0.04, pos: [-2.8, 2.6, 6], look: [0, 6.5, STAGE.z], fov: 66, push: 0.1 },
  // and it eats you.
  { at: T_EATS - 0.14, pos: [0, 15, 10], look: [0, 19.5, -7], fov: 54, push: 0.16 },
  // The mayor missed one step.
  { at: T_MAYOR - 0.1, pos: [-4.5, 4.6, 7], look: [0, 7.5, STAGE.z], fov: 66, pos2: [0.5, 4.6, 7.4] },
  { at: T_MAYOR_STEP - 0.06, pos: [-2, 3.4, 6.5], look: [0, 6.5, STAGE.z], fov: 66, push: 0.08 },
  { at: GRAB1, pos: [13, 12, 3], look: [0, 13, -8], fov: 62, pos2: [11, 15, 2] },
  // Gulp.
  { at: T_GULP1 - 0.28, pos: [4, 17, 10], look: FACE, fov: 52, push: 0.1 },
  { at: T_GULP1 + 0.42, pos: [0, 4, -11], look: [0, 2.5, 3], fov: 50, push: 0.05 },
  // The baker added a spin.
  { at: T_BAKER - 0.1, pos: [-4.5, 4.6, 7], look: [0, 7.5, STAGE.z], fov: 66, pos2: [3.5, 4.6, 7.4] },
  { at: T_SPIN - 0.06, pos: [-1.2, 4.2, 7], look: [0, 6.8, STAGE.z], fov: 66, push: 0.1 },
  { at: GRAB2, pos: [-13, 12, 3], look: [0, 13, -8], fov: 62, pos2: [-11, 15, 2] },
  // Gulp. (freezes into the break)
  { at: T_GULP2 - 0.28, pos: [-4, 17, 10], look: FACE, fov: 52, push: 0.06 },
  { at: T_GULP2 + 0.36, pos: [0, 4, -11], look: [0, 2.5, 3], fov: 50, push: 0.04 },
  // Then it pointed at me.
  { at: BREAK_END, pos: [20, 34, -22], look: [HS[0], 2, HS[2]], fov: 34, push: 0.08 },
  { at: T_ME + 0.85, pos: [HS[0] - 0.8, 5.4, HS[2] - 7.5], look: [HS[0], 5.0, HS[2]], fov: 46, push: 0.08 },
  // Everyone yelled, "Just copy it!"
  { at: T_YELL - 0.05, pos: [HS[0] - 3, 5, HS[2] - 6.5], look: [HS[0] + 1, 4.2, HS[2] + 6], fov: 58, push: 0.06 },
  { at: T_COPY - 0.06, pos: [HS[0] - 4.5, 5.6, HS[2] - 6.5], look: [HS[0] + 1.5, 4.2, HS[2] + 2], fov: 56, push: 0.08 },
  // I didn't. I danced my own dance.
  { at: T_DIDNT - 0.05, pos: [0.4, 7.5, -8.8], look: [0, 4.6, STAGE.z], fov: 54, push: 0.06 },
  { at: T_OWN - 0.05, pos: [-3, 3.4, 9], look: [0, 10, -10], fov: 70, pos2: [3, 4, 8.5] },
  // The giant froze…
  { at: FREEZE, pos: [0, 17, 10], look: [0, FACE_Y - 3.5, -7], fov: 46, push: 0.22 },
  // …wide: the frozen giant over the tiny hero, until the drop
  { at: FREEZE + 1.15, pos: [5, 5, 27], look: [0, 12, -8], fov: 50, push: 0.05 },
  // then it started copying me.
  { at: DROP - 0.04, pos: [0, 7, 30], look: [0, 12, -9], fov: 52, pos2: [0, 7.5, 24] },
  // Now it eats anyone who can't do my dance.
  { at: T_NOW - 0.06, pos: [-17, 11, 23], look: [0, 11.5, -8], fov: 56, pos2: [-11, 13, 25] },
  // Sorry, town.
  { at: T_SORRY - 0.08, pos: [0, 7.2, -8.8], look: [0, 4.9, STAGE.z], fov: 46, push: 0.05 },
  // dance out
  { at: T_LAST + 0.1, pos: [15, 7, 26], look: [0, 9, -8], fov: 52, pos2: [10, 19, 32] },
];

const PUNCH = [0.02, T_POINTS - 0.06, T_EATS - 0.14, GRAB1, T_GULP1 - 0.28, T_GULP2 - 0.28, BREAK_END, DROP - 0.04, T_NOW - 0.06];

function shake(t: number) {
  const win = (a: number, dur: number, amp: number) => (t >= a && t < a + dur ? amp * (1 - (t - a) / dur) ** 2 : 0);
  let amp = win(T_EATS - 0.1, 1.0, 0.35) + win(T_GULP1 + 0.06, 0.45, 0.3) + win(T_GULP2 + 0.04, 0.4, 0.3) + win(DROP - 0.02, 0.6, 0.3);
  // stomps of the giant's own move (every second beat) in the hook and the demo
  const bp = beatAt(t);
  const k = Math.round(bp / 2) * 2;
  const tk = ORIGIN + k * BEAT;
  if ((t < T_POINTS - 0.15 || (t >= T_SHOWS && t < T_MISS)) && t >= tk && t < tk + 0.25) amp += 0.12 * (1 - (t - tk) / 0.25);
  // the copied dance shakes the ground on the beat
  if (t >= DROP) {
    const kb = Math.floor(danceBeatAt(t));
    const tb = ORIGIN + kb * DANCE_BEAT;
    if (t - tb < 0.18) amp += 0.05 * (1 - (t - tb) / 0.18);
  }
  return [Math.sin(t * 61) * amp, Math.cos(t * 47) * amp * 0.7] as const;
}

/** Time the 3D scene shows: the break freezes on the second gulp. */
export const sceneTime = (t: number) => (t >= T_BREAK && t < BREAK_END ? T_BREAK - 0.01 : t);

export interface DebugCam {
  pos: V3;
  look: V3;
  fov: number;
}

/** Where the camera is at story time `t` (`raw` = clock time, for the break). */
export function camState(t: number, raw: number): { pos: V3; look: V3; fov: number } {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].at) i++;
  const s = SHOTS[i];
  const end = SHOTS[i + 1]?.at ?? s.at + 4;
  const p = ezio(t, s.at, end);
  const pos = s.pos2 ? s.pos.map((v, k) => lerp(v, s.pos2![k], p)) : [...s.pos];
  const look = s.look2 ? s.look.map((v, k) => lerp(v, s.look2![k], p)) : [...s.look];
  const push = 1 - (s.push ?? 0.05) * ez(t, s.at, end + 0.6, INOUT);
  // during the break the camera drifts slowly in, the scene stays frozen
  const brk = raw >= T_BREAK && raw < BREAK_END ? 0.06 * ez(raw, T_BREAK, BREAK_END, INOUT) : 0;
  const [sx, sy] = raw >= T_BREAK && raw < BREAK_END ? [0, 0] : shake(t);
  const dx = Math.sin(t * 0.5) * 0.03 + sx;
  const dy = Math.cos(t * 0.6) * 0.02 + sy;
  const k = push - brk;
  const punch = PUNCH.reduce((a, q) => a + (t >= q - 0.02 ? ez(t, q - 0.02, q + 0.07) * (1 - ez(t, q + 0.1, q + 0.6)) : 0), 0);
  const bp = danceBeatAt(t);
  const beatPunch = t >= DROP ? 0.022 * Math.exp(-(bp - Math.floor(bp)) * 7) : 0;
  return {
    pos: [look[0] + (pos[0] - look[0]) * k + dx, look[1] + (pos[1] - look[1]) * k + dy, look[2] + (pos[2] - look[2]) * k],
    look: [look[0] + dx * 0.3, look[1] + dy * 0.3, look[2]],
    fov: s.fov * (1 - 0.08 * Math.min(1, punch) - beatPunch),
  };
}

/** Crowd members standing right in front of the lens (they would fill the frame). */
export function blocksLens(f: Folk, c: { pos: V3; look: V3 }) {
  if (c.pos[1] > 8.5) return false;
  const vx = c.look[0] - c.pos[0];
  const vz = c.look[2] - c.pos[2];
  const len = Math.hypot(vx, vz) || 1;
  const ux = f.x - c.pos[0];
  const uz = f.z - c.pos[2];
  const along = (ux * vx + uz * vz) / len;
  const side = Math.abs(ux * vz - uz * vx) / len;
  return Math.hypot(ux, uz) < 2.4 || (along > -0.8 && along < 7 && side < 1.7 + along * 0.45);
}

function Camera({ t, raw, debug }: { t: number; raw: number; debug?: DebugCam }) {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const c = debug ?? camState(t, raw);
    camera.position.set(...c.pos);
    camera.lookAt(...c.look);
    (camera as THREE.PerspectiveCamera).fov = c.fov;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  }, [camera, t, raw, debug]);
  return null;
}

/* ------------------------------------------------------------------- scene */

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

export function Scene({ t, raw, debug, beam }: { t: number; raw: number; debug?: DebugCam; beam?: boolean }) {
  const m = useMaterials();
  const npcMats = useNpcMats();
  const tm = useTownMats();
  const gm = useGiantMats();
  const pm = useProps();
  const palmRef = useRef<THREE.Group>(null);
  const heldRef = useRef<THREE.Group>(null);
  const npcFace = useMemo(() => {
    const tex = canvasTexture(256, (g, s) => drawFace(g, s, 0, 0, 0));
    return new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  }, []);
  const scaredFace = useMemo(() => {
    const tex = canvasTexture(256, (g, s) => drawFace(g, s, 0.75, 0, 1));
    return new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  }, []);
  const hero = heroState(t);
  const blinkPhase = (t + 0.4) % 3.1;
  const blink = blinkPhase < 0.13 ? Math.sin((blinkPhase / 0.13) * Math.PI) : 0;
  const heroFace = useFace(hero.open > 0 ? hero.open : hero.grin > 0 ? 0 : 0, blink, hero.brow);
  const leoMats = useMemo(
    () => ({
      ...m,
      hoodie: new THREE.MeshStandardMaterial({ color: "#e6e9ee", roughness: 0.8 }),
      hoodieDark: new THREE.MeshStandardMaterial({ color: "#d2d6dd", roughness: 0.8 }),
      hoodieLight: new THREE.MeshStandardMaterial({ color: "#f5f6f8", roughness: 0.8 }),
    }),
    [m],
  );
  const giant = giantRig(t);
  const dancer = stageDancer(t);
  const sky = SKY.dusk;
  const scared = inShock(t) || (t >= T_POINTS - 0.1 && t < T_POINTS + 0.8) || (t >= T_NOW - 0.2);

  // a victim in the giant's fist hangs from the palm, upright in the world
  useLayoutEffect(() => {
    const palm = palmRef.current;
    const held = heldRef.current;
    if (!palm || !held) return;
    palm.updateWorldMatrix(true, false);
    const v = new THREE.Vector3();
    palm.getWorldPosition(v);
    held.position.set(v.x, v.y - 2.6, v.z + 0.4);
  });

  const victimMats = (w: Who) => (w === "mayor" ? pm.mayor : w === "baker" ? pm.baker : npcMats[4]);
  const victimHat = (w: Who) =>
    w === "mayor" ? (
      <TopHat m={pm} />
    ) : w === "baker" ? (
      <ChefHat m={pm} />
    ) : undefined;
  const victimBody = (w: Who) =>
    w === "mayor" ? (
      <>
        <mesh geometry={UNIT} material={pm.red} position={[0, 1.05, 0.505]} rotation={[0, 0, 0.72]} scale={[0.32, 2.75, 0.02]} />
        <mesh geometry={UNIT} material={pm.gold} position={[-0.45, 1.5, 0.53]} scale={[0.32, 0.32, 0.04]} />
      </>
    ) : w === "baker" ? (
      <mesh geometry={UNIT} material={pm.white} position={[0, 0.8, 0.51]} scale={[1.55, 1.6, 0.02]} />
    ) : undefined;

  const victim = dancer && (
    <NpcFigure rig={dancer.rig} mats={victimMats(dancer.who)} faceMat={scaredFace} hair={dancer.who === "villager" ? 1 : 0} hat={victimHat(dancer.who)} body={victimBody(dancer.who)} />
  );

  return (
    <>
      <Camera t={t} raw={raw} debug={debug} />
      <fog attach="fog" args={[new THREE.Color("#7a4a78"), 60, 200]} />
      <Sky env="dusk" />
      <Stars on />
      <hemisphereLight args={[new THREE.Color(sky.hemiTop), new THREE.Color(sky.hemiBottom), 1.15]} />
      <directionalLight
        position={[-20, 22, 24]}
        intensity={sky.sunI}
        color={sky.sun}
        castShadow
        shadow-mapSize-width={3072}
        shadow-mapSize-height={3072}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
      />
      <directionalLight position={[8, 14, -34]} intensity={1.3} color="#a6ff4d" />
      <pointLight position={[STAGE.x, 7, STAGE.z + 1]} intensity={60} distance={18} decay={2} color="#fff1c4" />
      <Floor env="dusk" />
      <Town tm={tm} env="dusk" />
      <Stage pm={pm} beam={beam} />
      <group position={G} scale={S}>
        <GiantFigure rig={giant} gm={gm} palmRef={palmRef} />
      </group>
      {FOLK.map((f, i) => (
        !blocksLens(f, debug ?? camState(t, raw)) && <group key={i} position={[f.x, 0, f.z]} rotation={[0, folkYaw(t, f) + (rand(f.seed + 7) - 0.5) * 0.15, 0]}>
          <NpcFigure rig={folkRig(t, f)} mats={npcMats[f.look]} faceMat={scared ? scaredFace : npcFace} hair={f.hair} />
        </group>
      ))}
      {dancer && !dancer.held && (
        <group position={[STAGE.x, STAGE.h, STAGE.z]} rotation={[0, dancer.spin, 0]}>
          {victim}
        </group>
      )}
      <group ref={heldRef} visible={!!dancer?.held && dancer.shrink > 0.01} rotation={[0.1, 0.25, 0.15]} scale={dancer?.held ? Math.max(0.01, dancer.shrink) : 1}>
        {dancer?.held && victim}
      </group>
      <FallingHat t={t} from={T_GULP1 + 0.45} kind="top" pm={pm} x={t >= T_BAKER - 0.12 ? 2.2 : 0} />
      <FallingHat t={t} from={CHEF_FALL} kind="chef" pm={pm} x={-0.4} />
      <group position={hero.pos} rotation={[0, hero.yaw, 0]}>
        <LeoFigure rig={hero.rig} m={leoMats} faceMat={heroFace} />
      </group>
    </>
  );
}

const DPR = 2;

export function MonsterStage({ t, debug, width = W, height = H, beam = true }: { t: number; debug?: DebugCam; width?: number; height?: number; beam?: boolean }) {
  const st = sceneTime(t);
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows="soft"
      dpr={DPR}
      flat
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ position: [0, 5, 20], fov: 44, near: 0.1, far: 1000 }}
    >
      <Scene t={st} raw={t} debug={debug} beam={beam} />
    </ThreeCanvas>
  );
}

