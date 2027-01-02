/* eslint-disable @typescript-eslint/no-unused-expressions -- parts that belong together stand on one line */
import { NEON, themes, type Label, type Part, type Shape } from "./map";
import { people } from "./people";
import { HALO_FS, HALO_VS, PART_FS, PART_VS, SHADE_FS, SHADE_VS, SKY_FS, SKY_VS, TEXT_FS, TEXT_VS } from "./shaders";

/**
 * A Roblox map in the page: parts, studs, one sun with shadows, the camera behind the own
 * player. When the player lands on the button, the next theme runs over the map in a wave.
 * Nothing is loaded for it, the map is written in map.ts. Plain WebGL, no 3D library.
 */
export interface World {
  /** Builds this theme over the last one, the first out of an empty place. */
  show(index: number): void;
  /** Off screen it stands still and costs nothing. */
  run(on: boolean): void;
  dispose(): void;
}

/** The wave: when it starts, how fast it runs (units per second), when all is done. */
const LAND = 0.55;
const SPEED = 62;
const DONE = 3.1;
const FROM: [number, number] = [0, 9];
const FULL = 1000;
/** More pixels than this look no better. */
const PIXELS = 2.6e6;
const FLOATS = 20;
const SHAPES: Shape[] = ["block", "tube", "ball", "rock", "wedge"];
const HOWS = { block: 0, tube: 1, ball: 2, rock: 2, wedge: 0 };
const AT = { x: 0, y: 6.4, z: 4 };

const ease = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));
const lin = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

/** Corner and way out, six numbers each. The size is put in later, so edges stay equally round. */
function shapes(steps: number): Record<Shape, number[]> {
  const block: number[] = [];
  const line = [...Array.from({ length: steps + 1 }, (_, i) => [-1, 1 - i / steps]), ...Array.from({ length: steps + 1 }, (_, i) => [1, i / steps])];
  for (const axis of [0, 1, 2]) for (const side of [-1, 1]) {
    const spot = (i: number, k: number) => {
      const s = [0, 0, 0], d = [0, 0, 0];
      const [a, b] = [(axis + 1) % 3, (axis + 2) % 3];
      s[axis] = d[axis] = side;
      [s[a], s[b]] = [line[i][0], line[k][0]];
      [d[a], d[b]] = [line[i][0] * line[i][1], line[k][0] * line[k][1]];
      const l = Math.hypot(...d);
      return [...s, ...d.map((v) => v / l)];
    };
    for (let i = 0; i < line.length - 1; i++) for (let k = 0; k < line.length - 1; k++) {
      const q = [spot(i, k), spot(i + 1, k), spot(i + 1, k + 1), spot(i, k + 1)];
      for (const c of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) block.push(...q[c]);
    }
  }
  const tube: number[] = [];
  const sides = 12 + steps * 8;
  const rim: [number, number, number][] = [[1, 0, 1]]; // side of the profile, way out sideways, way out up
  for (let i = 1; i <= steps; i++) rim.push([1, Math.sin((i / steps) * Math.PI / 2), Math.cos((i / steps) * Math.PI / 2)]);
  for (let i = 0; i < sides; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / sides) * Math.PI * 2).map((t) => [Math.cos(t), Math.sin(t)]);
    const v = ([x, z]: number[], up: number, out: number, y: number, middle = false) => [middle ? 0 : x, up, middle ? 0 : z, x * out, up * y, z * out];
    for (const up of [-1, 1]) {
      const put = (p: number[][]) => { for (const c of up > 0 ? [0, 1, 2] : [0, 2, 1]) tube.push(...p[c]); };
      put([v(a, up, 0, 1, true), v(b, up, 0, 1), v(a, up, 0, 1)]);
      for (let k = 0; k < rim.length - 1; k++) {
        const [p, q] = [rim[k], rim[k + 1]];
        put([v(a, up, p[1], p[2]), v(b, up, p[1], p[2]), v(b, up, q[1], q[2])]), put([v(a, up, p[1], p[2]), v(b, up, q[1], q[2]), v(a, up, q[1], q[2])]);
      }
    }
    const [p, q, r, s] = [v(a, -1, 1, 0), v(b, -1, 1, 0), v(b, 1, 1, 0), v(a, 1, 1, 0)];
    tube.push(...p, ...r, ...q, ...p, ...s, ...r);
  }
  const ball: number[] = [];
  const [round, high] = [16 + steps * 8, 10 + steps * 4];
  const on = (i: number, k: number) => {
    const [t, f] = [(i / round) * Math.PI * 2, (k / high) * Math.PI];
    return [Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)];
  };
  for (let i = 0; i < round; i++) for (let k = 0; k < high; k++) {
    const q = [on(i, k), on(i + 1, k), on(i + 1, k + 1), on(i, k + 1)];
    for (const c of [0, 1, 2, 0, 2, 3]) ball.push(...q[c], ...q[c]);
  }
  // A stone or a tree top: a ball with few, flat, uneven sides
  const rock: number[] = [];
  const bump = (i: number, k: number) => {
    const w = k % 6 ? 0.86 + 0.16 * Math.abs(Math.sin((i % 9) * 12.9 + k * 7.3)) : 0.95;
    const [t, f] = [((i + (k % 2) * 0.5) / 9) * Math.PI * 2, (k / 6) * Math.PI];
    return [Math.sin(f) * Math.cos(t) * w, Math.cos(f) * w, Math.sin(f) * Math.sin(t) * w];
  };
  const face = (a: number[], b: number[], c: number[]) => {
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n);
    if (l < 1e-6) return;
    const out = n[0] * a[0] + n[1] * a[1] + n[2] * a[2] > 0;
    n = n.map((x) => (out ? x : -x) / l);
    for (const p of out ? [a, b, c] : [a, c, b]) rock.push(...p, ...n);
  };
  for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) {
    const [a, b, c, d] = [bump(i, k), bump(i + 1, k), bump(i + 1, k + 1), bump(i, k + 1)];
    if (k % 2) face(a, b, c), face(a, c, d);
    else face(a, b, d), face(b, c, d);
  }
  // High at the back (-z), down to nothing in front
  const wedge: number[] = [];
  const flat = (n: number[], ...p: number[][]) => { for (let i = 1; i < p.length - 1; i++) for (const c of [p[0], p[i], p[i + 1]]) wedge.push(...c, ...n); };
  flat([0, 0.707, 0.707], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, -1]);
  flat([0, 0, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]);
  flat([0, -1, 0], [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]);
  flat([-1, 0, 0], [-1, -1, -1], [-1, -1, 1], [-1, 1, -1]);
  flat([1, 0, 0], [1, -1, -1], [1, 1, -1], [1, -1, 1]);
  return { block, tube, ball, rock, wedge };
}

function numbers(p: Part, to: Float32Array, o: number) {
  const wedge = p.shape === "wedge";
  to.set([...p.at, wedge ? 0 : p.round, ...p.turn, ...p.size, p.taper, ...p.color, p.material, p.motion, p.phase, p.how, HOWS[p.shape]], o * FLOATS);
}

export async function createWorld(canvas: HTMLCanvasElement, { de, onLost }: { de: boolean; onLost: () => void }): Promise<World> {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) throw new Error("No WebGL");
  const program = (vs: string, fs: string) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    // The same place for the same thing in every program, so they can share the meshes
    ["aSign", "aNor", "iAt", "iTurn", "iSize", "iColor", "iMore"].forEach((name, i) => gl.bindAttribLocation(p, i, name));
    gl.linkProgram(p);
    const at = new Map<string, WebGLUniformLocation | null>();
    return { p, u: (name: string) => (at.has(name) || at.set(name, gl.getUniformLocation(p, name)), at.get(name) ?? null) };
  };
  const part = program(PART_VS, PART_FS);
  const shade = program(SHADE_VS, SHADE_FS);
  const sky = program(SKY_VS, SKY_FS);
  const halo = program(HALO_VS, HALO_FS);
  const text = program(TEXT_VS, TEXT_FS);
  for (const { p } of [part, shade, sky, halo, text])
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error((gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join() + gl.getProgramInfoLog(p));

  const small = window.innerWidth < 700;
  const buffer = (data: Float32Array | number[]) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data instanceof Float32Array ? data : new Float32Array(data), gl.STATIC_DRAW);
    return b;
  };
  const point = (at: number, size: number, stride: number, offset: number, each = 0) => {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(at, each);
  };
  const meshes = [shapes(1), shapes(small ? 2 : 3)].map((set) => Object.fromEntries(SHAPES.map((s) => [s, { data: buffer(set[s]), count: set[s].length / 6 }])) as Record<Shape, { data: WebGLBuffer; count: number }>);

  /** All parts of one shape in one draw call. */
  const heap = (fine: number, shape: Shape, list: Float32Array, moving = false) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, meshes[fine][shape].data);
    point(0, 3, 6, 0), point(1, 3, 6, 3);
    const data = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, data);
    gl.bufferData(gl.ARRAY_BUFFER, list, moving ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    for (let i = 0; i < 5; i++) point(2 + i, 4, FLOATS, i * 4, 1);
    return { vao, data, many: list.length / FLOATS, corners: meshes[fine][shape].count };
  };
  const heaps = (parts: Part[]) =>
    SHAPES.map((shape) => {
      const mine = parts.filter((p) => p.shape === shape);
      const list = new Float32Array(mine.length * FLOATS);
      mine.forEach((p, i) => numbers(p, list, i));
      return heap(shape === "ball" || shape === "tube" ? 1 : 0, shape, list);
    }).filter((h) => h.many);

  // The letters: all labels of all themes in one picture
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-montserrat") || "sans-serif";
  await document.fonts.load(`900 64px ${family}`).catch(() => null);
  const paper = document.createElement("canvas");
  paper.width = paper.height = 2048;
  const pen = paper.getContext("2d")!;
  pen.textAlign = "center";
  pen.lineJoin = "round";
  let row = 0, column = 0, tallest = 0;
  const written = new Map<string, number[]>();
  const write = (l: Label) => {
    const key = JSON.stringify(l.lines);
    const old = written.get(key);
    if (old) return old;
    pen.font = `900 64px ${family}`;
    const w = Math.ceil(Math.max(...l.lines.map(([t]) => pen.measureText(t).width)) + 34);
    const h = l.lines.length * 72 + 26;
    if (column + w > 2048) column = 0, row += tallest, tallest = 0;
    l.lines.forEach(([t, color], i) => {
      const [x, y] = [column + w / 2, row + 66 + i * 72];
      pen.strokeStyle = "#0d0f14";
      pen.lineWidth = 17;
      pen.strokeText(t, x, y + 3);
      pen.fillStyle = color;
      pen.fillText(t, x, y);
    });
    const piece = [column / 2048, row / 2048, w / 2048, h / 2048];
    column += w + 4;
    tallest = Math.max(tallest, h + 4);
    written.set(key, piece);
    return piece;
  };

  const maps = themes(de).map(({ parts, labels, look }) => {
    const list = labels.flatMap((l) => [...l.at, l.high * l.lines.length * (l.lines.length > 1 ? 0.78 : 1), ...write(l)]);
    const letters = gl.createVertexArray();
    gl.bindVertexArray(letters);
    buffer([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);
    point(gl.getAttribLocation(text.p, "aCorner"), 2, 2, 0);
    buffer(list);
    point(gl.getAttribLocation(text.p, "iPlace"), 4, 8, 0, 1), point(gl.getAttribLocation(text.p, "iPiece"), 4, 8, 4, 1);
    const spots = parts.filter((p) => p.material === NEON && p.at[1] < 40).flatMap((p) => {
      const s = Math.cbrt(p.size[0] * p.size[1] * p.size[2]);
      return [...p.at, Math.min(16, (s + 1) * 4), ...p.color.map((c) => c * 0.34), 0];
    });
    for (let i = 0; i < (small ? 60 : 150); i++) {
      const r = Math.random;
      const tint = [[0.55, 0.5, 0.9], [0.5, 0.75, 0.8], [0.9, 0.85, 0.3]][look.kind];
      spots.push((r() - 0.5) * 110, r() * (look.kind === 2 ? 14 : 34) + 1, 22 - r() * 80, (look.kind === 1 ? 0.9 : 0.55) + r() * 0.7, ...tint, look.kind + 1);
    }
    const lights = gl.createVertexArray();
    gl.bindVertexArray(lights);
    buffer(spots);
    point(gl.getAttribLocation(halo.p, "aSpot"), 4, 8, 0), point(gl.getAttribLocation(halo.p, "aTint"), 4, 8, 4);
    return { look, heaps: heaps(parts), letters, words: labels.length, lights, spots: spots.length / 8, colors: { top: lin(look.skyTop), low: lin(look.skyLow), sun: lin(look.sun), around: lin(look.ambient), ground: lin(look.ground) } };
  });
  const words = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, words);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const nothing = gl.createVertexArray();

  /** People, pets and goods are laid down again for every picture. */
  const room = 700;
  const moving = SHAPES.filter((s) => s !== "wedge" && s !== "rock").map((shape) => ({ shape, list: new Float32Array(room * FLOATS), n: 0, ...heap(1, shape, new Float32Array(room * FLOATS), true) }));

  const map = small ? 1536 : 2560;
  const shadow = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadow);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, map, map);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const dark = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, dark);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  let now = -1;
  let before = 0;
  let next = -1;
  let since = 0;
  let first = true;
  let time = 3;
  const turn = { by: 0, up: 0, speed: 0, held: false, x: 0, y: 0 };
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  let ratio = 1;
  let most = 2;
  let away = 27;
  let tan = [1, 1];
  let shift = 0;

  const unit = (v: number[]) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const inner = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** Looks from "eye" along -d. Rows r, u, d and the projection put into one, column by column. */
  const matrix = (r: number[], u: number[], d: number[], eye: number[], proj: (v: number[]) => number[]) =>
    new Float32Array([0, 1, 2, 3].flatMap((c) => proj(c < 3 ? [r[c], u[c], d[c], 0] : [-inner(r, eye), -inner(u, eye), -inner(d, eye), 1])));

  const sunAt = unit([-0.52, 1, 0.42]);
  const sunCam = (() => {
    const r = unit(cross([0, 1, 0], sunAt)), u = cross(sunAt, r);
    const mid = [0, 0, -18].map((v, i) => v + sunAt[i] * 120);
    const [w, h] = [66, 56];
    return matrix(r, u, sunAt, mid, ([x, y, z, o]) => [x / w, y / h, (-z - 130 * o) / 130, o]);
  })();

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    ratio = Math.min(window.devicePixelRatio || 1, most, Math.max(0.75, Math.sqrt(PIXELS / (w * h))));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const tall = w / h < 1;
    const t = Math.tan(((tall ? 66 : 47) * Math.PI) / 360);
    tan = [(t * w) / h, t];
    away = tall ? 33 : 37;
    // The slab with the sentence covers the lower part, so the middle sits a little higher.
    shift = tall ? 0.12 : 0.02;
    if (now >= 0) draw();
  };

  function draw() {
    if (!gl) return;
    const wave = now < 0 ? 0 : since > DONE ? FULL : Math.max(0, since - (first ? 0.1 : LAND)) * SPEED;
    const changing = wave < FULL && !first;
    const here = maps[Math.max(now, 0)];
    const there = maps[before];

    const yaw = 0.24 + turn.by + lean.x * 0.09 + Math.sin(time * 0.21) * 0.05;
    const pitch = Math.min(0.9, Math.max(0.08, 0.2 + turn.up + lean.y * 0.05 + Math.sin(time * 0.17) * 0.015));
    const d = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const r = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const u = cross(d, r);
    const start = first ? Math.max(0, 1 - since / 2.6) ** 3 : 0;
    const long = away * (1 + start * 0.7) + (changing ? Math.sin(Math.min(1, since / DONE) * Math.PI) * 3.4 : 0);
    const eye = [AT.x + d[0] * long, AT.y + d[1] * long, AT.z + d[2] * long];
    const [near, far] = [1, 420];
    const cam = matrix(r, u, d, eye, ([x, y, z, o]) => [x / tan[0], y / tan[1] - z * shift, (z * (far + near) + o * 2 * far * near) / (near - far), -z]);

    for (const m of moving) m.n = 0;
    people((p) => {
      // The first time nobody walks where there is no ground yet
      if (first && Math.hypot(p.at[0] - FROM[0], p.at[2] - FROM[1]) > wave - 12) return;
      const m = moving.find((k) => k.shape === p.shape);
      if (m && m.n < room) numbers(p, m.list, m.n++);
    }, { time, since, look: here.look, before: there.look, wave, from: FROM, first, face: Math.sin(time * 0.35) * 0.12 });
    for (const m of moving) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.data);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.list, 0, m.n * FLOATS);
    }

    const all = ({ u: at }: typeof part, last: boolean) => {
      gl.uniform1f(at("uTime"), time);
      gl.uniform1f(at("uWave"), wave);
      gl.uniform1f(at("uFirst"), first ? 1 : 0);
      gl.uniform2f(at("uFrom"), FROM[0], FROM[1]);
      gl.uniformMatrix4fv(at("uSun"), false, sunCam);
      for (const [side, t] of changing ? [[0, there], [1, here]] as const : [[1, here]] as const) {
        if (last) light(t);
        gl.uniform1f(at("uSide"), side);
        for (const h of t.heaps) {
          gl.bindVertexArray(h.vao);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, h.corners, h.many);
        }
      }
      if (last) light(here);
      gl.uniform1f(at("uWave"), FULL);
      gl.uniform1f(at("uFirst"), 0);
      for (const m of moving) if (m.n) {
        gl.bindVertexArray(m.vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, m.corners, m.n);
      }
    };
    const air = (at: (n: string) => WebGLUniformLocation | null, t: typeof here) => {
      gl.uniform3fv(at("uSkyTop"), t.colors.top);
      gl.uniform3fv(at("uSkyLow"), t.colors.low);
      gl.uniform3fv(at("uSunColor"), t.colors.sun);
      gl.uniform3fv(at("uAmbient"), t.colors.around);
      gl.uniform3fv(at("uGround"), t.colors.ground);
      gl.uniform2fv(at("uFog"), t.look.fog);
      gl.uniform1f(at("uKind"), t.look.kind);
      gl.uniform3fv(at("uSunAt"), sunAt);
      gl.uniform3fv(at("uEye"), eye);
      gl.uniform1f(at("uTime"), time);
    };
    const light = (t: typeof here) => air(part.u, t);

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    if (now >= 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dark);
      gl.viewport(0, 0, map, map);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 3);
      gl.useProgram(shade.p);
      all(shade, false);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.03, 0.035, 0.045, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sky.p);
    gl.bindVertexArray(nothing);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix3fv(sky.u("uAxes"), false, [...r, ...u, ...d]);
    gl.uniform2f(sky.u("uTan"), tan[0], tan[1]);
    const clear = Math.min(1, Math.max(0, (since - (first ? 0 : LAND + 0.2)) / 1.3));
    for (const [t, much] of [[there, first ? 0 : 1], [here, now < 0 ? 0 : clear]] as const) {
      if (!much || (t !== here && clear >= 1)) continue;
      air(sky.u, t);
      gl.uniform1f(sky.u("uMuch"), much);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (now < 0) return;

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.useProgram(part.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadow);
    gl.uniform1i(part.u("uShadow"), 0);
    gl.uniform1f(part.u("uTexel"), 1 / map);
    gl.uniformMatrix4fv(part.u("uCam"), false, cam);
    all(part, true);

    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.useProgram(text.p);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, words);
    gl.uniform1i(text.u("uText"), 1);
    gl.uniformMatrix4fv(text.u("uCam"), false, cam);
    gl.uniform3fv(text.u("uRight"), r);
    gl.uniform3fv(text.u("uUp"), u);
    gl.uniform1f(text.u("uWave"), first ? wave : FULL);
    gl.uniform1f(text.u("uBig"), tan[0] < tan[1] ? 1.2 : 1);
    gl.uniform2f(text.u("uFrom"), FROM[0], FROM[1]);
    gl.bindVertexArray(here.letters);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, here.words);

    gl.useProgram(halo.p);
    gl.uniformMatrix4fv(halo.u("uCam"), false, cam);
    gl.uniform1f(halo.u("uTime"), time);
    gl.uniform1f(halo.u("uDots"), canvas.height / tan[1] / 2);
    gl.uniform2f(halo.u("uFrom"), FROM[0], FROM[1]);
    for (const [t, much, w] of [[there, changing ? 1 - clear : 0, FULL], [here, 1, wave]] as const) {
      if (!much) continue;
      gl.uniform1f(halo.u("uWave"), w);
      gl.uniform1f(halo.u("uMuch"), much);
      gl.bindVertexArray(t.lights);
      gl.drawArrays(gl.POINTS, 0, t.spots);
    }
    gl.depthMask(true);
  }

  const begin = (i: number) => {
    before = Math.max(now, 0);
    first = now < 0;
    now = i;
    since = 0;
    next = -1;
  };

  // Pictures that come late: fewer pixels, down to a floor.
  let count = -40;
  let sum = 0;
  const judge = (ms: number) => {
    if (ms > 500 || ++count <= 0) return;
    sum += ms;
    if (count < 45) return;
    if (sum / count > 20 && ratio > 0.75) {
      most = Math.max(0.75, ratio * 0.8);
      resize();
    }
    count = -10;
    sum = 0;
  };

  /** The first map grows with the scrolling: when most of the window is in sight, it stands. */
  const pace = () => {
    const box = canvas.getBoundingClientRect();
    const seen = (window.innerHeight - box.top) / Math.min(box.height, window.innerHeight);
    const ahead = 1.1 + (seen / 0.6) * 2 - since;
    return ahead > 0 ? Math.min(1.8, 1 + ahead) : 0.5;
  };

  let frame = 0;
  let last = 0;
  const loop = (at: number) => {
    frame = requestAnimationFrame(loop);
    const ms = last ? at - last : 16;
    last = at;
    judge(ms);
    const dt = Math.min(ms / 1000, 0.05);
    time += dt;
    // Somebody already picked the next one: finish quickly, then change.
    since += dt * (next >= 0 ? 2.4 : first ? pace() : 1);
    if (next >= 0 && since > DONE) begin(next);
    if (!turn.held) {
      turn.by += turn.speed * dt;
      turn.speed *= Math.exp(-2.6 * dt);
      // Let go, the camera slowly comes back behind the player.
      if (Math.abs(turn.speed) < 0.12) turn.by = ease(turn.by, 0, 0.7, dt), turn.up = ease(turn.up, 0, 0.7, dt);
    }
    turn.by = Math.max(-1.35, Math.min(0.9, turn.by));
    lean.x = ease(lean.x, lean.tx, 3, dt);
    lean.y = ease(lean.y, lean.ty, 3, dt);
    draw();
  };

  const move = (e: PointerEvent) => {
    if (turn.held) {
      const by = (e.clientX - turn.x) * -0.006;
      if (e.pointerType !== "touch") turn.up = Math.min(0.6, Math.max(-0.17, turn.up + (e.clientY - turn.y) * 0.003));
      [turn.x, turn.y] = [e.clientX, e.clientY];
      turn.by += by;
      turn.speed = turn.speed * 0.6 + by * 60 * 0.4;
      return;
    }
    if (e.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    const [x, y] = [((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2];
    if (Math.abs(y) < 1.2) [lean.tx, lean.ty] = [Math.max(-1, Math.min(1, x)), y];
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    turn.held = true;
    [turn.x, turn.y] = [e.clientX, e.clientY];
    turn.speed = 0;
    canvas.setPointerCapture(e.pointerId);
  };
  const up = () => void (turn.held = false);
  const out = () => void (lean.tx = lean.ty = 0);
  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    onLost();
  };
  window.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", out);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("webglcontextlost", lost);
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  resize();
  draw();

  return {
    show(i) {
      if (i === now && next < 0) return;
      if (now < 0 || since > DONE) begin(i);
      else next = i;
    },
    run(on) {
      cancelAnimationFrame(frame);
      last = 0;
      count = -40;
      sum = 0;
      if (on) frame = requestAnimationFrame(loop);
    },
    dispose() {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", out);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
