/**
 * Block world of the long video "How to make Roblox games with AI": a volcano island drawn on a 2D canvas
 * with a free orbit camera (orthographic, painter's order). Everything is a pure function of time, so the
 * world can grow block by block, erupt, change its light and be filmed from any side.
 * Units: 1 = one block. x to the right-front, y to the left-front, z up. It is a drawing, not a generated game.
 */
export type V3 = [number, number, number];
export type Cam = { yaw?: number; pitch?: number; zoom?: number; at?: V3; cx?: number; cy?: number; shake?: number };
export type Guy = { x: number; y: number; z?: number; face: number; walk?: number; arms?: "up" | "mine" | "down"; swing?: number; shirt: string; pants: string; hat?: string; hair?: string; k?: number; pick?: string; bag?: number };
export type World = {
  /** 0..1 progress of each layer; the blocks of a layer fall one after another */
  land: number; volcano: number; crystals: number; shop: number; dock: number; palms: number;
  /** boat along its way out to sea, 0 = at the dock */
  boat: number; boatK?: number;
  /** seconds since the eruption started, < 0 = calm */
  erupt: number;
  /** lava that is already in the crater */
  smoke?: number;
  /** 0 midday .. 1 sunset */
  sun: number;
  guys?: Guy[];
  /** index of crystals that are already mined */
  mined?: number[];
  /** "disc" floats on the white stage, "full" fills the canvas with sea and sky */
  sea?: "disc" | "full" | "none";
  flat?: boolean;
  /** mess: blocks jump out of place (0..1) */
  mess?: number;
  /** size of the water disc, default follows the land */
  disc?: number;
  /** size of single crystals, 1 = normal */
  pulse?: number[];
  /** more than one boat trip: heads that travel with the boat */
  crew?: { shirt: string; pants: string; hat?: string; hair?: string }[];
};
export const WORLD: World = { land: 1, volcano: 1, crystals: 1, shop: 1, dock: 1, palms: 1, boat: 0, erupt: -1, sun: 0, smoke: 1 };

const TAU = Math.PI * 2;
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const bounce = (k: number) => { if (k >= 1) return 1; if (k <= 0) return 0; const c = 1.35; const p = k - 1; return 1 + (c + 1) * p * p * p + c * p * p; };

/* ------------------------------------------------------------ colours */

type RGB = [number, number, number];
const cache = new Map<string, RGB>();
const rgb = (h: string): RGB => { let c = cache.get(h); if (!c) { const n = parseInt(h.slice(1), 16); c = [n >> 16, (n >> 8) & 255, n & 255]; cache.set(h, c); } return c; };
/** light: face brightness 0..1.2, warm 0..1 pushes to sunset colours */
function shade(h: string, l: number, warm: number, a = 1) {
  const [r, g, b] = rgb(h);
  const sh = cl(1 - l, 0, 1);
  // shadows go blue at noon and purple at sunset, light goes golden
  const R = r * mix(l, l * 1.1 + 0.05, warm) + mix(0, 14, warm) + sh * mix(6, 34, warm);
  const G = g * mix(l, l * 0.99, warm) + sh * mix(12, 8, warm);
  const B = b * mix(l, l * 0.78, warm) + sh * mix(28, 78, warm);
  return `rgba(${Math.min(255, R) | 0},${Math.min(255, G) | 0},${Math.min(255, B) | 0},${a})`;
}

/* ------------------------------------------------------------ terrain */

const N = 30, H0 = N / 2;
export const VOLC: V3 = [-3.6, -3.6, 0];
const VR = 6.1;
type Tile = { i: number; j: number; x: number; y: number; h: number; vh: number; kind: "sand" | "grass" | "path"; d: number; vd: number; n: number };
const TILES: Tile[] = [];
const IDX = new Int16Array(N * N).fill(-1);
const wob = (a: number) => 11.6 + Math.sin(a * 3 + 0.6) * 0.9 + Math.sin(a * 5 + 2.1) * 0.55;
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  const x = i - H0 + 0.5, y = j - H0 + 0.5, r = Math.hypot(x, y), R = wob(Math.atan2(y, x));
  if (r > R) continue;
  const vd = Math.hypot(x - VOLC[0], y - VOLC[1]);
  let vh = 0;
  if (vd < VR) { const c = VR - vd; vh = Math.round((Math.pow(c, 1.22) * 1.12 + (rnd(i * 31 + j, 3) - 0.5) * 0.8) * 2) / 2; if (vd < 1.45) vh = 5.8; else vh = Math.min(vh, 7.6); }
  const sand = R - r < 1.9;
  const onPath = !sand && ((Math.abs(y - 1.5) < 0.6 && x > 2) || (Math.abs(x - 2.5) < 0.6 && y > 1 && y < 6.6));
  IDX[i * N + j] = TILES.length;
  TILES.push({ i, j, x, y, h: sand ? 0.5 : 1, vh, kind: sand ? "sand" : onPath ? "path" : "grass", d: r / 13, vd, n: rnd(i * 57 + j * 13) });
}
const tileAt = (x: number, y: number) => { const i = Math.floor(x + H0), j = Math.floor(y + H0); if (i < 0 || j < 0 || i >= N || j >= N) return null; const k = IDX[i * N + j]; return k < 0 ? null : TILES[k]; };
export const ground = (x: number, y: number, volcano = 1) => { const q = tileAt(x, y); return q ? q.h + (q.vh > 0 ? q.vh * volcano : 0) : 0.9; };

/** crystals: x, y, size, colour */
export const CRYSTALS: [number, number, number, string][] = [
  [6.5, -4.5, 1.25, "#8a5cff"], [8.5, -2.5, 0.95, "#29c8ff"], [5.5, -7.5, 1.05, "#29c8ff"], [8.5, -5.5, 0.85, "#ff5fb0"],
  [-5.5, 5.5, 1.15, "#29c8ff"], [-7.5, 3.5, 0.9, "#8a5cff"], [-3.5, 8.5, 0.95, "#ff5fb0"], [4.5, -1.5, 0.8, "#8a5cff"],
];
export const SHOP: V3 = [4.6, 6, 1];
const PALMS: [number, number, number][] = [[10.4, 4.6, 0.95], [-8.4, 7, 1.1], [0.4, 9.6, 0.95], [9.6, -5.6, 1.05], [2, -9.2, 1], [-9.8, 1.2, 0.9], [-6.6, -9.2, 0.9]];
export const DOCK_Y = 1.5;
export const boatPos = (b: number): V3 => [14.6 + b * 22, DOCK_Y + 2.3 + b * b * 5, 0];

/** shadow factor per tile: march over the height field towards the sun */
const shadowCache = new Map<string, Float32Array>();
function shadows(volcano: number, sun: number, shop: number) {
  const key = `${Math.round(volcano * 20)}|${Math.round(sun * 40)}|${shop > 0.9 ? 1 : 0}`;
  let s = shadowCache.get(key);
  if (s) return s;
  const v = Math.round(volcano * 20) / 20, q = Math.round(sun * 40) / 40;
  const slope = mix(1.5, 0.34, q), a = mix(-2.5, -2.05, q), dx = Math.cos(a), dy = Math.sin(a);
  s = new Float32Array(TILES.length);
  TILES.forEach((T, n) => {
    const h = T.h + T.vh * v;
    let sh = 0;
    for (let m = 0.7; m < 18; m += 0.5) {
      const o = tileAt(T.x + dx * m, T.y + dy * m);
      if (!o) { if (m > 3) break; continue; }
      let oh = o.h + o.vh * v;
      if (shop > 0.9 && Math.abs(o.x - SHOP[0]) < 1.6 && Math.abs(o.y - SHOP[1]) < 1.1) oh += 2.6;
      const over = oh - (h + m * slope);
      if (over > 0) sh = Math.max(sh, cl(over * 1.6 + 0.3));
      if (sh >= 1) break;
    }
    s![n] = sh;
  });
  if (shadowCache.size > 60) shadowCache.clear();
  shadowCache.set(key, s);
  return s;
}

/* ------------------------------------------------------------ painter */

export function view(cam: Cam, w: number, h: number, t = 0) {
  const yaw = ((cam.yaw ?? 45) * Math.PI) / 180, p = ((cam.pitch ?? 33) * Math.PI) / 180;
  const S = (cam.zoom ?? 1) * (w / 34), c = Math.cos(yaw), s = Math.sin(yaw), sp = Math.sin(p), cp = Math.cos(p);
  const at = cam.at ?? [0, 0, 1];
  const k = cam.shake ?? 0;
  const ox = (cam.cx ?? w / 2) + k * (Math.sin(t * 61) * 0.6 + Math.sin(t * 97 + 1) * 0.4), oy = (cam.cy ?? h / 2) + k * (Math.sin(t * 73 + 2) * 0.6 + Math.sin(t * 113) * 0.4);
  const ax = at[0] * c - at[1] * s, ay = at[0] * s + at[1] * c;
  const P = (x: number, y: number, z: number): [number, number] => [ox + (x * c - y * s - ax) * S, oy + (x * s + y * c - ay) * S * sp - (z - at[2]) * S * cp];
  return { P, S, c, s, sp, cp, depth: (x: number, y: number) => x * s + y * c };
}
export type View = ReturnType<typeof view>;

export function drawWorld(g: CanvasRenderingContext2D, W: number, H: number, cam: Cam, w: World, t: number) {
  const v = view(cam, W, H, t);
  const { P, S, c, s, sp, cp, depth } = v;
  const warm = cl(w.sun);
  const E = w.erupt;
  const hot = E > 0 ? cl(E * 2.2) * (0.86 + 0.14 * Math.sin(t * 11)) : 0;
  g.clearRect(0, 0, W, H);
  g.lineJoin = "round";
  // light per face normal (sun comes from the back left, lower and warmer in the evening)
  const la = mix(-2.5, -2.05, warm), lx = Math.cos(la), ly = Math.sin(la);
  const side = (nx: number, ny: number) => mix(0.74, 0.66, warm) + 0.17 * (nx * lx + ny * ly) + 0.05 * (nx * c - ny * s);
  const TOP = mix(1, 1.02, warm);
  const fill = (pts: [number, number][], col: string, seam = true) => {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.fillStyle = col; g.fill();
    if (seam) { g.strokeStyle = col; g.lineWidth = 0.8; g.stroke(); }
  };

  /* sea */
  const sea = w.sea ?? "disc";
  const seaC = mix3("#36b8f2", "#ff9a5c", warm * 0.72), seaD = mix3("#1b83d4", "#a83f7c", warm * 0.8), foam = mix3("#d9f6ff", "#ffe2bd", warm);
  if (sea === "full") {
    const horizon = P(-26 * s, -26 * c, 0)[1];
    const sky = g.createLinearGradient(0, 0, 0, Math.max(10, horizon));
    sky.addColorStop(0, mix3("#4bb4ff", "#7a4bb0", warm)); sky.addColorStop(1, mix3("#d5f0ff", "#ffc56a", warm));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, horizon, 0, H);
    gr.addColorStop(0, mix3("#7fd4fb", "#ffb27a", warm)); gr.addColorStop(0.5, seaC); gr.addColorStop(1, seaD);
    g.fillStyle = gr; g.fillRect(0, Math.max(0, horizon), W, H);
  }
  const landK = w.disc !== undefined ? cl(w.disc) : cl(w.land * 3);
  const discR = 18.6 * (w.disc ?? bounce(cl(w.land * 2.6)));
  if (sea === "disc" && discR > 0.2) {
    const [x0, y0] = P(0, 0, 0), rx = discR * S, ry = rx * sp, th = 1.5 * S * cp;
    g.fillStyle = `rgba(30,45,80,${0.13 * landK})`;
    g.beginPath(); g.ellipse(x0, y0 + th + 34 * (W / 1920), rx * 0.95, ry * 0.95, 0, 0, TAU); g.fill();
    g.fillStyle = `rgba(30,45,80,${0.07 * landK})`;
    g.beginPath(); g.ellipse(x0, y0 + th + 62 * (W / 1920), rx * 0.86, ry * 0.86, 0, 0, TAU); g.fill();
    g.fillStyle = seaD; g.beginPath(); g.ellipse(x0, y0 + th, rx, ry, 0, 0, Math.PI); g.lineTo(x0 - rx, y0); g.ellipse(x0, y0, rx, ry, 0, Math.PI, 0, true); g.closePath(); g.fill();
    g.fillStyle = mix3("#2a9be2", "#b45c6c", warm * 0.7); g.fillRect(x0 - rx, y0 - 1, 0, 0);
    const gr = g.createRadialGradient(x0, y0, rx * 0.35, x0, y0, rx);
    gr.addColorStop(0, mix3("#6fe0f5", "#ffd27a", warm * 0.85)); gr.addColorStop(1, seaC);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x0, y0, rx, ry, 0, 0, TAU); g.fill();
    g.strokeStyle = foam; g.globalAlpha = 0.55; g.lineWidth = 0.1 * S; g.beginPath(); g.ellipse(x0, y0, rx - 0.12 * S, ry - 0.1 * S, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
  }
  if (sea !== "none") {
    // slow wave glints
    g.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const a = rnd(i, 1) * TAU + t * 0.012, r = sea === "disc" ? mix(13.4, 17.6, rnd(i, 2)) : mix(13.5, 34, rnd(i, 2));
      if (sea === "disc" && r > discR - 0.8) continue;
      const [x, y] = P(Math.cos(a) * r, Math.sin(a) * r, 0), k = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1);
      g.strokeStyle = foam; g.globalAlpha = 0.5 * k * landK; g.lineWidth = 0.11 * S; g.beginPath(); g.moveTo(x - 0.5 * S * (0.5 + k), y); g.lineTo(x + 0.5 * S * (0.5 + k), y); g.stroke();
    }
    g.globalAlpha = 1;
    // foam around the coast
    if (w.land > 0.35) {
      const o = cl((w.land - 0.35) * 3);
      for (let ring = 1; ring >= 0; ring--) {
        const grow = 0.55 + ring * 0.75 + 0.16 * Math.sin(t * 1.5 + ring * 1.4);
        g.beginPath();
        for (let m = 0; m <= 72; m++) { const a = (m / 72) * TAU, r = wob(a) + grow + 0.12 * Math.sin(a * 9 + t); const [x, y] = P(Math.cos(a) * r, Math.sin(a) * r, 0); if (m) g.lineTo(x, y); else g.moveTo(x, y); }
        g.closePath(); g.globalAlpha = (ring ? 0.32 : 0.6) * o; g.fillStyle = foam; g.fill();
      }
      g.globalAlpha = 1;
    }
  }

  /* boxes and friends */
  const boxAt = (x: number, y: number, z: number, bw: number, bd: number, bh: number, col: string, rot = 0, sx = 0, sy = 0, lit = 0, a = 1) => {
    // sx, sy: shift of the lower face (leaning limbs)
    const cr = Math.cos(rot), sr = Math.sin(rot), hw = bw / 2, hd = bd / 2;
    const cs: [number, number][] = [[hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd]].map(([p, q]) => [p * cr - q * sr, p * sr + q * cr]);
    const up = cs.map(([p, q]) => P(x + p, y + q, z + bh)), lo = cs.map(([p, q]) => P(x + p + sx, y + q + sy, z));
    for (let i = 0; i < 4; i++) {
      const na = rot + (i * Math.PI) / 2, nx = Math.cos(na), ny = Math.sin(na);
      if (nx * s + ny * c <= 0.001) continue;
      fill([up[i === 0 ? 0 : i], up[(i + 1) % 4], lo[(i + 1) % 4], lo[i === 0 ? 0 : i]], shade(col, lit || side(nx, ny), warm, a));
    }
    fill(up, shade(col, lit ? Math.min(1.25, lit * 1.12) : TOP, warm, a));
  };
  const blob = (x: number, y: number, z: number, r: number, a = 0.2) => { const [px, py] = P(x, y, z + 0.02); g.fillStyle = mix3a("#0b2a4a", "#3a1238", warm, a); g.beginPath(); g.ellipse(px, py, r * S, r * S * sp, 0, 0, TAU); g.fill(); };
  /** soft light that adds up */
  const glow = (x: number, y: number, z: number, r: number, col: string, a: number) => { const [px, py] = P(x, y, z); const gr = g.createRadialGradient(px, py, 0, px, py, r * S); const [cr, cg, cb] = col[0] === "#" ? rgb(col) : prgb(col); gr.addColorStop(0, `rgba(${cr},${cg},${cb},1)`); gr.addColorStop(0.4, `rgba(${cr},${cg},${cb},0.42)`); gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); g.save(); g.globalCompositeOperation = sea === "full" ? "lighter" : "source-atop"; g.globalAlpha = a; g.fillStyle = gr; g.fillRect(px - r * S, py - r * S, r * 2 * S, r * 2 * S); g.restore(); };

  const crystal = (x: number, y: number, z: number, r: number, col: string, rot: number) => {
    const spike = (ox: number, oy: number, q: number, hh: number, lean: number) => {
      const n = 5, tip = P(x + ox + lean * 0.25, y + oy, z + hh);
      const ring = (zz: number, rr: number, k: number) => Array.from({ length: n }, (_, i) => { const a = rot + (i / n) * TAU; return P(x + ox + Math.cos(a) * rr + lean * k, y + oy + Math.sin(a) * rr, zz); });
      const lo = ring(z - 0.1, q * 0.8, 0), up = ring(z + hh * 0.66, q, 0.17);
      const order = Array.from({ length: n }, (_, i) => i).map((i) => { const a = rot + ((i + 0.5) / n) * TAU; return { i, d: Math.cos(a) * s + Math.sin(a) * c, l: Math.cos(a) * lx + Math.sin(a) * ly }; }).sort((m, k) => m.d - k.d);
      for (const { i, d, l } of order) { if (d < -0.35) continue; const j = (i + 1) % n; fill([lo[i], lo[j], up[j], up[i]], shade(col, 0.86 + 0.2 * l, warm * 0.5)); fill([up[i], up[j], tip], shade(col, 1.12 + 0.24 * l, warm * 0.4)); }
    };
    spike(-0.34 * r, 0.2 * r, 0.24 * r, 0.95 * r, -0.5); spike(0.36 * r, 0.3 * r, 0.22 * r, 0.8 * r, 0.6); spike(0, 0, 0.36 * r, 1.75 * r, 0.12);
    if (warm > 0.3) glow(x, y, z + 0.7 * r, 1.9 * r, col, 0.34 * warm);
    const tw = (t * 0.45 + x * 0.37) % 1; if (tw < 0.22) { const k = Math.sin((tw / 0.22) * Math.PI), [px, py] = P(x + 0.1, y, z + 1.35 * r), q = 0.3 * S * k; g.fillStyle = `rgba(255,255,255,${k})`; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? q * 0.22 : q; g.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } g.closePath(); g.fill(); }
  };

  const guy = (q: Guy) => {
    const k = q.k ?? 1; if (k <= 0.01) return;
    const gz = q.z ?? ground(q.x, q.y, w.volcano), u = 0.92 * k, f = q.face, fx = Math.cos(f), fy = Math.sin(f), rx = -fy, ry = fx;
    const wk = q.walk ?? 0, sw = wk ? Math.sin(wk) : 0, bob = wk ? Math.abs(Math.cos(wk)) * 0.08 : 0, z = gz + bob * u;
    blob(q.x, q.y, gz, 0.48 * u, 0.24);
    const limb = (o: number, z0: number, len: number, th: number, dw: number, sws: number, col: string) => ({ d: depth(q.x + rx * o * u, q.y + ry * o * u), run: () => boxAt(q.x + rx * o * u, q.y + ry * o * u, z + z0 * u, th * u, dw * u, len * u, col, f, fx * sws * u, fy * sws * u) });
    [limb(-0.17, 0, 0.62, 0.3, 0.31, sw * 0.34, q.pants), limb(0.17, 0, 0.62, 0.3, 0.31, -sw * 0.34, q.pants)].sort((a, b) => a.d - b.d).forEach((a) => a.run());
    const skin = "#ffc99a";
    const armUp = q.arms === "up", mining = q.arms === "mine";
    const arm = (o: number, right: boolean) => ({ d: depth(q.x + rx * o * u, q.y + ry * o * u), run: () => {
      const ax = q.x + rx * o * u, ay = q.y + ry * o * u;
      if (armUp) { const wv = Math.sin(t * 9 + o * 4) * 0.12; boxAt(ax + rx * (o > 0 ? 0.08 : -0.08) * u, ay + ry * (o > 0 ? 0.08 : -0.08) * u, z + 1.16 * u, 0.24 * u, 0.24 * u, 0.62 * u, q.shirt, f, -rx * wv, -ry * wv); boxAt(ax + rx * (o > 0 ? 0.08 : -0.08) * u, ay + ry * (o > 0 ? 0.08 : -0.08) * u, z + 1.74 * u, 0.24 * u, 0.24 * u, 0.16 * u, skin, f); return; }
      if (mining && right) {
        const sk = q.swing ?? 0, an = mix(1.1, -0.35, sk); // pickaxe from above the head down to the rock
        const hx = ax + fx * 0.42 * Math.cos(an) * u, hy = ay + fy * 0.42 * Math.cos(an) * u, hz = z + (1.1 + 0.5 * Math.sin(an)) * u;
        boxAt((ax + hx) / 2, (ay + hy) / 2, (z + 1.02 * u + hz) / 2 - 0.12 * u, 0.4 * u, 0.24 * u, 0.24 * u, q.shirt, f);
        boxAt(hx, hy, hz - 0.12 * u, 0.22 * u, 0.24 * u, 0.24 * u, skin, f);
        const L = 1.05 * u, ta = an + 0.75, ex = hx + fx * Math.cos(ta) * L, ey = hy + fy * Math.cos(ta) * L, ez = hz + Math.sin(ta) * L;
        const a0 = P(hx, hy, hz), a1 = P(ex, ey, ez); g.strokeStyle = shade("#8a5a34", 0.95, warm); g.lineWidth = 0.13 * S * u; g.lineCap = "round"; g.beginPath(); g.moveTo(...a0); g.lineTo(...a1); g.stroke();
        const px = -Math.sin(ta), hd = 0.5 * u, b0 = P(ex + fx * px * hd, ey + fy * px * hd, ez + Math.cos(ta) * hd - 0.1 * u), b1 = P(ex - fx * px * hd, ey - fy * px * hd, ez - Math.cos(ta) * hd - 0.1 * u), bm = P(ex + fx * Math.cos(ta) * 0.16 * u, ey + fy * Math.cos(ta) * 0.16 * u, ez + Math.sin(ta) * 0.16 * u);
        g.strokeStyle = shade(q.pick ?? "#aeb7c4", 1.02, warm); g.lineWidth = 0.17 * S * u; g.beginPath(); g.moveTo(...b0); g.quadraticCurveTo(bm[0], bm[1], b1[0], b1[1]); g.stroke();
        return;
      }
      const ss = (right ? sw : -sw) * 0.36; boxAt(ax, ay, z + 0.74 * u, 0.24 * u, 0.24 * u, 0.44 * u, q.shirt, f, fx * ss * 0.7 * u, fy * ss * 0.7 * u); boxAt(ax + fx * ss * 0.7 * u, ay + fy * ss * 0.7 * u, z + 0.6 * u, 0.24 * u, 0.24 * u, 0.15 * u, skin, f, fx * ss * 0.3 * u, fy * ss * 0.3 * u);
    } });
    const body = { d: depth(q.x, q.y), run: () => { if (q.bag) { boxAt(q.x - fx * 0.32 * u, q.y - fy * 0.32 * u, z + 0.68 * u, 0.26 * u, 0.5 * u, 0.52 * u, "#8a5a34", f); } boxAt(q.x, q.y, z + 0.6 * u, 0.32 * u, 0.6 * u, 0.6 * u, q.shirt, f); if (q.bag && fx * s + fy * c < 0) { boxAt(q.x - fx * 0.32 * u, q.y - fy * 0.32 * u, z + 0.68 * u, 0.26 * u, 0.5 * u, 0.52 * u, "#8a5a34", f); for (let i = 0; i < Math.min(3, q.bag); i++) boxAt(q.x - fx * 0.32 * u + rx * (i - 1) * 0.15 * u, q.y - fy * 0.32 * u + ry * (i - 1) * 0.15 * u, z + 1.18 * u, 0.13 * u, 0.13 * u, 0.2 * u, CRYSTALS[i][3], f + 0.5, 0, 0, 1.1); } } };
    [arm(-0.43, false), arm(0.43, true), body].sort((a, b) => a.d - b.d).forEach((a) => a.run());
    // head
    const hz = z + 1.22 * u; boxAt(q.x, q.y, hz, 0.46 * u, 0.46 * u, 0.44 * u, skin, f);
    if (fx * s + fy * c > 0.12) { // face
      const F = (o: number, zz: number) => P(q.x + fx * 0.235 * u + rx * o * u, q.y + fy * 0.235 * u + ry * o * u, hz + zz * u);
      g.fillStyle = "#1a1410"; for (const o of [-0.1, 0.1]) { const e = F(o, 0.25); g.beginPath(); g.ellipse(e[0], e[1], 0.034 * S * u, 0.056 * S * u, 0, 0, TAU); g.fill(); }
      const m0 = F(-0.09, 0.13), m1 = F(0.09, 0.13), mm = F(0, 0.05); g.strokeStyle = "#7a2b20"; g.lineWidth = 0.035 * S * u; g.lineCap = "round"; g.beginPath(); g.moveTo(...m0); g.quadraticCurveTo(mm[0], mm[1], m1[0], m1[1]); g.stroke();
    }
    if (q.hat) { boxAt(q.x + fx * 0.06 * u, q.y + fy * 0.06 * u, hz + 0.4 * u, 0.66 * u, 0.56 * u, 0.07 * u, q.hat, f); boxAt(q.x, q.y, hz + 0.46 * u, 0.46 * u, 0.46 * u, 0.2 * u, q.hat, f); }
    else boxAt(q.x - fx * 0.02 * u, q.y - fy * 0.02 * u, hz + 0.36 * u, 0.52 * u, 0.52 * u, 0.2 * u, q.hair ?? "#5a3520", f);
  };

  const palm = (x: number, y: number, q: number, k: number) => {
    const z0 = ground(x, y, 0); const wv = Math.sin(t * 1.1 + x) * 0.06; let px = x, py = y, z = z0;
    blob(x + 0.3, y + 0.3, z0, 0.9 * q * k, 0.16);
    for (let i = 0; i < 5; i++) { boxAt(px, py, z, 0.36 * q * k, 0.36 * q * k, 0.62 * q * k + 0.02, i % 2 ? "#a8744a" : "#966240", 0.3); px += 0.09 * q + wv * i * 0.12; z += 0.6 * q * k; }
    const L = Array.from({ length: 7 }, (_, i) => i).map((i) => { const a = (i / 7) * TAU + 0.4; return { a, d: Math.cos(a) * s + Math.sin(a) * c }; }).sort((a, b) => a.d - b.d);
    for (const { a, d } of L) { const r = 1.75 * q * k, ex = px + Math.cos(a) * r, ey = py + Math.sin(a) * r, dz = 0.62 * q * k + wv, nx = -Math.sin(a) * 0.34 * q * k, ny = Math.cos(a) * 0.34 * q * k, mx = px + Math.cos(a) * r * 0.55, my = py + Math.sin(a) * r * 0.55, mz = z + 0.42 * q * k;
      fill([P(px, py, z + 0.1), P(mx + nx, my + ny, mz), P(ex, ey, z - dz)], shade("#35b95a", d > 0 ? 1 : 0.8, warm)); fill([P(px, py, z + 0.1), P(mx - nx, my - ny, mz), P(ex, ey, z - dz)], shade("#2aa04c", d > 0 ? 0.94 : 0.76, warm)); }
    boxAt(px, py, z - 0.12, 0.3 * q * k, 0.3 * q * k, 0.26 * q * k, "#6d4528", 0.4);
  };

  const shopDraw = (k: number) => {
    const [X, Y, Z] = SHOP; const part = (i: number, n = 7) => bounce(cl(k * n * 0.8 - i * 0.62)); const q = (i: number) => (1 - part(i)) * 7;
    const B = (i: number, x: number, y: number, z: number, a: number, b: number, h: number, col: string) => { if (k * 7 * 0.8 - i * 0.62 > 0) boxAt(X + x, Y + y, Z + z + q(i), a, b, h, col); };
    blob(X, Y, Z, 2.1 * cl(k * 3), 0.16);
    B(0, 0, 0, 0, 3.3, 2.3, 0.22, "#b98354");
    B(1, 0, -0.85, 0.22, 3, 0.3, 1.9, "#8f5f3b");
    B(2, -1.4, 0.8, 0.22, 0.22, 0.22, 2, "#6f482b"); 
    B(3, 0, 0.62, 0.22, 2.7, 0.55, 0.8, "#d9a066"); B(3, 0, 0.62, 1.02, 2.9, 0.75, 0.12, "#f3d3a2");
    if (k > 0.7) { for (let i = 0; i < 3; i++) crystal(X - 0.8 + i * 0.8, Y + 0.6, Z + 1.14, 0.36, CRYSTALS[i][3], i); }
    B(4, 1.4, 0.8, 0.22, 0.22, 0.22, 2, "#6f482b");
    for (let i = 0; i < 7; i++) { const kk = k * 7 * 0.8 - (4.6 + i * 0.12) * 0.62; if (kk <= 0) continue; const x = X - 1.62 + i * 0.54, z = Z + 2.2 + (1 - bounce(cl(kk))) * 7, col = i % 2 ? "#ffffff" : "#ff4d5e"; const a0 = P(x - 0.27, Y - 1.05, z + 0.62), a1 = P(x + 0.27, Y - 1.05, z + 0.62), b0 = P(x - 0.27, Y + 1.45, z), b1 = P(x + 0.27, Y + 1.45, z), c0 = P(x - 0.27, Y + 1.45, z - 0.3), c1 = P(x + 0.27, Y + 1.45, z - 0.3), cm = P(x, Y + 1.45, z - 0.42); fill([a0, a1, b1, b0], shade(col, 1, warm)); if (c > 0) fill([b0, b1, c1, cm, c0], shade(col, 0.84, warm)); if (i === 6 && s > 0) fill([a1, b1, P(x + 0.27, Y - 1.05, z)], shade("#c9303f", 0.8, warm)); }
  };

  const boat = (b: number, k: number) => {
    const [X, Y] = boatPos(b), z = 0.02 + Math.sin(t * 1.7) * 0.07 + (1 - bounce(k)) * 8, rot = b > 0 ? cl(b * 6) * 0.42 : 0, cr = Math.cos(rot), sr = Math.sin(rot);
    const B = (x: number, y: number, zz: number, a: number, d: number, h: number, col: string) => boxAt(X + x * cr - y * sr, Y + x * sr + y * cr, z + zz, a, d, h, col, rot);
    // hull with a pointed bow, wake behind it
    if (b > 0.01) for (let i = 0; i < 6; i++) { const u = (t * 1.2 + i / 6) % 1, [px, py] = P(X - cr * (2.6 + u * 5), Y - sr * (2.6 + u * 5), 0); g.fillStyle = foam; g.globalAlpha = (1 - u) * 0.6; g.beginPath(); g.ellipse(px, py, (0.5 + u) * S, (0.5 + u) * S * sp, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
    blob(X, Y, -0.05, 2.5, 0.14);
    B(-0.2, 0, 0, 4.2, 2, 0.75, "#9a5b34"); B(2.2, 0, 0.12, 0.9, 1.3, 0.63, "#8a4f2c"); B(2.85, 0, 0.3, 0.5, 0.6, 0.5, "#7c4526");
    B(-0.2, 0, 0.72, 4.3, 2.1, 0.14, "#ffffff"); B(-0.2, 0, 0.8, 3.8, 1.6, 0.08, "#d9a066");
    B(-1.6, 0, 0.86, 1, 1.4, 1, "#f4f6f9"); B(-1.6, 0, 1.86, 1.25, 1.65, 0.14, "#a6ff4d");
    B(0.6, 0, 0.8, 0.16, 0.16, 3.7, "#6f482b");
    const Q = (x: number, y: number, zz: number) => P(X + x * cr - y * sr, Y + x * sr + y * cr, z + zz), bl = 0.35 + Math.sin(t * 1.4) * 0.1;
    fill([Q(0.72, 0, 4.3), Q(2.5, bl, 1.5), Q(0.72, 0, 1.3)], shade("#ffffff", 1, warm)); fill([Q(0.72, 0, 3), Q(1.62, bl * 0.6, 2.86), Q(2.06, bl * 0.8, 2.2), Q(0.72, 0, 2.2)], shade("#a6ff4d", 1, warm));
    fill([Q(0.5, 0, 4.2), Q(-0.85, -bl, 1.4), Q(0.5, 0, 1.4)], shade("#e9edf3", 0.95, warm));
  };

  /* depth sorted list */
  const items: { d: number; run: () => void }[] = [];
  const sh = shadows(w.volcano, w.sun, w.shop);
  const flow = (T: Tile) => { // lava runs down three gullies
    if (E <= 0 || T.vh <= 0) return 0; const a = Math.atan2(T.y - VOLC[1], T.x - VOLC[0]);
    let m = 0; for (const [aa, wd] of [[0.78, 0.33], [-0.35, 0.24], [1.95, 0.26], [2.9, 0.2]]) { let da = Math.abs(a - aa); da = Math.min(da, TAU - da); const lim = wd + 0.12 * Math.sin(T.vd * 2 + aa * 9); if (da * T.vd < lim * 3.4) m = 1; }
    return m * cl((E - 0.25 - (T.vd - 1.2) * 0.3) * 2.5);
  };
  const colH = (T: Tile) => T.h + T.vh * bounce(cl(w.volcano * 1.9 - T.vd / VR * 0.9)) * (T.vh > 0 ? 1 : 0);
  const landP = (T: Tile) => cl((w.land * 2.05 - 0.28 - T.d * 0.75 - T.n * 0.2) * 1.9);
  const mess = w.mess ?? 0;
  for (let n = 0; n < TILES.length; n++) {
    const T = TILES[n], p = landP(T); if (p <= 0) continue;
    items.push({ d: depth(T.x, T.y) - 0.5, run: () => {
      const k = bounce(p), drop = (1 - k) * 9 + (mess ? mess * (T.n * 5 - 0.6) * (T.n > 0.45 ? 1 : 0.15) : 0), h = colH(T) + drop, whole = p < 1 || mess > 0;
      const jx = mess ? mess * (rnd(n, 7) - 0.5) * 3.4 : 0, jy = mess ? mess * (rnd(n, 8) - 0.5) * 3.4 : 0, x = T.x + jx, y = T.y + jy;
      const a = cl(p * 3);
      const rock = T.vh > 0 && h - drop > T.h + 0.35, crater = T.vd < 1.45 && w.volcano > 0.75, lv = flow(T);
      let top = T.kind === "sand" ? "#f6dc9a" : T.kind === "path" ? "#e6c07f" : (T.i + T.j) % 2 ? "#74cf52" : "#6ac64b";
      if (rock) top = h - drop > 7 ? "#6b5b62" : (T.i + T.j) % 2 ? "#5b5564" : "#534d5c";
      if (crater) top = mix3("#ff7a2b", "#ffd04a", 0.5 + 0.5 * Math.sin(t * 3 + T.x * 2));
      if (lv > 0) top = mix3(top, mix3("#ff5a1f", "#ffc53d", 0.5 + 0.5 * Math.sin(t * 4 - T.vd * 2.2 + T.n * 3)), lv);
      const lava = crater || lv > 0.4;
      const pts = (z: number) => [P(x + 0.5, y - 0.5, z), P(x + 0.5, y + 0.5, z), P(x - 0.5, y + 0.5, z), P(x - 0.5, y - 0.5, z)];
      const up = pts(h);
      const shd = lava ? 0 : sh[n] * cl((p - 0.8) * 5), heat = hot * (rock ? 0.3 : 0.1) * cl(1.4 - T.vd / 13);
      g.globalAlpha = a;
      // visible sides
      for (let i = 0; i < 4; i++) {
        const nx = [1, 0, -1, 0][i], ny = [0, 1, 0, -1][i]; if (nx * s + ny * c <= 0.001) continue;
        const o = tileAt(T.x + nx, T.y + ny); let lo = whole ? h - 1.25 : -0.55;
        if (!whole && o && landP(o) >= 1) lo = colH(o); if (lo >= h - 0.01) continue;
        const A = i === 0 ? 0 : i, Bq = (i + 1) % 4, l = side(nx, ny) - shd * 0.08 + heat * 0.25;
        const q = (z: number) => { const r = pts(z); return [r[A], r[Bq]] as [number, number][]; };
        const e0 = q(h), e1 = q(lo);
        const base = lava ? (lv > 0 && !crater ? top : "#ff7a2b") : rock ? "#4d4757" : T.kind === "sand" ? "#e9c67d" : "#9a6a44";
        fill([e0[0], e0[1], e1[1], e1[0]], shade(base, lava ? 0.95 : l, lava ? 0 : warm));
        if (!rock && !lava && T.kind !== "sand") { const gz = Math.max(lo, h - 0.34), e = q(gz); fill([e0[0], e0[1], e[1], e[0]], shade(T.kind === "path" ? "#d3a862" : "#58b03f", l, warm)); }
        if (h - lo > 1.05 && !lava) { g.strokeStyle = shade(base, l * 0.86, warm); g.lineWidth = Math.max(0.6, 0.035 * S); for (let z = h - 1; z > lo + 0.1; z -= 1) { const e = q(z); g.beginPath(); g.moveTo(...e[0]); g.lineTo(...e[1]); g.stroke(); } }
      }
      const tl = lava ? 1.08 : (rock ? 0.98 : TOP) * mix(1, mix(0.76, 0.6, warm), shd) + heat * 0.3;
      fill(up, shade(heat > 0.02 && !lava ? mix3(top, "#ff8a4a", heat) : top, tl, lava ? 0 : warm));
      // stud
      if (!lava && S > 13) { const [px, py] = P(x, y, h + 0.1), [, p0] = P(x, y, h), r = 0.27 * S; g.fillStyle = shade(top, tl * 0.84, warm); g.beginPath(); g.ellipse(px, p0, r, r * sp, 0, 0, Math.PI); g.lineTo(px - r, py); g.ellipse(px, py, r, r * sp, 0, Math.PI, 0, true); g.fill(); g.fillStyle = shade(top, Math.min(1.12, tl * 1.07), warm); g.beginPath(); g.ellipse(px, py, r, r * sp, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    } });
  }
  const put = (x: number, y: number, r: number, run: () => void) => items.push({ d: Math.max(depth(x - r, y - r), depth(x + r, y - r), depth(x - r, y + r), depth(x + r, y + r)) + 0.08, run });
  CRYSTALS.forEach(([x, y, r, col], i) => { const k = cl((w.crystals * 1.9 - (i / CRYSTALS.length) * 0.9) * 1.5); if (k <= 0) return; const gone = w.mined?.includes(i); put(x, y, 0.45, () => { const z = ground(x, y, 0); blob(x, y, z, 0.7 * r * cl(k * 2), 0.18); if (gone) { boxAt(x, y, z, 0.5, 0.5, 0.18, "#8c93a0", 0.5); return; } crystal(x, y, z - (1 - bounce(k)) * 1.6 * r, r * (0.4 + 0.6 * bounce(k)) * (w.pulse?.[i] ?? 1), col, i); }); });
  PALMS.forEach(([x, y, q], i) => { const k = cl((w.palms * 1.8 - (i / PALMS.length) * 0.8) * 1.3); if (k > 0) put(x, y, 0.3, () => palm(x, y, q, bounce(k))); });
  if (w.shop > 0) put(SHOP[0], SHOP[1], 1.2, () => shopDraw(w.shop));
  if (w.dock > 0) for (let i = 0; i < 8; i++) { const k = cl((w.dock * 2 - (i / 8)) * 1.6); if (k <= 0) continue; const x = 11.2 + i * 0.62; items.push({ d: depth(x, DOCK_Y) - 0.2, run: () => { const z = 0.72 + (1 - bounce(k)) * 5; if (i % 3 === 1) { boxAt(x, DOCK_Y - 0.95, z - 1.1, 0.26, 0.26, 1.45, "#6f482b"); } boxAt(x, DOCK_Y, z, 0.56, 1.9, 0.16, i % 2 ? "#c08a58" : "#b27c4c"); if (i % 3 === 1) boxAt(x, DOCK_Y + 0.95, z - 1.1, 0.26, 0.26, 1.45, "#6f482b"); } }); }
  if ((w.boatK ?? w.dock) > 0) { const [bx, by] = boatPos(w.boat); items.push({ d: depth(bx, by) + 1.6, run: () => boat(w.boat, cl(w.boatK ?? w.dock)) }); }
  const crew: Guy[] = (w.crew ?? []).map((q, i) => { const [bx, by] = boatPos(w.boat), rot = w.boat > 0 ? cl(w.boat * 6) * 0.42 : 0, x = 1.5 - i * 0.75, y = i % 2 ? 0.35 : -0.35; return { ...q, x: bx + x * Math.cos(rot) - y * Math.sin(rot), y: by + x * Math.sin(rot) + y * Math.cos(rot), z: 0.95 + Math.sin(t * 1.7) * 0.07, face: rot + Math.PI - 0.6 + i * 0.4, arms: "up" as const }; });
  [...(w.guys ?? []), ...crew].forEach((q) => items.push({ d: Math.max(depth(q.x - 0.34, q.y - 0.34), depth(q.x + 0.34, q.y + 0.34)) + (q.z !== undefined && q.x > 13 ? 1.7 : 0.1), run: () => guy(q) }));

  /* smoke, lava bombs */
  const top: V3 = [VOLC[0], VOLC[1], 6.6];
  const VK = cl((w.volcano - 0.8) * 5);
  if (VK > 0) {
    items.push({ d: depth(VOLC[0] + 1.2, VOLC[1] + 1.2) + 0.2, run: () => {
      glow(top[0], top[1], top[2], 4 + hot * 9, "rgba(255,120,30,1)", (0.32 + 0.12 * Math.sin(t * 5) + hot * 0.5) * VK);
      const n = E > 0 ? 34 : 12, sm = (w.smoke ?? 1) * VK;
      const ps = Array.from({ length: n }, (_, i) => { const sp2 = E > 0 ? 0.42 : 0.16, u = (t * sp2 + i / n) % 1; return { i, u }; }).sort((a, b) => a.u - b.u).reverse();
      for (const { i, u } of ps) {
        const big = E > 0 ? 1.7 : 0.75, x = top[0] + (rnd(i, 4) - 0.5) * (1.4 + u * 4 * big) + u * u * 2.4, y = top[1] + (rnd(i, 5) - 0.5) * (1.4 + u * 4 * big) - u * u * 2, z = top[2] + u * (E > 0 ? 11 : 6.5), q = (0.7 + u * 1.7) * big * 0.8, al = Math.sin(Math.PI * Math.min(1, u * 1.1)) * (E > 0 ? 0.85 : 0.62) * sm;
        if (al < 0.02) continue; boxAt(x, y, z, q, q, q, E > 0 ? mix3("#ff8a3a", "#4a4350", cl(u * 3.2)) : "#d3d8e2", i + u * 2, 0, 0, 0, al);
      }
    } });
    if (E > 0) for (let i = 0; i < 46; i++) {
      const per = 2.3 + rnd(i, 1) * 1.1, st = rnd(i, 2) * per, q = E - st * 0.8; if (q < 0) continue; const u = (q % per), a = rnd(i, 3) * TAU, vr = 1.4 + rnd(i, 4) * 3.6, vz = 11 + rnd(i, 5) * 8, x = top[0] + Math.cos(a) * vr * u, y = top[1] + Math.sin(a) * vr * u, z = top[2] + vz * u - 8.5 * u * u; if (z < ground(x, y, w.volcano) && u > 0.5) continue; const sz = 0.3 + rnd(i, 6) * 0.42;
      items.push({ d: depth(x, y) + 0.6, run: () => { boxAt(x, y, z, sz, sz, sz, mix3("#ff5a1f", "#ffd04a", rnd(i, 7)), u * 5 + i, 0, 0, 1.12); if (i % 3 === 0) glow(x, y, z, 1.3, "rgba(255,120,30,1)", 0.5); } });
    }
  }
  items.sort((a, b) => a.d - b.d);
  for (const q of items) q.run();
  /* evening haze and heat over everything that is drawn */
  if (warm > 0.02 && sea === "full") { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(255,190,90,${0.1 * warm})`); gr.addColorStop(1, `rgba(200,60,120,${0.06 * warm})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  if (hot > 0 && sea === "full") { g.fillStyle = `rgba(255,90,20,${0.1 * hot})`; g.fillRect(0, 0, W, H); }
}

function mix3(a: string, b: string, k: number) { const A = a[0] === "#" ? rgb(a) : prgb(a), B = b[0] === "#" ? rgb(b) : prgb(b); const h = (i: number) => Math.round(mix(A[i], B[i], cl(k))).toString(16).padStart(2, "0"); return `#${h(0)}${h(1)}${h(2)}`; }
function prgb(a: string): RGB { const m = a.match(/\d+/g)!; return [+m[0], +m[1], +m[2]]; }
function mix3a(a: string, b: string, k: number, o: number) { const [r, g, q] = rgb(mix3(a, b, k)); return `rgba(${r},${g},${q},${o})`; }
