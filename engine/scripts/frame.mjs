/**
 * Puts one moment of scripts/live.luau together: the world drawn by look.py and
 * the interface on top of it.
 *
 *   node scripts/frame.mjs <moment.json> <out.png> [width]
 *
 * Needs bpy for the world and Playwright for the interface. FONTS may name a
 * folder with <FontName>.woff2, otherwise a common font stands in. The result
 * is a preview, never a Roblox screenshot.
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import sharp from "sharp";
import { drawKit } from "../src/kit.ts";
import { partsOf } from "../src/models.ts";
import { pose } from "../src/shapes.ts";

const [file, out, wide = "1280"] = process.argv.slice(2);
const m = JSON.parse(readFileSync(file, "utf8"));
// In a film the meshes lie once beside all pictures.
for (const [id, shape] of Object.entries(m.drawings ?? {}))
  if (typeof shape === "string")
    m.drawings[id] = JSON.parse(
      readFileSync(join(dirname(file), shape), "utf8"),
    );
// An empty table of Luau arrives as an object.
for (const list of ["screen", "tags", "panels"])
  m[list] = Object.values(m[list] ?? {});
const [W, H] = m.view ?? [1280, 720];
const width = +wide;
const phone = W < 900;
const c = m.camera.at;
const mul = (r, v) => [
  r[0] * v[0] + r[1] * v[1] + r[2] * v[2],
  r[3] * v[0] + r[4] * v[1] + r[5] * v[2],
  r[6] * v[0] + r[7] * v[1] + r[8] * v[2],
];
const cross = (a, b) =>
  a.map((_, i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return a[j] * b[k] - a[k] * b[j];
  });
const hex = (t) => [0, 2, 4].map((i) => parseInt(t.slice(i, i + 2), 16) / 255);
// Players as simple figures, their avatars exist only in Roblox.
const looks = [
  { shirt: "3aa0ff", hair: "3a2a20" },
  { shirt: "ff4b4b", hat: "ffd21f" },
  { shirt: "7ddc4a", hair: "ffcf5a" },
  { shirt: "9b5cff", hair: "2b2f3a", skin: "8a5a3c" },
  { shirt: "ff8fc4", hair: "6a3a20" },
];
// Heads are round in Roblox and hair is no lid: seen from behind, as one sees
// oneself, a box fills the picture and says nothing.
const rounded = [
  ["box|0,4.65,0|1.3,1.3,1.3|", "round|0,4.65,0|1.28,1.3,1.28|"],
  ["box|0,5.25,0.08|1.5,0.5,1.5|", "egg|0,5.05,0.08|1.56,1.16,1.56|"],
  ["box|0,4.8,0.62|1.5,1,0.4|", "egg|0,4.72,0.34|1.48,1.34,1.1|"],
  ["box|0,5.6,0|2.3,0.25,2.3|", "round|0,5.5,0|2.2,0.18,2.2|"],
  ["box|0,6.1,0|1.5,1,1.5|", "round|0,5.8,0|1.42,0.74,1.42|"],
];
const softer = (lines) =>
  lines.map((l) => {
    const one = rounded.find(([from]) => l.startsWith(from));
    return one ? l.replace(...one) : l;
  });
const people = m.figures ?? (m.people ?? []).map((at) => ({ at }));
const extra = people.flatMap(({ at, big = 1, waves = false }, i) =>
  partsOf(
    softer(drawKit({ kind: "figure", waves, ...looks[i % looks.length] })),
  ).map((p) => {
    // Whoever walks swings a leg and the arm of the other side.
    const side = Math.sign(p.offset[0]);
    const limb = p.offset[1] < 2 ? 2 : Math.abs(p.offset[0]) > 1.2 ? 4 : 0;
    const lean = limb
      ? (m.strides?.[i] ?? 0) * side * (limb === 2 ? 1 : -1)
      : 0;
    const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
    const body = at.slice(3);
    const r = [0, 1, 2].flatMap((k) => [
      body[k * 3],
      body[k * 3 + 1] * cos + body[k * 3 + 2] * sin,
      body[k * 3 + 2] * cos - body[k * 3 + 1] * sin,
    ]);
    const [x, y, z] = p.offset;
    const swung = [
      x,
      limb + (y - limb) * cos - z * sin,
      (y - limb) * sin + z * cos,
    ];
    const spot = mul(
      body,
      swung.map((v) => v * big),
    ).map((v, k) => v + at[k] - (k === 1 ? 3 * big : 0));
    const {
      shape,
      size,
      rotation: q,
    } = pose(
      p.form,
      p.size.map((v) => v * big),
      p.tilt,
    );
    const own = [0, 1, 2].map((k) => mul(r, q.slice(k * 3, k * 3 + 3)));
    return {
      name: "Person",
      size,
      cframe: [...spot, ...[0, 1, 2].flatMap((k) => own.map((o) => o[k]))],
      color: p.color,
      material: p.material ?? "SmoothPlastic",
      // Whoever stands before the lens turns to glass.
      ...(m.veils?.[i] && { clear: m.veils[i] }),
      shape: p.form === "egg" ? "Egg" : shape,
    };
  }),
);
const eye = c.slice(0, 3),
  ahead = [-c[5], -c[8], -c[11]];
const air = m.air.color;
const night = m.air.clock < 6.2 || m.air.clock > 18.8;
const mixed = (a, b, k) =>
  [0, 2, 4]
    .map((i) =>
      Math.round(
        parseInt(a.slice(i, i + 2), 16) * (1 - k) +
          parseInt(b.slice(i, i + 2), 16) * k,
      )
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
// While the sun stands low its colour lies over the whole sky.
const low = Math.min(
  1,
  Math.max(0, 1 - Math.min(m.air.clock - 6.2, 18.8 - m.air.clock) / 1.6),
);
// Under a lid of cloud nothing of the blue comes through.
const shut = (m.air.lid?.cover ?? 0) * (m.air.lid?.much ?? 0);
const blue = mixed("3fa9ff", air, Math.max(low * 0.7, shut > 0.8 ? 0.9 : 0));
// Light as Studio showed it (30.12.): what no sun reaches gets about half of
// OutdoorAmbient, and a sun that stands low hardly reaches the ground at all.
const root = (v) => Math.max(0, v) ** (1 / 2.2);
const part = (hex, k) =>
  [0, 2, 4]
    .map((i) =>
      Math.round(Math.min(1, (parseInt(hex.slice(i, i + 2), 16) / 255) * root(k)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
const mean = (hex) =>
  [0, 2, 4].reduce((s, i) => s + (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2, 0) / 3;
const hour = ((m.air.clock - 12) * Math.PI) / 12;
const high = Math.abs(Math.cos(hour)) * Math.cos((20 * Math.PI) / 180);
const flat = Math.sqrt(1 - high * high) / Math.hypot(0.4, 0.5);
const reach = Math.min(1, Math.max(0, (high - 0.02) / 0.14));
const job = {
  size: [width, Math.round((width * H) / W)],
  samples: Number(process.env.SAMPLES ?? 14),
  bounces: Number(process.env.BOUNCES ?? 4),
  // A night is darker the higher one looks, the haze at the edge keeps its colour.
  sky: night ? mixed(air, "05070d", 0.62) : blue,
  clouds: m.air.lid,
  stars: night,
  horizon: air,
  density: m.air.density,
  lean: m.air.lean,
  ambient:
    m.ambient ??
    (night ? 0.75 * Math.min(2, (m.air.open ?? 0.73) / 0.73) : 0.85),
  inside: m.air.inside,
  // Rooms get the light the game sets for them, not a share of the sky.
  indoors: m.air.inside ? mean(m.air.room) / Math.max(0.001, mean(m.air.fill)) / m.air.inside : 0,
  fill: part(m.air.fill, 0.55),
  sun: [-0.4 * flat, high, 0.5 * flat],
  sunny: (3.4 * (m.air.bright ?? 3) * reach) / 3,
  extra,
  lamps: 28,
  shots: [
    {
      out: out + ".world.png",
      eye,
      at: eye.map((v, i) => v + ahead[i]),
      fov: m.camera.fov,
    },
  ],
};
// ---------------------------------------------------------------- interface
const esc = (t) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>");
const fonts = [
  ...new Set(
    [
      ...(m.fonts ?? []),
      ...m.screen.map((r) => r.bold),
      ...m.panels.flatMap((p) => Object.values(p.boxes).map((r) => r.bold)),
    ].filter(Boolean),
  ),
];
const faces = fonts
  .map((f) => {
    const path = `${process.env.FONTS ?? ""}/${f}.woff2`;
    return process.env.FONTS && existsSync(path)
      ? `@font-face{font-family:"${f}";src:url(data:font/woff2;base64,${readFileSync(path, "base64")})}`
      : "";
  })
  .join("");
const pictures = [];
/** The sculpted meshes this small picture needs. */
const drawn = (picture) =>
  Object.fromEntries(
    picture.parts
      .filter((p) => p.drawn && m.drawings?.[p.drawn])
      .map((p) => [p.drawn, m.drawings[p.drawn]]),
  );
/** Pictures the game painted itself, as the browser wants them, with their tint. */
const sheets = new Map();
for (const { sheet: s } of [
  ...m.screen,
  ...m.tags.flatMap((t) => t.boxes ?? []),
  ...m.panels.flatMap((p) => Object.values(p.boxes)),
]) {
  if (!s?.file) continue;
  s.key = s.file + s.tint;
  if (sheets.has(s.key)) continue;
  const raw = Buffer.from(readFileSync(s.file));
  const tint = [0, 2, 4].map((i) => parseInt(s.tint.slice(i, i + 2), 16) / 255);
  if (tint.some((v) => v < 1))
    for (let i = 0; i < raw.length; i++)
      if (i % 4 < 3) raw[i] = Math.round(raw[i] * tint[i % 4]);
  const png = await sharp(raw, {
    raw: { width: s.w, height: s.h, channels: 4 },
  })
    .png()
    .toBuffer();
  sheets.set(s.key, `data:image/png;base64,${png.toString("base64")}`);
}
const box = (r) => {
  const gone =
    r.clip &&
    (r.y > r.clip[1] ||
      r.y + r.h < r.clip[0] ||
      r.x > r.clip[3] ||
      r.x + r.w < r.clip[2]);
  if (gone || r.w < 1 || r.h < 1) return "";
  const css = [`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`];
  if (r.round)
    css.push(`border-radius:${Math.min(r.round, r.w / 2, r.h / 2)}px`);
  if (r.turn) css.push(`transform:rotate(${r.turn}deg)`);
  let fill = "";
  if (r.sheet?.key) {
    const at = sheets.get(r.sheet.key);
    const [cut, k] = r.sheet.slice ?? [];
    // Corners shrink together where a plate is smaller than both of them.
    const wide = cut ? Math.round(Math.min(cut * k, r.w / 2, r.h / 2)) : 0;
    fill = cut
      ? `<i style="border:${wide}px solid transparent;border-image:url(${at}) ${cut} fill stretch;opacity:${1 - r.sheet.clear}"></i>`
      : `<i style="background:url(${at}) 0 0/100% 100%;opacity:${1 - r.sheet.clear}"></i>`;
  } else if (r.clear < 1 && !r.painted) {
    const paint = r.tones
      ? `linear-gradient(${r.slope + 90}deg,#${r.tones[0]},#${r.tones[1]})`
      : "#" + r.color;
    // A veil is a band of light, only its middle shows.
    const mask = r.veil
      ? `-webkit-mask-image:linear-gradient(${r.veil[0] + 90}deg,${r.veil
          .slice(1)
          .map(([t, v]) => `rgba(0,0,0,${1 - v}) ${t * 100}%`)
          .join(",")});`
      : "";
    fill = `<i style="background:${paint};opacity:${1 - r.clear};${mask}"></i>`;
  }
  if (
    r.stroke &&
    r.strokeSize &&
    !r.painted &&
    (r.clear < 1 || r.class !== "TextLabel")
  )
    css.push(`box-shadow:0 0 0 ${r.strokeSize}px #${r.stroke}`);
  if (r.clip && !r.turn) {
    const [t, b, l, rr] = r.clip;
    css.push(
      `clip-path:inset(${t - r.y}px ${r.x + r.w - rr}px ${r.y + r.h - b}px ${l - r.x}px)`,
    );
  }
  let words = "";
  if (r.text && r.textClear < 1) {
    const size = r.scaled ? 0 : r.textSize;
    words = `<b data-fit="${r.scaled ? Math.min(r.maxText, r.h) : 0}" style="font-family:'${r.bold}','DejaVu Sans',sans-serif;font-size:${size}px;color:#${r.textColor};opacity:${1 - r.textClear};text-align:${r.align.toLowerCase()};justify-content:${{ Left: "flex-start", Right: "flex-end" }[r.align] ?? "center"};${r.letters ? `-webkit-text-stroke:${r.letters * 2}px #${r.lettered ?? "14181f"};paint-order:stroke fill;` : ""}"><span>${esc(r.text)}</span></b>`;
  }
  let canvas = "";
  if (r.picture) {
    pictures.push({
      ...r.picture,
      w: r.w,
      h: r.h,
      drawings: drawn(r.picture),
    });
    canvas = `<canvas id="p${pictures.length - 1}" width="${Math.ceil(r.w * 2)}" height="${Math.ceil(r.h * 2)}"></canvas>`;
  }
  if (r.clip && r.turn) {
    // The window stays straight when what is seen through it turns.
    const [t, b, l, rr] = r.clip;
    css[0] = `left:${r.x - l}px;top:${r.y - t}px;width:${r.w}px;height:${r.h}px`;
    return `<div style="left:${l}px;top:${t}px;width:${rr - l}px;height:${b - t}px;overflow:hidden"><div title="${esc(r.name)}" style="${css.join(";")}">${fill}${canvas}${words}</div></div>`;
  }
  return `<div title="${esc(r.name)}" style="${css.join(";")}">${fill}${canvas}${words}</div>`;
};
const boxes = m.screen.map(box).join("");
// Names above finds and players hang in the world.
const right = [c[3], c[6], c[9]],
  up = cross(right, ahead);
const tall = 1 / Math.tan((m.camera.fov * Math.PI) / 360);
/** Does something solid stand between the camera and a name? */
const covered = (to) => {
  const way = to.map((v, i) => v - eye[i]);
  return m.parts.some(({ cframe: f, size, clear, drawn }) => {
    if (!f || drawn || (clear ?? 0) > 0.3 || Math.max(...size) < 3)
      return false;
    let near = 0.02,
      far = 0.97;
    for (let k = 0; k < 3; k++) {
      const axis = [f[3 + k], f[6 + k], f[9 + k]];
      const from = axis.reduce((s, v, i) => s + v * (eye[i] - f[i]), 0);
      const step = axis.reduce((s, v, i) => s + v * way[i], 0);
      const half = size[k] / 2;
      if (Math.abs(step) < 1e-9) {
        if (Math.abs(from) > half) return false;
        continue;
      }
      const [a, b] = [(-half - from) / step, (half - from) / step];
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    return near < far;
  });
};
const tags = m.tags
  .filter((t) => t.top || !covered(t.at))
  .map((t) => {
    const d = t.at.map((v, i) => v - eye[i]);
    const deep = d.reduce((s, v, i) => s + v * ahead[i], 0);
    if (deep < 2 || (t.far && deep > t.far)) return null;
    const x =
      W / 2 +
      (((d.reduce((s, v, i) => s + v * right[i], 0) / deep) * tall) / 2) * H;
    const y =
      H / 2 -
      (((d.reduce((s, v, i) => s + v * up[i], 0) / deep) * tall) / 2) * H;
    const scale = (tall * H) / 2 / deep;
    const w = t.w * scale + t.pixels[0];
    const h = t.h * scale + t.pixels[1];
    // Pushed aside by its own size, as Roblox does it.
    const [sx, sy] = t.shift ?? [0, 0];
    return {
      x: x + sx * w,
      y: y - sy * h,
      w,
      h,
      deep,
      lines: t.lines,
      boxes: t.boxes,
    };
  })
  .filter(
    (t) =>
      t && t.h > 9 && t.x > -100 && t.x < W + 100 && t.y > -40 && t.y < H + 40,
  )
  .sort((a, b) => b.deep - a.deep)
  .map((t) => {
    if (t.boxes)
      return `<div style="left:${t.x - t.w / 2}px;top:${t.y - t.h / 2}px;width:${t.w}px;height:${t.h}px">${t.boxes.map(box).join("")}</div>`;
    const lines = t.lines.reduce((n, l) => n + l.text.split("\n").length, 0);
    // Letters that do not grow with their box keep the size they have.
    const fixed = t.lines.every((l) => l.size) ? t.lines[0].size : 0;
    return `<div style="left:${t.x - t.w / 2}px;top:${t.y - t.h / 2}px;width:${t.w}px;height:${t.h}px"><b data-fit="${fixed ? 0 : t.h}" style="font-family:'${fonts[0] ?? ""}','DejaVu Sans';font-size:${fixed || 16}px;color:#${t.lines[0].color};-webkit-text-stroke:${Math.max(2, (fixed || t.h / lines) * 0.16)}px #${t.lines[0].edge ?? "14181f"};paint-order:stroke fill"><span>${t.lines.map((l) => esc(l.text)).join("<br>")}</span></b></div>`;
  })
  .join("");
// Instruments on a part of the world are painted first and hang in it as a
// picture, so whatever stands in front of them covers them.
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
const reset = `${faces}*{box-sizing:border-box;margin:0}div{position:absolute}i,canvas,b{position:absolute;inset:0;width:100%;height:100%}i{border-radius:inherit}b{display:flex;align-items:center;font-weight:400;line-height:1.05;white-space:pre-wrap;text-align:center;justify-content:center}`;
const hung = [];
for (const [i, p] of m.panels.entries()) {
  const page = await browser.newPage({
    viewport: { width: Math.ceil(p.w), height: Math.ceil(p.h) },
    deviceScaleFactor: 2,
  });
  await page.setContent(
    `<meta charset=utf-8><style>${reset}body{overflow:hidden;position:relative;width:${p.w}px;height:${p.h}px}</style>${Object.values(p.boxes).map(box).join("")}`,
  );
  await page.evaluate(() => document.fonts.ready);
  const png = `${out}.panel${i}.png`;
  await page.screenshot({ path: png, omitBackground: true });
  await page.close();
  hung.push({ png, at: p.at, size: p.size, bright: p.bright, taken: p.taken });
}
job.panels = hung;
writeFileSync(out + ".job.json", JSON.stringify(job));
const world = new Promise((done, fail) => {
  const run = spawn("python3", ["scripts/look.py", file, out + ".job.json"], {
    stdio: ["ignore", "ignore", "pipe"],
  });
  let said = "";
  run.stderr.on("data", (d) => (said += d));
  run.on("close", (code) => (code ? fail(Error(said.slice(-600))) : done()));
});

/** Draws the small models of a ViewportFrame, far parts first. Runs in the page. */
function paint(list) {
  list.forEach((p, n) => {
    const canvas = document.getElementById("p" + n),
      g = canvas.getContext("2d");
    g.scale(2, 2);
    const v = p.camera,
      lens = 1 / Math.tan((p.fov * Math.PI) / 360);
    const quads = [];
    const tint = (hex) =>
      [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    // In a dark window only the outline of somebody is seen.
    const dark = tint(p.ambient ?? "ffffff").every((v) => v < 0.35);
    const shone = (no) =>
      Math.max(
        0,
        -no.reduce((s, q, i) => s + q * p.from[i], 0) /
          (Math.hypot(...p.from) || 1),
      );
    const see = (q) => {
      const d = q.map((s, i) => s - v[i]);
      const x = d[0] * v[3] + d[1] * v[6] + d[2] * v[9],
        y = d[0] * v[4] + d[1] * v[7] + d[2] * v[10],
        z = -(d[0] * v[5] + d[1] * v[8] + d[2] * v[11]);
      return [
        p.w / 2 + ((x / z) * lens * p.h) / 2,
        p.h / 2 - ((y / z) * lens * p.h) / 2,
        z,
      ];
    };
    const ring = (k, count) => {
      const a = (2 * Math.PI * k) / count;
      return [Math.cos(a), Math.sin(a)];
    };
    const forms = {
      box: () => {
        const f = [];
        for (let axis = 0; axis < 3; axis++)
          for (const s of [-1, 1]) {
            const [a, b] = [0, 1, 2].filter((k) => k !== axis);
            f.push(
              [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
              ].map(([u, w]) => {
                const q = [0, 0, 0];
                q[axis] = s;
                q[a] = u;
                q[b] = w;
                return q;
              }),
            );
          }
        return f;
      },
      rod: () => {
        const f = [];
        for (const s of [-1, 1])
          f.push(Array.from({ length: 18 }, (_, k) => [s, ...ring(k, 18)]));
        for (let k = 0; k < 18; k++)
          f.push([
            [-1, ...ring(k, 18)],
            [1, ...ring(k, 18)],
            [1, ...ring(k + 1, 18)],
            [-1, ...ring(k + 1, 18)],
          ]);
        return f;
      },
      ball: () => {
        const at = (i, j) => {
          const a = (Math.PI * i) / 10,
            b = (2 * Math.PI * j) / 16;
          return [
            Math.sin(a) * Math.cos(b),
            Math.cos(a),
            Math.sin(a) * Math.sin(b),
          ];
        };
        const f = [];
        for (let i = 0; i < 10; i++)
          for (let j = 0; j < 16; j++)
            f.push([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
        return f;
      },
      wedge: () => {
        const r = [
          [-1, -1],
          [-1, 1],
          [1, 1],
        ];
        return [
          ...[-1, 1].map((s) => r.map((q) => [s, ...q])),
          ...r.map((q, i) => {
            const w = r[(i + 1) % 3];
            return [
              [-1, ...q],
              [1, ...q],
              [1, ...w],
              [-1, ...w],
            ];
          }),
        ];
      },
    };
    for (const part of p.parts) {
      if (part.clear >= 1) continue;
      const shape = p.drawings[part.drawn];
      if (shape) {
        const a = part.at;
        const turn = (u) =>
          [0, 1, 2].map(
            (i) =>
              a[3 + i * 3] * u[0] + a[4 + i * 3] * u[1] + a[5 + i * 3] * u[2],
          );
        const three = (list, n) => list.slice(n * 3, n * 3 + 3);
        const low = tint(p.ambient),
          high = tint(p.light);
        for (let k = 0; k < shape.faces.length; k += 3) {
          const own = shape.faces.slice(k, k + 3);
          const no = turn(
            [0, 1, 2].map((i) =>
              own.reduce((s, n) => s + shape.normal[n * 3 + i] / 3, 0),
            ),
          );
          const spots = own.map((n) =>
            see(
              turn(three(shape.at, n).map((s, i) => s * part.size[i])).map(
                (s, i) => s + a[i],
              ),
            ),
          );
          const shade = part.glow
            ? [1, 1, 1]
            : low.map((s, i) => s + high[i] * shone(no) * (dark ? 1 : 0.35));
          quads.push([
            (spots[0][2] + spots[1][2] + spots[2][2]) / 3,
            spots,
            shade
              .map((s, i) =>
                Math.min(
                  255,
                  Math.round(
                    s *
                      255 *
                      own.reduce((t, n) => t + shape.color[n * 3 + i] / 3, 0),
                  ),
                )
                  .toString(16)
                  .padStart(2, "0"),
              )
              .join(""),
            1,
            part.clear,
          ]);
        }
        continue;
      }
      const form =
        part.mesh === "Sphere" || part.shape === "Ball"
          ? "ball"
          : part.shape === "Cylinder"
            ? "rod"
            : part.class === "WedgePart"
              ? "wedge"
              : "box";
      const a = part.at,
        half = part.size.map((s) => s / 2);
      const middle = [a[0], a[1], a[2]];
      for (const f of forms[form]()) {
        const world = f.map((q) => {
          const u = q.map((s, i) => s * half[i]);
          return [0, 1, 2].map(
            (i) =>
              a[i] +
              a[3 + i * 3] * u[0] +
              a[4 + i * 3] * u[1] +
              a[5 + i * 3] * u[2],
          );
        });
        const mid = [0, 1, 2].map(
          (i) => world.reduce((s, q) => s + q[i], 0) / world.length,
        );
        const e1 = world[1].map((s, i) => s - world[0][i]),
          e2 = world[2].map((s, i) => s - world[0][i]);
        let no = [
          e1[1] * e2[2] - e1[2] * e2[1],
          e1[2] * e2[0] - e1[0] * e2[2],
          e1[0] * e2[1] - e1[1] * e2[0],
        ];
        let len = Math.hypot(...no);
        if (len < 1e-9) {
          no = mid.map((s, i) => s - middle[i]);
          len = Math.hypot(...no) || 1;
        }
        no = no.map((s) => s / len);
        if (no.reduce((s, q, i) => s + q * (mid[i] - middle[i]), 0) < 0)
          no = no.map((s) => -s);
        const eye = mid.map((s, i) => s - v[i]);
        if (no.reduce((s, q, i) => s + q * eye[i], 0) >= 0) continue;
        const spots = world.map((q) => {
          const d = q.map((s, i) => s - v[i]);
          const x = d[0] * v[3] + d[1] * v[6] + d[2] * v[9],
            y = d[0] * v[4] + d[1] * v[7] + d[2] * v[10],
            z = -(d[0] * v[5] + d[1] * v[8] + d[2] * v[11]);
          return [
            p.w / 2 + ((x / z) * lens * p.h) / 2,
            p.h / 2 - ((y / z) * lens * p.h) / 2,
            z,
          ];
        });
        const lit = part.glow
          ? 1
          : Math.min(
              1.12,
              0.66 +
                0.46 *
                  Math.max(
                    0,
                    -no.reduce((s, q, i) => s + q * p.from[i], 0) /
                      (Math.hypot(...p.from) || 1),
                  ),
            );
        quads.push([
          spots.reduce((s, q) => s + q[2], 0) / spots.length,
          spots,
          part.color,
          lit,
          part.clear,
        ]);
      }
    }
    quads.sort((a, b) => b[0] - a[0]);
    for (const [, spots, color, lit, clear] of quads) {
      const tone = [0, 2, 4].map((i) =>
        Math.min(255, Math.round(parseInt(color.slice(i, i + 2), 16) * lit)),
      );
      g.globalAlpha = 1 - clear;
      g.fillStyle = g.strokeStyle = `rgb(${tone})`;
      g.lineWidth = 0.5;
      g.beginPath();
      spots.forEach((q, i) =>
        i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]),
      );
      g.closePath();
      g.fill();
      g.stroke();
    }
  });
  for (const b of document.querySelectorAll("b[data-fit]")) {
    let size = +b.dataset.fit;
    if (!size) continue;
    const span = b.firstChild;
    for (; size > 5; size *= 0.94) {
      b.style.fontSize = size + "px";
      if (
        span.offsetWidth <= b.clientWidth + 1 &&
        span.offsetHeight <= b.clientHeight + 1
      )
        break;
    }
  }
}
await world;
// The colour grading of the game, computed like Roblox describes it.
const { saturation = 0, contrast = 0, exposure = 0 } = m.air;
if (saturation || contrast || exposure) {
  const shot = out + ".world.png";
  const luma = [0.2126, 0.7152, 0.0722];
  const k = 1 + saturation,
    c1 = 1 + contrast,
    // One stop doubles the light, the file stores its root.
    light = 2 ** (exposure / 2.2);
  const graded = await sharp(shot)
    .removeAlpha()
    .recomb(
      [0, 1, 2].map((i) =>
        luma.map((v, j) => light * (v * (1 - k) + (i === j ? k : 0))),
      ),
    )
    .linear(c1, 128 * (1 - c1))
    .png()
    .toBuffer();
  writeFileSync(shot, graded);
}
// Heavy eyes see everything soft.
if (m.blur > 0.5)
  writeFileSync(
    out + ".world.png",
    await sharp(readFileSync(out + ".world.png"))
      .blur(0.3 + (m.blur * width) / 2600)
      .png()
      .toBuffer(),
  );
const back = readFileSync(out + ".world.png", "base64");
// Roblox puts its own stick and jump button on every phone, a game may put them away.
const thumbs =
  phone && m.stick !== false
    ? [
        [22, H - 142, 120],
        [44, H - 120, 76],
        [W - 95, H - 90, 70],
      ]
        .map(
          ([x, y, d]) =>
            `<div style="left:${x}px;top:${y}px;width:${d}px;height:${d}px;border-radius:50%;background:#ffffff30;box-shadow:inset 0 0 0 2px #ffffff70"></div>`,
        )
        .join("")
    : "";
// Only the browser knows how wide the letters of a title really are.
const fit = `() => {
  for (const g of document.querySelectorAll("svg .fit")) {
    const b = g.getBBox();
    const k = Math.min(1, g.dataset.wide / b.width);
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    g.setAttribute("transform", g.getAttribute("transform") + " translate(" + x * (1 - k) + " " + y * (1 - k) + ") scale(" + k + ")");
  }
}`;
const html = `<meta charset=utf-8><style>${faces}*{box-sizing:border-box;margin:0}body{width:${W}px;height:${H}px;overflow:hidden;position:relative;background:url(data:image/png;base64,${back}) 0 0/100% 100%}div{position:absolute}i,canvas,b{position:absolute;inset:0;width:100%;height:100%}i{border-radius:inherit}b{display:flex;align-items:center;font-weight:400;line-height:1.05;white-space:pre-wrap;text-align:center;justify-content:center}</style>${tags}${boxes}${thumbs}${m.title ?? ""}<script>${paint};document.fonts.ready.then(()=>{paint(${JSON.stringify(pictures)});(${fit})();document.title="done"})</script>`;
const page = await browser.newPage({
  viewport: { width: W, height: H },
  deviceScaleFactor: width / W,
});
await page.setContent(html);
await page.waitForFunction(() => document.title === "done");
await page.screenshot({ path: out });
await browser.close();
for (const end of [".world.png", ".job.json"]) rmSync(out + end);
for (const p of hung) rmSync(p.png);
