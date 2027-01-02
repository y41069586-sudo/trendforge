import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { createFloor } from "./floor";
import { clamp, ease, noise } from "./motion";
import { createPlayer } from "./player";
import { createTile } from "./tile";

/**
 * The empty plate every game starts on, live. The player looks where the
 * pointer is, every key sends a wave through the studs, and while a build runs
 * a world rises around him, as far as the build really is. It is a stage, never
 * a picture of somebody's game.
 */
export type Mood = "idle" | "ask" | "build" | "done";
export interface Scene {
  set(mood: Mood, progress: number): void;
  /** The free place for the player, in pixels of the canvas. */
  place(room: { x: number; y: number; w: number; h: number }): void;
  /** Building from a trend: the icon of the original (null = it has none) and how much of the own twist stands there, 0 to 1. */
  original(icon: string | null, twist: number): void;
  /** A key was pressed. */
  tap(): void;
  dispose(): void;
}

const LIME = new THREE.Color("#a6ff4d");
const TALL = 5.75;
/** More pixels than this look no better, they only cost pictures per second. */
const PIXELS = 2.3e6;
const jump = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);

export function createScene(canvas: HTMLCanvasElement, { still, ground, trend, onReady }: { still: boolean; ground: string; trend: boolean; onReady: () => void }): Scene {
  const small = window.innerWidth < 640;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(ground);
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 120);

  // Light: one lime wall far behind, one cold edge, one soft lamp in front.
  const wall = new THREE.RectAreaLight(LIME, 3.6, 13, 6);
  wall.position.set(-1, 5, -11);
  wall.lookAt(0, 1.5, 0);
  const edge = new THREE.RectAreaLight("#b9ccff", 9, 3, 7);
  edge.position.set(9, 5, -4);
  edge.lookAt(0, 3, 0);
  const lamp = new THREE.SpotLight("#f3f5ff", 560, 40, 0.42, 0.9);
  lamp.position.set(-7, 11, 12);
  lamp.target.position.set(0, 2.6, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(small ? 1024 : 1536);
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.03;
  lamp.shadow.camera.near = 6;
  lamp.shadow.camera.far = 32;
  scene.add(wall, edge, lamp, lamp.target, new THREE.HemisphereLight("#8fa0c8", "#0a0c10", 0.35));

  const floor = createFloor(ground, LIME, small);
  scene.add(floor.group);
  const m4 = new THREE.Matrix4();

  // The world that rises: stacked bricks in a wide bowl around him, low in front, high behind.
  const brick = mergeGeometries([
    new RoundedBoxGeometry(1.96, 0.98, 1.96, 1, 0.045).translate(0, 0.5, 0),
    ...[-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) => new THREE.LatheGeometry([[0.29, 0], [0.29, 0.16], [0.26, 0.19], [0, 0.19]].map(([a, b]) => new THREE.Vector2(a, b)), 12).translate(x, 0.99, z).toNonIndexed())),
  ].map((g) => (g.deleteAttribute("uv"), g)));
  const bricks: { x: number; y: number; z: number; at: number }[] = [];
  const tint: THREE.Color[] = [];
  for (let x = -16; x <= 16; x += 2)
    for (let z = -14; z <= 0; z += 2) {
      const far = Math.hypot(x * 0.8, z);
      if (far < 5.2 || (z > -4 && Math.abs(x) < 7)) continue;
      const high = Math.round(clamp((far - 4.6) * 0.62 + noise(x, z) * 3.4 - 1.2, 0, 8));
      for (let y = 0; y < high; y++) {
        bricks.push({ x, y, z, at: clamp(0.04 + (far - 5) * 0.045 + y * 0.07 + noise(z, x) * 0.12, 0, 0.93) });
        const top = y === high - 1;
        tint.push(top && noise(x + 3, z) > 0.8 ? new THREE.Color("#7fd62e") : new THREE.Color().setHSL(0.62, 0.1, 0.06 + noise(x, z + y) * 0.05));
      }
    }
  const world = new THREE.InstancedMesh(brick, new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.05 }), bricks.length);
  bricks.forEach((_, i) => world.setColorAt(i, tint[i]));
  world.frustumCulled = false;
  world.visible = false;
  scene.add(world);

  // The player, and in the trend view the original in his hands.
  const rig: Record<string, THREE.Object3D> = {};
  const person = new THREE.Group();
  const player = { now: null as ReturnType<typeof createPlayer> | null };
  const tile = trend ? createTile(LIME, bricks.toSorted((a, b) => a.at - b.at)) : null;
  if (tile) scene.add(tile.mesh);
  const hands = new THREE.Matrix4();
  const reach = new THREE.Matrix4();

  // State
  let gone = false;
  let mood: Mood = "idle";
  let progress = 0;
  let shown = 0;
  let laid = -1;
  let time = 0;
  let busyWave = 0;
  let typing = -9;
  let twist = 0;
  let icon: string | null | undefined;
  let pictured = false;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const view = { x: 0, y: 0, d: 0, h: 0 };
  const hand = { x: 0, z: 0, on: 0, want: 0 };
  let w = 1;
  let h = 1;

  /** He fills the free place the page leaves him, whatever the screen. */
  let room = { x: 0, y: 0, w: 0, h: 0 };
  const pose = () => {
    const free = room.h ? room : { x: w * 0.2, y: h * 0.25, w: w * 0.6, h: h * 0.45 };
    const world = mood === "build" || mood === "done";
    const wide = trend ? (mood === "ask" ? 6.4 : 5.6) : 4.4;
    const size = Math.max(90, Math.min(free.h, (free.w / wide) * TALL)) * (world ? 0.86 : 1);
    const d = clamp((TALL * h) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * size), 13, 90);
    // Feet on the lower edge of the place, and slightly below while the world needs the space above.
    const middle = free.y + free.h - size / 2;
    return { x: (free.x + free.w / 2) / w - 0.5, y: 0.5 - middle / h, d, h: 2.72 + d * (world ? 0.045 : 0.012) };
  };

  /** Everything moves on by dt seconds. `snap` goes straight to where it would end up. */
  function step(dt: number, snap = false) {
    time += dt;
    const to = pose();
    const near = (from: number, goal: number, speed: number) => (snap ? goal : ease(from, goal, speed, dt));
    view.x = near(view.x, to.x, 3.4);
    view.y = near(view.y, to.y, 3.4);
    view.d = near(view.d || to.d + 5, to.d, 2.6);
    view.h = near(view.h || to.h + 1.5, to.h, 2.6);
    look.x = near(look.x, look.tx, 5);
    look.y = near(look.y, look.ty, 5);
    hand.on = near(hand.on, hand.want, 6);
    camera.position.set(look.x * 0.9, view.h, view.d);
    camera.lookAt(0, TALL / 2 - 0.12, 0);
    camera.setViewOffset(w, h, -view.x * w, view.y * h, w, h);

    // Bricks come up in the order of the build.
    shown = near(shown, progress, 2.5);
    if (progress === 1 && shown > 0.9985) shown = 1;
    if (Math.abs(shown - laid) > 1e-5) {
      laid = shown;
      world.visible = shown > 0.002;
      bricks.forEach((b, i) => {
        const left = 1 - jump(clamp((shown - b.at) / 0.07, 0, 1));
        // Overshoots by a little, however high it goes.
        world.setMatrixAt(i, m4.makeTranslation(b.x, b.y - left * (left > 0 ? b.y + 1.3 : 1.4), b.z));
      });
      world.instanceMatrix.needsUpdate = true;
    }
    wall.intensity = near(wall.intensity, mood === "done" ? 6 : mood === "build" ? 4.8 : 3.6, 2);

    if (player.now) {
      player.now.step(time, dt, look, typing, tile ? 1 : 0);
      if (tile) {
        person.updateMatrixWorld();
        // Between the two hands, slightly tipped to the viewer.
        hands.multiplyMatrices(rig.torso.matrixWorld, reach.makeRotationX(-0.1).setPosition(0, 0.56, 1.22));
        tile.step(time, dt, hands, mood, twist, shown, pictured && (snap || player.now.down(time) > 0.25), snap);
      }
      if (mood === "build" && time - busyWave > 4.2) {
        busyWave = time;
        floor.wave(0, 0, 0.26, time);
      }
    }
    floor.step(time, hand);
  }
  const draw = () => renderer.render(scene, camera);
  /** The one picture for people who want no movement. */
  const settle = () => {
    for (let i = 0; i < 80; i++) step(1 / 40, true);
    draw();
  };

  // Sharp first, coarser only where the machine can't keep up.
  let most = 2;
  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, most, Math.max(1, Math.sqrt(PIXELS / (w * h)))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!canvas.dataset.ready && canvas.dataset.ready !== "") return;
    // A new size empties the canvas: fill it before anybody sees it.
    if (still) settle();
    else draw();
  }
  const watch = new ResizeObserver(resize);
  resize();
  watch.observe(canvas);

  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector3();
  const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const point = new THREE.Vector2();
  function move(e: PointerEvent) {
    if (e.pointerType === "touch") return;
    const left = window.innerWidth - w;
    const x = ((e.clientX - left) / w) * 2 - 1;
    const y = (e.clientY / h) * 2 - 1;
    look.tx = clamp(x - view.x * 2, -1.4, 1.4);
    look.ty = clamp(y + 0.25, -1, 1);
    ray.setFromCamera(point.set(x, -y), camera);
    const hit = ray.ray.intersectPlane(flat, spot);
    hand.want = hit && Math.abs(spot.x) < 22 && spot.z > -20 ? 1 : 0;
    if (hit) [hand.x, hand.z] = [spot.x, spot.z];
  }
  function press(e: PointerEvent) {
    if (e.target instanceof Element && e.target.closest("button,a,input,textarea,select,label,summary")) return;
    move(e);
    if (hand.want) floor.wave(hand.x, hand.z, 1, time);
  }

  // One step coarser when pictures come late, and back again if that didn't help
  // (then the screen itself is slow, as phones are while they save power).
  let count = -30;
  let sum = 0;
  let before = 0;
  let settled = false;
  function judge(ms: number) {
    if (settled || ms > 1000) return;
    if (++count <= 0) return void (sum = 0);
    sum += ms;
    if (count < 40) return;
    const mean = sum / count;
    count = -12;
    const ratio = renderer.getPixelRatio();
    if (before && mean > before * 0.92) {
      settled = true;
      most = ratio / 0.78;
      return resize();
    }
    before = 0;
    if (mean < 18.5) return;
    if (ratio <= 0.75) return void (settled = true);
    before = mean;
    most = ratio * 0.78;
    resize();
  }
  let frame = 0;
  let last = 0;
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    const ms = last ? now - last : 16;
    last = now;
    if (document.hidden) return;
    judge(ms);
    step(Math.min(ms / 1000, 0.05));
    draw();
  }

  // Everything is loaded and handed to the graphics card before the first picture, so nothing stutters in later.
  void (async () => {
    const { scene: g } = await new GLTFLoader().loadAsync("/art/player.glb");
    if (gone) return;
    g.traverse((o) => {
      rig[o.name] = o;
      if (o instanceof THREE.Mesh) {
        o.castShadow = o.receiveShadow = true;
        const skin = o.material as THREE.MeshStandardMaterial;
        if (skin.name === "lime") skin.emissiveIntensity = 0.55;
      }
    });
    person.add(g);
    scene.add(person);
    player.now = createPlayer(rig, person, (strength) => floor.wave(0, 0, strength, time));
    player.now.set(mood, time);
    world.visible = true;
    await renderer.compileAsync(scene, camera);
    if (gone) return;
    draw();
    laid = -1;
    canvas.dataset.ready = "";
    if (still) {
      player.now.stand(time);
      settle();
    } else {
      person.position.y = 40;
      player.now.drop(time + 0.25);
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerdown", press, { passive: true });
      step(0.001);
      draw();
      frame = requestAnimationFrame(loop);
    }
    onReady();
  })().catch(() => {}); // Without the figure the page works the same.

  const pictures = new THREE.TextureLoader();
  return {
    set(next, p) {
      if (next === "idle" && mood !== "idle") shown = 0;
      if (next === "build" && mood !== "build") busyWave = time;
      player.now?.set(next, time);
      mood = next;
      progress = p;
      if (still && player.now) settle();
    },
    place(next) {
      room = next;
      if (still && player.now) settle();
    },
    original(next, much) {
      twist = much;
      if (!tile) return;
      if (next === icon) return;
      icon = next;
      const show = (t: THREE.Texture | null) => {
        if (gone || icon !== next) return void t?.dispose();
        if (t) {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
          renderer.initTexture(t);
        }
        tile.show(t);
        pictured = true;
        if (still && player.now) settle();
      };
      if (next) pictures.load(next, show, undefined, () => show(null));
      else show(null);
    },
    tap() {
      if (still) return;
      typing = time;
      floor.tap();
      tile?.tap(time);
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) m.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
