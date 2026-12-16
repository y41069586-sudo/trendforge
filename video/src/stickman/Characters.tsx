/**
 * The two characters of the stickman skit, both our own designs:
 *  - Stick: big round cream head with a black outline, lime hoodie with a
 *    white brick on the chest, black stick arms and legs.
 *  - Brick: an orange toy brick with a face, studs and stick arms and legs.
 * Outlines are inverted hulls (BackSide black shells), which Blender renders
 * through build_scene.py (backfacing mix). Faces are canvas textures redrawn
 * when the expression or the mouth changes.
 */
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { rb } from "../three/Stage3D";

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/* ------------------------------------------------------------------ rig */

export interface Arm {
  p: number; // shoulder pitch (- = forward / up)
  o: number; // roll away from the body
  e: number; // elbow (- = forearm forward)
}
export interface Leg {
  p: number; // hip pitch (- = forward)
  k: number; // knee (+ = shin back)
  o?: number; // spread
}
export interface Pose {
  la: Arm;
  ra: Arm;
  ll: Leg;
  rl: Leg;
  lean: number; // + = forward
  tilt: number;
  twist: number;
  hx: number; // head nod (+ = down)
  hy: number; // head turn
  hz: number; // head tilt
  bob: number;
  /** stretch: 1 = normal, <1 squash (landing), >1 stretch */
  sq?: number;
  /** keep feet on the floor (off when jumping / sitting) */
  plant?: boolean;
}

const A0: Arm = { p: 0.05, o: 0.16, e: -0.15 };
const L0: Leg = { p: 0, k: 0 };
export const STAND: Pose = { la: A0, ra: A0, ll: L0, rl: L0, lean: 0, tilt: 0, twist: 0, hx: 0, hy: 0, hz: 0, bob: 0, plant: true };

const mixArm = (a: Arm, b: Arm, k: number): Arm => ({ p: lerp(a.p, b.p, k), o: lerp(a.o, b.o, k), e: lerp(a.e, b.e, k) });
const mixLeg = (a: Leg, b: Leg, k: number): Leg => ({ p: lerp(a.p, b.p, k), k: lerp(a.k, b.k, k), o: lerp(a.o ?? 0, b.o ?? 0, k) });
export function mix(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  return {
    la: mixArm(a.la, b.la, k),
    ra: mixArm(a.ra, b.ra, k),
    ll: mixLeg(a.ll, b.ll, k),
    rl: mixLeg(a.rl, b.rl, k),
    lean: lerp(a.lean, b.lean, k),
    tilt: lerp(a.tilt, b.tilt, k),
    twist: lerp(a.twist, b.twist, k),
    hx: lerp(a.hx, b.hx, k),
    hy: lerp(a.hy, b.hy, k),
    hz: lerp(a.hz, b.hz, k),
    bob: lerp(a.bob, b.bob, k),
    sq: lerp(a.sq ?? 1, b.sq ?? 1, k),
    plant: k < 0.5 ? a.plant : b.plant,
  };
}

/** Run cycle: phase in cycles. */
export function runPose(ph: number, amt = 1): Pose {
  const s = Math.sin(ph * Math.PI * 2);
  const c = Math.cos(ph * Math.PI * 2);
  return {
    ...STAND,
    la: { p: s * 1.1 * amt, o: 0.25, e: -1.3 },
    ra: { p: -s * 1.1 * amt, o: 0.25, e: -1.3 },
    ll: { p: -s * 0.9 * amt, k: Math.max(0, c) * 1.4 * amt + 0.2 },
    rl: { p: s * 0.9 * amt, k: Math.max(0, -c) * 1.4 * amt + 0.2 },
    lean: 0.22 * amt,
    bob: Math.abs(c) * 0.18 * amt,
    hx: -0.05,
  };
}
export const JUMP: Pose = { ...STAND, la: { p: -2.6, o: 0.5, e: -0.4 }, ra: { p: -2.6, o: 0.5, e: -0.4 }, ll: { p: -0.9, k: 1.5 }, rl: { p: -0.3, k: 0.9 }, lean: 0.1, plant: false };

/** Body drop so the lower foot stays on the floor. */
function legDrop(p: Pose, thigh: number, shin: number) {
  const d = (l: Leg) => thigh + shin - (thigh * Math.cos(l.p) + shin * Math.cos(l.p + l.k));
  return Math.min(d(p.ll), d(p.rl));
}

/* ---------------------------------------------------------------- faces */

export interface Face {
  open: number; // mouth 0..1
  blink: number; // 0..1
  brow: number; // -1 angry .. 0 .. 1 raised / surprised
  sad?: number; // inner brow ends up
  smile: number; // -1 frown .. 1 smile
  lids?: number; // 0 open .. 1 half closed (tired / unimpressed)
  wide?: number; // bigger eyes (shock)
  squint?: number; // one eye squinted (suspicious)
  look?: number; // pupils left (-) / right (+)
  o?: number; // round "O" mouth when open (panic)
}
export const FACE0: Face = { open: 0, blink: 0, brow: 0, smile: 0.6 };

const q = (v: number, n: number) => Math.round(v * n) / n;
const faceKey = (f: Face) => [q(f.open, 3), q(f.blink, 1), q(f.brow, 4), q(f.sad ?? 0, 2), q(f.smile, 2), q(f.lids ?? 0, 3), q(f.wide ?? 0, 2), q(f.squint ?? 0, 2), q(f.look ?? 0, 2), q(f.o ?? 0, 1)].join(",");

const INK = "#141016";

/** Eyes, brows and mouth around (cx, cy) in a canvas, scale k (simple cartoon style). */
function drawFeatures(g: CanvasRenderingContext2D, cx: number, cy: number, k: number, f: Face, skin: string) {
  const ex = 44 * k;
  const ey = cy - 20 * k;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const side of [-1, 1]) {
    const x = cx + side * ex;
    const squint = side === 1 ? f.squint ?? 0 : 0;
    const lids = Math.max(f.lids ?? 0, squint * 0.75);
    const wide = f.wide ?? 0;
    const happy = f.blink > 0.5 && f.smile > 0.6;
    g.strokeStyle = INK;
    g.fillStyle = INK;
    if (f.blink > 0.5) {
      g.lineWidth = 6 * k;
      g.beginPath();
      if (happy) g.arc(x, ey + 6 * k, 13 * k, Math.PI * 1.1, Math.PI * 1.9);
      else {
        g.moveTo(x - 13 * k, ey + 2 * k);
        g.lineTo(x + 13 * k, ey + 2 * k);
      }
      g.stroke();
    } else if (wide > 0.3) {
      // shocked: white eye with a small pupil
      const r = (17 + wide * 6) * k;
      g.fillStyle = "#ffffff";
      g.lineWidth = 4.5 * k;
      g.beginPath();
      g.arc(x, ey, r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = INK;
      g.beginPath();
      g.arc(x + (f.look ?? 0) * r * 0.35, ey + 1 * k, r * 0.36, 0, Math.PI * 2);
      g.fill();
    } else {
      const rx = 10.5 * k;
      const ry = 14.5 * k;
      const px = x + (f.look ?? 0) * 5 * k;
      g.beginPath();
      g.ellipse(px, ey, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(px - 3.5 * k, ey - 5 * k, 3.4 * k, 0, Math.PI * 2);
      g.fill();
      if (lids > 0.05) {
        // heavy lid: flat top over the eye
        const top = ey - ry - 2 * k;
        const h = (ry * 2 + 4 * k) * lids * 0.62;
        g.fillStyle = skin;
        g.fillRect(px - rx - 3 * k, top, rx * 2 + 6 * k, h);
        g.strokeStyle = INK;
        g.lineWidth = 5 * k;
        g.beginPath();
        g.moveTo(px - rx - 4 * k, top + h);
        g.lineTo(px + rx + 4 * k, top + h);
        g.stroke();
      }
    }
    // brow
    const by = ey - 30 * k - f.brow * 8 * k - wide * 6 * k;
    const inner = (f.brow < 0 ? -f.brow * 10 : 0) * k - (f.sad ?? 0) * 9 * k; // + = inner end lower
    const outer = (f.sad ?? 0) * 4 * k + (squint > 0 ? 5 * k * squint : 0);
    g.strokeStyle = INK;
    g.lineWidth = 6 * k;
    g.beginPath();
    g.moveTo(x - side * 14 * k, by + inner);
    g.lineTo(x + side * 15 * k, by + outer);
    g.stroke();
  }
  // blush
  for (const side of [-1, 1]) {
    const bx = cx + side * 74 * k;
    const gr = g.createRadialGradient(bx, cy + 14 * k, 0, bx, cy + 14 * k, 20 * k);
    gr.addColorStop(0, "rgba(255,110,110,0.32)");
    gr.addColorStop(1, "rgba(255,110,110,0)");
    g.fillStyle = gr;
    g.fillRect(bx - 20 * k, cy - 6 * k, 40 * k, 40 * k);
  }
  // mouth
  const my = cy + 32 * k;
  const open = f.open;
  g.strokeStyle = INK;
  if (open < 0.08) {
    g.lineWidth = 6 * k;
    g.beginPath();
    const w = 20 * k;
    const bend = f.smile * 11 * k;
    g.moveTo(cx - w, my - bend * 0.4);
    g.quadraticCurveTo(cx, my + bend, cx + w, my - bend * 0.4);
    g.stroke();
    return;
  }
  const o = f.o ?? 0;
  g.fillStyle = "#2a0a10";
  g.lineWidth = 5 * k;
  g.beginPath();
  if (o > 0.5) {
    g.ellipse(cx, my + 4 * k, lerp(9, 15, open) * k, lerp(10, 20, open) * k, 0, 0, Math.PI * 2);
  } else {
    const mw = lerp(18, 26, open) * k;
    const mh = lerp(8, 30, open) * k;
    const up = f.smile >= 0;
    const y0 = my - (up ? 2 * k : -mh * 0.2);
    g.moveTo(cx - mw, y0);
    g.quadraticCurveTo(cx, y0 - (up ? 3 * k : mh * 0.9), cx + mw, y0);
    g.quadraticCurveTo(cx, y0 + (up ? mh * 1.25 : mh * 0.2), cx - mw, y0);
  }
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = "#e86a78";
  g.beginPath();
  g.ellipse(cx, my + 20 * k * Math.max(0.4, open), 14 * k, 9 * k, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.stroke();
}

/** One canvas texture per character, redrawn when the face changes. */
function useFaceTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, f: Face) => void, f: Face) {
  const t = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { c, tex };
  }, [w, h]);
  const key = faceKey(f);
  useLayoutEffect(() => {
    draw(t.c.getContext("2d")!, f);
    t.tex.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, key]);
  return t.tex;
}

const STICK_SKIN = "#f6c896";
/** Stick's head is a sphere: the face is drawn on its equirect texture (front = u 0.25). */
function drawStickHead(g: CanvasRenderingContext2D, f: Face) {
  g.fillStyle = STICK_SKIN;
  g.fillRect(0, 0, 1024, 512);
  drawFeatures(g, 256, 250, 1.05, f, STICK_SKIN);
}

const BRICK_C = "#ff8a2a";
function drawBrickFace(g: CanvasRenderingContext2D, f: Face) {
  g.fillStyle = BRICK_C;
  g.fillRect(0, 0, 512, 368);
  drawFeatures(g, 256, 196, 1.9, f, BRICK_C);
}

/* ------------------------------------------------------------ materials */

export function useCharMats() {
  return useMemo(() => {
    const m = (color: string, rough = 0.55, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    return {
      ink: m("#121014", 0.6),
      outline: new THREE.MeshBasicMaterial({ color: "#000000", side: THREE.BackSide }),
      lime: m("#a6ff4d", 0.7),
      limeDark: m("#6fcf2a", 0.75),
      white: m("#ffffff", 0.45),
      brick: m(BRICK_C, 0.38),
      brickDark: m("#e26f14", 0.45),
      sole: m("#ffffff", 0.5),
      hoodies: ["#3d8bff", "#ff5a6e", "#b26bff", "#ffd23f", "#2fd39a"].map((c) => m(c, 0.7)),
    };
  }, []);
}
export type CharMats = ReturnType<typeof useCharMats>;

function useGeo() {
  return useMemo(
    () => ({
      head: new THREE.SphereGeometry(1, 64, 40),
      torso: new THREE.CapsuleGeometry(0.52, 0.6, 10, 28),
      limb: (len: number, r: number) => new THREE.CapsuleGeometry(r, len, 6, 14),
      hand: new THREE.SphereGeometry(1, 20, 14),
      foot: rb(0.34, 0.2, 0.5, 0.09),
      chest: rb(0.42, 0.24, 0.08, 0.04),
      stud: new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16),
      hood: new THREE.TorusGeometry(0.42, 0.13, 12, 32),
      pocket: rb(0.7, 0.28, 0.1, 0.06),
      brick: rb(1.9, 1.4, 1.55, 0.16),
      bstud: new THREE.CylinderGeometry(0.28, 0.28, 0.24, 28),
      bface: new THREE.PlaneGeometry(1.62, 1.16),
    }),
    [],
  );
}

/* ---------------------------------------------------------------- limbs */

function Limb({ pos, p, o, bend, side, len1, len2, r, mat, end }: { pos: [number, number, number]; p: number; o: number; bend: number; side: number; len1: number; len2: number; r: number; mat: THREE.Material; end?: React.ReactNode }) {
  const g1 = useMemo(() => new THREE.CapsuleGeometry(r, len1, 6, 14), [r, len1]);
  const g2 = useMemo(() => new THREE.CapsuleGeometry(r, len2, 6, 14), [r, len2]);
  return (
    <group position={pos} rotation={[p, 0, side * o]}>
      <mesh geometry={g1} material={mat} position={[0, -len1 / 2, 0]} castShadow />
      <group position={[0, -len1, 0]} rotation={[bend, 0, 0]}>
        <mesh geometry={g2} material={mat} position={[0, -len2 / 2, 0]} castShadow />
        <group position={[0, -len2, 0]}>{end}</group>
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------- Stick */

const S_THIGH = 0.8;
const S_SHIN = 0.8;
const S_HIP = 1.62;

export function Stick({ pose, face, m, hoodie }: { pose: Pose; face: Face; m: CharMats; hoodie?: THREE.Material }) {
  const geo = useGeo();
  const tex = useFaceTexture(1024, 512, drawStickHead, face);
  const headMat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), [tex]);
  const hood = hoodie ?? m.lime;
  const sq = pose.sq ?? 1;
  const hipY = S_HIP - (pose.plant === false ? 0 : legDrop(pose, S_THIGH, S_SHIN)) + pose.bob;
  const foot = <mesh geometry={geo.foot} material={m.ink} position={[0, -0.02, 0.1]} castShadow />;
  return (
    <group scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
      {(
        [
          [-1, pose.ll],
          [1, pose.rl],
        ] as const
      ).map(([side, l]) => (
        <Limb key={side} pos={[side * 0.26, hipY, 0]} p={l.p} o={l.o ?? 0.03} bend={l.k} side={side} len1={S_THIGH} len2={S_SHIN} r={0.085} mat={m.ink} end={foot} />
      ))}
      <group position={[0, hipY, 0]} rotation={[pose.lean, pose.twist, pose.tilt]}>
        <mesh geometry={geo.torso} material={hood} position={[0, 0.8, 0]} castShadow receiveShadow />
        <mesh geometry={geo.torso} material={m.outline} position={[0, 0.8, 0]} scale={1.08} />
        <mesh geometry={geo.pocket} material={hoodie ? hood : m.limeDark} position={[0, 0.42, 0.47]} rotation={[0.25, 0, 0]} />
        <mesh geometry={geo.chest} material={m.white} position={[0, 0.98, 0.5]} rotation={[-0.08, 0, 0]} />
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} geometry={geo.stud} material={m.white} position={[x, 1.12, 0.51]} rotation={[-0.08, 0, 0]} />
        ))}
        <mesh geometry={geo.hood} material={hoodie ? hood : m.limeDark} position={[0, 1.5, -0.06]} rotation={[Math.PI / 2 + 0.25, 0, 0]} castShadow />
        {(
          [
            [-1, pose.la],
            [1, pose.ra],
          ] as const
        ).map(([side, a]) => (
          <Limb key={side} pos={[side * 0.5, 1.28, 0]} p={a.p} o={a.o} bend={a.e} side={side} len1={0.66} len2={0.66} r={0.072} mat={m.ink} end={<mesh geometry={geo.hand} material={m.ink} scale={0.15} castShadow />} />
        ))}
        <group position={[0, 1.62, 0]} rotation={[pose.hx, pose.hy, pose.hz]}>
          {/* SphereGeometry's u = 0.25 faces +z: the face is drawn there */}
          <group position={[0, 0.88, 0]}>
            <mesh geometry={geo.head} material={headMat} castShadow receiveShadow />
            <mesh geometry={geo.head} material={m.outline} scale={1.055} />
          </group>
        </group>
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------- Brick */

const B_THIGH = 0.3;
const B_SHIN = 0.3;
const B_HIP = 0.62;

export function Brick({ pose, face, m }: { pose: Pose; face: Face; m: CharMats }) {
  const geo = useGeo();
  const tex = useFaceTexture(512, 368, drawBrickFace, face);
  const faceMat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -2 }), [tex]);
  const sq = pose.sq ?? 1;
  const hipY = B_HIP - (pose.plant === false ? 0 : legDrop(pose, B_THIGH, B_SHIN)) + pose.bob;
  const foot = <mesh geometry={geo.foot} material={m.ink} position={[0, -0.02, 0.08]} scale={0.8} castShadow />;
  return (
    <group scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
      {(
        [
          [-1, pose.ll],
          [1, pose.rl],
        ] as const
      ).map(([side, l]) => (
        <Limb key={side} pos={[side * 0.45, hipY + 0.04, 0]} p={l.p} o={l.o ?? 0.03} bend={l.k} side={side} len1={B_THIGH} len2={B_SHIN} r={0.075} mat={m.ink} end={foot} />
      ))}
      <group position={[0, hipY, 0]} rotation={[pose.lean, pose.twist, pose.tilt]}>
        <group rotation={[pose.hx * 0.5, pose.hy, pose.hz]}>
          <mesh geometry={geo.brick} material={m.brick} position={[0, 0.72, 0]} castShadow receiveShadow />
          <mesh geometry={geo.brick} material={m.outline} position={[0, 0.72, 0]} scale={[1.055, 1.07, 1.065]} />
          <mesh geometry={geo.bface} material={faceMat} position={[0, 0.72, 0.778]} />
          {[-0.46, 0.46].flatMap((x) =>
            [-0.38, 0.38].map((z) => (
              <group key={`${x}${z}`} position={[x, 1.52, z]}>
                <mesh geometry={geo.bstud} material={m.brick} castShadow />
                <mesh geometry={geo.bstud} material={m.outline} scale={[1.14, 1.3, 1.14]} />
              </group>
            )),
          )}
        </group>
        {(
          [
            [-1, pose.la],
            [1, pose.ra],
          ] as const
        ).map(([side, a]) => (
          <Limb key={side} pos={[side * 0.98, 0.78, 0]} p={a.p} o={a.o + 0.15} bend={a.e} side={side} len1={0.46} len2={0.46} r={0.068} mat={m.ink} end={<mesh geometry={geo.hand} material={m.ink} scale={0.14} castShadow />} />
        ))}
      </group>
    </group>
  );
}
