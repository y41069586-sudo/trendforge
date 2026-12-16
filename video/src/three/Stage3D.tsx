/**
 * 3D stage for the "3 things" video. A complete R15-style blocky avatar of our
 * own design (hoodie with the Risebrick brick, jeans, sneakers, hair,
 * headphones) drops in from the sky, lands behind a white desk with a laptop
 * and talks: the mouth follows the voiceover loudness (mouth.json), head and
 * arms gesture on the voiceover's beats. Around him an own block world:
 * tiled baseplate, sky with block clouds, a crowd of block figures cheering
 * around a lime tower that rises. On "Change everything else" the world
 * rebuilds itself into a space world.
 *
 * Own shapes only: no Roblox meshes, textures or logos.
 */
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Easing, interpolate, spring } from "remotion";
import MOUTH from "./mouth.json";
import {
  CUT_CROWD,
  CUT_MED3,
  FPS,
  T_17,
  T_18K,
  T_AI,
  T_CHANGE,
  T_CLIMB,
  T_FAST,
  T_ITEMS,
  T_NEXT,
  T_NOW,
  T_PEAKS,
  T_RISING,
  T_JOIN,
  T_KEEP,
  T_NAME,
  T_ONE,
  T_RB,
  T_SHIP,
  T_THREE,
  T_TREND,
  T_TWO,
  T_URL,
  T_WORLD,
  T_YOU,
} from "./timing";

const W = 1080;
const H = 1920;

/* ---------------------------------------------------------------- helpers */

export const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INOUT = Easing.bezier(0.65, 0, 0.35, 1);
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const ez = (t: number, a: number, b: number, fn = OUT) => interpolate(t, [a, b], [0, 1], { ...clampOpts, easing: fn });
const ezio = (t: number, a: number, b: number) => ez(t, a, b, INOUT);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const spr = (t: number, at: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  t < at ? 0 : spring({ frame: (t - at) * FPS, fps: FPS, config: { damping: 14, stiffness: 160, mass: 1, ...cfg } });

const mouthAt = (t: number) => {
  const i = Math.max(0, Math.min(MOUTH.length - 1, Math.round(t * FPS)));
  let sum = 0;
  let wsum = 0;
  for (let k = -3; k <= 3; k++) {
    const wgt = 4 - Math.abs(k);
    sum += MOUTH[Math.max(0, Math.min(MOUTH.length - 1, i + k))] * wgt;
    wsum += wgt;
  }
  return sum / wsum;
};

/** Drop-in at the start: falls from the sky, lands at LAND s. */
const LAND = 0.42;

/* ------------------------------------------------------------------ poses */

interface Pose {
  lSx: number; // screen-left arm (character's right): shoulder pitch (- = forward/up)
  lSz: number; // shoulder roll (- = out)
  lE: number; // elbow (- = forearm forward)
  rSx: number;
  rSz: number; // (+ = out)
  rE: number;
  yaw: number;
  hY: number;
  hZ: number;
  type?: number; // 1 = hands on the keyboard (typing taps)
}

const P = {
  fall: { lSx: -2.6, lSz: -0.5, lE: -0.2, rSx: -2.6, rSz: 0.5, rE: -0.2, yaw: 0, hY: 0, hZ: 0 },
  talk: { lSx: -0.55, lSz: -0.2, lE: -1.05, rSx: -0.45, rSz: 0.22, rE: -0.8, yaw: 0, hY: 0, hZ: 0.04 },
  present: { lSx: -0.9, lSz: -0.65, lE: -0.7, rSx: -0.9, rSz: 0.65, rE: -0.7, yaw: 0, hY: 0, hZ: 0 },
  raise: { lSx: -0.5, lSz: -0.2, lE: -1.05, rSx: -2.75, rSz: 0.18, rE: -0.15, yaw: 0, hY: 0, hZ: -0.06 },
  type: { lSx: -0.75, lSz: 0.08, lE: -0.75, rSx: -0.75, rSz: -0.08, rE: -0.75, yaw: 0, hY: 0, hZ: 0, type: 1 },
  keep: { lSx: -1.45, lSz: -0.15, lE: -0.3, rSx: -0.45, rSz: 0.2, rE: -0.9, yaw: -0.12, hY: -0.1, hZ: 0 },
  sweep: { lSx: -2.0, lSz: -0.95, lE: -0.2, rSx: -2.0, rSz: 0.95, rE: -0.2, yaw: 0, hY: 0, hZ: 0 },
  punch: { lSx: -0.5, lSz: -0.1, lE: -1.6, rSx: -1.55, rSz: 0.05, rE: -0.02, yaw: -0.18, hY: 0.05, hZ: 0 },
  climb: { lSx: -0.5, lSz: -0.2, lE: -1.05, rSx: -2.35, rSz: 0.8, rE: -0.05, yaw: 0.1, hY: 0.2, hZ: -0.1 },
  count: { lSx: -0.5, lSz: -0.15, lE: -1.05, rSx: -1.3, rSz: 0.3, rE: -0.55, yaw: 0, hY: 0, hZ: 0.04 },
  pointCam: { lSx: -0.45, lSz: -0.15, lE: -0.9, rSx: -1.5, rSz: 0.12, rE: -0.05, yaw: 0, hY: 0, hZ: 0 },
  cheer: { lSx: -2.95, lSz: -0.45, lE: -0.25, rSx: -2.95, rSz: 0.45, rE: -0.25, yaw: 0, hY: 0, hZ: 0 },
} satisfies Record<string, Pose>;

const POSES: [number, Pose][] = [
  [0, P.fall],
  [LAND, P.talk],
  [T_17 - 0.08, P.count],
  [T_18K - 0.08, P.present],
  [T_NOW, P.talk],
  [T_NEXT, P.pointCam],
  [T_NEXT + 1.0, P.talk],
  [T_ONE - 0.08, P.raise],
  [CUT_CROWD, P.talk],
  [T_PEAKS - 0.1, P.count],
  [T_TWO - 0.08, P.raise],
  [T_KEEP + 0.2, P.keep],
  [T_CHANGE - 0.1, P.sweep],
  [T_WORLD - 0.05, P.count],
  [T_ITEMS + 0.5, P.talk],
  [T_THREE - 0.08, P.raise],
  [T_FAST - 0.1, P.punch],
  [CUT_MED3, P.type],
  [T_RB - 0.08, P.present],
  [T_TREND, P.count],
  [T_AI, P.present],
  [T_JOIN - 0.1, P.pointCam],
  [T_URL - 0.05, P.cheer],
];

function poseAt(t: number): Pose {
  let i = 0;
  while (i + 1 < POSES.length && t >= POSES[i + 1][0]) i++;
  const [at, to] = POSES[i];
  const from = i > 0 ? POSES[i - 1][1] : to;
  const p = ezio(t, at, at + 0.42);
  const keys = ["lSx", "lSz", "lE", "rSx", "rSz", "rE", "yaw", "hY", "hZ", "type"] as const;
  const out = {} as Pose;
  keys.forEach((k) => (out[k] = lerp(from[k] ?? 0, to[k] ?? 0, p)));
  return out;
}

const NODS = [T_17, T_18K, T_NEXT + 1.0, T_ONE, T_RISING, T_TWO, T_CHANGE, T_WORLD, T_NAME, T_ITEMS, T_THREE, T_FAST, T_CLIMB, T_TREND, T_YOU, T_AI, T_URL];

/* ----------------------------------------------------------------- camera */

interface Shot {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}
const SHOT = {
  med: { pos: [0, 6.3, 15.5], look: [0, 5.0, 0], fov: 38 },
  close: { pos: [0, 6.2, 9.2], look: [0, 5.2, 0], fov: 38 },
  crowd: { pos: [-0.9, 5.4, -2.0], look: [-5.0, 2.4, -15], fov: 50 },
  rocket: { pos: [0.9, 5.2, -2.0], look: [5.5, 3.0, -15], fov: 50 },
  launch: { pos: [1.2, 2.6, -3.0], look: [5.5, 5.5, -15], fov: 58 },
  wide: { pos: [0, 6.8, 21], look: [0, 5.0, -4], fov: 44 },
  med2: { pos: [-2.6, 6.2, 14.5], look: [0, 5.0, 0], fov: 38 },
} satisfies Record<string, Shot>;

/** [time, shot]: hard cuts like the reference, each shot slowly pushes in. */
const CAMERA: [number, Shot][] = [
  [0, SHOT.med],
  [T_18K - 0.04, SHOT.close],
  [T_NEXT, SHOT.med2],
  [T_ONE, SHOT.close],
  [CUT_CROWD, SHOT.crowd],
  [T_TWO, SHOT.rocket],
  [T_CHANGE, SHOT.wide],
  [T_WORLD, SHOT.med],
  [T_THREE, SHOT.close],
  [T_SHIP - 0.05, SHOT.launch],
  [CUT_MED3, SHOT.med],
  [T_RB, SHOT.med2],
  [T_JOIN, SHOT.close],
];

const PUNCH = [T_17, T_18K, T_FAST, T_URL];

function Camera({ t }: { t: number }) {
  const { camera } = useThree();
  useLayoutEffect(() => {
    let i = 0;
    while (i + 1 < CAMERA.length && t >= CAMERA[i + 1][0]) i++;
    const [at, s] = CAMERA[i];
    const push = 1 - 0.07 * ez(t, at, at + 5, INOUT);
    const dx = Math.sin(t * 0.5) * 0.02;
    const dy = Math.cos(t * 0.6) * 0.012;
    const [px, py, pz] = s.pos;
    const [lx, ly, lz] = s.look;
    camera.position.set(lx + (px - lx) * push + dx, ly + (py - ly) * push + dy, lz + (pz - lz) * push);
    camera.lookAt(lx + dx * 0.4, ly, lz);
    const cam = camera as THREE.PerspectiveCamera;
    // zoom punch on stressed words: quick in, slow out
    const punch = PUNCH.reduce((a, p) => a + (t >= p - 0.02 ? ez(t, p - 0.02, p + 0.08) * (1 - ez(t, p + 0.12, p + 0.7)) : 0), 0);
    cam.fov = s.fov * (1 - 0.09 * Math.min(1, punch));
    cam.updateProjectionMatrix();
  }, [camera, t]);
  return null;
}

/* --------------------------------------------------------------- textures */

export function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat?: number) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  draw(c.getContext("2d")!, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
  }
  return tex;
}

/** Baseplate tile: rounded-square stud outline with a soft bevel. */
export function tileTexture(repeat: number) {
  return canvasTexture(
    128,
    (g, s) => {
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, s, s);
      const box = (x: number, y: number, w: number, h: number) => {
        g.beginPath();
        g.roundRect(x, y, w, h, 22);
      };
      g.lineWidth = 7;
      g.strokeStyle = "rgba(0,0,0,0.13)";
      box(26, 30, 76, 76);
      g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.8)";
      g.lineWidth = 5;
      box(24, 24, 76, 76);
      g.stroke();
    },
    repeat,
  );
}

export function drawFace(g: CanvasRenderingContext2D, s: number, open: number, blink: number, brow: number) {
  g.clearRect(0, 0, s, s);
  const k = s / 256;
  g.save();
  g.scale(k, k);
  g.strokeStyle = "#2a1a10";
  g.lineCap = "round";
  g.lineWidth = 9;
  for (const x of [84, 172]) {
    g.beginPath();
    g.moveTo(x - 20, 76 - brow * 10 + (x < 128 ? 3 : 0));
    g.lineTo(x + 20, 76 - brow * 10 + (x < 128 ? 0 : 3));
    g.stroke();
  }
  const eyeH = lerp(44, 5, blink);
  for (const x of [84, 172]) {
    g.fillStyle = "#14100e";
    g.beginPath();
    g.ellipse(x, 112, 15, eyeH / 2, 0, 0, Math.PI * 2);
    g.fill();
    if (blink < 0.5) {
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x - 5, 103, 5.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  if (open < 0.08) {
    g.strokeStyle = "#2a120e";
    g.lineWidth = 8;
    g.beginPath();
    g.arc(128, 160, 34, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
  } else {
    const mw = lerp(52, 64, open);
    const mh = lerp(10, 50, open);
    const y = 168;
    g.fillStyle = "#3b0f12";
    g.beginPath();
    g.roundRect(128 - mw / 2, y - mh / 2, mw, mh, Math.min(mh / 2, 22));
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = "#f4f1ea";
    g.fillRect(128 - mw / 2, y - mh / 2, mw, Math.min(10, mh * 0.28));
    g.fillStyle = "#d6646c";
    g.beginPath();
    g.ellipse(128, y + mh / 2, mw * 0.32, mh * 0.32, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.restore();
}

/* -------------------------------------------------------------- materials */

export function useMaterials() {
  return useMemo(() => {
    const m = (color: string, rough = 0.55, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
    return {
      skin: m("#f2c38f", 0.5),
      hoodie: m("#1b1e23", 0.75),
      hoodieDark: m("#121417", 0.8),
      hoodieLight: m("#2a2f36", 0.75),
      jeans: m("#3d4f6e", 0.8),
      jeansDark: m("#2f3d56", 0.8),
      shoe: m("#f2f4f6", 0.45),
      sole: m("#a6ff4d", 0.5),
      hair: m("#4a2c1a", 0.65),
      hairDark: m("#38200f", 0.65),
      lime: m("#a6ff4d", 0.45, { emissive: new THREE.Color("#3a7a10"), emissiveIntensity: 0.25 }),
      cord: m("#e9ecef", 0.6),
      phones: m("#0f1114", 0.35),
      desk: m("#f6f7fb", 0.6),
      deskEdge: m("#e2e6f0", 0.6),
      laptop: m("#2a2f38", 0.4),
      laptopDark: m("#1c2027", 0.4),
      platform: m("#4fc25a", 0.6),
      platformEdge: m("#3a9a46", 0.6),
      cloud: m("#ffffff", 1, { emissive: new THREE.Color("#e8f2ff"), emissiveIntensity: 0.62 }),
      crystal: m("#a6ff4d", 0.25, { emissive: new THREE.Color("#7fff2a"), emissiveIntensity: 0.9, transparent: true, opacity: 0.92 }),
      rock: m("#4a4560", 0.85),
      rockDark: m("#34304a", 0.85),
      planet: m("#7d5ad6", 0.7, { emissive: new THREE.Color("#2b1a66"), emissiveIntensity: 0.4 }),
      ring: m("#c9b8ff", 0.6, { transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
    };
  }, []);
}
export type Mats = ReturnType<typeof useMaterials>;

export const rb = (w: number, h: number, d: number, r = 0.08) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
export const UNIT = rb(1, 1, 1, 0.06);

/* ---------------------------------------------------------------- avatar */

export function useAvatarGeo() {
  return useMemo(
    () => ({
      head: rb(1.28, 1.24, 1.24, 0.3),
      upperTorso: rb(2.05, 1.6, 1.05, 0.12),
      lowerTorso: rb(1.95, 0.5, 1.0, 0.1),
      pocket: rb(1.25, 0.42, 0.08, 0.04),
      hoodCollar: rb(1.75, 0.34, 1.2, 0.14),
      hoodBack: rb(1.65, 1.05, 0.36, 0.14),
      upperArm: rb(0.96, 1.02, 0.96, 0.12),
      lowerArm: rb(0.92, 0.86, 0.92, 0.1),
      cuff: rb(0.98, 0.16, 0.98, 0.06),
      hand: rb(0.84, 0.44, 0.84, 0.16),
      upperLeg: rb(0.97, 0.9, 0.97, 0.1),
      lowerLeg: rb(0.92, 0.98, 0.92, 0.1),
      shoe: rb(0.98, 0.36, 1.2, 0.12),
      sole: rb(1.0, 0.08, 1.22, 0.03),
      hairCap: rb(1.42, 0.42, 1.36, 0.16),
      hairBack: rb(1.38, 0.95, 0.32, 0.12),
      hairSide: rb(0.22, 0.72, 1.1, 0.08),
      spike: rb(0.42, 0.42, 0.42, 0.1),
      fringe: rb(0.44, 0.3, 0.24, 0.08),
      cordG: rb(0.06, 0.5, 0.05, 0.02),
      logo: rb(0.52, 0.28, 0.07, 0.04),
      stud: new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16),
      phoneCup: new THREE.CylinderGeometry(0.26, 0.26, 0.18, 24),
      phoneBand: new THREE.TorusGeometry(0.82, 0.07, 10, 40, Math.PI * 1.15),
    }),
    [],
  );
}

function Avatar({ t, m }: { t: number; m: Mats }) {
  const geo = useAvatarGeo();
  const face = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return {
      c,
      tex,
      mat: new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }),
    };
  }, []);

  const open = mouthAt(t);
  const blinkPhase = (t + 0.7) % 3.4;
  const blink = blinkPhase < 0.14 ? Math.sin((blinkPhase / 0.14) * Math.PI) : 0;
  const brow = Math.max(0, ...NODS.map((n) => (t >= n - 0.05 && t < n + 0.6 ? 1 - ez(t, n + 0.15, n + 0.6) : 0)));

  useLayoutEffect(() => {
    drawFace(face.c.getContext("2d")!, 512, open, blink, brow);
    face.tex.needsUpdate = true;
  }, [face, open, blink, brow]);

  const p = poseAt(t);
  const talkWave = Math.sin(t * 7.3) * open * (1 - (p.type ?? 0));
  const nod = NODS.reduce((acc, n) => acc + (t >= n - 0.06 ? 0.13 * Math.sin(Math.min(1, (t - n + 0.06) / 0.35) * Math.PI) : 0), 0);
  const headX = nod + 0.04 * Math.sin(t * 1.3) - 0.05 * open + 0.1 * (p.type ?? 0);
  const headY = p.hY + 0.06 * Math.sin(t * 0.8);
  const breathe = 1 + 0.012 * Math.sin(t * 2.4);
  const sway = 0.03 * Math.sin(t * 1.1);

  // Drop-in from the sky + landing squash
  const fallP = ez(t, 0, LAND, Easing.in(Easing.quad));
  const dropY = t < LAND ? lerp(14, 0, fallP) : 0;
  const squash = t >= LAND ? 1 - 0.14 * Math.cos((t - LAND) * 16) * Math.exp(-(t - LAND) * 6) : 1.06;
  // Hop on the URL
  const hopY = t >= T_URL - 0.05 ? Math.max(0, Math.sin(Math.min(1, (t - T_URL + 0.05) / 0.45) * Math.PI)) * 0.55 : 0;

  const lE = p.lE + 0.18 * talkWave;
  const rE = p.rE - 0.14 * talkWave;

  return (
    <group position={[0, dropY + hopY, 0]} rotation={[0, p.yaw + sway, 0]} scale={[2 - squash, squash, 2 - squash]}>
      {[-0.5, 0.5].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh geometry={geo.shoe} material={m.shoe} position={[0, 0.2, 0.07]} castShadow receiveShadow />
          <mesh geometry={geo.sole} material={m.sole} position={[0, 0.05, 0.07]} castShadow />
          <mesh geometry={geo.lowerLeg} material={m.jeans} position={[0, 0.86, 0]} castShadow receiveShadow />
          <mesh geometry={geo.upperLeg} material={m.jeansDark} position={[0, 1.78, 0]} castShadow receiveShadow />
        </group>
      ))}
      <group position={[0, 2.22, 0]} scale={[1, breathe, 1]}>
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
        <mesh
          geometry={geo.phoneBand}
          material={m.phones}
          position={[0, 2.12, 0.05]}
          rotation={[-Math.PI / 2 + 0.25, 0, Math.PI * 1.43]}
          castShadow
        />
        {[-0.82, 0.82].map((x) => (
          <group key={x} position={[x, 2.05, 0.25]} rotation={[0, 0, Math.PI / 2]}>
            <mesh geometry={geo.phoneCup} material={m.phones} castShadow />
            <mesh geometry={geo.stud} material={m.lime} position={[0, x > 0 ? 0.1 : -0.1, 0]} scale={[2.6, 1, 2.6]} />
          </group>
        ))}
      </group>
      {(
        [
          [-1.52, p.lSx, p.lSz, lE, 0],
          [1.52, p.rSx, p.rSz, rE, 1],
        ] as const
      ).map(([x, sx, sz, e, k]) => {
        const tap = (p.type ?? 0) * 0.03 * Math.sin(t * 9 + k * Math.PI);
        return (
          <group key={x} position={[x, 4.02, 0]} rotation={[sx + tap, 0, sz]}>
            <mesh geometry={geo.upperArm} material={m.hoodie} position={[0, -0.46, 0]} castShadow receiveShadow />
            <group position={[0, -0.95, 0]} rotation={[e, 0, 0]}>
              <mesh geometry={geo.lowerArm} material={m.hoodie} position={[0, -0.42, 0]} castShadow receiveShadow />
              <mesh geometry={geo.cuff} material={m.hoodieLight} position={[0, -0.82, 0]} castShadow />
              <mesh geometry={geo.hand} material={m.skin} position={[0, -1.1, 0]} castShadow receiveShadow />
            </group>
          </group>
        );
      })}
      <group position={[0, 4.42, 0]} rotation={[headX, headY, p.hZ]}>
        <mesh geometry={geo.head} material={m.skin} position={[0, 0.66, 0]} castShadow receiveShadow />
        <mesh material={face.mat} position={[0, 0.62, 0.625]}>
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
  );
}

/* ----------------------------------------------------- crowd (block NPCs) */

export const NPC_LOOKS: { shirt: string; pants: string; skin: string; hair?: string }[] = [
  { shirt: "#ff6b5e", pants: "#2f3d56", skin: "#f2c38f", hair: "#2b1a10" },
  { shirt: "#ffd23f", pants: "#3a7d44", skin: "#e0a872" },
  { shirt: "#7c5cff", pants: "#22252b", skin: "#f6d3a8", hair: "#e9c46a" },
  { shirt: "#2ec4b6", pants: "#3d4f6e", skin: "#c68b59", hair: "#1b1b1b" },
  { shirt: "#ff8fc7", pants: "#2a2f38", skin: "#f2c38f" },
  { shirt: "#a6ff4d", pants: "#2f3d56", skin: "#e8b98a", hair: "#4a2c1a" },
  { shirt: "#4d9bff", pants: "#22252b", skin: "#f6d3a8" },
  { shirt: "#ff9f40", pants: "#3a7d44", skin: "#8d5a3b", hair: "#1b1b1b" },
];

function useNpcFace() {
  return useMemo(() => {
    const tex = canvasTexture(256, (g, s) => drawFace(g, s, 0, 0, 0));
    return new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  }, []);
}

function Npc({ t, i, x, z, ry, faceMat }: { t: number; i: number; x: number; z: number; ry: number; faceMat: THREE.Material }) {
  const look = NPC_LOOKS[i % NPC_LOOKS.length];
  const mats = useMemo(
    () => ({
      shirt: new THREE.MeshStandardMaterial({ color: look.shirt, roughness: 0.6 }),
      pants: new THREE.MeshStandardMaterial({ color: look.pants, roughness: 0.7 }),
      skin: new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.5 }),
      hair: new THREE.MeshStandardMaterial({ color: look.hair ?? look.pants, roughness: 0.65 }),
    }),
    [look],
  );
  const ph = i * 1.7;
  const cheer = 0.5 + 0.5 * Math.sin(t * 4.2 + ph);
  const bounce = (0.5 + 0.5 * Math.sin(t * 4.2 + ph)) * 0.22;
  return (
    <group position={[x, bounce, z]} rotation={[0, ry, 0]}>
      {[-0.5, 0.5].map((lx) => (
        <mesh key={lx} geometry={UNIT} material={mats.pants} position={[lx, 1, 0]} scale={[0.97, 2, 0.97]} castShadow />
      ))}
      <mesh geometry={UNIT} material={mats.shirt} position={[0, 3, 0]} scale={[2, 2, 1]} castShadow />
      {[-1.5, 1.5].map((ax, k) => (
        <group key={ax} position={[ax, 3.9, 0]} rotation={[k ? lerp(-2.2, -2.9, cheer) : lerp(-2.9, -2.2, cheer), 0, ax > 0 ? 0.25 : -0.25]}>
          <mesh geometry={UNIT} material={mats.shirt} position={[0, -0.55, 0]} scale={[0.97, 1.1, 0.97]} castShadow />
          <mesh geometry={UNIT} material={mats.skin} position={[0, -1.45, 0]} scale={[0.95, 0.75, 0.95]} castShadow />
        </group>
      ))}
      <mesh geometry={UNIT} material={mats.skin} position={[0, 4.62, 0]} scale={[1.2, 1.2, 1.2]} castShadow />
      <mesh material={faceMat} position={[0, 4.6, 0.605]}>
        <planeGeometry args={[1.05, 1.05]} />
      </mesh>
      {look.hair && <mesh geometry={UNIT} material={mats.hair} position={[0, 5.3, -0.08]} scale={[1.3, 0.34, 1.32]} castShadow />}
    </group>
  );
}

/* ------------------------------------------------------------------ world */

function Sky({ space }: { space: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
        vertexShader:
          "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader:
          "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.6 + 0.1, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.7)), 1.0); }",
      }),
    [],
  );
  mat.uniforms.top.value.set("#1677f2").lerp(new THREE.Color("#0b0820"), space);
  mat.uniforms.bottom.value.set("#cdeeff").lerp(new THREE.Color("#3a2470"), space);
  return (
    <mesh material={mat}>
      <sphereGeometry args={[300, 32, 16]} />
    </mesh>
  );
}

function Stars({ space }: { space: number }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pts: number[] = [];
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      const th = r() * Math.PI * 2;
      const ph = r() * 1.3;
      pts.push(Math.cos(th) * Math.cos(ph) * 250, Math.sin(ph) * 250 + 5, Math.sin(th) * Math.cos(ph) * 250);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  if (space <= 0) return null;
  return (
    <points geometry={geo}>
      <pointsMaterial color="#ffffff" size={1.3} sizeAttenuation={false} transparent opacity={space} depthWrite={false} />
    </points>
  );
}

const PUFF = new THREE.SphereGeometry(1, 28, 18);
/** Soft cumulus cloud: overlapping spheres with a flattened base. */
export function Cloud({ x, y, z, s, t, m, seed = 0 }: { x: number; y: number; z: number; s: number; t: number; m: Mats; seed?: number }) {
  const parts: [number, number, number, number][] = [
    [0, 0.6, 0, 3.4],
    [3.6, 0.2, 0.4, 2.7],
    [-3.7, 0.1, -0.2, 2.6],
    [1.6, 2.2, 0, 2.6],
    [-1.6, 1.8, 0.3, 2.3],
    [6.4, -0.4, 0, 1.8],
    [-6.2, -0.5, 0.2, 1.7],
  ];
  return (
    <group position={[x + t * 0.35, y, z]} scale={[s, s * 0.82, s]} rotation={[0, seed, 0]}>
      {parts.map(([px, py, pz, r], i) => (
        <mesh key={i} geometry={PUFF} material={m.cloud} position={[px, py, pz]} scale={[r, r * 0.86, r]} />
      ))}
      <mesh geometry={PUFF} material={m.cloud} position={[0, -0.6, 0]} scale={[8, 1.2, 3]} />
    </group>
  );
}

/** Green platform with a lime brick tower that rises: the "trend" in the world. */
function TrendPlatform({ t, m, faceMat, space }: { t: number; m: Mats; faceMat: THREE.Material; space: number }) {
  const disc = useMemo(() => new THREE.CylinderGeometry(4.2, 4.2, 0.5, 48), []);
  const edge = useMemo(() => new THREE.CylinderGeometry(4.35, 4.35, 0.3, 48), []);
  const grow = (i: number) => ez(t, CUT_CROWD + 0.15 + i * 0.22, CUT_CROWD + 1.0 + i * 0.22);
  const heights = [1.6, 3.0, 4.6, 6.6];
  const crowd: [number, number, number][] = [
    [-3.1, 1.2, 0.9],
    [-2.2, 2.9, 0.4],
    [-0.2, 3.5, 0],
    [2.4, 2.7, -0.5],
    [3.2, 0.8, -1.1],
    [-3.4, -1.6, 1.6],
    [3.3, -1.8, -1.6],
  ];
  return (
    <group position={[-5, 0, -15]}>
      <mesh geometry={edge} material={m.platformEdge} position={[0, 0.15, 0]} receiveShadow visible={space < 0.5} />
      <mesh geometry={disc} material={space > 0.5 ? m.rockDark : m.platform} position={[0, 0.45, 0]} castShadow receiveShadow />
      {heights.map((h, i) => {
        const hh = Math.max(0.05, h * lerp(0.08, 1, grow(i)));
        return (
          <mesh key={i} geometry={UNIT} material={m.lime} position={[-1.6 + i * 1.05, 0.7 + hh / 2, -1.6]} scale={[0.9, hh, 0.9]} castShadow receiveShadow />
        );
      })}
      {crowd.map(([x, z, ry], i) => (
        <group key={i} scale={0.62} position={[x, 0.7, z]}>
          <Npc t={t} i={i} x={0} z={0} ry={ry} faceMat={faceMat} />
        </group>
      ))}
    </group>
  );
}

const SPACE_PROPS: { kind: "crystal" | "rock"; x: number; z: number; s: number; ry: number }[] = [
  { kind: "crystal", x: -5.5, z: -3, s: 1.2, ry: 0.4 },
  { kind: "rock", x: 5.2, z: -4, s: 1.6, ry: 0.2 },
  { kind: "crystal", x: 6, z: -10, s: 1.8, ry: -0.3 },
  { kind: "rock", x: -8.5, z: -14, s: 2.2, ry: 0.7 },
  { kind: "crystal", x: 1, z: -16, s: 2.4, ry: 0.1 },
  { kind: "crystal", x: 4, z: -22, s: 2.8, ry: -0.6 },
  { kind: "rock", x: 10, z: -18, s: 2.6, ry: 0.3 },
  { kind: "crystal", x: -11, z: -24, s: 3, ry: 0.5 },
];

function SpaceProps({ t, m }: { t: number; m: Mats }) {
  if (t < T_CHANGE) return null;
  return (
    <>
      {SPACE_PROPS.map((p, i) => {
        const at = T_CHANGE + 0.15 + i * 0.13;
        if (t < at) return null;
        const land = spr(t, at, { damping: 11, stiffness: 140 });
        const y = lerp(26, 0, Math.min(1.05, land));
        return (
          <group key={i} position={[p.x, y, p.z]} rotation={[0, p.ry, 0]} scale={p.s}>
            {p.kind === "crystal" ? (
              <>
                <mesh geometry={UNIT} material={m.crystal} position={[0, 1.2, 0]} scale={[0.6, 2.4, 0.6]} rotation={[0, 0, 0.12]} castShadow />
                <mesh geometry={UNIT} material={m.crystal} position={[0.55, 0.8, 0.2]} scale={[0.45, 1.6, 0.45]} rotation={[0.2, 0, -0.4]} castShadow />
                <mesh geometry={UNIT} material={m.crystal} position={[-0.5, 0.6, -0.1]} scale={[0.4, 1.2, 0.4]} rotation={[-0.1, 0, 0.45]} castShadow />
                <mesh geometry={UNIT} material={m.rockDark} position={[0, 0.2, 0]} scale={[1.6, 0.4, 1.3]} castShadow receiveShadow />
              </>
            ) : (
              <>
                <mesh geometry={UNIT} material={m.rock} position={[0, 0.6, 0]} scale={[1.6, 1.2, 1.4]} castShadow receiveShadow />
                <mesh geometry={UNIT} material={m.rockDark} position={[0.5, 1.4, 0.1]} scale={[0.9, 0.8, 0.9]} castShadow receiveShadow />
              </>
            )}
          </group>
        );
      })}
    </>
  );
}

/** Second platform: a block rocket builds itself on "Your own twist" and launches on "fast". */
function RocketPlatform({ t, m, space }: { t: number; m: Mats; space: number }) {
  const g = useMemo(
    () => ({
      disc: new THREE.CylinderGeometry(4.0, 4.0, 0.5, 48),
      edge: new THREE.CylinderGeometry(4.15, 4.15, 0.3, 48),
      engine: rb(1.4, 0.6, 1.4, 0.1),
      bodyLow: rb(1.7, 1.8, 1.7, 0.16),
      band: rb(1.78, 0.32, 1.78, 0.1),
      bodyUp: rb(1.5, 1.6, 1.5, 0.16),
      nose: rb(1.05, 0.8, 1.05, 0.2),
      stud: new THREE.CylinderGeometry(0.26, 0.26, 0.22, 20),
      window: new THREE.CylinderGeometry(0.38, 0.38, 0.1, 28),
      fin: rb(0.28, 1.3, 0.95, 0.06),
      flame: new THREE.ConeGeometry(0.62, 2.2, 20),
      puff: new THREE.SphereGeometry(1, 18, 12),
    }),
    [],
  );
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4f6fb", roughness: 0.45 }), []);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7fd3ff", roughness: 0.15, emissive: new THREE.Color("#2a7fb8"), emissiveIntensity: 0.4 }), []);
  const flameMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#c8ff7a", transparent: true, opacity: 0.9 }), []);
  const smoke = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true }), []);

  // build: parts drop in one after another
  const B0 = T_TWO + 0.12;
  const drop = (k: number) => {
    const at = B0 + k * 0.16;
    if (t < at) return null;
    return lerp(7, 0, Math.min(1.04, spr(t, at, { damping: 12, stiffness: 220 })));
  };
  // launch
  const L = T_FAST - 0.12;
  const lt = Math.max(0, t - L);
  const rise = t >= L ? 0.5 * 34 * lt * lt + 2.5 * lt : 0;
  const rumble = t >= L - 0.35 && t < L + 0.2 ? Math.sin(t * 90) * 0.05 : 0;
  const flame = t >= L - 0.3 ? 0.75 + 0.25 * Math.sin(t * 60) : 0;
  const parts: [THREE.BufferGeometry, THREE.Material, [number, number, number], [number, number, number]?][] = [
    [g.engine, m.laptopDark, [0, 1.0, 0]],
    [g.bodyLow, white, [0, 2.2, 0]],
    [g.band, m.lime, [0, 3.2, 0]],
    [g.bodyUp, white, [0, 4.15, 0]],
    [g.nose, m.lime, [0, 5.35, 0]],
  ];
  const plat = space > 0.5 ? m.rockDark : m.platform;
  return (
    <group position={[5.5, 0, -15]}>
      <mesh geometry={g.edge} material={m.platformEdge} position={[0, 0.15, 0]} receiveShadow visible={space < 0.5} />
      <mesh geometry={g.disc} material={plat} position={[0, 0.45, 0]} castShadow receiveShadow />
      <group position={[rumble, rise, 0]}>
        {parts.map(([geo, mat, pos], k) => {
          const d = drop(k);
          if (d === null) return null;
          return <mesh key={k} geometry={geo} material={mat} position={[pos[0], pos[1] + d, pos[2]]} castShadow receiveShadow />;
        })}
        {drop(5) !== null && (
          <>
            <mesh geometry={g.stud} material={m.lime} position={[0, 5.86 + (drop(5) ?? 0), 0]} castShadow />
            <mesh geometry={g.window} material={glass} position={[0, 4.25 + (drop(5) ?? 0), 0.76]} rotation={[Math.PI / 2, 0, 0]} />
          </>
        )}
        {[0, 1, 2, 3].map((k) => {
          const d = drop(6 + (k % 2));
          if (d === null) return null;
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          return <mesh key={k} geometry={g.fin} material={m.lime} position={[Math.sin(a) * 1.0, 1.45 + d, Math.cos(a) * 1.0]} rotation={[0, a, 0]} castShadow />;
        })}
        {flame > 0 && <mesh geometry={g.flame} material={flameMat} position={[0, -0.2, 0]} rotation={[Math.PI, 0, 0]} scale={[flame, flame * (1 + lt * 2), flame]} />}
      </group>
      {t >= L - 0.2 &&
        Array.from({ length: 10 }, (_, k) => {
          const a = (k / 10) * Math.PI * 2;
          const age = Math.max(0, t - (L - 0.2) - k * 0.03);
          const r = 1.0 + age * 3.2;
          const sz = 0.5 + age * 0.9;
          return (
            <mesh key={k} geometry={g.puff} material={smoke} position={[Math.cos(a) * r, 0.9 + age * 0.6, Math.sin(a) * r]} scale={sz} visible={age < 1.3 && t < CUT_MED3} />
          );
        })}
    </group>
  );
}

function Planet({ t, m }: { t: number; m: Mats }) {
  if (t < T_CHANGE + 0.5) return null;
  const p = spr(t, T_CHANGE + 0.5, { damping: 16, stiffness: 60 });
  return (
    <group position={[-30, lerp(-20, 46, Math.min(1, p)), -110]} rotation={[0.35, 0, 0.3]}>
      <mesh material={m.planet}>
        <sphereGeometry args={[16, 48, 32]} />
      </mesh>
      <mesh material={m.ring} rotation={[Math.PI / 2.3, 0, 0]}>
        <ringGeometry args={[21, 28, 64]} />
      </mesh>
    </group>
  );
}

function Floor({ space }: { space: number }) {
  const tex = useMemo(() => tileTexture(150), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), [tex]);
  mat.color.set("#9aa2ee").lerp(new THREE.Color("#2a2542"), space);
  return (
    <mesh material={mat} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[300, 300]} />
    </mesh>
  );
}

/** White desk block with a graphite laptop (lid faces the camera, lime brick on the back). */
export function Desk({ m }: { m: Mats }) {
  const geo = useMemo(
    () => ({
      lid: rb(2.3, 1.05, 0.09, 0.05),
      base: rb(2.3, 0.1, 1.4, 0.05),
      top: rb(7.5, 0.4, 2.8, 0.12),
      block: rb(7.3, 2.2, 2.6, 0.1),
      logo: rb(0.56, 0.3, 0.04, 0.04),
      stud: new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16),
    }),
    [],
  );
  return (
    <group position={[0, 0, 2.25]}>
      <mesh geometry={geo.block} material={m.deskEdge} position={[0, 1.1, 0]} castShadow receiveShadow />
      <mesh geometry={geo.top} material={m.desk} position={[0, 2.4, 0]} castShadow receiveShadow />
      <mesh geometry={geo.base} material={m.laptopDark} position={[0, 2.65, -0.3]} castShadow receiveShadow />
      <group position={[0, 2.68, 0.4]} rotation={[0.28, 0, 0]}>
        <mesh geometry={geo.lid} material={m.laptop} position={[0, 0.52, 0]} castShadow receiveShadow />
        <mesh geometry={geo.logo} material={m.lime} position={[0, 0.5, 0.065]} scale={0.8} />
        {[-0.11, 0.11].map((x) => (
          <mesh key={x} geometry={geo.stud} material={m.lime} position={[x, 0.64, 0.065]} rotation={[Math.PI / 2, 0, 0]} scale={0.8} />
        ))}
      </group>
    </group>
  );
}

function Scene({ t }: { t: number }) {
  const m = useMaterials();
  const faceMat = useNpcFace();
  const space = ez(t, T_CHANGE + 0.1, T_CHANGE + 1.5, INOUT);
  const fogColor = new THREE.Color("#bfe0ff").lerp(new THREE.Color("#2c1c5a"), space);
  const sunColor = new THREE.Color("#fff4e0").lerp(new THREE.Color("#c9d0ff"), space);
  return (
    <>
      <Camera t={t} />
      <fog attach="fog" args={[fogColor, 45, 160]} />
      <Sky space={space} />
      <Stars space={space} />
      <hemisphereLight
        args={[
          new THREE.Color("#e3f0ff").lerp(new THREE.Color("#a99cff"), space),
          new THREE.Color("#7c86c8").lerp(new THREE.Color("#3a2f5c"), space),
          lerp(1.3, 1.05, space),
        ]}
      />
      <directionalLight
        position={[6, 14, 10]}
        intensity={lerp(2.2, 1.9, space)}
        color={sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-bias={-0.0002}
        shadow-normalBias={0.03}
      />
      <directionalLight
        position={[-6, 8, -10]}
        intensity={lerp(0.9, 1.6, space)}
        color={new THREE.Color("#ffffff").lerp(new THREE.Color("#8fff5a"), space * 0.6)}
      />
      <Floor space={space} />
      <Avatar t={t} m={m} />
      <Desk m={m} />
      <TrendPlatform t={t} m={m} faceMat={faceMat} space={space} />
      <RocketPlatform t={t} m={m} space={space} />
      <group position={[13, 0, -24]} rotation={[0, -0.5, 0]}>
        {[0, 1, 2].map((i) => (
          <group key={i} scale={0.7}>
            <Npc t={t} i={i + 4} x={i * 2.6 - 2.6} z={i % 2} ry={-0.3} faceMat={faceMat} />
          </group>
        ))}
      </group>
      {(
        [
          [-24, 17, -80, 1.9],
          [22, 21, -105, 2.4],
          [2, 30, -140, 2.8],
          [-52, 22, -120, 2.4],
          [48, 14, -95, 2.0],
          [-10, 11, -60, 1.2],
        ] as const
      ).map(([x, y, z, s], i) => (
        <group key={i} visible={space < 0.98}>
          <Cloud x={x} y={y + space * 40} z={z} s={s} t={t} m={m} seed={i * 1.3} />
        </group>
      ))}
      <SpaceProps t={t} m={m} />
      <Planet t={t} m={m} />
    </>
  );
}

/** Supersampling: the scene renders at DPR× and the browser downsamples (clean edges). */
const DPR = 2;

export function Stage3D({ t }: { t: number }) {
  return (
    <ThreeCanvas
      width={W}
      height={H}
      shadows="soft"
      dpr={DPR}
      flat
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ position: [0, 5, 14], fov: 44, near: 0.1, far: 1000 }}
    >
      <Scene t={t} />
    </ThreeCanvas>
  );
}
