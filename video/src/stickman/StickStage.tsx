/**
 * 3D stage of the stickman skit (Risebrick, Part 1). Three places in one
 * scene, far apart:
 *  - the room (origin): Stick at a standing desk with a silver laptop,
 *    window behind him that Brick smashes through;
 *  - the lounge (x = LOUNGE): couch in front of a wall of trend screens;
 *  - the lava obby (x = WORLD): our own concept render (labelled as such in
 *    the composition), where the lava rises and both run up to the tower.
 * The cold open is a flash-forward into the run (worldTau in timing.ts).
 *
 * Own shapes, no Roblox meshes, textures or logos, no Apple branding on the
 * laptop. Rendered in Blender via blender/export-monster.mjs (STAGE=stickman)
 * and blender/build_scene.py; three.js here is the preview and the source.
 */
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Cloud, UNIT, canvasTexture, rb, useMaterials } from "../three/Stage3D";
import { Sky } from "../dance/DanceStage";
import { Brick, JUMP, STAND, Stick, mix, runPose, useCharMats, type Face, type Pose } from "./Characters";
import MOUTH from "./mouth.json";
import {
  FPS,
  T_BUILD,
  T_BURST,
  T_COMMENT,
  T_CRASH,
  T_DIVE,
  T_FOUR,
  T_FOUR_P,
  T_FREEZE,
  T_GIVE,
  T_HAND,
  T_LAND,
  T_LOUNGE,
  T_MECH,
  T_NOPE,
  T_OHNO,
  T_PART2,
  T_ROOM,
  T_RUMBLE,
  T_RUN,
  T_STEP3,
  T_TOP,
  T_TWIST,
  T_UI,
  T_UI2,
  T_WORLD,
  T_YEP,
  line,
  worldTau,
} from "./timing";

type V3 = [number, number, number];
const W = 1080;
const H = 1920;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const INOUT = Easing.bezier(0.65, 0, 0.35, 1);
const ez = (t: number, a: number, b: number, fn = OUT) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: fn });
const ezio = (t: number, a: number, b: number) => ez(t, a, b, INOUT);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Short decaying shake. */
const shakeAt = (t: number, at: number, amp: number, dur = 0.45): V3 => {
  if (t < at || t > at + dur) return [0, 0, 0];
  const k = 1 - (t - at) / dur;
  const s = amp * k * k;
  return [Math.sin(t * 71) * s, Math.cos(t * 63) * s, Math.sin(t * 57 + 1) * s * 0.5];
};

/* ---------------------------------------------------------------- places */

export const LOUNGE = { x: -300 };
export const WORLD = { x: 600 };
const DESK_Y = 2.15;
const HERO: V3 = [0, 0, 1.75];
const FACE_Y = 4.25; // Stick's eyes, standing
const BRICK_DESK: V3 = [-1.95, DESK_Y, 0.4];
const WINDOW = { x: -2.6, y: 5.3, z: 8, w: 4.4, h: 3.4 };

/* laptop (screen faces +z, toward Stick) */
const LID_OPEN = 1.85;
const LID_TILT = -(LID_OPEN - Math.PI / 2);
const LAPTOP: V3 = [0.15, DESK_Y + 0.12, 0.25];
const HINGE: V3 = [LAPTOP[0], LAPTOP[1] + 0.1, LAPTOP[2] - 0.72];
const SCREEN_C: V3 = [HINGE[0], HINGE[1] + 0.68 * Math.cos(LID_TILT), HINGE[2] + 0.68 * Math.sin(LID_TILT)];
const SCREEN_N: V3 = [0, -Math.sin(LID_TILT), Math.cos(LID_TILT)];

/* couch in the lounge (faces +z) */
const SEAT_Y = 1.02;
const STICK_SEAT: V3 = [LOUNGE.x + 1.3, SEAT_Y - 1.62 + 0.14, 0.4];
const BRICK_SEAT: V3 = [LOUNGE.x - 1.3, SEAT_Y - 0.62 + 0.06, 0.5];

/* the obby (world coordinates are local to WORLD) */
const START_A = 2.2;
const START = { x: Math.sin(START_A) * 40, y: 3, z: Math.cos(START_A) * 40 };
type Plat = { x: number; y: number; z: number; w: number; d: number; color: number; move?: boolean };
const PATH: Plat[] = Array.from({ length: 18 }, (_, i) => {
  const a = START_A - 0.12 - i * 0.2;
  const r = 30.5 - i * 0.8;
  return { x: Math.sin(a) * r, y: 4 + i * 1.15, z: Math.cos(a) * r, w: i % 3 === 2 ? 3.4 : 4.6, d: i % 3 === 2 ? 3.4 : 4.6, color: i % 6, move: i >= 10 && i % 4 === 1 };
});
/** Outward (tower -> start island) and tangent directions at the start island. */
const OUTW: V3 = [Math.sin(START_A), 0, Math.cos(START_A)];
const TANG: V3 = [Math.cos(START_A), 0, -Math.sin(START_A)];
const at = (o: number, tg: number, y = START.y): V3 => [START.x + OUTW[0] * o + TANG[0] * tg, y, START.z + OUTW[2] * o + TANG[2] * tg];
const STICK_W = at(1.6, 1.0);
const BRICK_W = at(1.6, -1.1);
const scl = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k];
const TOWER = { r: 6, top: 26.5 };
const wx = (p: V3): V3 => [p[0] + WORLD.x, p[1], p[2]];
const S_WORLD = 0.62; // character scale in the world

/* ----------------------------------------------------------- world action */

const HOP = 0.6;
type Spot = { pos: V3; yaw: number; air: number; ph: number; ok: boolean };
/** Points they run over: start island, then the first platforms. */
const RUN_PTS: V3[] = [at(1.6, 0), at(-2.6, -2.2), at(-5.8, -4.4), ...PATH.slice(0, 9).map((p) => [p.x, p.y + 0.45, p.z] as V3)];
function runSpot(tau: number, lag: number, side: number): Spot {
  const s = Math.max(0, (tau - T_RUN) / HOP - lag);
  const i = Math.min(RUN_PTS.length - 2, Math.floor(s));
  const u = Math.min(1, s - i);
  const a = RUN_PTS[i];
  const b = RUN_PTS[i + 1];
  const k = Math.min(1, u / 0.78);
  const air = Math.sin(k * Math.PI);
  const dir = Math.atan2(b[0] - a[0], b[2] - a[2]);
  const off: V3 = [Math.cos(dir) * side, 0, -Math.sin(dir) * side];
  const p: V3 = [lerp(a[0], b[0], smooth(k)) + off[0], lerp(a[1], b[1], k) + air * 2.4, lerp(a[2], b[2], smooth(k)) + off[2]];
  return { pos: p, yaw: dir, air: k < 1 ? air : 0, ph: s * 1.6, ok: true };
}
const smooth = (x: number) => x * x * (3 - 2 * x);
const lavaY = (tau: number) => Math.min(13, -1.2 + Math.max(0, tau - T_RUMBLE) * 1.65 + Math.max(0, tau - T_TOP) * 0.4);

/* ---------------------------------------------------------------- acting */

type Act = { pos: V3; yaw: number; pose: Pose; face: Face; scale?: number; visible?: boolean };
const SAY = (who: "stick" | "brick", t: number) => {
  const a = MOUTH[who];
  const f = Math.min(a.length - 1, Math.max(0, Math.round(t * FPS)));
  return a[f];
};
const blinkAt = (t: number, seed: number) => ((t + seed) % 3.1 < 0.11 ? 1 : 0);

const TYPE: Pose = { ...STAND, la: { p: -0.9, o: 0.05, e: -0.7 }, ra: { p: -0.9, o: 0.05, e: -0.7 }, hx: 0.25, lean: 0.08 };
const typing = (t: number): Pose => ({ ...TYPE, la: { ...TYPE.la, p: TYPE.la.p + Math.sin(t * 22) * 0.1 }, ra: { ...TYPE.ra, p: TYPE.ra.p + Math.sin(t * 19 + 1) * 0.1 } });
const SLUMP: Pose = { ...TYPE, hx: 0.42, lean: 0.16, la: { p: -0.75, o: 0.05, e: -0.55 }, ra: { p: -0.75, o: 0.05, e: -0.55 } };
const FLINCH: Pose = { ...STAND, la: { p: -2.5, o: 0.6, e: -1.2 }, ra: { p: -2.5, o: 0.6, e: -1.2 }, lean: -0.12, hx: -0.15, bob: 0.25, plant: false };
const SHRUG: Pose = { ...STAND, la: { p: -0.4, o: 0.9, e: -1.5 }, ra: { p: -0.4, o: 0.9, e: -1.5 }, hz: 0.12 };
const POINT_R: Pose = { ...STAND, ra: { p: -1.55, o: 0.15, e: -0.05 }, la: { p: 0.1, o: 0.2, e: -0.4 } };
const ONE_UP: Pose = { ...STAND, ra: { p: -2.95, o: 0.2, e: -0.1 }, la: { p: 0.05, o: 0.25, e: -0.2 }, lean: -0.06, hx: -0.12 };
const ARMS_CROSSED: Pose = { ...STAND, la: { p: -0.9, o: -0.55, e: -1.9 }, ra: { p: -0.95, o: -0.55, e: -1.85 }, lean: -0.05, hx: -0.1 };
const HANDS_HIPS: Pose = { ...STAND, la: { p: 0.15, o: 0.75, e: -1.9 }, ra: { p: 0.15, o: 0.75, e: -1.9 } };
const CHEER: Pose = { ...STAND, la: { p: -2.9, o: 0.5, e: -0.25 }, ra: { p: -2.9, o: 0.5, e: -0.25 }, hx: -0.15 };
const SIT: Pose = { ...STAND, ll: { p: -1.45, k: 1.45 }, rl: { p: -1.45, k: 1.45 }, la: { p: -0.25, o: 0.22, e: -0.9 }, ra: { p: -0.25, o: 0.22, e: -0.9 }, plant: false };
const BRICK_SIT: Pose = { ...STAND, ll: { p: -1.4, k: 0.3 }, rl: { p: -1.4, k: 0.3 }, la: { p: -0.2, o: 0.35, e: -0.6 }, ra: { p: -0.2, o: 0.35, e: -0.6 }, plant: false };
const BALL: Pose = { ...STAND, la: { p: -1.6, o: 0.2, e: -2.2 }, ra: { p: -1.6, o: 0.2, e: -2.2 }, ll: { p: -1.6, k: 2.2 }, rl: { p: -1.6, k: 2.2 }, plant: false };
const PANT: Pose = { ...STAND, la: { p: -0.2, o: 0.25, e: -0.4 }, ra: { p: -0.2, o: 0.25, e: -0.4 }, lean: 0.3, hx: 0.05, ll: { p: -0.25, k: 0.5 }, rl: { p: -0.25, k: 0.5 } };

const talk = (who: "stick" | "brick", t: number, f: Face): Face => ({ ...f, open: Math.max(f.open, SAY(who, t)), blink: f.blink || blinkAt(t, who === "stick" ? 0.4 : 1.7) });

function stickAct(t: number): Act {
  const tau = worldTau(t);
  // ---- world: cold open, reveal, run, top
  if (t < T_FREEZE || t >= T_WORLD) {
    const panic: Face = { open: 0.7, blink: 0, brow: 1, smile: -0.2, wide: 1, o: 1 };
    if (tau < T_RUN) {
      const at = STICK_W;
      const yawTower = START_A - 0.3 - 2.3;
      if (tau < T_YEP) {
        const k = ez(tau, T_WORLD, T_WORLD + 0.5);
        const pose = mix({ ...FLINCH, bob: 0 }, { ...SHRUG, hx: -0.2, hy: Math.sin(tau * 1.3) * 0.35 }, k);
        return { pos: at, yaw: yawTower + 2.2, pose, face: talk("stick", t, { open: 0, blink: 0, brow: 1, smile: 0.9, wide: 0.8 }), scale: S_WORLD };
      }
      if (tau < T_OHNO - 0.1) return { pos: at, yaw: yawTower + 2.4, pose: mix(SHRUG, CHEER, ez(tau, T_YEP, T_YEP + 0.4)), face: talk("stick", t, { open: 0, blink: blinkAt(t, 0.3), brow: 0.5, smile: 1 }), scale: S_WORLD };
      const look = ez(tau, T_OHNO - 0.1, T_OHNO + 0.3);
      return { pos: at, yaw: yawTower + 2.4, pose: mix(CHEER, { ...STAND, hx: 0.45, la: { p: -0.6, o: 0.5, e: -1.6 }, ra: { p: -0.6, o: 0.5, e: -1.6 } }, look), face: talk("stick", t, { open: 0, blink: 0, brow: 1, sad: 0.6, smile: -0.6, wide: 1 }), scale: S_WORLD };
    }
    if (tau < T_TOP) {
      const s = runSpot(tau, 0, 0.9);
      const pose = s.air > 0 ? mix(runPose(s.ph), JUMP, Math.min(1, s.air * 1.6)) : runPose(s.ph);
      return { pos: s.pos, yaw: s.yaw, pose, face: talk("stick", t, panic), scale: S_WORLD };
    }
    // top of the tower: catches his breath, then talks to the camera
    const at: V3 = [0.75, TOWER.top, 2.3];
    const k = ez(tau, T_TOP, T_PART2 + 0.2);
    const point = ez(tau, T_COMMENT - 0.25, T_COMMENT + 0.1);
    let pose = mix({ ...PANT, bob: Math.sin(tau * 9) * 0.04 }, { ...STAND, hz: 0.06 }, k);
    pose = mix(pose, { ...POINT_R, ra: { p: -1.45, o: 0.35, e: -0.05 } }, point);
    return { pos: at, yaw: -0.2, pose, face: talk("stick", t, { open: 0, blink: blinkAt(t, 0.2), brow: 0.6, smile: 1 }), scale: S_WORLD };
  }
  // ---- lounge
  if (t >= T_LOUNGE && t < T_STEP3) {
    const sus = ez(t, T_LOUNGE, T_LOUNGE + 0.3);
    const convinced = ez(t, T_TWIST - 0.2, T_TWIST + 0.3);
    const lean = t < T_NOPE ? { ...SIT, lean: 0.12, hy: 0.25, hz: -0.1 } : { ...SIT, hy: 0.45, hz: 0.05 };
    const face: Face = convinced > 0.5 ? { open: 0, blink: blinkAt(t, 0.6), brow: 0.8, smile: 1 } : { open: 0, blink: 0, brow: -0.3, smile: -0.2, squint: sus };
    return { pos: STICK_SEAT, yaw: -0.15, pose: mix(SIT, lean, sus), face: talk("stick", t, face) };
  }
  // ---- room
  if (t < T_CRASH) return { pos: HERO, yaw: Math.PI, pose: mix(typing(t), SLUMP, 0.7), face: { open: 0, blink: 0, brow: 0, sad: 0.5, smile: -0.3, lids: 0.6 } };
  if (t < T_HAND - 0.1) {
    const k = ez(t, T_CRASH, T_CRASH + 0.12);
    const settle = ez(t, T_LAND + 0.1, T_LAND + 0.6);
    const pose = mix(mix(SLUMP, FLINCH, k), { ...STAND, hy: -0.5, hx: -0.05 }, settle);
    return { pos: HERO, yaw: Math.PI, pose, face: { open: settle > 0.5 ? 0 : 0.8, blink: 0, brow: 1, smile: -0.3, wide: 1, o: 1, look: settle > 0.5 ? -0.8 : 0 } };
  }
  if (t < line("s_bro").start - 0.05) return { pos: HERO, yaw: Math.PI, pose: { ...STAND, hy: -0.35, hx: 0.05, la: { p: -0.3, o: 0.35, e: -1.1 }, ra: { p: -0.3, o: 0.35, e: -1.1 } }, face: { open: 0, blink: 0, brow: 0.7, smile: -0.4, wide: 0.6, look: -0.6 } };
  if (t < T_FOUR - 0.05) {
    const sad = ez(t, T_FOUR_P - 0.1, T_FOUR_P + 0.3);
    const pose = mix({ ...SHRUG, hy: -0.25 }, { ...SLUMP, hx: 0.3, hy: -0.15, la: { p: 0.05, o: 0.1, e: -0.1 }, ra: { p: 0.05, o: 0.1, e: -0.1 } }, sad);
    return { pos: HERO, yaw: Math.PI, pose, face: talk("stick", t, { open: 0, blink: blinkAt(t, 0.9), brow: 0, sad: 0.4 + sad * 0.6, smile: -0.3 - sad * 0.5, lids: 0.45 }) };
  }
  if (t < T_DIVE) {
    const k = ez(t, T_GIVE, T_GIVE + 0.4);
    return { pos: HERO, yaw: Math.PI, pose: mix({ ...STAND, hy: -0.5, lean: -0.05 }, { ...STAND, hy: -0.55, hx: -0.12 }, k), face: { open: 0, blink: blinkAt(t, 0.1), brow: 0.6, smile: k > 0.5 ? 0.7 : -0.2, wide: 0.4, look: -0.8 } };
  }
  if (t < T_STEP3) return { pos: HERO, yaw: Math.PI, pose: typing(t), face: { open: 0, blink: 0, brow: 0.2, smile: 0.5 } };
  // step 3: finger hovers, then slams Build
  const hover = ez(t, T_STEP3, T_STEP3 + 0.4);
  const press = t > T_BUILD - 0.12 ? 1 : 0;
  const HOVER: Pose = { ...STAND, ra: { p: -1.25, o: 0.05, e: -0.5 }, la: { p: -0.2, o: 0.2, e: -0.4 }, hx: 0.3, lean: 0.12 };
  const PRESS: Pose = { ...HOVER, ra: { p: -0.95, o: 0.05, e: -0.55 }, lean: 0.2 };
  return { pos: HERO, yaw: Math.PI, pose: mix(mix(typing(t), HOVER, hover), PRESS, press), face: { open: 0, blink: 0, brow: 0.5, smile: 1, wide: 0.3 } };
}

function brickAct(t: number): Act {
  const tau = worldTau(t);
  if (t < T_FREEZE || t >= T_WORLD) {
    if (tau < T_RUN) {
      const at = BRICK_W;
      const proud = ez(tau, T_YEP - 0.1, T_YEP + 0.3);
      const pose = mix({ ...HANDS_HIPS, hy: 0.3 }, { ...ARMS_CROSSED, hy: 0.2, bob: 0 }, proud);
      const scared = tau > T_RUMBLE;
      return { pos: at, yaw: START_A + 0.35, pose, face: talk("brick", t, scared ? { open: 0, blink: 0, brow: 0.6, smile: 0.3, wide: 0.5 } : { open: 0, blink: proud > 0.5 ? 1 : blinkAt(t, 1.1), brow: 0.4, smile: 1 }), scale: S_WORLD };
    }
    if (tau < T_TOP) {
      const s = runSpot(tau, 0.28, -0.9);
      const pose = s.air > 0 ? mix(runPose(s.ph + 0.3), JUMP, Math.min(1, s.air * 1.6)) : runPose(s.ph + 0.3);
      return { pos: s.pos, yaw: s.yaw, pose, face: talk("brick", t, { open: 0, blink: 0, brow: 0.3, smile: 1 }), scale: S_WORLD };
    }
    const at: V3 = [-0.95, TOWER.top, 2.0];
    return { pos: at, yaw: 0.35, pose: mix({ ...PANT, lean: 0.15 }, { ...HANDS_HIPS, hy: -0.4 }, ez(tau, T_TOP + 0.6, T_TOP + 1.2)), face: { open: 0, blink: blinkAt(t, 1.4), brow: 0.4, smile: 1 }, scale: S_WORLD };
  }
  if (t >= T_LOUNGE && t < T_STEP3) {
    const nope = t >= T_NOPE && t < T_MECH - 0.05;
    const shake = nope ? Math.sin((t - T_NOPE) * 22) * 0.35 * (1 - ez(t, T_MECH - 0.3, T_MECH - 0.05)) : 0;
    const explain = ez(t, T_MECH - 0.05, T_MECH + 0.3);
    const gesture = Math.sin((t - T_MECH) * 5) * 0.2 * explain;
    const pose: Pose = { ...BRICK_SIT, hy: 0.35 + shake, la: { p: lerp(-0.2, -1.2, explain) + gesture, o: 0.6, e: -0.9 }, ra: { p: lerp(-0.2, -1.0, explain) - gesture, o: 0.6, e: -0.9 } };
    const face: Face = nope ? { open: 0, blink: 1, brow: 0.3, smile: 0.8 } : { open: 0, blink: blinkAt(t, 0.2), brow: 0.4, smile: 1 };
    return { pos: BRICK_SEAT, yaw: 0.35, pose, face: talk("brick", t, face) };
  }
  if (t < T_CRASH - 0.18) return { pos: [WINDOW.x, WINDOW.y, WINDOW.z + 40], yaw: Math.PI, pose: BALL, face: FACE_X, visible: false };
  if (t < T_LAND) {
    // flies in through the window, tumbling, lands on the desk
    const k = (t - (T_CRASH - 0.18)) / (T_LAND - (T_CRASH - 0.18));
    const a: V3 = [WINDOW.x - 0.3, WINDOW.y - 0.4, WINDOW.z + 3];
    const b = BRICK_DESK;
    const pos: V3 = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * Math.PI) * 1.4, lerp(a[2], b[2], k)];
    return { pos, yaw: Math.PI + k * Math.PI * 2.6, pose: { ...BALL, lean: k * 6 }, face: { open: 0.6, blink: 0, brow: -1, smile: 0.2, o: 0 } };
  }
  const yawTo = 2.35;
  const land = t - T_LAND;
  const sq = 1 - Math.exp(-land * 9) * Math.sin(land * 26) * 0.28;
  if (t < T_HAND + 0.6) {
    const k = ez(t, T_LAND, T_LAND + 0.25);
    const point = ez(t, T_HAND - 0.25, T_HAND);
    return { pos: BRICK_DESK, yaw: yawTo, pose: mix(mix(BALL, { ...HANDS_HIPS, sq }, k), { ...POINT_R, ra: { p: -1.6, o: -0.4, e: -0.05 }, lean: 0.15, sq }, point), face: talk("brick", t, { open: 0, blink: 0, brow: -1, smile: -0.2 }) };
  }
  if (t < T_FOUR - 0.05) return { pos: BRICK_DESK, yaw: yawTo, pose: { ...ARMS_CROSSED, hy: 0.15, bob: 0 }, face: { open: 0, blink: blinkAt(t, 0.5), brow: 0, smile: -0.3, lids: 0.6 } };
  if (t < T_DIVE + 0.2) {
    const shock = t < T_GIVE - 0.1;
    const up = ez(t, T_GIVE + 0.1, T_GIVE + 0.45);
    const hop = shock ? Math.max(0, Math.sin(((t - T_FOUR + 0.05) / 0.4) * Math.PI)) * 0.45 : 0;
    const pose = shock ? { ...CHEER, bob: hop, plant: false, la: { p: -2.4, o: 1.0, e: -0.3 }, ra: { p: -2.4, o: 1.0, e: -0.3 } } : mix(HANDS_HIPS, ONE_UP, up);
    return { pos: BRICK_DESK, yaw: yawTo, pose, face: talk("brick", t, shock ? { open: 0, blink: 0, brow: 1, smile: 0, wide: 1, o: 1 } : { open: 0, blink: blinkAt(t, 0.8), brow: 0.6, smile: 1 }) };
  }
  // step 1 / step 3 at the desk: cheering him on
  const cheer = t >= T_STEP3 ? ez(t, T_BUILD - 0.05, T_BUILD + 0.25) : 0;
  return { pos: BRICK_DESK, yaw: yawTo - 0.4, pose: mix({ ...HANDS_HIPS, hy: 0.3 }, { ...CHEER, bob: Math.abs(Math.sin(t * 10)) * 0.25, plant: false }, cheer), face: talk("brick", t, { open: 0, blink: blinkAt(t, 0.3), brow: 0.5, smile: 1 }) };
}
const FACE_X: Face = { open: 0, blink: 0, brow: 0, smile: 0.5 };

/* ---------------------------------------------------------------- camera */

/** focus (m) and fstop drive Blender's depth of field; focus defaults to |pos - look|. */
type Cam = { pos: V3; look: V3; fov: number; focus?: number; fstop?: number };
const LOOK_STICK: V3 = [HERO[0], FACE_Y - 0.25, HERO[2]];
const LOOK_LOW: V3 = [HERO[0], FACE_Y - 0.6, HERO[2]];
const BRICK_FACE: V3 = [BRICK_DESK[0], BRICK_DESK[1] + 1.35, BRICK_DESK[2]];

function seq(t: number, a: number, b: number, c0: Cam, c1: Cam, fn = INOUT): Cam {
  const k = ez(t, a, b, fn);
  return { pos: mix3(c0.pos, c1.pos, k), look: mix3(c0.look, c1.look, k), fov: lerp(c0.fov, c1.fov, k) };
}
/** Fast snap zoom: fov drops quickly at `at`. */
const snap = (t: number, at: number, from: number, to: number) => lerp(from, to, ez(t, at, at + 0.14));

export function camState(t: number): Cam {
  const tau = worldTau(t);
  /* ---- cold open: the chase, flash-forward */
  if (t < T_FREEZE) {
    const h = runSpot(tau, 0, 0.9).pos;
    const b = runSpot(tau, 0.28, -0.9).pos;
    const mid = mix3(h, b, 0.5);
    const ahead = runSpot(tau + 0.6, 0.14, 0).pos;
    const d0 = [ahead[0] - mid[0], ahead[2] - mid[2]];
    const n = Math.hypot(d0[0], d0[1]) || 1;
    const dir: V3 = [d0[0] / n, 0, d0[1] / n];
    const perp: V3 = [-dir[2], 0, dir[0]];
    const hand: V3 = [Math.sin(t * 13) * 0.06, Math.cos(t * 11) * 0.05, 0];
    if (t < line("b_because").start - 0.04) {
      // low side tracking shot, close, the lava right below them
      const out = Math.atan2(mid[0], mid[2]);
      const pos: V3 = [mid[0] + Math.sin(out + 0.6) * 7.5, mid[1] + 4.6, mid[2] + Math.cos(out + 0.6) * 7.5];
      return { pos: add(wx(pos), hand), look: wx([mid[0], mid[1] + 1.0, mid[2]]), fov: snap(t, 0.02, 58, 46), focus: 7.6, fstop: 2.8 };
    }
    // close on Brick, hand-held
    const pos = add(add(b, scl(perp, 3.4)), add(scl(dir, 3.0), [0, 1.5, 0]));
    return { pos: add(wx(pos), hand), look: wx([b[0], b[1] + 0.9, b[2]]), fov: 42, focus: 4.5, fstop: 2.2 };
  }
  if (t < T_ROOM) {
    // freeze frame (held in the composition): keep the last camera
    return camState(T_FREEZE - 1 / 60);
  }
  /* ---- room */
  if (t < T_LAND + 0.3) {
    const c: Cam = { pos: [-1.3, 4.6, -6.6], look: [-1.3, 4.3, 3.0], fov: 52 };
    return { ...c, pos: add(add(c.pos, shakeAt(t, T_CRASH, 0.22)), shakeAt(t, T_LAND, 0.16)) };
  }
  if (t < T_HAND - 0.08) return seq(t, T_LAND + 0.3, T_HAND, { pos: [-2.3, 5.0, -6.7], look: [-0.8, 3.8, 1.0], fov: 52 }, { pos: [-2.2, 4.95, -6.3], look: [-0.8, 3.8, 1.0], fov: 50 });
  if (t < line("s_bro").start - 0.08) {
    // punch in on Stick at "HAND?"
    const c: Cam = { pos: [3.4, 4.7, -3.6], look: LOOK_LOW, fov: snap(t, T_HAND - 0.08, 48, 39) };
    return { ...c, pos: add(c.pos, shakeAt(t, T_HAND - 0.06, 0.08)) };
  }
  if (t < T_FOUR_P - 0.08) return seq(t, line("s_bro").start - 0.08, T_FOUR_P, { pos: [3.0, 4.6, -3.9], look: LOOK_LOW, fov: 41 }, { pos: [2.8, 4.55, -3.6], look: LOOK_LOW, fov: 40 });
  if (t < T_FOUR - 0.06) {
    // slow sad zoom on "four players"
    return seq(t, T_FOUR_P - 0.08, T_FOUR - 0.06, { pos: [2.6, 4.5, -3.4], look: LOOK_STICK, fov: 40 }, { pos: [2.2, 4.45, -2.9], look: LOOK_STICK, fov: 31 }, (x) => x);
  }
  if (t < T_GIVE - 0.08) {
    // whip to Brick: "FOUR?!"
    const c: Cam = { pos: [-1.0, 4.1, -4.4], look: BRICK_FACE, fov: snap(t, T_FOUR - 0.06, 48, 38) };
    return { ...c, pos: add(c.pos, shakeAt(t, T_FOUR - 0.04, 0.12)) };
  }
  if (t < T_DIVE) return seq(t, T_GIVE - 0.08, T_DIVE, { pos: [-2.3, 4.6, -6.6], look: [-0.8, 3.75, 1.0], fov: 52 }, { pos: [-2.2, 4.55, -6.1], look: [-0.8, 3.75, 1.0], fov: 50 });
  if (t < T_LOUNGE || (t >= T_STEP3 && t < T_WORLD)) {
    if (t >= T_STEP3) {
      // front, from behind the laptop: finger hovers over Build
      return seq(t, T_STEP3, T_UI2, { pos: [3.2, 4.8, -3.6], look: [0.05, 3.35, 1.2], fov: 46 }, { pos: [2.7, 4.6, -3.0], look: [0.05, 3.3, 1.2], fov: 42 });
    }
    // dive: around his right side, over the keyboard into the screen
    const k = ez(t, T_DIVE, T_UI + 0.1, INOUT);
    const p0: V3 = [2.8, 5.6, 4.8];
    const p1: V3 = [2.4, 4.2, 1.5];
    const p2: V3 = add(SCREEN_C, scl(SCREEN_N, 0.9));
    return { pos: mix3(mix3(p0, p1, k), mix3(p1, p2, k), k), look: mix3([0, 3.8, 1.0], SCREEN_C, Math.min(1, k * 1.5)), fov: lerp(46, 34, k) };
  }
  /* ---- lounge */
  if (t < T_STEP3) {
    const L = LOUNGE.x;
    if (t < T_NOPE - 0.05) {
      // suspicious Stick, slow push
      const look: V3 = [STICK_SEAT[0] - 0.05, STICK_SEAT[1] + FACE_Y - 0.75, STICK_SEAT[2]];
      return seq(t, T_LOUNGE, T_NOPE, { pos: [L + 2.0, 3.75, 5.6], look, fov: 38 }, { pos: [L + 1.85, 3.7, 5.1], look, fov: 33 });
    }
    if (t < T_MECH - 0.1) {
      // Brick: "Nope."
      const look: V3 = [BRICK_SEAT[0], BRICK_SEAT[1] + 1.3, BRICK_SEAT[2]];
      return { pos: [L + 0.1, 2.5, 6.2], look, fov: snap(t, T_NOPE - 0.05, 44, 36) };
    }
    // zoom out: both on the couch, the trend wall behind them
    return seq(t, T_MECH - 0.1, T_STEP3, { pos: [L + 0.1, 3.6, 10.5], look: [L, 3.0, 0], fov: 50 }, { pos: [L + 0.2, 4.1, 13], look: [L, 3.5, 0], fov: 52 });
  }
  /* ---- world (camera on the outward side, the tower behind them) */
  const faceW = add(STICK_W, [0, FACE_Y * S_WORLD - 0.1, 0]);
  if (tau < T_YEP) {
    // reveal: from his amazed face, pull back and up over the whole obby
    const k = ez(tau, T_WORLD + 0.35, T_YEP - 0.1, INOUT);
    const near = add(faceW, add(scl(OUTW, 3.0), add(scl(TANG, 0.5), [0, 0.15, 0])));
    const far = add(at(24, 12), [0, 19, 0]);
    const look = mix3(faceW, [0, 9, 0], k);
    return { pos: wx(mix3(near, far, k)), look: wx(look), fov: lerp(38, 58, k), focus: lerp(3.0, 30, k), fstop: lerp(2.2, 8, k) };
  }
  if (tau < T_OHNO - 0.05) {
    const mid = add(mix3(STICK_W, BRICK_W, 0.5), [0, 1.55, 0]);
    const c = seq(tau, T_YEP, T_OHNO, { pos: add(mid, add(scl(OUTW, 9.4), [0, 1.0, 0])), look: mid, fov: 42 }, { pos: add(mid, add(scl(OUTW, 8.4), add(scl(TANG, 0.4), [0, 0.8, 0]))), look: mid, fov: 40 });
    const rumble = tau > T_RUMBLE ? 0.06 : 0;
    return { pos: wx(add(c.pos, [Math.sin(tau * 50) * rumble, Math.cos(tau * 47) * rumble, 0])), look: wx(c.look), fov: c.fov, focus: 8.8, fstop: 2.8 };
  }
  if (tau < T_RUN) {
    // "...oh no": close on Stick, rising up, tilting down to the lava
    const k = ez(tau, T_OHNO + 0.2, T_RUN, INOUT);
    const sh = 0.07;
    const pos = add(faceW, add(scl(OUTW, 4.2), add(scl(TANG, 0.9), [Math.sin(tau * 50) * sh, 0.2 + k * 1.0 + Math.cos(tau * 47) * sh, 0])));
    return { pos: wx(pos), look: wx(add(faceW, [0, -k * 1.6, 0])), fov: snap(tau, T_OHNO - 0.05, 42, 32), focus: 4.3, fstop: 2.0 };
  }
  if (tau < T_TOP) {
    // the run: high side tracking shot, lava filling the frame below
    const h = runSpot(tau, 0, 0.9).pos;
    const b = runSpot(tau, 0.28, -0.9).pos;
    const mid = mix3(h, b, 0.5);
    const out = Math.atan2(mid[0], mid[2]);
    const pos: V3 = [mid[0] + Math.sin(out + 0.45) * 10, mid[1] + 6.5, mid[2] + Math.cos(out + 0.45) * 10];
    return { pos: wx(pos), look: wx([mid[0], mid[1] + 0.8, mid[2]]), fov: 50, focus: 11.5, fstop: 4 };
  }
  // top of the tower: safe, talking to the camera, slow orbit; lava below
  const k = ez(tau, T_TOP, T_TOP + 0.8);
  const a = 0.1 - (tau - T_TOP) * 0.05;
  const look = wx([-0.1, TOWER.top + 2.7, 2.1]);
  const pos = wx([Math.sin(a) * 8, TOWER.top + 2.7, 2.1 + Math.cos(a) * 8]);
  const shot: Cam = { pos, look, fov: 40, focus: 8, fstop: 2.8 };
  if (k < 1) {
    const from: Cam = { pos: wx([10, TOWER.top - 6, 18]), look: wx([0, TOWER.top, 0]), fov: 56 };
    return { pos: mix3(from.pos, pos, k), look: mix3(from.look, look, k), fov: lerp(from.fov, shot.fov, k), focus: lerp(20, 7, k), fstop: lerp(8, 2.8, k) };
  }
  return shot;
}

function Camera({ t }: { t: number }) {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const c = camState(t);
    camera.position.set(...c.pos);
    camera.lookAt(...c.look);
    (camera as THREE.PerspectiveCamera).fov = c.fov;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    const dist = Math.hypot(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]);
    // the set is giant scale (Stick is ~5 units tall): focus on the front of the
    // face and stop down, so only the background goes soft, as in the reference
    const world = t < T_FREEZE || t >= T_WORLD;
    const lounge = t >= T_LOUNGE && t < T_STEP3;
    camera.userData.focus = Math.max(0.5, (c.focus ?? dist) - (world ? 0.5 : 0.85));
    camera.userData.fstop = (c.fstop ?? (lounge ? 2.4 : 2.8)) * 2.6;
    camera.userData.exposure = world ? -1.95 : lounge ? -1.9 : -0.75;
  }, [camera, t]);
  return null;
}

/* -------------------------------------------------------------- textures */

function plankTexture() {
  return canvasTexture(
    512,
    (g, s) => {
      const rows = 8;
      for (let i = 0; i < rows; i++) {
        g.fillStyle = ["#b77a4c", "#a86d42", "#c2865a", "#ae7347"][i % 4];
        g.fillRect(0, (i * s) / rows, s, s / rows);
        g.fillStyle = "rgba(60,30,10,0.35)";
        g.fillRect(0, ((i + 1) * s) / rows - 3, s, 3);
        g.fillRect((i * 197) % s, (i * s) / rows, 3, s / rows);
      }
    },
    6,
  );
}

function wallTexture(base: string, stripe: string) {
  return canvasTexture(
    256,
    (g, s) => {
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      g.fillStyle = stripe;
      for (let i = 0; i < 8; i++) g.fillRect((i * s) / 8, 0, s / 16, s);
    },
    4,
  );
}

/** Laptop screen: the Risebrick builder. */
function screenTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 640;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b0d10";
  g.fillRect(0, 0, 1024, 640);
  g.fillStyle = "#171a20";
  g.fillRect(0, 0, 1024, 54);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(30 + i * 26, 27, 8, 0, Math.PI * 2);
    g.fill();
  });
  g.fillStyle = "#0b0d10";
  g.beginPath();
  g.roundRect(240, 12, 544, 30, 15);
  g.fill();
  g.fillStyle = "#8b93a1";
  g.font = "600 17px sans-serif";
  g.fillText("risebrick.com", 460, 33);
  g.fillStyle = "#a6ff4d";
  g.beginPath();
  g.roundRect(452, 150, 120, 44, 8);
  g.fill();
  [478, 512, 546].forEach((x) => {
    g.beginPath();
    g.roundRect(x - 12, 134, 24, 18, 4);
    g.fill();
  });
  g.fillStyle = "#ffffff";
  g.font = "900 46px sans-serif";
  g.textAlign = "center";
  g.fillText("What do you want to build?", 512, 270);
  g.fillStyle = "#14171c";
  g.strokeStyle = "#a6ff4d";
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(162, 320, 700, 120, 18);
  g.fill();
  g.stroke();
  g.fillStyle = "#ffffff";
  g.font = "700 24px sans-serif";
  g.textAlign = "left";
  g.fillText("A lava obby where the lava rises every 10 sec…", 194, 368);
  g.fillStyle = "#a6ff4d";
  g.beginPath();
  g.roundRect(712, 384, 128, 42, 12);
  g.fill();
  g.fillStyle = "#0b0d10";
  g.font = "800 22px sans-serif";
  g.textAlign = "center";
  g.fillText("Build", 776, 413);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** A trend screen on the lounge wall: a rising line and a block icon. */
function trendScreen(seed: number, color: string, big = false) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0c0f16";
  g.fillRect(0, 0, 512, 320);
  g.strokeStyle = "rgba(255,255,255,0.07)";
  g.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    g.beginPath();
    g.moveTo(0, i * 64);
    g.lineTo(512, i * 64);
    g.stroke();
  }
  // icon
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(34, 40, 92, 58, 10);
  g.fill();
  [48, 88].forEach((x) => {
    g.beginPath();
    g.roundRect(x, 26, 26, 18, 5);
    g.fill();
  });
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.beginPath();
  g.roundRect(146, 44, big ? 220 : 170, 18, 9);
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.beginPath();
  g.roundRect(146, 74, 110, 14, 7);
  g.fill();
  // rising line with fill
  const pts = Array.from({ length: 9 }, (_, i) => [30 + i * 56, 290 - (i / 8) ** 1.6 * 160 - rand(seed + i) * 26] as const);
  g.beginPath();
  g.moveTo(pts[0][0], 300);
  pts.forEach(([x, y]) => g.lineTo(x, y));
  g.lineTo(pts[8][0], 300);
  g.closePath();
  const gr = g.createLinearGradient(0, 120, 0, 300);
  gr.addColorStop(0, "rgba(166,255,77,0.45)");
  gr.addColorStop(1, "rgba(166,255,77,0)");
  g.fillStyle = gr;
  g.fill();
  g.strokeStyle = "#a6ff4d";
  g.lineWidth = 7;
  g.lineJoin = "round";
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  g.fillStyle = "#a6ff4d";
  g.beginPath();
  g.arc(pts[8][0], pts[8][1], 10, 0, Math.PI * 2);
  g.fill();
  // up arrow badge
  g.fillStyle = "#a6ff4d";
  g.beginPath();
  g.roundRect(400, 30, 82, 44, 10);
  g.fill();
  g.fillStyle = "#0b1404";
  g.beginPath();
  g.moveTo(441, 38);
  g.lineTo(458, 58);
  g.lineTo(447, 58);
  g.lineTo(447, 68);
  g.lineTo(435, 68);
  g.lineTo(435, 58);
  g.lineTo(424, 58);
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function lavaTexture() {
  return canvasTexture(
    512,
    (g, s) => {
      g.fillStyle = "#3a0800";
      g.fillRect(0, 0, s, s);
      g.lineCap = "round";
      for (let i = 0; i < 46; i++) {
        let x = rand(i * 3) * s;
        let y = rand(i * 5 + 1) * s;
        g.strokeStyle = i % 4 ? "#ff5a00" : "#ffb020";
        g.lineWidth = 5 + rand(i * 2) * 10;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          x += (rand(i * 17 + k) - 0.5) * 110;
          y += (rand(i * 19 + k + 3) - 0.5) * 110;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      for (let i = 0; i < 40; i++) {
        const x = rand(i * 7 + 4) * s;
        const y = rand(i * 11 + 2) * s;
        const r = 14 + rand(i * 13) * 40;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, "rgba(255,230,90,1)");
        gr.addColorStop(0.45, "rgba(255,120,10,0.95)");
        gr.addColorStop(1, "rgba(255,60,0,0)");
        g.fillStyle = gr;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
    14,
  );
}

function grassTexture() {
  return canvasTexture(
    256,
    (g, s) => {
      g.fillStyle = "#4cc25a";
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = i % 2 ? "rgba(40,140,60,0.5)" : "rgba(140,230,110,0.45)";
        g.fillRect(rand(i * 3) * s, rand(i * 7) * s, 6, 6);
      }
    },
    2,
  );
}

/* ------------------------------------------------------------------ room */

const SHARDS = Array.from({ length: 34 }, (_, i) => {
  const x = (rand(i * 2.1) - 0.5) * WINDOW.w;
  const y = (rand(i * 3.7) - 0.5) * WINDOW.h;
  return { x, y, s: 0.25 + rand(i * 5.3) * 0.45, v: [x * 1.6 + (rand(i) - 0.5) * 3, 2 + rand(i * 9.1) * 4, -(5 + rand(i * 4.4) * 9)] as V3, spin: [rand(i) * 14 - 7, rand(i + 1) * 14 - 7, rand(i + 2) * 14 - 7] as V3 };
});

function Room({ t }: { t: number }) {
  const rm = useMemo(() => {
    const m = (color: string, rough = 0.7, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    return {
      floor: new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.6 }),
      wall: new THREE.MeshStandardMaterial({ map: wallTexture("#f1c98f", "#ebbd7e"), roughness: 0.9 }),
      wallSide: m("#e9b97a", 0.9),
      trim: m("#fff6ea", 0.55),
      desk: m("#8a5a36", 0.55),
      deskLeg: m("#2a2f38", 0.4),
      alu: m("#c9cdd4", 0.32, { metalness: 0.55 }),
      aluDark: m("#9aa0a9", 0.35, { metalness: 0.5 }),
      keys: m("#1a1d22", 0.5),
      bezel: m("#0a0b0d", 0.3),
      screen: new THREE.MeshBasicMaterial({ map: screenTexture() }),
      lime: m("#a6ff4d", 0.4, { emissive: new THREE.Color("#3a7a10"), emissiveIntensity: 0.4 }),
      sky: new THREE.MeshBasicMaterial({ color: "#8ccfff" }),
      glass: m("#cfefff", 0.05, { transparent: true, opacity: 0.35 }),
      shard: m("#dff6ff", 0.05, { transparent: true, opacity: 0.6 }),
      shelf: m("#6b4024", 0.6),
      rug: m("#2f6bd8", 0.95),
      plant: m("#3fae55", 0.7),
      pot: m("#d9643a", 0.6),
      chair: m("#e8473a", 0.5),
      lamp: m("#fff3d6", 0.3, { emissive: new THREE.Color("#ffdf9e"), emissiveIntensity: 2.2 }),
      bricks: ["#e8473a", "#2f7bff", "#ffc928", "#36c25a", "#b45cff"].map((c) => m(c, 0.35)),
    };
  }, []);
  const g = useMemo(
    () => ({
      top: rb(6.6, 0.22, 2.7, 0.08),
      leg: rb(0.2, DESK_Y - 0.11, 0.2, 0.05),
      base: rb(2.1, 0.09, 1.45, 0.06),
      keys: rb(1.8, 0.02, 0.6, 0.02),
      pad: rb(0.7, 0.012, 0.42, 0.02),
      lid: rb(2.1, 1.38, 0.05, 0.06),
      bezel: new THREE.PlaneGeometry(2.0, 1.28),
      screen: new THREE.PlaneGeometry(1.88, 1.18),
      shelf: rb(5, 0.18, 1.0, 0.04),
      shard: new THREE.BoxGeometry(1, 1, 0.04),
      b1: rb(1, 0.6, 1, 0.07),
      stud: new THREE.CylinderGeometry(0.22, 0.22, 0.18, 18),
    }),
    [],
  );
  const broken = t >= T_CRASH;
  const sh = t - T_CRASH;
  return (
    <group>
      <mesh material={rm.floor} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
      </mesh>
      <mesh geometry={UNIT} material={rm.rug} position={[0, 0.02, 1.6]} scale={[8, 0.04, 5.5]} receiveShadow />
      {/* back wall (behind Stick) with the window */}
      {(
        [
          [-9.4, 7, 8.2, 14],
          [5.2, 7, 11, 14],
          [WINDOW.x, WINDOW.y + WINDOW.h / 2 + 3.2, WINDOW.w, 6.4 - 0.0],
          [WINDOW.x, (WINDOW.y - WINDOW.h / 2) / 2, WINDOW.w, WINDOW.y - WINDOW.h / 2],
        ] as const
      ).map(([x, y, w, h], i) => (
        <mesh key={i} material={rm.wall} position={[x, y, WINDOW.z]} rotation={[0, Math.PI, 0]} receiveShadow>
          <planeGeometry args={[w, h]} />
        </mesh>
      ))}
      <mesh material={rm.sky} position={[WINDOW.x, WINDOW.y, WINDOW.z + 1.5]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[WINDOW.w + 3, WINDOW.h + 3]} />
      </mesh>
      {[
        [0, WINDOW.h / 2, WINDOW.w + 0.4, 0.3],
        [0, -WINDOW.h / 2, WINDOW.w + 0.6, 0.34],
        [-WINDOW.w / 2, 0, 0.3, WINDOW.h + 0.3],
        [WINDOW.w / 2, 0, 0.3, WINDOW.h + 0.3],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} geometry={UNIT} material={rm.trim} position={[WINDOW.x + x, WINDOW.y + y, WINDOW.z - 0.08]} scale={[w, h, 0.3]} castShadow />
      ))}
      {!broken && (
        <>
          <mesh material={rm.glass} position={[WINDOW.x, WINDOW.y, WINDOW.z]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[WINDOW.w, WINDOW.h]} />
          </mesh>
          <mesh geometry={UNIT} material={rm.trim} position={[WINDOW.x, WINDOW.y, WINDOW.z - 0.04]} scale={[0.14, WINDOW.h, 0.16]} />
          <mesh geometry={UNIT} material={rm.trim} position={[WINDOW.x, WINDOW.y, WINDOW.z - 0.04]} scale={[WINDOW.w, 0.14, 0.16]} />
        </>
      )}
      {broken &&
        sh < 1.6 &&
        SHARDS.map((s, i) => {
          const u = sh;
          const y = WINDOW.y + s.y + s.v[1] * u - 9.8 * u * u;
          return (
            <mesh
              key={i}
              geometry={g.shard}
              material={rm.shard}
              position={[WINDOW.x + s.x + s.v[0] * u, Math.max(0.05, y), WINDOW.z + s.v[2] * u * (y > 0.05 ? 1 : 0.6)]}
              rotation={[s.spin[0] * u, s.spin[1] * u, s.spin[2] * u]}
              scale={[s.s, s.s * 0.8, 1]}
              castShadow
            />
          );
        })}
      {/* side walls */}
      <mesh material={rm.wallSide} position={[-11, 7, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[18, 14]} />
      </mesh>
      <mesh material={rm.wallSide} position={[11, 7, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[18, 14]} />
      </mesh>
      {/* shelf with bricks + poster on the back wall */}
      <group position={[4.2, 5.6, WINDOW.z - 0.55]}>
        <mesh geometry={g.shelf} material={rm.shelf} castShadow receiveShadow />
        {[-1.8, -0.7, 0.4, 1.5].map((x, i) => (
          <group key={x} position={[x, 0.42, 0]}>
            <mesh geometry={g.b1} material={rm.bricks[i]} castShadow />
            <mesh geometry={g.stud} material={rm.bricks[i]} position={[0, 0.38, 0]} castShadow />
          </group>
        ))}
      </group>
      <mesh geometry={UNIT} material={rm.lime} position={[4.2, 8.2, WINDOW.z - 0.1]} scale={[2.4, 1.6, 0.06]} />
      {/* plant */}
      <group position={[-8.2, 0, 5.8]}>
        <mesh geometry={UNIT} material={rm.pot} position={[0, 0.8, 0]} scale={[1.4, 1.6, 1.4]} castShadow receiveShadow />
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} geometry={UNIT} material={rm.plant} position={[Math.sin(i * 1.3) * 0.5, 2.2 + i * 0.55, Math.cos(i * 1.3) * 0.5]} rotation={[0.3, i, 0.2]} scale={[1.1 - i * 0.12, 0.5, 1.1 - i * 0.12]} castShadow />
        ))}
      </group>
      {/* desk */}
      <mesh geometry={g.top} material={rm.desk} position={[0, DESK_Y, 0]} castShadow receiveShadow />
      {[
        [-3.0, -1.1],
        [3.0, -1.1],
        [-3.0, 1.1],
        [3.0, 1.1],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} geometry={g.leg} material={rm.deskLeg} position={[x, (DESK_Y - 0.11) / 2, z]} castShadow />
      ))}
      {/* desk lamp */}
      <group position={[2.6, DESK_Y + 0.12, -0.6]}>
        <mesh geometry={UNIT} material={rm.deskLeg} position={[0, 0.05, 0]} scale={[0.6, 0.1, 0.6]} castShadow />
        <mesh geometry={UNIT} material={rm.deskLeg} position={[0, 0.8, 0]} scale={[0.09, 1.5, 0.09]} castShadow />
        <mesh geometry={UNIT} material={rm.lamp} position={[-0.25, 1.6, 0.15]} rotation={[0.5, 0, 0.3]} scale={[0.55, 0.32, 0.55]} />
      </group>
      <pointLight position={[2.4, DESK_Y + 1.6, -0.3]} intensity={10} distance={8} decay={2} color="#ffd9a0" />
      {/* silver laptop, screen toward Stick (+z) */}
      <group position={LAPTOP}>
        <mesh geometry={g.base} material={rm.alu} position={[0, 0.045, 0]} castShadow receiveShadow />
        <mesh geometry={g.keys} material={rm.keys} position={[0, 0.095, -0.12]} />
        <mesh geometry={g.pad} material={rm.aluDark} position={[0, 0.095, 0.45]} />
        <group position={[0, 0.1, -0.72]} rotation={[LID_TILT, 0, 0]}>
          <mesh geometry={g.lid} material={rm.alu} position={[0, 0.69, -0.03]} castShadow />
          <mesh geometry={g.bezel} material={rm.bezel} position={[0, 0.69, 0.0]} />
          <mesh geometry={g.screen} material={rm.screen} position={[0, 0.7, 0.004]} />
          {/* our brick sticker on the back of the lid */}
          <group position={[0, 0.72, -0.065]} rotation={[0, Math.PI, 0]}>
            <mesh geometry={UNIT} material={rm.lime} scale={[0.44, 0.18, 0.02]} />
            {[-0.12, 0.12].map((x) => (
              <mesh key={x} geometry={UNIT} material={rm.lime} position={[x, 0.13, 0]} scale={[0.12, 0.08, 0.02]} />
            ))}
          </group>
        </group>
      </group>
      <pointLight position={[-3, 9, -4]} intensity={36} distance={30} decay={2} color="#fff1dc" />
      <pointLight position={[3, 7.5, 5]} intensity={20} distance={22} decay={2} color="#ffd6a8" />
      <pointLight position={[WINDOW.x, WINDOW.y, WINDOW.z - 1.2]} intensity={14} distance={12} decay={2} color="#cfe8ff" />
    </group>
  );
}

/* ---------------------------------------------------------------- lounge */

function Lounge() {
  const lm = useMemo(() => {
    const m = (color: string, rough = 0.7, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    const colors = ["#ff6a1f", "#2f7bff", "#b45cff", "#ffc928", "#36c25a", "#ff4d6a"];
    return {
      floor: new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.6 }),
      wall: new THREE.MeshStandardMaterial({ map: wallTexture("#2a2350", "#262049"), roughness: 0.9 }),
      couch: m("#3558c9", 0.85),
      couchDark: m("#2a47a8", 0.85),
      cushion: m("#4069e0", 0.9),
      rug: m("#e9dcc8", 0.95),
      tvFrame: m("#0d0f14", 0.4),
      screens: colors.map((c, i) => new THREE.MeshBasicMaterial({ map: trendScreen(i * 9 + 3, c, i === 6) })),
      big: new THREE.MeshBasicMaterial({ map: trendScreen(77, "#a6ff4d", true) }),
      table: m("#6b4024", 0.6),
      mug: m("#ffffff", 0.4),
      lamp: m("#fff3d6", 0.3, { emissive: new THREE.Color("#ffd28a"), emissiveIntensity: 2.4 }),
      plant: m("#3fae55", 0.7),
      pot: m("#f2f4f8", 0.6),
      neon: m("#a6ff4d", 0.4, { emissive: new THREE.Color("#a6ff4d"), emissiveIntensity: 2.2 }),
    };
  }, []);
  const g = useMemo(
    () => ({
      base: rb(7.2, 0.6, 2.5, 0.12),
      cushion: rb(3.3, 0.42, 2.1, 0.16),
      back: rb(7.2, 1.9, 0.7, 0.18),
      arm: rb(0.75, 1.35, 2.5, 0.16),
      frame: rb(2.9, 1.9, 0.12, 0.05),
      bigFrame: rb(5.0, 2.9, 0.12, 0.05),
      scr: new THREE.PlaneGeometry(2.72, 1.72),
      bigScr: new THREE.PlaneGeometry(4.8, 2.72),
      table: rb(3.2, 0.18, 1.5, 0.06),
    }),
    [],
  );
  const L = LOUNGE.x;
  const tvs: [number, number, number][] = [
    [-5.6, 4.6, 0],
    [-5.6, 6.7, 1],
    [5.6, 4.6, 2],
    [5.6, 6.7, 3],
    [-2.9, 8.5, 4],
    [2.9, 8.5, 5],
  ];
  return (
    <group position={[L, 0, 0]}>
      <mesh material={lm.floor} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
      </mesh>
      <mesh geometry={UNIT} material={lm.rug} position={[0, 0.02, 2.4]} scale={[9, 0.04, 5]} receiveShadow />
      <mesh material={lm.wall} position={[0, 7, -2.2]} receiveShadow>
        <planeGeometry args={[30, 14]} />
      </mesh>
      {/* trend wall */}
      <mesh geometry={g.bigFrame} material={lm.tvFrame} position={[0, 5.6, -2.1]} castShadow />
      <mesh geometry={g.bigScr} material={lm.big} position={[0, 5.6, -2.03]} />
      {tvs.map(([x, y, i]) => (
        <group key={i} position={[x, y, -2.1]}>
          <mesh geometry={g.frame} material={lm.tvFrame} castShadow />
          <mesh geometry={g.scr} material={lm.screens[i]} position={[0, 0, 0.07]} />
        </group>
      ))}
      <mesh geometry={UNIT} material={lm.neon} position={[0, 10.0, -2.1]} scale={[8.5, 0.12, 0.06]} />
      {/* couch */}
      <group position={[0, 0, 0]}>
        <mesh geometry={g.base} material={lm.couchDark} position={[0, 0.3, 0.2]} castShadow receiveShadow />
        {[-1.7, 1.7].map((x) => (
          <mesh key={x} geometry={g.cushion} material={lm.cushion} position={[x, 0.8, 0.35]} castShadow receiveShadow />
        ))}
        <mesh geometry={g.back} material={lm.couch} position={[0, 1.3, -0.95]} rotation={[-0.12, 0, 0]} castShadow receiveShadow />
        {[-3.6, 3.6].map((x) => (
          <mesh key={x} geometry={g.arm} material={lm.couch} position={[x, 0.95, 0.2]} castShadow receiveShadow />
        ))}
      </group>
      {/* coffee table, lamp, plant */}
      <mesh geometry={g.table} material={lm.table} position={[0, 1.0, 3.4]} castShadow receiveShadow />
      {[-1.2, 1.2].map((x) => (
        <mesh key={x} geometry={UNIT} material={lm.table} position={[x, 0.45, 3.4]} scale={[0.16, 0.9, 1.2]} castShadow />
      ))}
      <mesh geometry={UNIT} material={lm.mug} position={[0.8, 1.32, 3.3]} scale={[0.3, 0.42, 0.3]} castShadow />
      <group position={[-6.2, 0, 0.6]}>
        <mesh geometry={UNIT} material={lm.table} position={[0, 2.0, 0]} scale={[0.12, 4.0, 0.12]} castShadow />
        <mesh geometry={UNIT} material={lm.lamp} position={[0, 4.2, 0]} scale={[1.0, 0.7, 1.0]} />
      </group>
      <group position={[6.4, 0, 0.4]}>
        <mesh geometry={UNIT} material={lm.pot} position={[0, 0.7, 0]} scale={[1.2, 1.4, 1.2]} castShadow receiveShadow />
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} geometry={UNIT} material={lm.plant} position={[Math.sin(i * 1.4) * 0.4, 1.9 + i * 0.6, Math.cos(i * 1.4) * 0.4]} rotation={[0.3, i, 0.2]} scale={[1 - i * 0.12, 0.5, 1 - i * 0.12]} castShadow />
        ))}
      </group>
      <pointLight position={[-6.2, 4.4, 1.2]} intensity={16} distance={12} decay={2} color="#ffcf8a" />
      <pointLight position={[0, 6, 1.5]} intensity={14} distance={12} decay={2} color="#c9ffa0" />
      <pointLight position={[3, 7, 8]} intensity={30} distance={22} decay={2} color="#fff0e0" />
    </group>
  );
}

/* ----------------------------------------------------------------- world */

function useWorldMats() {
  return useMemo(() => {
    const m = (color: string, rough = 0.5, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    const lava = lavaTexture();
    return {
      lava: new THREE.MeshStandardMaterial({ map: lava, emissiveMap: lava, roughness: 0.9, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.55 }),
      grass: new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 0.8 }),
      dirt: m("#8a5a36", 0.9),
      rock: m("#4a4255", 0.85),
      rockDark: m("#2f2a3a", 0.9),
      trunk: m("#7a4a26", 0.8),
      leaf: m("#3fbf58", 0.7),
      leafDark: m("#2f9a48", 0.7),
      plats: ["#2f7bff", "#ffc928", "#e8473a", "#b45cff", "#36c25a", "#ff8a1f"].map((c) => m(c, 0.35)),
      tower: m("#b4b9c9", 0.6),
      towerStripe: m("#8a2cf0", 0.5),
      gold: m("#ffcc33", 0.25, { metalness: 0.6, emissive: new THREE.Color("#7a4a00"), emissiveIntensity: 0.4 }),
      lime: m("#a6ff4d", 0.4, { emissive: new THREE.Color("#6fe01a"), emissiveIntensity: 1.4 }),
      flag: m("#e8473a", 0.6),
      pole: m("#f2f4f8", 0.4),
    };
  }, []);
}
type WM = ReturnType<typeof useWorldMats>;

function Tree({ x, y, z, s, wm }: { x: number; y: number; z: number; s: number; wm: WM }) {
  return (
    <group position={[x, y, z]} scale={s}>
      <mesh geometry={UNIT} material={wm.trunk} position={[0, 1.2, 0]} scale={[0.7, 2.4, 0.7]} castShadow />
      <mesh geometry={UNIT} material={wm.leaf} position={[0, 3.2, 0]} scale={[2.8, 1.8, 2.8]} castShadow />
      <mesh geometry={UNIT} material={wm.leafDark} position={[0, 4.4, 0]} scale={[1.8, 1.2, 1.8]} castShadow />
    </group>
  );
}

function Island({ x, y, z, w, d, wm, trees = [] }: { x: number; y: number; z: number; w: number; d: number; wm: WM; trees?: [number, number, number][] }) {
  return (
    <group position={[x, y, z]}>
      <mesh geometry={UNIT} material={wm.grass} position={[0, -0.4, 0]} scale={[w, 0.8, d]} castShadow receiveShadow />
      <mesh geometry={UNIT} material={wm.dirt} position={[0, -2.4, 0]} scale={[w * 0.94, 3.2, d * 0.94]} castShadow receiveShadow />
      <mesh geometry={UNIT} material={wm.rock} position={[0, -6, 0]} scale={[w * 0.7, 4.5, d * 0.7]} castShadow />
      {trees.map(([tx, tz, s], i) => (
        <Tree key={i} x={tx} y={0} z={tz} s={s} wm={wm} />
      ))}
    </group>
  );
}

/** Other players (small stickmen) hopping along the upper path. */
function npcState(tau: number, k: number): { pos: V3; yaw: number; pose: Pose } {
  const s = (tau - T_WORLD) / 0.62 + k * 1.7;
  const i = 8 + (Math.floor(s) % 7);
  const u = s - Math.floor(s);
  const a = PATH[i];
  const b = PATH[i + 1];
  const air = Math.min(1, u / 0.7);
  const y = lerp(a.y, b.y, smooth(air)) + 0.45 + Math.sin(air * Math.PI) * 2.6;
  return { pos: [lerp(a.x, b.x, smooth(air)), y, lerp(a.z, b.z, smooth(air))], yaw: Math.atan2(b.x - a.x, b.z - a.z), pose: u < 0.7 ? JUMP : STAND };
}

function World({ t, cm }: { t: number; cm: ReturnType<typeof useCharMats> }) {
  const wm = useWorldMats();
  const m = useMaterials();
  const tau = worldTau(t);
  const geo = useMemo(() => ({ stud: new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18), pole: new THREE.CylinderGeometry(0.12, 0.12, 5, 10), peak: new THREE.ConeGeometry(1, 1, 6), bubble: new THREE.SphereGeometry(1, 16, 10) }), []);
  const ly = lavaY(tau);
  const npcFace: Face = { open: 0, blink: 0, brow: 0.3, smile: 1 };
  return (
    <group position={[WORLD.x, 0, 0]}>
      <Sky env="day" />
      <mesh material={wm.lava} rotation={[-Math.PI / 2, 0, 0]} position={[0, ly, 0]}>
        <circleGeometry args={[300, 64]} />
      </mesh>
      {/* lava bubbles once it rises */}
      {tau > T_RUMBLE &&
        Array.from({ length: 14 }, (_, i) => {
          const per = 0.9 + rand(i) * 0.6;
          const u = ((tau + rand(i * 3) * per) % per) / per;
          const a = rand(i * 7) * Math.PI * 2;
          const r = 30 + rand(i * 5) * 16;
          return <mesh key={i} geometry={geo.bubble} material={wm.lava} position={[Math.sin(a) * r, ly + Math.sin(u * Math.PI) * 0.8 - 0.3, Math.cos(a) * r]} scale={0.4 + u * 0.6} />;
        })}
      <Island x={START.x} y={START.y} z={START.z} w={16} d={14} wm={wm} trees={[[-7.0, -1.1, 0.9], [-4.8, -4.9, 0.8]]} />
      <mesh geometry={UNIT} material={wm.lime} position={[START.x + 3.5, START.y + 0.12, START.z + 3.0]} scale={[3.5, 0.25, 3.5]} />
      {PATH.map((p, i) => {
        const dx = p.move ? Math.sin(tau * 1.8 + i) * 2.2 : 0;
        return (
          <group key={i} position={[p.x + dx, p.y, p.z]}>
            <mesh geometry={UNIT} material={wm.plats[p.color]} scale={[p.w, 0.9, p.d]} castShadow receiveShadow />
            {[-1, 1].map((sx) => [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} geometry={geo.stud} material={wm.plats[p.color]} position={[(sx * p.w) / 4, 0.55, (sz * p.d) / 4]} scale={p.w < 4 ? 0.7 : 1} castShadow />))}
          </group>
        );
      })}
      <group position={[PATH[9].x, PATH[9].y + 1.3, PATH[9].z]} rotation={[0, tau * 2.4, 0]}>
        <mesh geometry={UNIT} material={wm.flag} scale={[9, 0.5, 0.5]} castShadow />
      </group>
      {/* tower */}
      <mesh geometry={UNIT} material={wm.grass} position={[0, TOWER.top - 0.12, 0]} scale={[TOWER.r * 2 - 8 * 0.5 + 0.1, 0.3, TOWER.r * 2 - 8 * 0.5 + 0.1]} receiveShadow />
      <mesh geometry={UNIT} material={wm.rockDark} position={[0, -2, 0]} scale={[16, 6, 16]} castShadow receiveShadow />
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} geometry={UNIT} material={i % 2 ? wm.towerStripe : wm.tower} position={[0, 1 + i * 3, 0]} scale={[TOWER.r * 2 - i * 0.5, 3, TOWER.r * 2 - i * 0.5]} castShadow receiveShadow />
      ))}
      <mesh geometry={UNIT} material={wm.gold} position={[0, TOWER.top + 0.9, -2.8]} scale={[1.8, 1.8, 1.8]} castShadow />
      <mesh geometry={UNIT} material={wm.lime} position={[0, TOWER.top + 2.6, -2.8]} scale={[0.9, 0.9, 0.9]} rotation={[0.6, tau * 1.5, 0.6]} />
      <mesh geometry={geo.pole} material={wm.pole} position={[3.0, TOWER.top + 2.5, -2.2]} castShadow />
      <mesh geometry={UNIT} material={wm.flag} position={[4.1, TOWER.top + 4.2, -2.2]} rotation={[0, Math.sin(tau * 6) * 0.15, 0]} scale={[2, 1.2, 0.1]} castShadow />
      {[4, 10].map((i) => (
        <group key={i} position={[PATH[i].x, PATH[i].y + 0.45, PATH[i].z]}>
          <mesh geometry={geo.pole} material={wm.pole} position={[1.4, 2.5, 0]} castShadow />
          <mesh geometry={UNIT} material={wm.lime} position={[2.3, 4.3, 0]} scale={[1.8, 1, 0.1]} />
        </group>
      ))}
      <Island x={38} y={2} z={8} w={14} d={12} wm={wm} trees={[[-3, -2, 1], [3, 2, 0.9], [2, -3, 0.8]]} />
      <Island x={-38} y={1} z={-30} w={18} d={14} wm={wm} trees={[[-4, -3, 1.1], [4, 2, 1], [0, 4, 0.8], [5, -4, 0.9]]} />
      <Island x={40} y={1.5} z={30} w={12} d={12} wm={wm} trees={[[-2, -2, 1], [3, 3, 0.9]]} />
      <Island x={-6} y={2.5} z={-46} w={20} d={12} wm={wm} trees={[[-6, -2, 1.1], [-1, 3, 1], [5, -3, 0.9], [7, 3, 1]]} />
      {Array.from({ length: 22 }, (_, i) => {
        const a = rand(i * 4.7) * Math.PI * 2;
        const r = 50 + rand(i * 2.9) * 50;
        return <mesh key={i} geometry={UNIT} material={i % 3 ? wm.rock : wm.rockDark} position={[Math.sin(a) * r, -1 + rand(i) * 1.5, Math.cos(a) * r]} rotation={[rand(i + 1) * 0.6, rand(i + 2) * 3, rand(i + 3) * 0.6]} scale={[2 + rand(i + 4) * 4, 1.5 + rand(i + 5) * 4, 2 + rand(i + 6) * 4]} castShadow />;
      })}
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const r = 150 + rand(i * 3) * 40;
        const h = 30 + rand(i * 7) * 40;
        return <mesh key={i} geometry={geo.peak} material={i % 2 ? wm.rockDark : wm.rock} position={[Math.sin(a) * r, h / 2 - 4, Math.cos(a) * r]} rotation={[0, a + i, 0]} scale={[22 + rand(i) * 14, h, 22 + rand(i + 3) * 14]} />;
      })}
      {(
        [
          [-40, 46, -80, 2.6],
          [30, 52, -100, 3.0],
          [70, 40, 20, 2.2],
          [-80, 44, 30, 2.6],
          [10, 60, 70, 2.4],
        ] as const
      ).map(([x, y, z, s], i) => (
        <Cloud key={i} x={x} y={y} z={z} s={s} t={tau} m={m} seed={i} />
      ))}
      {[0, 1, 2, 3].map((k) => {
        const p = npcState(tau, k);
        return (
          <group key={k} position={p.pos} rotation={[0, p.yaw, 0]} scale={S_WORLD * 0.9}>
            <Stick pose={p.pose} face={npcFace} m={cm} hoodie={cm.hoodies[k]} />
          </group>
        );
      })}
    </group>
  );
}

/* ----------------------------------------------------------------- scene */

function Actor({ a, children }: { a: Act; children: React.ReactNode }) {
  return (
    <group position={a.pos} rotation={[0, a.yaw, 0]} scale={a.scale ?? 1} visible={a.visible ?? true}>
      {children}
    </group>
  );
}

export type Place = "room" | "lounge" | "world";
export const placeAt = (t: number): Place => (t < T_FREEZE || t >= T_WORLD ? "world" : t >= T_LOUNGE && t < T_STEP3 ? "lounge" : "room");

export function Scene({ t }: { t: number }) {
  const cm = useCharMats();
  const place = placeAt(t);
  const s = stickAct(t);
  const b = brickAct(t);
  const inWorld = place === "world";
  const sPos = inWorld ? wx(s.pos) : s.pos;
  const bPos = inWorld ? wx(b.pos) : b.pos;
  return (
    <>
      <Camera t={t} />
      <hemisphereLight args={[new THREE.Color(inWorld ? "#e3f0ff" : "#fff1de"), new THREE.Color(inWorld ? "#7c86c8" : "#7a5a52"), inWorld ? 1.1 : 0.7]} />
      <directionalLight
        position={inWorld ? [WORLD.x - 40, 60, 50] : place === "lounge" ? [LOUNGE.x - 8, 20, 14] : [-6, 18, -10]}
        intensity={inWorld ? 2.4 : 1.1}
        color="#fff4e0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-camera-far={220}
        shadow-bias={-0.0004}
      />
      {inWorld && <fog attach="fog" args={[new THREE.Color("#ffd2b0"), 90, 330]} />}
      {place === "room" && <Room t={t} />}
      {place === "lounge" && <Lounge />}
      {inWorld && <World t={t} cm={cm} />}
      <Actor a={{ ...s, pos: sPos }}>
        <Stick pose={s.pose} face={s.face} m={cm} />
      </Actor>
      <Actor a={{ ...b, pos: bPos }}>
        <Brick pose={b.pose} face={b.face} m={cm} />
      </Actor>
    </>
  );
}

export function StickStage({ t, width = W, height = H }: { t: number; width?: number; height?: number }) {
  return (
    <ThreeCanvas width={width} height={height} shadows="soft" dpr={1} flat gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ position: [0, 5, 20], fov: 44, near: 0.1, far: 1200 }}>
      <Scene t={t} />
    </ThreeCanvas>
  );
}

/** Preview composition: the raw 3D stage. */
export function Stick3D() {
  const frame = useCurrentFrame();
  return <StickStage t={frame / FPS} />;
}

export { T_BURST, T_UI2 };

/** Debug: frame i shows the stage at SHEET[i] seconds (contact sheets). */
export const SHEET = [0.5, 2.4, 3.9, 4.35, 5.6, 6.6, 8.2, 10.6, 11.3, 12.6, 14.1, 23.3, 25.0, 27.6, 29.3, 31.6, 33.2, 34.8, 36.6, 38.4, 39.8, 42.5];
export function StickSheet() {
  const frame = useCurrentFrame();
  return <StickStage t={SHEET[Math.min(SHEET.length - 1, frame)]} />;
}
