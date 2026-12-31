import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";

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
  /** A key was pressed. */
  tap(): void;
  dispose(): void;
}

const LIME = new THREE.Color("#a6ff4d");
const WAVES = 6;
const clamp = THREE.MathUtils.clamp;
/** Same speed on every screen, whatever its refresh rate. */
const ease = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));
const jump = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);

export function createScene(canvas: HTMLCanvasElement, { still, ground }: { still: boolean; ground: string }): Scene {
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
  lamp.shadow.mapSize.setScalar(small ? 1024 : 2048);
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.03;
  lamp.shadow.camera.near = 6;
  lamp.shadow.camera.far = 32;
  scene.add(wall, edge, lamp, lamp.target, new THREE.HemisphereLight("#8fa0c8", "#0a0c10", 0.35));

  // Everything on the ground knows the waves and fades into the page.
  const shared = {
    uTime: { value: 0 },
    uWaves: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, -99, 0)) },
    uHand: { value: new THREE.Vector3(0, 0, 0) },
    uGround: { value: new THREE.Color(ground).convertLinearToSRGB() },
    uLime: { value: LIME },
  };
  const grounded = (m: THREE.MeshStandardMaterial, studs: boolean) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared);
      const head = `uniform float uTime; uniform vec4 uWaves[${WAVES}]; uniform vec3 uHand; varying vec3 vAt; varying float vLit;\n`;
      s.vertexShader = head + s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 at0 = (modelMatrix * ${studs ? "instanceMatrix * " : ""}vec4(${studs ? "0.,0.,0." : "position"}, 1.)).xyz;
        float lift = 0.; vLit = 0.;
        for (int i = 0; i < ${WAVES}; i++) {
          float age = uTime - uWaves[i].z;
          float d = distance(at0.xz, uWaves[i].xy) - age * 13.;
          float w = exp(-d * d * .8) * uWaves[i].w * exp(-age * 1.5) * step(0., age);
          lift = max(lift, w); vLit = max(vLit, w);
        }
        float h = exp(-pow(distance(at0.xz, uHand.xy), 2.) * .45) * uHand.z;
        lift += h * .35; vLit += h * .28;
        ${studs ? "transformed.y += lift * .34;" : ""}`,
      ).replace("#include <project_vertex>", `#include <project_vertex>\n vAt = (modelMatrix * ${studs ? "instanceMatrix * " : ""}vec4(transformed, 1.)).xyz;`);
      s.fragmentShader = ("uniform vec3 uGround; uniform vec3 uLime; varying vec3 vAt; varying float vLit;\n" + s.fragmentShader)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += uLime * vLit * " + (studs ? ".8" : ".12") + ";")
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n gl_FragColor.rgb = mix(uGround, gl_FragColor.rgb, smoothstep(27., 9., length(vAt.xz * vec2(1., 1.15))));");
    };
    return m;
  };
  const rubber = grounded(new THREE.MeshStandardMaterial({ color: "#0d0f13", roughness: 0.36, metalness: 0.05 }), true);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(80, 80, 1, 1).rotateX(-Math.PI / 2), grounded(new THREE.MeshStandardMaterial({ color: "#030405", roughness: 0.62, metalness: 0 }), false));
  plate.receiveShadow = true;
  const studShape = new THREE.LatheGeometry([[0.3, -0.4], [0.3, 0.15], [0.288, 0.182], [0.26, 0.195], [0, 0.195]].map(([x, y]) => new THREE.Vector2(x, y)), small ? 14 : 22);
  const [nx, back, front] = small ? [12, 22, 11] : [25, 24, 14];
  const studs = new THREE.InstancedMesh(studShape, rubber, nx * 2 * (back + front));
  const m4 = new THREE.Matrix4();
  let n = 0;
  for (let x = -nx; x < nx; x++) for (let z = -back; z < front; z++) studs.setMatrixAt(n++, m4.makeTranslation(x + 0.5, 0, z + 0.5));
  studs.receiveShadow = true;
  studs.frustumCulled = false;
  scene.add(plate, studs);

  // The world that rises: stacked bricks in a wide bowl around him, low in front, high behind.
  const brick = mergeGeometries([
    new RoundedBoxGeometry(1.96, 0.98, 1.96, 2, 0.05).translate(0, 0.5, 0),
    ...[-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) => new THREE.LatheGeometry([[0.29, 0], [0.29, 0.16], [0.26, 0.19], [0, 0.19]].map(([a, b]) => new THREE.Vector2(a, b)), 14).translate(x, 0.99, z).toNonIndexed())),
  ].map((g) => (g.deleteAttribute("uv"), g)));
  const noise = (x: number, z: number) => Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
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

  // The player.
  const rig: Record<string, THREE.Object3D> = {};
  const player = new THREE.Group();
  let landed = -1;
  let gone = false;
  new GLTFLoader().load("/art/player.glb", ({ scene: g }) => {
    if (gone) return;
    g.traverse((o) => {
      rig[o.name] = o;
      if (o instanceof THREE.Mesh) {
        o.castShadow = o.receiveShadow = true;
        const skin = o.material as THREE.MeshStandardMaterial;
        if (skin.name === "lime") skin.emissiveIntensity = 0.55;
      }
    });
    player.add(g);
    scene.add(player);
    landed = still ? time - 9 : time + 0.55;
    if (still) draw(0);
    canvas.dataset.ready = "";
  });

  // State
  let mood: Mood = "idle";
  let since = 0;
  let progress = 0;
  let shown = 0;
  let time = 0;
  let nextWave = 0;
  let blink = 2.5;
  let typing = -9;
  let glad = -9;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const view = { x: 0, y: 0, d: 0, h: 0 };
  const hand = { x: 0, z: 0, on: 0, want: 0 };
  let w = 1;
  let h = 1;

  const wave = (x: number, z: number, strength: number) => shared.uWaves.value[nextWave++ % WAVES].set(x, z, time, strength);
  /** He fills the free place the page leaves him, whatever the screen. */
  let room = { x: 0, y: 0, w: 0, h: 0 };
  const TALL = 5.75;
  const pose = () => {
    const free = room.h ? room : { x: w * 0.2, y: h * 0.25, w: w * 0.6, h: h * 0.45 };
    const size = Math.max(90, Math.min(free.h, (free.w / 4.4) * TALL)) * (mood === "build" || mood === "done" ? 0.86 : 1);
    const d = clamp((TALL * h) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * size), 13, 90);
    // Feet on the lower edge of the place, and slightly below while the world needs the space above.
    const middle = free.y + free.h - size / 2;
    return { x: (free.x + free.w / 2) / w - 0.5, y: 0.5 - middle / h, d, h: 2.72 + d * (mood === "build" || mood === "done" ? 0.045 : 0.012) };
  };

  function draw(dt: number) {
    time += dt;
    shared.uTime.value = time;
    const to = pose();
    const quick = dt === 0 ? 1e9 : 1;
    const speed = dt === 0 ? 1 : dt;
    view.x = ease(view.x, to.x, 3.2 * quick, speed);
    view.y = ease(view.y, to.y, 3.2 * quick, speed);
    view.d = ease(view.d || to.d + 5, to.d, 2.4 * quick, speed);
    view.h = ease(view.h || to.h + 1.5, to.h, 2.4 * quick, speed);
    camera.position.set(look.x * 0.9, view.h, view.d);
    camera.lookAt(0, TALL / 2 - 0.12, 0);
    camera.setViewOffset(w, h, -view.x * w, view.y * h, w, h);

    look.x = ease(look.x, look.tx, 5, dt);
    look.y = ease(look.y, look.ty, 5, dt);
    hand.on = ease(hand.on, hand.want, 6, dt);
    shared.uHand.value.set(hand.x, hand.z, hand.on);

    // Bricks come up in the order of the build.
    shown = still ? progress : ease(shown, progress, 2.5, dt);
    world.visible = shown > 0.002;
    if (world.visible)
      bricks.forEach((b, i) => {
        const left = 1 - jump(clamp((shown - b.at) / 0.07, 0, 1));
        // Overshoots by a little, however high it goes.
        world.setMatrixAt(i, m4.makeTranslation(b.x, b.y - left * (left > 0 ? b.y + 1.3 : 1.4), b.z));
      });
    world.instanceMatrix.needsUpdate = world.visible;
    wall.intensity = ease(wall.intensity, mood === "done" ? 7 : mood === "build" ? 5 : 3.6, 2, dt || 1);

    if (rig.root) {
      const fall = landed - time;
      const down = time - landed;
      const press = down > 0 && down < 0.5 ? Math.sin((down / 0.5) * Math.PI) * 0.09 : 0;
      if (fall <= 0 && fall + dt > 0) wave(0, 0, 1.5);
      // Glad: two jumps, the second one higher.
      const g = time - glad;
      const hop = g < 0 ? 0 : g < 0.5 ? Math.sin((g / 0.5) * Math.PI) * 0.9 : g > 0.62 && g < 1.27 ? Math.sin(((g - 0.62) / 0.65) * Math.PI) * 1.7 : 0;
      for (const beat of [0.5, 1.27]) if (g >= beat && g - dt < beat) wave(0, 0, 1.6);
      player.position.y = Math.max(0, fall) * 17 + hop;
      player.scale.set(1 + press * 0.4, 1 - press, 1 + press * 0.4);
      const breath = Math.sin(time * 1.9);
      const busy = mood === "build" ? 1 : 0;
      const up = g > 0 && g < 1.5 ? 1 : 0;
      const turn = mood === "ask" ? -0.42 : -0.16;
      player.rotation.y = ease(player.rotation.y, turn + look.x * 0.16, 4, dt || 1);
      rig.torso.scale.y = 1 + breath * 0.006;
      rig.torso.rotation.y = look.x * 0.1;
      const key = Math.exp(-Math.max(0, time - typing) * 1.6);
      const down2 = mood === "idle" || mood === "ask" ? key * 0.26 : 0;
      rig.head.rotation.set(ease(rig.head.rotation.x, clamp(look.y * 0.28 + down2 + breath * 0.012, -0.35, 0.42), 7, dt || 1), ease(rig.head.rotation.y, look.x * 0.55 - player.rotation.y * 0.7, 7, dt || 1), Math.sin(time * 0.7) * 0.014);
      blink -= dt;
      if (blink < -0.13) blink = 2 + Math.random() * 3.5;
      rig.eyes.scale.y = blink < 0 ? 0.12 : 1;
      // While it builds he lifts the world with one hand.
      const raise = up ? -2.95 : busy ? -1.15 - Math.sin(time * 2.3) * 0.16 : 0;
      rig.armR.rotation.x = ease(rig.armR.rotation.x, raise, up ? 16 : 5, dt || 1);
      rig.armL.rotation.x = ease(rig.armL.rotation.x, up ? -2.95 : 0, up ? 16 : 5, dt || 1);
      rig.armL.rotation.z = 0.035 + breath * 0.012 + (fall > 0 ? 0.8 : 0);
      rig.armR.rotation.z = -0.035 - breath * 0.012 - (fall > 0 ? 0.8 : 0);
      if (busy && !still && time - since > 1.1) {
        since = time;
        wave(0, 0, 0.7);
      }
    }
    renderer.render(scene, camera);
  }

  // Sharp first, coarser only where the machine can't keep up.
  let ratio = Math.min(window.devicePixelRatio, 2);
  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (still) draw(0);
  }
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  resize();

  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector3();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function move(e: PointerEvent) {
    if (e.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 2 - 1;
    const y = ((e.clientY - box.top) / box.height) * 2 - 1;
    look.tx = clamp(x - view.x * 2, -1.4, 1.4);
    look.ty = clamp(y + 0.25, -1, 1);
    ray.setFromCamera(new THREE.Vector2(x, -y), camera);
    const hit = ray.ray.intersectPlane(floor, spot);
    hand.want = hit && Math.abs(spot.x) < 22 && spot.z > -20 ? 1 : 0;
    if (hit) [hand.x, hand.z] = [spot.x, spot.z];
  }
  function press(e: PointerEvent) {
    if (e.target instanceof Element && e.target.closest("button,a,input,textarea,select,label")) return;
    move(e);
    if (hand.want) wave(hand.x, hand.z, 1.1);
  }
  let frame = 0;
  let last = 0;
  let slow = 0;
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
    last = now;
    if (document.hidden) return;
    draw(dt);
    slow = clamp(slow + (dt > 0.022 ? 1 : -1), 0, 45);
    if (slow === 45 && ratio > 0.8) {
      ratio = Math.max(0.8, ratio * 0.75);
      slow = 0;
      resize();
    }
  }
  if (!still) {
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    frame = requestAnimationFrame(loop);
  }

  return {
    set(next, p) {
      if (next === "done" && mood !== "done") glad = time + 0.15;
      if (next === "idle" && mood !== "idle") shown = 0;
      mood = next;
      progress = p;
      if (still) draw(0);
    },
    place(next) {
      room = next;
      if (still) draw(0);
    },
    tap() {
      if (still) return;
      typing = time;
      wave(0, 1.2, 0.5);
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
