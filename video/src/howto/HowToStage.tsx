/**
 * 3D stage for "How to make a Roblox game with one sentence" (Risebrick).
 *
 * Two sets in one scene: the dev's room (standing desk, laptop with the
 * Risebrick UI on its screen, window, shelf) where bricks rain down on him in
 * the hook, and a lava obby world far away (x = WORLD.x) that the camera flies
 * into at "And there's your game". The world is our own concept render, not a
 * game Risebrick generated; the composition labels it as such.
 *
 * Reuses the avatar, NPC figures, materials and face of ../three and ../dance.
 * Own shapes, no Roblox meshes, textures or logos. Rendered in Blender via
 * blender/export-monster.mjs (ENTRY=howto) and blender/build_scene.py.
 */
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { Cloud, UNIT, canvasTexture, drawFace, rb, useMaterials } from "../three/Stage3D";
import { ARM0, INOUT, LeoFigure, NpcFigure, REST, Sky, ez, ezio, lerp, mixRig, rand, smooth, useNpcMats, withKnees, type Rig } from "../dance/DanceStage";
import { T_CTA, T_JOIN, T_POP, T_PUSH, T_UI, T_WORLD, FPS } from "./timing";
import MOUTH from "./mouth.json";

type V3 = [number, number, number];
const W = 1080;
const H = 1920;

/* ------------------------------------------------------------- layout */

const DESK_Y = 2.6; // desk top
const HERO: V3 = [0, 0, 1.95];
const HEAD_TOP = 5.28;
export const WORLD = { x: 600, z: 0 };
const BRICK_COLORS = ["#e8473a", "#2f7bff", "#ffc928", "#36c25a", "#a6ff4d", "#ff8a1f", "#b45cff", "#f2f4f8"];

/* ------------------------------------------------------------- poses */

const TYPE: Rig = { ...REST, l: { sx: -0.75, out: -0.08, tw: 0, e: -0.75 }, r: { sx: -0.75, out: -0.08, tw: 0, e: -0.75 }, hX: 0.22, lean: 0.06 };
const COVER: Rig = { ...REST, l: { sx: -2.6, out: 0.35, tw: 0.4, e: -1.6 }, r: { sx: -2.6, out: 0.35, tw: 0.4, e: -1.6 }, hX: 0.25, lean: 0.12 };
const SMUG: Rig = { ...REST, l: { sx: -0.5, out: 0.0, tw: 1.5, e: -1.6 }, r: { sx: -0.55, out: 0.0, tw: 1.5, e: -1.55 }, hX: -0.08, hY: 0.15, hZ: 0.08, lean: -0.06 };
const WAVE_UP: Rig = { ...REST, r: { sx: -2.9, out: 0.55, tw: 0, e: -0.5 }, l: { ...ARM0, out: 0.12 }, hX: -0.1 };
const POINT_UP: Rig = { ...REST, r: { sx: -2.6, out: 0.3, tw: 0, e: -0.05 }, l: { sx: -0.5, out: 0.0, tw: 1.5, e: -1.6 }, hX: -0.22, hY: -0.1 };

const typing = (t: number): Rig => {
  const a = Math.sin(t * 23) * 0.12;
  const b = Math.sin(t * 19 + 1.3) * 0.12;
  return { ...TYPE, l: { ...TYPE.l, sx: TYPE.l.sx + a }, r: { ...TYPE.r, sx: TYPE.r.sx + b } };
};

function heroRoom(t: number): { rig: Rig; yaw: number; brow: number } {
  if (t < T_POP) {
    // covering his head while bricks rain, then peeking
    const shake = Math.sin(t * 31) * 0.04;
    const r = mixRig(typing(t), COVER, ezio(t, 0.15, 0.5));
    return { rig: { ...r, hZ: shake, tilt: shake * 0.5 }, yaw: Math.PI, brow: 1 };
  }
  if (t < T_POP + 1.1) {
    const r = mixRig(COVER, SMUG, ez(t, T_POP, T_POP + 0.35));
    const hop = Math.max(0, Math.sin(((t - T_POP) / 0.45) * Math.PI)) * (t < T_POP + 0.45 ? 0.5 : 0);
    return { rig: { ...r, bob: hop }, yaw: Math.PI, brow: 0.3 };
  }
  const k = ezio(t, T_POP + 1.1, T_POP + 1.45);
  return { rig: mixRig(SMUG, typing(t), k), yaw: Math.PI, brow: 0 };
}

function heroWorld(t: number): Rig {
  if (t < T_JOIN - 0.3) {
    const w = Math.sin((t - T_WORLD) * 9) * 0.35;
    return { ...WAVE_UP, r: { ...WAVE_UP.r, out: WAVE_UP.r.out + w } };
  }
  return mixRig(WAVE_UP, POINT_UP, ez(t, T_JOIN - 0.3, T_JOIN));
}

/* ------------------------------------------------------------- camera */

const LID_OPEN = 1.82; // radians from closed
const LID_TILT = -(LID_OPEN - Math.PI / 2);
const LID_HINGE: V3 = [0, DESK_Y + 0.24, -0.95];
/** Centre and normal of the laptop screen (world). */
const SCREEN_C: V3 = [0, LID_HINGE[1] + 0.82 * Math.cos(LID_TILT), LID_HINGE[2] + 0.82 * Math.sin(LID_TILT)];
const SCREEN_N: V3 = [0, -Math.sin(LID_TILT), Math.cos(LID_TILT)];

type Cam = { pos: V3; look: V3; fov: number };
const wx = (p: V3): V3 => [p[0] + WORLD.x, p[1], p[2] + WORLD.z];
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

export function camState(t: number): Cam {
  if (t < T_POP) {
    // hook: low front-side angle on the dev, slow push, impact shake
    const k = ez(t, 0, T_POP);
    const sh = 0.06 * (0.5 + 0.5 * Math.sin(t * 9)) * (t > 0.35 ? 1 : 0);
    return { pos: [lerp(-3.4, -2.6, k) + Math.sin(t * 40) * sh, lerp(4.9, 4.6, k) + Math.cos(t * 37) * sh, lerp(-7.6, -6.2, k)], look: [0, 3.9, 1.6], fov: 50 };
  }
  if (t < T_PUSH - 0.9) {
    // he faces the camera: close front shot
    const k = ez(t, T_POP, T_POP + 0.5);
    return { pos: mix3([-2.4, 5.0, -6.2], [-1.6, 5.2, -5.2], k), look: [0, 4.65, 1.9], fov: 46 };
  }
  if (t < T_PUSH) {
    // swing around his shoulder to see the screen
    const k = ezio(t, T_PUSH - 0.9, T_PUSH);
    const a = lerp(-2.3, 0.78, k); // angle around the hero (0 = behind him, +z)
    const r = lerp(5.6, 3.9, k);
    return { pos: [HERO[0] + Math.sin(a) * r, lerp(5.15, 6.4, k), HERO[2] + Math.cos(a) * r], look: mix3([0, 4.65, 1.9], SCREEN_C, k), fov: lerp(46, 44, k) };
  }
  // dive over his shoulder into the screen
  const k = ez(t, T_PUSH, T_UI + 0.15, INOUT);
  const p0: V3 = [Math.sin(0.78) * 3.9, 6.4, HERO[2] + Math.cos(0.78) * 3.9];
  const p1: V3 = [1.9, 5.0, 0.9];
  const p2: V3 = [SCREEN_C[0] + SCREEN_N[0] * 1.1, SCREEN_C[1] + SCREEN_N[1] * 1.1, SCREEN_C[2] + SCREEN_N[2] * 1.1];
  if (t < T_WORLD) return { pos: mix3(mix3(p0, p1, k), mix3(p1, p2, k), k), look: SCREEN_C, fov: lerp(42, 34, k) };
  // the world: dive from the sky down to the obby, then orbit the tower
  const dive = ez(t, T_WORLD, T_WORLD + 1.6, INOUT);
  const orbitA = (t - T_WORLD) * 0.32 - 0.6;
  const orbit: V3 = wx([Math.sin(orbitA) * 46, 22 + Math.sin(t * 0.6) * 1.5, Math.cos(orbitA) * 46]);
  const sky: V3 = wx([14, 80, 58]);
  let pos = mix3(sky, orbit, dive);
  let look = mix3(wx([0, 0, 0]), wx([0, 14, 0]), dive);
  let fov = lerp(60, 50, dive);
  // CTA: settle on the hero at the start island, world behind him
  const c = ezio(t, T_CTA - 0.4, T_CTA + 0.9);
  if (c > 0) {
    const ctaA = START_A + 0.35 - (t - T_CTA) * 0.05;
    const ctaPos = wx([START.x + Math.sin(ctaA) * 10.5, START.y + 3.6, START.z + Math.cos(ctaA) * 10.5]);
    const ctaLook = wx([START.x - Math.sin(START_A) * 9, START.y + 6.8, START.z - Math.cos(START_A) * 9]);
    pos = mix3(pos, ctaPos, c);
    look = mix3(look, ctaLook, c);
    fov = lerp(fov, 55, c);
  }
  return { pos, look, fov };
}

function Camera({ t }: { t: number }) {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const c = camState(t);
    camera.position.set(...c.pos);
    camera.lookAt(...c.look);
    (camera as THREE.PerspectiveCamera).fov = c.fov;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  }, [camera, t]);
  return null;
}

/* ------------------------------------------------------------- textures */

function plankTexture() {
  return canvasTexture(512, (g, s) => {
    const rows = 8;
    for (let i = 0; i < rows; i++) {
      const c = ["#b77a4c", "#a86d42", "#c2865a", "#ae7347"][i % 4];
      g.fillStyle = c;
      g.fillRect(0, (i * s) / rows, s, s / rows);
      g.fillStyle = "rgba(60,30,10,0.35)";
      g.fillRect(0, ((i + 1) * s) / rows - 3, s, 3);
      const off = ((i * 197) % s);
      g.fillRect(off, (i * s) / rows, 3, s / rows);
    }
  }, 6);
}

function brickWallTexture() {
  return canvasTexture(512, (g, s) => {
    g.fillStyle = "#d9c7b0";
    g.fillRect(0, 0, s, s);
    const bh = s / 12;
    const bw = s / 5;
    for (let r = 0; r < 12; r++) {
      for (let c = -1; c < 6; c++) {
        const x = c * bw + (r % 2 ? bw / 2 : 0);
        const v = rand(r * 13 + c * 7) * 18;
        g.fillStyle = `rgb(${228 - v},${214 - v},${196 - v})`;
        g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
      }
    }
  }, 3);
}

/** What the laptop shows: the Risebrick builder (matches the first UI shot). */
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
  // logo brick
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
  g.strokeStyle = "#2a2f38";
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(162, 320, 700, 120, 18);
  g.fill();
  g.stroke();
  g.fillStyle = "#5c6370";
  g.font = "500 24px sans-serif";
  g.textAlign = "left";
  g.fillText("Describe your game…", 194, 368);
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

function lavaTexture() {
  return canvasTexture(512, (g, s) => {
    // dark crust with glowing cracks and pools (also the emission map)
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
  }, 14);
}

function grassTexture() {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = "#4cc25a";
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 2 ? "rgba(40,140,60,0.5)" : "rgba(140,230,110,0.45)";
      g.fillRect(rand(i * 3) * s, rand(i * 7) * s, 6, 6);
    }
  }, 2);
}

/* ------------------------------------------------------------- faces */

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

const q = (v: number, steps: number) => Math.round(v * steps) / steps;

/* ------------------------------------------------------------- room */

type BrickSpec = { color: number; w: number; d: number; tx: number; ty: number; tz: number; yaw: number; at: number; spin: V3; out: V3 };

const BRICKS: BrickSpec[] = Array.from({ length: 150 }, (_, i) => {
  const a = rand(i * 3.1) * Math.PI * 2;
  const r = Math.sqrt(rand(i * 5.7)) * 3.9;
  const tx = HERO[0] + Math.cos(a) * r;
  const tz = HERO[2] - 0.6 + Math.sin(a) * r * 0.85;
  const onDesk = tz < 1.35 && tz > -1.35 && Math.abs(tx) < 3.6;
  const base = onDesk ? DESK_Y : 0;
  const heap = Math.max(0, 2.7 * (1 - r / 4.1));
  const ty = base + 0.32 + heap * (onDesk ? 0.45 : 1) + rand(i * 9.3) * 0.7;
  const w = rand(i * 2.3) > 0.5 ? 2 : 1;
  const out: V3 = [Math.cos(a) * (9 + rand(i) * 8), 6 + rand(i * 4.4) * 9, Math.sin(a) * (9 + rand(i + 2) * 8)];
  return { color: i % BRICK_COLORS.length, w, d: 1, tx, ty, tz, yaw: rand(i * 6.6) * Math.PI, at: -0.45 + (i / 150) * 2.1 + rand(i * 8.8) * 0.12, spin: [rand(i) * 9 - 4.5, rand(i + 1) * 9 - 4.5, rand(i + 2) * 9 - 4.5] as V3, out };
})
  .filter((b) => !(b.tz < 1.3 && Math.abs(b.tx) < 2.0) && Math.hypot(b.tx - HERO[0], b.tz - HERO[2]) > 0.95)
  // a little tower that stacks up on his head
  .concat(
    [0, 1, 2].map((k) => ({ color: [0, 2, 1][k], w: k === 1 ? 2 : 1, d: 1, tx: HERO[0] + [0.05, -0.1, 0.12][k], ty: HEAD_TOP + 0.32 + k * 0.62, tz: HERO[2] + 0.05, yaw: [0.2, -0.15, 0.4][k], at: 0.35 + k * 0.5, spin: [1.5, 2, -1.5] as V3, out: [[-6, 14, 4], [7, 16, -2], [2, 18, 6]][k] as V3 })),
  );

function brickState(b: BrickSpec, t: number): { pos: V3; rot: V3; visible: boolean } {
  if (t < b.at) return { pos: [b.tx, 40, b.tz], rot: [0, 0, 0], visible: false };
  const dropH = 7;
  const fall = Math.sqrt((2 * dropH) / 40); // seconds to land at g = 40
  const s = t - b.at;
  if (t >= T_POP) {
    // blast away
    const u = t - T_POP;
    if (u > 0.9) return { pos: [b.tx, -50, b.tz], rot: [0, 0, 0], visible: false };
    return {
      pos: [b.tx + b.out[0] * u, b.ty + b.out[1] * u - 20 * u * u, b.tz + b.out[2] * u],
      rot: [b.spin[0] * u * 2, b.yaw + b.spin[1] * u * 2, b.spin[2] * u * 2],
      visible: true,
    };
  }
  if (s < fall) {
    const y = b.ty + dropH - 20 * s * s;
    const k = s / fall;
    return { pos: [b.tx, y, b.tz], rot: [b.spin[0] * (1 - k) * 0.4, b.yaw + b.spin[1] * (1 - k) * 0.3, b.spin[2] * (1 - k) * 0.4], visible: true };
  }
  const u = s - fall;
  const bounce = Math.abs(Math.sin(u * 14)) * Math.exp(-u * 9) * 0.45;
  const tip = Math.exp(-u * 8) * 0.25;
  return { pos: [b.tx, b.ty + bounce, b.tz], rot: [tip * b.spin[0] * 0.1, b.yaw, tip * b.spin[2] * 0.1], visible: true };
}

function useBrickGeo() {
  return useMemo(
    () => ({
      b1: rb(1.0, 0.6, 1.0, 0.07),
      b2: rb(2.0, 0.6, 1.0, 0.07),
      stud: new THREE.CylinderGeometry(0.22, 0.22, 0.18, 18),
    }),
    [],
  );
}

function Brick({ b, t, mats, geo }: { b: BrickSpec; t: number; mats: THREE.Material[]; geo: ReturnType<typeof useBrickGeo> }) {
  const st = brickState(b, t);
  const studs = b.w === 2 ? [-0.5, 0.5] : [0];
  return (
    <group position={st.pos} rotation={st.rot} visible={st.visible}>
      <mesh geometry={b.w === 2 ? geo.b2 : geo.b1} material={mats[b.color]} castShadow receiveShadow />
      {studs.map((x) => (
        <mesh key={x} geometry={geo.stud} material={mats[b.color]} position={[x, 0.38, 0]} castShadow />
      ))}
    </group>
  );
}

function Room({ t }: { t: number }) {
  const rm = useMemo(() => {
    const m = (color: string, rough = 0.7, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    return {
      floor: new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.6 }),
      wall: new THREE.MeshStandardMaterial({ map: brickWallTexture(), roughness: 0.9 }),
      wallPlain: m("#e9dcc8", 0.9),
      trim: m("#f4efe6", 0.6),
      desk: m("#f6f7fb", 0.55),
      deskLeg: m("#2a2f38", 0.4),
      laptop: m("#2a2f38", 0.35),
      keys: m("#14171c", 0.5),
      screen: new THREE.MeshBasicMaterial({ map: screenTexture() }),
      lime: m("#a6ff4d", 0.4, { emissive: new THREE.Color("#3a7a10"), emissiveIntensity: 0.4 }),
      sky: new THREE.MeshBasicMaterial({ color: "#9fd4ff" }),
      shelf: m("#8a5a36", 0.6),
      lamp: m("#fff3d6", 0.3, { emissive: new THREE.Color("#ffdf9e"), emissiveIntensity: 2.2 }),
      rug: m("#3b4a8f", 0.95),
      plant: m("#3fae55", 0.7),
      pot: m("#d9643a", 0.6),
    };
  }, []);
  const bm = useMemo(() => BRICK_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })), []);
  const geo = useBrickGeo();
  const g = useMemo(
    () => ({
      top: rb(7.6, 0.24, 2.9, 0.08),
      leg: rb(0.22, DESK_Y - 0.12, 0.22, 0.05),
      base: rb(2.5, 0.12, 1.65, 0.05),
      keys: rb(2.2, 0.03, 0.9, 0.02),
      lid: rb(2.5, 1.6, 0.08, 0.05),
      screen: new THREE.PlaneGeometry(2.36, 1.475),
      shelf: rb(6, 0.2, 1.1, 0.04),
    }),
    [],
  );
  return (
    <group>
      {/* floor, rug */}
      <mesh material={rm.floor} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
      </mesh>
      <mesh geometry={UNIT} material={rm.rug} position={[0, 0.02, 2.4]} scale={[9, 0.04, 6]} receiveShadow />
      {/* walls */}
      <mesh material={rm.wall} position={[0, 7, -9]} receiveShadow>
        <planeGeometry args={[24, 14]} />
      </mesh>
      <mesh material={rm.wallPlain} position={[0, 7, 11]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[24, 14]} />
      </mesh>
      <mesh material={rm.wallPlain} position={[-11, 7, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[20, 14]} />
      </mesh>
      <mesh material={rm.wallPlain} position={[11, 7, 1]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[20, 14]} />
      </mesh>
      {/* window in the back wall */}
      <group position={[-4.2, 7.4, -8.95]}>
        <mesh material={rm.sky} position={[0, 0, 0]}>
          <planeGeometry args={[4.6, 3.6]} />
        </mesh>
        {[
          [0, 1.9, 5.0, 0.3],
          [0, -1.9, 5.0, 0.3],
          [-2.45, 0, 0.3, 4.1],
          [2.45, 0, 0.3, 4.1],
          [0, 0, 0.16, 3.6],
          [0, 0, 4.6, 0.16],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} geometry={UNIT} material={rm.trim} position={[x, y, 0.12]} scale={[w, h, 0.2]} castShadow />
        ))}
      </group>
      {/* shelf with block toys on the back wall */}
      <group position={[4.2, 6.4, -8.4]}>
        <mesh geometry={g.shelf} material={rm.shelf} castShadow receiveShadow />
        {[-2.1, -0.9, 0.4, 1.6, 2.4].map((x, i) => (
          <group key={x} position={[x, 0.45 + (i % 2) * 0.2, 0]}>
            <mesh geometry={i % 2 ? geo.b2 : geo.b1} material={bm[(i * 3) % bm.length]} position={[0, 0, 0]} scale={0.8} castShadow />
            {i % 2 === 0 && <mesh geometry={geo.b1} material={bm[(i * 3 + 2) % bm.length]} position={[0, 0.5, 0]} scale={0.8} castShadow />}
          </group>
        ))}
      </group>
      <group position={[4.2, 9.2, -8.4]}>
        <mesh geometry={g.shelf} material={rm.shelf} castShadow receiveShadow />
        <mesh geometry={UNIT} material={rm.lime} position={[-1.5, 0.9, 0.05]} scale={[1.6, 1.4, 0.15]} castShadow />
        <mesh geometry={UNIT} material={bm[1]} position={[0.6, 0.6, 0]} scale={[1.1, 1, 1]} castShadow />
        <mesh geometry={UNIT} material={bm[2]} position={[1.9, 0.5, 0]} scale={[0.8, 0.8, 0.8]} castShadow />
      </group>
      {/* plant + lamp */}
      <group position={[-7.6, 0, -6.6]}>
        <mesh geometry={UNIT} material={rm.pot} position={[0, 0.8, 0]} scale={[1.4, 1.6, 1.4]} castShadow receiveShadow />
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} geometry={UNIT} material={rm.plant} position={[Math.sin(i * 1.3) * 0.5, 2.2 + i * 0.55, Math.cos(i * 1.3) * 0.5]} rotation={[0.3, i, 0.2]} scale={[1.1 - i * 0.12, 0.5, 1.1 - i * 0.12]} castShadow />
        ))}
      </group>
      <group position={[3.0, DESK_Y + 0.12, -0.9]}>
        <mesh geometry={UNIT} material={rm.deskLeg} position={[0, 0.06, 0]} scale={[0.7, 0.12, 0.7]} castShadow />
        <mesh geometry={UNIT} material={rm.deskLeg} position={[0, 0.85, 0]} scale={[0.1, 1.6, 0.1]} castShadow />
        <mesh geometry={UNIT} material={rm.lamp} position={[-0.25, 1.7, 0.15]} rotation={[0.5, 0, 0.3]} scale={[0.6, 0.35, 0.6]} />
      </group>
      <pointLight position={[2.8, DESK_Y + 2.0, -0.6]} intensity={14} distance={9} decay={2} color="#ffd9a0" />
      {/* desk */}
      <mesh geometry={g.top} material={rm.desk} position={[0, DESK_Y, 0]} castShadow receiveShadow />
      {[
        [-3.5, -1.25],
        [3.5, -1.25],
        [-3.5, 1.25],
        [3.5, 1.25],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} geometry={g.leg} material={rm.deskLeg} position={[x, (DESK_Y - 0.12) / 2, z]} castShadow />
      ))}
      {/* laptop: screen faces the hero (+z) */}
      <group position={[0, DESK_Y + 0.12, -0.15]}>
        <mesh geometry={g.base} material={rm.laptop} position={[0, 0.06, 0]} castShadow receiveShadow />
        <mesh geometry={g.keys} material={rm.keys} position={[0, 0.13, 0.12]} />
        <group position={[0, 0.12, -0.8]} rotation={[LID_TILT, 0, 0]}>
          <mesh geometry={g.lid} material={rm.laptop} position={[0, 0.8, -0.04]} castShadow />
          <mesh geometry={g.screen} material={rm.screen} position={[0, 0.82, 0.005]} />
          <mesh geometry={UNIT} material={rm.lime} position={[0, 0.8, -0.09]} scale={[0.5, 0.26, 0.02]} />
        </group>
      </group>
      <pointLight position={[0, DESK_Y + 1.6, 0.9]} intensity={6} distance={5} decay={2} color="#d8ffc0" />
      {/* bricks raining in the hook */}
      {t < T_POP + 1 && BRICKS.map((b, i) => <Brick key={i} b={b} t={t} mats={bm} geo={geo} />)}
      <pointLight position={[-3, 9, 6]} intensity={40} distance={30} decay={2} color="#fff1dc" />
      <pointLight position={[4, 8, -5]} intensity={22} distance={24} decay={2} color="#cfe2ff" />
    </group>
  );
}

/* ------------------------------------------------------------- world */

const START_A = 2.2;
const START = { x: Math.sin(START_A) * 40, y: 3, z: Math.cos(START_A) * 40 };
type Plat = { x: number; y: number; z: number; w: number; d: number; color: number; move?: number };
const PATH: Plat[] = Array.from({ length: 16 }, (_, i) => {
  const a = 2.2 - i * 0.42;
  const r = 31 - i * 1.4;
  return { x: Math.sin(a) * r, y: 4 + i * 1.45, z: Math.cos(a) * r, w: i % 3 === 2 ? 3 : 4.2, d: i % 3 === 2 ? 3 : 4.2, color: i % 6, move: i % 4 === 3 ? 1 : undefined };
});
const TOWER = { r: 6, h: 27 };

function useWorldMats() {
  return useMemo(() => {
    const m = (color: string, rough = 0.5, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    return {
      lava: (() => {
        const tex = lavaTexture();
        return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, roughness: 0.9, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.5 });
      })(),
      grass: new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 0.8 }),
      dirt: m("#8a5a36", 0.9),
      rock: m("#4a4255", 0.85),
      rockDark: m("#2f2a3a", 0.9),
      trunk: m("#7a4a26", 0.8),
      leaf: m("#3fbf58", 0.7),
      leafDark: m("#2f9a48", 0.7),
      plats: ["#2f7bff", "#ffc928", "#e8473a", "#b45cff", "#36c25a", "#ff8a1f"].map((c) => m(c, 0.35)),
      tower: m("#d3d6e0", 0.6),
      towerStripe: m("#8a2cf0", 0.5),
      gold: m("#ffcc33", 0.25, { metalness: 0.6, emissive: new THREE.Color("#7a4a00"), emissiveIntensity: 0.4 }),
      lime: m("#a6ff4d", 0.4, { emissive: new THREE.Color("#6fe01a"), emissiveIntensity: 1.4 }),
      flag: m("#e8473a", 0.6),
      pole: m("#f2f4f8", 0.4),
      white: m("#f2f4f8", 0.5),
    };
  }, []);
}

function Tree({ x, y, z, s, wm }: { x: number; y: number; z: number; s: number; wm: ReturnType<typeof useWorldMats> }) {
  return (
    <group position={[x, y, z]} scale={s}>
      <mesh geometry={UNIT} material={wm.trunk} position={[0, 1.2, 0]} scale={[0.7, 2.4, 0.7]} castShadow />
      <mesh geometry={UNIT} material={wm.leaf} position={[0, 3.2, 0]} scale={[2.8, 1.8, 2.8]} castShadow />
      <mesh geometry={UNIT} material={wm.leafDark} position={[0, 4.4, 0]} scale={[1.8, 1.2, 1.8]} castShadow />
    </group>
  );
}

function Island({ x, y, z, w, d, wm, trees = 0, seed = 0 }: { x: number; y: number; z: number; w: number; d: number; wm: ReturnType<typeof useWorldMats>; trees?: number; seed?: number }) {
  return (
    <group position={[x, y, z]}>
      <mesh geometry={UNIT} material={wm.grass} position={[0, -0.4, 0]} scale={[w, 0.8, d]} castShadow receiveShadow />
      <mesh geometry={UNIT} material={wm.dirt} position={[0, -2.4, 0]} scale={[w * 0.94, 3.2, d * 0.94]} castShadow receiveShadow />
      <mesh geometry={UNIT} material={wm.rock} position={[0, -6, 0]} scale={[w * 0.7, 4.5, d * 0.7]} castShadow />
      {Array.from({ length: trees }, (_, i) => (
        <Tree key={i} x={(rand(seed + i * 3) - 0.5) * w * 0.7} y={0} z={(rand(seed + i * 5 + 1) - 0.5) * d * 0.7} s={0.8 + rand(seed + i) * 0.5} wm={wm} />
      ))}
    </group>
  );
}

/** A player hopping along the path (platform i -> i+1 every HOP seconds). */
function playerState(t: number, k: number): { pos: V3; yaw: number; rig: Rig } {
  const HOP = 0.62;
  const s = Math.max(0, t - T_WORLD) / HOP + k * 2.3;
  const i = Math.floor(s) % (PATH.length - 1);
  const u = s - Math.floor(s);
  const a = PATH[i];
  const b = PATH[i + 1];
  const air = smooth(Math.min(1, u / 0.7));
  const yA = a.y + 0.5;
  const yB = b.y + 0.5;
  const y = lerp(yA, yB, air) + Math.sin(Math.min(1, u / 0.7) * Math.PI) * 3.2;
  const jumping = u < 0.7;
  const rig: Rig = jumping ? withKnees({ ...REST, l: { sx: -2.6, out: 0.4, tw: 0, e: -0.3 }, r: { sx: -2.6, out: 0.4, tw: 0, e: -0.3 }, lHip: -0.6, rHip: 0.2 }, 0.25) : withKnees(REST, 0.3 * (1 - (u - 0.7) / 0.3));
  return { pos: [lerp(a.x, b.x, air), y, lerp(a.z, b.z, air)], yaw: Math.atan2(b.x - a.x, b.z - a.z), rig };
}

function World({ t, heroFace, npcFace, leoMats }: { t: number; heroFace: THREE.Material; npcFace: THREE.Material; leoMats: ReturnType<typeof useMaterials> }) {
  const wm = useWorldMats();
  const npc = useNpcMats();
  const m = useMaterials();
  const geo = useMemo(() => ({ spike: new THREE.ConeGeometry(0.6, 1.6, 4), stud: new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18), pole: new THREE.CylinderGeometry(0.12, 0.12, 5, 10), peak: new THREE.ConeGeometry(1, 1, 6) }), []);
  const lavaY = -1.2 + ez(t, T_WORLD, T_WORLD + 6, INOUT) * 1.6;
  return (
    <group position={[WORLD.x, 0, WORLD.z]}>
      <Sky env="day" />
      {/* lava sea */}
      <mesh material={wm.lava} rotation={[-Math.PI / 2, 0, 0]} position={[0, lavaY, 0]}>
        <circleGeometry args={[300, 64]} />
      </mesh>
      {/* start island with spawn pad */}
      <Island x={START.x} y={START.y} z={START.z} w={16} d={14} wm={wm} trees={3} seed={4} />
      <mesh geometry={UNIT} material={wm.lime} position={[START.x, START.y + 0.12, START.z]} scale={[4, 0.25, 4]} />
      {/* winding obby path */}
      {PATH.map((p, i) => {
        const dx = p.move ? Math.sin(t * 1.8 + i) * 2.2 : 0;
        return (
          <group key={i} position={[p.x + dx, p.y, p.z]}>
            <mesh geometry={UNIT} material={wm.plats[p.color]} scale={[p.w, 0.9, p.d]} castShadow receiveShadow />
            {[-1, 1].map((sx) =>
              [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} geometry={geo.stud} material={wm.plats[p.color]} position={[(sx * p.w) / 4, 0.55, (sz * p.d) / 4]} scale={p.w < 4 ? 0.7 : 1} castShadow />),
            )}
          </group>
        );
      })}
      {/* spinning bar on the way */}
      <group position={[PATH[8].x, PATH[8].y + 1.3, PATH[8].z]} rotation={[0, t * 2.4, 0]}>
        <mesh geometry={UNIT} material={wm.flag} scale={[9, 0.5, 0.5]} castShadow />
      </group>
      {/* central tower with the finish */}
      <group position={[0, 0, 0]}>
        <mesh geometry={UNIT} material={wm.rockDark} position={[0, -2, 0]} scale={[16, 6, 16]} castShadow receiveShadow />
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} geometry={UNIT} material={i % 2 ? wm.towerStripe : wm.tower} position={[0, 1 + i * 3, 0]} scale={[TOWER.r * 2 - i * 0.5, 3, TOWER.r * 2 - i * 0.5]} castShadow receiveShadow />
        ))}
        <mesh geometry={UNIT} material={wm.gold} position={[0, TOWER.h + 1.4, 0]} scale={[2.4, 2.8, 2.4]} castShadow />
        <mesh geometry={UNIT} material={wm.lime} position={[0, TOWER.h + 3.6, 0]} scale={[1.2, 1.2, 1.2]} rotation={[0.6, t * 1.5, 0.6]} />
        <mesh geometry={geo.pole} material={wm.pole} position={[3.4, TOWER.h + 2.5, 0]} castShadow />
        <mesh geometry={UNIT} material={wm.flag} position={[4.5, TOWER.h + 4.2, 0]} rotation={[0, Math.sin(t * 6) * 0.15, 0]} scale={[2, 1.2, 0.1]} castShadow />
      </group>
      {/* checkpoints */}
      {[4, 10].map((i) => (
        <group key={i} position={[PATH[i].x, PATH[i].y + 0.45, PATH[i].z]}>
          <mesh geometry={geo.pole} material={wm.pole} position={[1.3, 2.5, 0]} castShadow />
          <mesh geometry={UNIT} material={wm.lime} position={[2.2, 4.3, 0]} scale={[1.8, 1, 0.1]} />
        </group>
      ))}
      {/* islands, rocks and lava spikes around */}
      <Island x={34} y={2} z={-20} w={14} d={12} wm={wm} trees={4} seed={11} />
      <Island x={-38} y={1} z={-30} w={18} d={14} wm={wm} trees={5} seed={21} />
      <Island x={40} y={1.5} z={30} w={12} d={12} wm={wm} trees={3} seed={31} />
      <Island x={-6} y={2.5} z={-46} w={20} d={12} wm={wm} trees={6} seed={41} />
      {Array.from({ length: 26 }, (_, i) => {
        const a = rand(i * 4.7) * Math.PI * 2;
        const r = 18 + rand(i * 2.9) * 70;
        return <mesh key={i} geometry={UNIT} material={i % 3 ? wm.rock : wm.rockDark} position={[Math.sin(a) * r, -1 + rand(i) * 1.5, Math.cos(a) * r]} rotation={[rand(i + 1) * 0.6, rand(i + 2) * 3, rand(i + 3) * 0.6]} scale={[2 + rand(i + 4) * 4, 1.5 + rand(i + 5) * 4, 2 + rand(i + 6) * 4]} castShadow />;
      })}
      {/* far mountains */}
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
        <Cloud key={i} x={x} y={y} z={z} s={s} t={t} m={m} seed={i} />
      ))}
      {/* players on the obby */}
      {[0, 1, 2, 3, 4].map((k) => {
        const p = playerState(t, k);
        return (
          <group key={k} position={p.pos} rotation={[0, p.yaw, 0]} scale={0.55}>
            <NpcFigure rig={p.rig} mats={npc[k % npc.length]} faceMat={npcFace} hair={k % 2} />
          </group>
        );
      })}
      {/* the dev in his own world, waving, then pointing up at the CTA */}
      <group position={[START.x, START.y + 0.25, START.z]} rotation={[0, START_A + 0.3, 0]} scale={0.62}>
        <LeoFigure rig={heroWorld(t)} m={leoMats} faceMat={heroFace} />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------- scene */

export function Scene({ t }: { t: number }) {
  const m = useMaterials();
  const f = Math.min(MOUTH.length - 1, Math.max(0, Math.round(t * FPS)));
  const open = q(MOUTH[f], 2) * 0.9;
  const bp = (t + 0.7) % 2.9;
  const blink = bp < 0.12 ? 1 : 0;
  const inRoom = t < T_UI + 0.3;
  const room = heroRoom(t);
  const heroFace = useFace(open, blink, inRoom ? room.brow : 0.3);
  const npcFace = useMemo(() => {
    const tex = canvasTexture(256, (g, s) => drawFace(g, s, 0.4, 0, 0.6));
    return new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  }, []);
  return (
    <>
      <Camera t={t} />
      <hemisphereLight args={[new THREE.Color("#e3f0ff"), new THREE.Color("#7c86c8"), inRoom ? 0.55 : 1.1]} />
      <directionalLight position={inRoom ? [-6, 18, 10] : [WORLD.x - 40, 60, 50]} intensity={inRoom ? 1.0 : 2.4} color="#fff4e0" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60} shadow-camera-far={220} shadow-bias={-0.0004} />
      {inRoom && <fog attach="fog" args={[new THREE.Color("#e9dcc8"), 40, 90]} />}
      {!inRoom && <fog attach="fog" args={[new THREE.Color("#ffd2b0"), 90, 330]} />}
      {inRoom && (
        <>
          <Room t={t} />
          <group position={HERO} rotation={[0, room.yaw, 0]}>
            <LeoFigure rig={room.rig} m={m} faceMat={heroFace} />
          </group>
        </>
      )}
      {t >= T_WORLD - 0.1 && <World t={t} heroFace={heroFace} npcFace={npcFace} leoMats={m} />}
    </>
  );
}

const DPR = 1;

export function HowToStage({ t, width = W, height = H }: { t: number; width?: number; height?: number }) {
  return (
    <ThreeCanvas width={width} height={height} shadows="soft" dpr={DPR} flat gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ position: [0, 5, 20], fov: 44, near: 0.1, far: 1200 }}>
      <Scene t={t} />
    </ThreeCanvas>
  );
}

/** Preview composition: the raw 3D stage at the current frame. */
export function HowTo3D() {
  const frame = useCurrentFrame();
  return <HowToStage t={frame / FPS} />;
}
