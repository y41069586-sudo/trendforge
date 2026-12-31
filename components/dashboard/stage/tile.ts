import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Mood } from "./scene";
import { clamp, mix, noise, smooth } from "./motion";

const N = 12;
const SIZE = 3.02;
const CELL = SIZE / N;
const held = (col: number, row: number) => (col < 2 || col >= N - 2) && row > 4 && row < 9;

export interface Goal {
  x: number;
  y: number;
  z: number;
  /** When it is laid, in the progress of the build. */
  at: number;
}

/**
 * The original somebody builds from: its icon as a picture of bricks in the
 * player's hands. Every letter of the own twist takes bricks out of it, they
 * lose the foreign colours, circle him and later become the new world. Only
 * shown in the trend view, as a reference to the original.
 */
export function createTile(lime: THREE.Color, goals: Goal[]) {
  const shape = mergeGeometries(
    [new RoundedBoxGeometry(CELL * 0.985, CELL * 0.985, 0.36, 1, 0.016), new THREE.CylinderGeometry(CELL * 0.29, CELL * 0.31, 0.07, 14).rotateX(Math.PI / 2).translate(0, 0, 0.21)].map((g) => {
      const flat = g.index ? g.toNonIndexed() : g;
      flat.deleteAttribute("uv");
      return flat;
    }),
  );
  const cells = Array.from({ length: N * N }, (_, i) => {
    const col = i % N;
    const row = Math.floor(i / N);
    const r = noise(col + 1, row + 7);
    return {
      x: (col + 0.5) * CELL - SIZE / 2,
      y: (row + 0.5) * CELL - SIZE / 2,
      col,
      row,
      // The upper edge goes first, what his fingers hold stays.
      order: held(col, row) ? 0.999 : clamp((1 - row / N) * 0.62 + r * 0.38, 0, 0.999),
      // One clean ring in three lanes, filled evenly by whatever leaves the picture.
      angle: ((((i * 89) % (N * N)) + 0.5) / (N * N)) * Math.PI * 2 * 3,
      lane: (i * 89) % (N * N) < 48 ? 0 : (i * 89) % (N * N) < 96 ? 1 : 2,
      pace: 0.75 + noise(row + 5, col) * 0.6,
      free: 1,
    };
  });
  const cell = new THREE.InstancedBufferAttribute(new Float32Array(cells.flatMap((c) => [c.col, c.row])), 2);
  const state = new THREE.InstancedBufferAttribute(new Float32Array(N * N * 2), 2).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute("aCell", cell);
  shape.setAttribute("aState", state);
  const blank = new THREE.DataTexture(new Uint8Array([20, 22, 27, 255]), 1, 1);
  blank.needsUpdate = true;
  const pictures = { uNow: { value: blank as THREE.Texture }, uNext: { value: blank as THREE.Texture } };
  const skin = new THREE.MeshStandardMaterial({ roughness: 0.42 });
  skin.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, pictures);
    s.vertexShader = ("attribute vec2 aCell; attribute vec2 aState; varying vec2 vPic; varying vec2 vState;\n" + s.vertexShader).replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\n vPic = (aCell + .5 + position.xy / ${CELL.toFixed(5)}) / ${N}.; vState = aState;`,
    );
    s.fragmentShader = ("uniform sampler2D uNow; uniform sampler2D uNext; varying vec2 vPic; varying vec2 vState;\n" + s.fragmentShader)
      .replace("#include <color_fragment>", "#include <color_fragment>\n vec3 pic = mix(texture2D(uNow, vPic).rgb, texture2D(uNext, vPic).rgb, vState.y);\n diffuseColor.rgb = mix(pic, diffuseColor.rgb, vState.x);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += mix(pic * .34, diffuseColor.rgb * .22, vState.x);");
  };
  const mesh = new THREE.InstancedMesh(shape, skin, N * N);
  const own = [lime, new THREE.Color("#20242c"), new THREE.Color("#2b303a"), new THREE.Color("#e9eef7")];
  cells.forEach((c, i) => mesh.setColorAt(i, own[noise(i, 3) < 0.34 ? 0 : noise(i, 3) < 0.58 ? 1 : noise(i, 3) < 0.9 ? 2 : 3]));
  mesh.castShadow = true;
  mesh.frustumCulled = false;

  // Which brick of the new world each one becomes.
  const targets = cells.map((_, i) => goals[Math.floor(((i + 0.5) / cells.length) * goals.length)]);
  const m4 = new THREE.Matrix4();
  const spot = new THREE.Vector3();
  const orbit = new THREE.Vector3();
  const turnHeld = new THREE.Quaternion();
  const turnFree = new THREE.Quaternion();
  const flat = new THREE.Quaternion();
  const e = new THREE.Euler();
  const size = new THREE.Vector3();
  let known = false;
  let plain = true;
  let flip = -1;
  let ripple = -9;

  return {
    mesh,
    /** The picture of another original: every brick turns round. */
    show(next: THREE.Texture | null) {
      if (!known) pictures.uNow.value = next ?? blank;
      else {
        if (flip >= 0) pictures.uNow.value = pictures.uNext.value;
        pictures.uNext.value = next ?? blank;
        flip = 0;
      }
      known = true;
      plain = !next;
    },
    tap: (time: number) => void (ripple = time),
    /** `hands` is where the picture hangs, `twist` how much of the own idea stands there. */
    step(time: number, dt: number, hands: THREE.Matrix4, mood: Mood, twist: number, shown: number, whole: boolean, instant: boolean) {
      if (flip >= 0) {
        flip += dt;
        if (flip > 1.25) {
          pictures.uNow.value = pictures.uNext.value;
          flip = -1;
        }
      }
      turnHeld.setFromRotationMatrix(hands);
      const rise = time - ripple;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const out = mood !== "idle" || !known || !whole || c.order < twist * 0.5;
        const long = mood === "ask" ? 0.75 : 1.05;
        c.free = instant ? (out ? 1 : 0) : clamp(c.free + ((out ? 1 : -1) * dt * c.pace) / long, 0, 1);
        const gone = mood === "build" || mood === "done" ? clamp((shown - targets[i].at + 0.07) / 0.09, 0, 1) : 0;

        let turned = 0;
        let swapped = 0;
        if (flip >= 0) {
          const f = smooth((flip - (c.col + (N - c.row)) * 0.03) / 0.5);
          turned = f < 0.5 ? f * Math.PI : (f - 1) * Math.PI;
          swapped = f >= 0.5 ? 1 : 0;
        }
        const from = Math.hypot(c.x, c.y);
        const bump = rise < 1.2 && !held(c.col, c.row) ? 0.17 * Math.exp(-(((from - rise * 4.2) / 0.42) ** 2)) * (1 - rise / 1.2) : 0;
        spot.set(c.x, c.y, bump).applyMatrix4(hands);

        const u = smooth(c.free);
        const a = c.angle + time * (0.42 - c.lane * 0.05);
        const wide = 2.62 + c.lane * 0.36;
        // Low in front and high behind, so his face and the picture stay free.
        orbit.set(Math.cos(a) * wide, 0, Math.sin(a) * wide);
        orbit.y = 2.15 - orbit.z * 0.36 + orbit.x * 0.13 + Math.sin(time * 1.3 + a * 2) * 0.05;
        // Out of the picture towards the viewer first, then round him.
        spot.lerp(orbit, u);
        spot.z += Math.sin(u * Math.PI) * 1.1;
        spot.y += Math.sin(u * Math.PI) * 0.8;
        e.set(0.34 * Math.sin(a), Math.PI / 2 - a, 0);
        turnFree.setFromEuler(e);
        flat.setFromEuler(e.set(0, turned, 0)).premultiply(turnHeld).slerp(turnFree, u);
        let big = mix(1, 1.12, u);
        if (gone) {
          const to = targets[i];
          const f = smooth(gone);
          spot.set(mix(spot.x, to.x, f), mix(spot.y, to.y + 0.5, f) + Math.sin(f * Math.PI) * 2.2, mix(spot.z, to.z, f));
          big *= gone >= 1 ? 0 : 1 + f * 2.4;
        }
        size.setScalar(big);
        mesh.setMatrixAt(i, m4.compose(spot, flat, size));
        state.setXY(i, plain ? 1 : smooth((u - 0.1) / 0.6), swapped);
      }
      mesh.instanceMatrix.needsUpdate = true;
      state.needsUpdate = true;
      mesh.visible = !(mood === "done" && shown > 0.999);
    },
  };
}
