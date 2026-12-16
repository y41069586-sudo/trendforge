/**
 * Browser entry for the Blender export: mounts a scene (MonsterTown or the
 * how-to video, chosen by export-monster.mjs through the "@stage" alias) with
 * react-three-fiber (no rendering) so the exporter can step it frame by frame
 * and read every object's transform, mesh, material and light.
 */
import { createRoot, extend, flushSync, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FRAMES, FrameScene } from "@stage";

declare global {
  interface Window {
    __ready?: boolean;
    __frames: number;
    setFrame: (f: number) => void;
    collect: (f: number) => unknown;
  }
}

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;

function Grab() {
  const s = useThree();
  scene = s.scene;
  camera = s.camera as THREE.PerspectiveCamera;
  return null;
}

// createRoot (unlike <Canvas>) needs the THREE catalogue registered by hand.
extend(THREE as unknown as Parameters<typeof extend>[0]);

const el = document.createElement("canvas");
el.width = 1080;
el.height = 1920;
document.body.appendChild(el);
const root = createRoot(el);

/** Renders frame f into the r3f tree synchronously (effects included). */
const show = (f: number) =>
  flushSync(() =>
    root.render(
      <>
        <FrameScene f={f} />
        <Grab />
      </>,
    ),
  );

window.__frames = FRAMES;
window.setFrame = show;

/* ------------------------------------------------------------- collector */

const seen = new Map<string, number[]>(); // node uuid -> last state
const geos = new Map<string, unknown>();
const mats = new Map<string, unknown>();
const texVersion = new Map<string, number>();
const images = new Map<string, number>(); // dataURL -> index
const imageList: string[] = [];

const b64 = (a: ArrayLike<number>, Ctor: Float32ArrayConstructor | Uint32ArrayConstructor) => {
  const arr = new Ctor(a as ArrayLike<number>);
  const bytes = new Uint8Array(arr.buffer);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

function imageIndex(tex: THREE.Texture): number {
  const img = tex.image as HTMLCanvasElement | HTMLImageElement;
  let url: string;
  if (img instanceof HTMLCanvasElement) url = img.toDataURL("image/png");
  else {
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    c.getContext("2d")!.drawImage(img, 0, 0);
    url = c.toDataURL("image/png");
  }
  let i = images.get(url);
  if (i === undefined) {
    i = imageList.length;
    imageList.push(url);
    images.set(url, i);
  }
  return i;
}

function geoRecord(g: THREE.BufferGeometry) {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const uv = g.getAttribute("uv");
  return {
    position: b64(p.array, Float32Array),
    normal: n ? b64(n.array, Float32Array) : null,
    uv: uv ? b64(uv.array, Float32Array) : null,
    index: g.index ? b64(g.index.array, Uint32Array) : null,
    groups: g.groups.map((x) => [x.start, x.count, x.materialIndex ?? 0]),
  };
}

function matRecord(m: THREE.Material) {
  const s = m as THREE.MeshStandardMaterial & THREE.MeshBasicMaterial;
  return {
    type: m.type,
    color: s.color ? "#" + s.color.getHexString() : "#ffffff",
    roughness: s.roughness ?? 1,
    metalness: s.metalness ?? 0,
    emissive: s.emissive ? "#" + s.emissive.getHexString() : "#000000",
    emissiveIntensity: s.emissiveIntensity ?? 0,
    opacity: m.opacity,
    transparent: m.transparent,
    additive: m.blending === THREE.AdditiveBlending,
    side: m.side,
    flat: !!(s as THREE.MeshStandardMaterial).flatShading,
    repeat: s.map ? [s.map.repeat.x, s.map.repeat.y] : [1, 1],
    emissiveMap: !!(s as THREE.MeshStandardMaterial).emissiveMap,
  };
}

/** Texture image of a material at this frame (changes for the hero's face). */
function mapState(m: THREE.Material): number {
  const map = (m as THREE.MeshStandardMaterial).map;
  if (!map || !map.image) return -1;
  const key = m.uuid;
  if (texVersion.get(key) !== map.version) {
    texVersion.set(key, map.version);
    mapCache.set(key, imageIndex(map));
  }
  return mapCache.get(key)!;
}
const mapCache = new Map<string, number>();

window.collect = (frame: number) => {
  if (!scene || !camera) throw new Error("scene not ready");
  scene.updateMatrixWorld(true);
  const created: unknown[] = [];
  const changed: unknown[] = [];
  const present = new Set<string>();
  scene.traverse((o) => {
    if (o === scene) return;
    if ((o as THREE.Points).isPoints) return;
    const light = o as THREE.PointLight & THREE.DirectionalLight;
    if (light.isLight && !light.isPointLight) return; // ambient/hemi/directional: Blender has its own sun and sky
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && (mesh.material as THREE.Material).type === "ShaderMaterial") return; // sky dome
    present.add(o.uuid);
    if (!seen.has(o.uuid)) {
      const rec: Record<string, unknown> = { id: o.uuid, parent: o.parent && o.parent !== scene ? o.parent.uuid : null, kind: light.isPointLight ? "point" : mesh.isMesh ? ((o as THREE.InstancedMesh).isInstancedMesh ? "instanced" : "mesh") : "group", cast: o.castShadow };
      if (light.isPointLight) rec.light = { color: "#" + light.color.getHexString(), intensity: light.intensity, distance: light.distance };
      if (mesh.isMesh) {
        const g = mesh.geometry;
        if (!geos.has(g.uuid)) geos.set(g.uuid, geoRecord(g));
        rec.geo = g.uuid;
        const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        ms.forEach((m) => {
          if (!mats.has(m.uuid)) mats.set(m.uuid, matRecord(m));
        });
        rec.mats = ms.map((m) => m.uuid);
        const im = o as THREE.InstancedMesh;
        if (im.isInstancedMesh) {
          rec.count = im.count;
          rec.instances = b64(im.instanceMatrix.array.slice(0, im.count * 16), Float32Array);
          rec.instanceColor = im.instanceColor ? b64(im.instanceColor.array.slice(0, im.count * 3), Float32Array) : null;
        }
      }
      created.push(rec);
    }
    const p = o.position;
    const q = o.quaternion;
    const s = o.scale;
    const ms = mesh.isMesh ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
    const mat = ms.length ? ms[0] : null;
    if (mat && !mats.has(mat.uuid)) mats.set(mat.uuid, matRecord(mat));
    const state = [p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z, o.visible ? 1 : 0];
    const r = (v: number) => Math.round(v * 1e5) / 1e5;
    const st = state.map(r);
    const matId = mat ? mats.has(mat.uuid) && mat.uuid : null;
    const img = mat ? mapState(mat) : -1;
    const prev = seen.get(o.uuid);
    const key = st.join(",") + "|" + matId + "|" + img;
    if (!prev || (prev as unknown as { key: string }).key !== key) {
      changed.push([o.uuid, st, matId, img]);
      const holder = st as unknown as { key: string };
      holder.key = key;
      seen.set(o.uuid, st);
    }
  });
  const gone: string[] = [];
  for (const id of seen.keys()) if (!present.has(id) && !(goneSet.has(id))) gone.push(id);
  gone.forEach((id) => goneSet.add(id));
  for (const id of present) goneSet.delete(id);
  const c = camera;
  c.updateMatrixWorld(true);
  const cp = new THREE.Vector3();
  const cq = new THREE.Quaternion();
  c.getWorldPosition(cp);
  c.getWorldQuaternion(cq);
  return { frame, created, changed, gone, cam: [cp.x, cp.y, cp.z, cq.x, cq.y, cq.z, cq.w, c.fov, c.userData.focus ?? 0, c.userData.fstop ?? 0, c.userData.exposure ?? 99] };
};
const goneSet = new Set<string>();

(window as unknown as { finish: () => unknown }).finish = () => ({
  geos: Object.fromEntries(geos),
  mats: Object.fromEntries(mats),
  images: imageList,
});

(async () => {
  await root.configure({ frameloop: "never", size: { width: 1080, height: 1920, top: 0, left: 0 }, camera: { position: [0, 5, 20], fov: 44, near: 0.1, far: 1000 }, gl: { antialias: false } });
  show(0);
  window.__ready = true;
})();
