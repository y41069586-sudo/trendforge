import * as THREE from "three";
import { clamp, smooth } from "./motion";

/** How long a wave runs, and how fast. */
const LIFE = 2.4;
const SPEED = 9;
/** While somebody types: never closer than this, so waves follow each other instead of becoming one flicker. */
const APART = 0.42;

/**
 * The empty plate. Each stud knows its own height and glow, worked out here
 * once per picture and not for each of its corners. A wave always runs to its
 * end: it swells, fades and is gone before its place is given away.
 */
export function createFloor(ground: string, lime: THREE.Color, small: boolean) {
  const group = new THREE.Group();
  const page = new THREE.Color(ground).convertLinearToSRGB();
  const fade = (m: THREE.MeshStandardMaterial, studs: boolean) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uGround = { value: page };
      s.uniforms.uLime = { value: lime };
      s.vertexShader = ("varying vec3 vAt;\n" + (studs ? "attribute float aLift; varying float vLit;\n" : "") + s.vertexShader)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (studs ? "transformed.y += aLift * .36; vLit = aLift;" : ""))
        .replace("#include <project_vertex>", `#include <project_vertex>\n vAt = (modelMatrix * ${studs ? "instanceMatrix * " : ""}vec4(transformed, 1.)).xyz;`);
      s.fragmentShader = ("uniform vec3 uGround; uniform vec3 uLime; varying vec3 vAt;\n" + (studs ? "varying float vLit;\n" : "") + s.fragmentShader)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + (studs ? "totalEmissiveRadiance += uLime * vLit * .62;" : ""))
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n gl_FragColor.rgb = mix(uGround, gl_FragColor.rgb, smoothstep(27., 9., length(vAt.xz * vec2(1., 1.15))));");
    };
    return m;
  };
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), fade(new THREE.MeshStandardMaterial({ color: "#030405", roughness: 0.62 }), false));
  plate.receiveShadow = true;
  group.add(plate);

  const rubber = fade(new THREE.MeshStandardMaterial({ color: "#0d0f13", roughness: 0.36, metalness: 0.05 }), true);
  const shape = (round: number) => new THREE.LatheGeometry([[0.3, -0.5], [0.3, 0.155], [0.272, 0.192], [0, 0.195]].map(([x, y]) => new THREE.Vector2(x, y)), round);
  const [nx, back, front] = small ? [12, 20, 11] : [24, 23, 13];
  const m4 = new THREE.Matrix4();
  // Near ones are round, far ones only look it.
  const fields = [
    { from: -7, to: front, round: small ? 14 : 20 },
    { from: -back, to: -7, round: 10 },
  ].map(({ from, to, round }) => {
    const at: [number, number][] = [];
    for (let z = from; z < to; z++) for (let x = -nx; x < nx; x++) if (Math.hypot(x + 0.5, (z + 0.5) * 1.15) < 27) at.push([x + 0.5, z + 0.5]);
    const geometry = shape(round);
    const lift = new THREE.InstancedBufferAttribute(new Float32Array(at.length), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aLift", lift);
    const mesh = new THREE.InstancedMesh(geometry, rubber, at.length);
    at.forEach(([x, z], i) => mesh.setMatrixAt(i, m4.makeTranslation(x, 0, z)));
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    return { at, lift };
  });

  let waves: { x: number; z: number; since: number; strength: number }[] = [];
  let calm = true;
  let lastTap = -9;
  let waiting = false;
  const wave = (x: number, z: number, strength: number, time: number) => void waves.push({ x, z, since: time, strength });

  return {
    group,
    wave,
    /** A key: at once if there is room, else as soon as the last wave has moved on. */
    tap: () => void (waiting = true),
    step(time: number, hand: { x: number; z: number; on: number }) {
      if (waiting && time - lastTap >= APART) {
        wave(0, 1.2, 0.62, time);
        lastTap = time;
        waiting = false;
      }
      waves = waves.filter((w) => time - w.since < LIFE).slice(-12);
      const quiet = !waves.length && hand.on < 0.004;
      if (quiet && calm) return;
      calm = quiet;
      const now = waves.map((w) => {
        const age = time - w.since;
        return { ...w, r: age * SPEED, wide: 0.95 + age * 0.45, power: w.strength * smooth(age / 0.16) * (1 - age / LIFE) ** 1.6 };
      });
      for (const { at, lift } of fields) {
        const to = lift.array as Float32Array;
        for (let i = 0; i < at.length; i++) {
          const [x, z] = at[i];
          let sum = 0;
          for (const w of now) {
            const s = (Math.hypot(x - w.x, z - w.z) - w.r) / w.wide;
            if (s > -2.6 && s < 2.6) sum += w.power * Math.exp(-s * s);
          }
          if (hand.on > 0.004) {
            const d = (x - hand.x) ** 2 + (z - hand.z) ** 2;
            if (d < 12) sum += Math.exp(-d * 0.45) * hand.on * 0.34;
          }
          // Where waves meet they add up softly, with a ceiling.
          to[i] = clamp(1.35 * (1 - Math.exp(-sum / 1.1)), 0, 1.35);
        }
        lift.needsUpdate = true;
      }
    },
  };
}
