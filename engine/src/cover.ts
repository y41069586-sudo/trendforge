/**
 * Icon and thumbnail of a game. Both are pictures of the running game from a
 * place the artist chooses, with one figure in front and the title on it. There
 * is nothing in them that is not in the game, so they cannot promise too much.
 * They are drafts: the final ones are taken in Roblox Studio.
 */
import { execFile } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { z } from "zod";
import { verdictsFor, type Bar } from "./bar.ts";
import { until } from "./blueprint.ts";
import type { Idea, Picture } from "./eyes.ts";
import type { GameSpec } from "./spec.ts";

const run = promisify(execFile);
const engineRoot = fileURLToPath(new URL("..", import.meta.url));
export const maxCovers = 3;
type Vec = [number, number, number];
type Scene = {
  parts: {
    room: string;
    thing?: string;
    name: string;
    size: Vec;
    cframe: number[];
    clear?: number;
  }[];
  ahead: [number, number];
  view: [number, number];
  camera: { at: number[]; fov: number };
} & Record<string, unknown>;

const hex = z.string().regex(/^[0-9a-f]{6}$/);
const Shot = z.strictObject({
  moment: z.string().describe("Name of the picture whose moment is shown"),
  focus: z
    .string()
    .describe("Id from things: what fills the picture, the thing it is about"),
  turn: z
    .number()
    .min(-180)
    .max(180)
    .describe(
      "From where: 0 looks the way players look when they join, 90 from the right side of it",
    ),
  lift: z
    .number()
    .min(-10)
    .max(70)
    .describe("Degrees above the thing, 5 to 20 makes it look large"),
  fill: z
    .number()
    .min(0.4)
    .max(1.6)
    .describe("How much of the picture the thing takes, 1 touches the edges"),
  aside: z
    .number()
    .min(-0.4)
    .max(0.4)
    .default(0)
    .describe("Moves the thing to the left (below 0) or right of the middle"),
  figure: z
    .strictObject({
      side: z.enum(["left", "right"]),
      waves: z.boolean(),
      tall: z.number().min(0.3).max(1).describe("Share of the height"),
    })
    .optional()
    .describe("One player in front of it"),
});
export const Cover = z.strictObject({
  why: z
    .string()
    .trim()
    .min(20)
    .max(400)
    .describe("What somebody understands who sees only this"),
  icon: Shot,
  thumbnail: z.strictObject({
    ...Shot.shape,
    title: z
      .strictObject({
        lines: z.array(z.string().trim().min(1).max(24)).min(1).max(3),
        at: z.enum(["top", "bottom", "left", "right"]),
        colours: z
          .tuple([hex, hex])
          .describe("From the upper to the lower edge of the letters"),
      })
      .describe("Exactly the title of the game, broken into lines"),
  }),
});
export type Cover = z.infer<typeof Cover>;
type Shot = z.infer<typeof Shot>;

type Box = { from: Vec; to: Vec };
/** Everything that can fill a picture, with its size in studs. */
export function thingsIn(scene: Scene, spec: GameSpec): Map<string, Box> {
  const sets = new Map(
    (spec.world?.rooms ?? []).map((r) => [r.id, r.area?.set ?? []]),
  );
  const boxes = new Map<string, Box>();
  for (const p of scene.parts) {
    if ((p.clear ?? 0) > 0.8) continue;
    const nth = /^Set(\d+)_/.exec(p.name)?.[1];
    const model = nth && sets.get(p.room)?.[+nth]?.model;
    // Ground and walls are no thing one could show.
    const id = model
      ? `${p.room}/${model}#${nth}`
      : p.thing || (/^Prop|^Item/.test(p.name) ? `${p.room}/${p.name}` : "");
    if (!id) continue;
    const half = [0, 1, 2].map((i) =>
      [0, 1, 2].reduce(
        (s, k) => s + (Math.abs(p.cframe[3 + i * 3 + k]) * p.size[k]) / 2,
        0,
      ),
    );
    const box = boxes.get(id) ?? {
      from: [Infinity, Infinity, Infinity],
      to: [-Infinity, -Infinity, -Infinity],
    };
    for (let i = 0; i < 3; i++) {
      box.from[i] = Math.min(box.from[i], p.cframe[i] - half[i]);
      box.to[i] = Math.max(box.to[i], p.cframe[i] + half[i]);
    }
    boxes.set(id, box);
  }
  return boxes;
}
const minus = (a: Vec, b: Vec) => a.map((v, i) => v - b[i]) as Vec;
const plus = (a: Vec, b: Vec, k = 1) => a.map((v, i) => v + b[i] * k) as Vec;
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec) => {
  const n = Math.hypot(...a) || 1;
  return a.map((v) => v / n) as Vec;
};
/** Position and rows of a turned frame that looks along `way`, like Roblox writes it. */
function frame(at: Vec, way: Vec) {
  const right = unit(cross(way, [0, 1, 0]));
  const up = cross(right, way);
  return [...at, ...[0, 1, 2].flatMap((i) => [right[i], up[i], -way[i]])].map(
    (n) => n + 0,
  );
}
const fov = 45;
/** Camera and figure for a shot. */
export function aim(
  box: Box,
  shot: Shot,
  ahead: [number, number],
  wide: number,
  /** Shares of the height the title takes at the top and at the bottom. */
  [above, below]: readonly [number, number] = [0, 0],
) {
  const open = 1 - above - below;
  const middle = plus(box.from, minus(box.to, box.from), 0.5);
  const size = minus(box.to, box.from);
  const turn = Math.atan2(ahead[0], -ahead[1]) - (shot.turn * Math.PI) / 180;
  const lift = (shot.lift * Math.PI) / 180;
  // Where the camera looks.
  const way: Vec = [
    Math.sin(turn) * Math.cos(lift),
    -Math.sin(lift),
    -Math.cos(turn) * Math.cos(lift),
  ];
  const right = unit(cross(way, [0, 1, 0]));
  const up = cross(right, way);
  const reach = (axis: Vec) =>
    axis.reduce((s, v, i) => s + (Math.abs(v) * size[i]) / 2, 0);
  const lens = Math.tan((fov * Math.PI) / 360);
  const far =
    Math.max(reach(up) / (lens * open), reach(right) / (lens * wide)) /
      shot.fill +
    reach(way) * 0.6;
  let eye = plus(middle, way, -far);
  // Moving the camera to one side moves the thing to the other.
  eye = plus(eye, right, -shot.aside * 2 * lens * wide * far);
  // The thing belongs into the part that the title leaves free.
  eye = plus(eye, up, (above - below) * lens * far);
  // Never below the ground the thing stands on.
  eye[1] = Math.max(eye[1], box.from[1] + 1.2);
  const figures = [];
  if (shot.figure) {
    const { side, waves } = shot.figure;
    const tall = Math.min(shot.figure.tall, 1 - above);
    const near = Math.min(far * 0.45, 14);
    // As large as asked for at this distance, feet at the lower edge.
    const big = (2 * lens * near * tall) / 5.4;
    const sign = side === "left" ? -1 : 1;
    const spot = plus(
      plus(plus(eye, way, near), right, sign * lens * wide * near * 0.62),
      up,
      -lens * near + 3 * big,
    );
    const look = unit([
      -way[0] - right[0] * sign * 0.35,
      0,
      -way[2] - right[2] * sign * 0.35,
    ]);
    figures.push({ at: frame(spot, look), big, waves });
  }
  return { camera: { at: frame(eye, way), fov }, figures };
}

/** What stands between the camera and most of the thing, or between it and the figure. */
export function inTheWay(
  things: Map<string, Box>,
  shot: Shot,
  ahead: [number, number],
  wide: number,
  taken?: readonly [number, number],
): string | undefined {
  const box = things.get(shot.focus)!;
  const { camera, figures } = aim(box, shot, ahead, wide, taken);
  const eye = camera.at.slice(0, 3) as Vec;
  const goals: Vec[] = [];
  for (const x of [0.2, 0.5, 0.8])
    for (const y of [0.25, 0.5, 0.85])
      for (const z of [0.2, 0.5, 0.8])
        goals.push(
          [x, y, z].map(
            (k, i) => box.from[i] + (box.to[i] - box.from[i]) * k,
          ) as Vec,
        );
  const hits = (b: Box, goal: Vec) => {
    let near = 0,
      far = 1;
    for (let i = 0; i < 3; i++) {
      const way = goal[i] - eye[i] || 1e-9;
      const [p, q] = [(b.from[i] - eye[i]) / way, (b.to[i] - eye[i]) / way];
      near = Math.max(near, Math.min(p, q));
      far = Math.min(far, Math.max(p, q));
    }
    return near < far;
  };
  const inside = (b: Box, v: Vec) =>
    v.every((n, i) => n > b.from[i] && n < b.to[i]);
  for (const [id, b] of things) {
    const size = minus(b.to, b.from);
    // Whole places and beams are around the thing, not before it.
    if (id === shot.focus || Math.max(...size) > 90 || Math.min(...size) < 1.5)
      continue;
    // What the thing stands on or in belongs to it.
    if (inside(b, plus(box.from, minus(box.to, box.from), 0.5))) continue;
    if (goals.filter((g) => hits(b, g)).length > goals.length * 0.35) return id;
    if (figures.some((f) => hits(b, f.at.slice(0, 3) as Vec))) return id;
  }
}
const plain = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
export function reviewCover(
  answer: unknown,
  title: string,
  scenes: Map<string, Map<string, Box>>,
  /** Where players look in each picture. */
  ahead: Map<string, [number, number]> = new Map(),
  font = "",
): { findings: string[]; cover?: Cover } {
  const parsed = Cover.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 12)
        .map((i) => i.path.join(".") + ": " + i.message),
    };
  const cover = parsed.data;
  const findings: string[] = [];
  for (const kind of ["icon", "thumbnail"] as const) {
    const { moment, focus } = cover[kind];
    const things = scenes.get(moment);
    if (!things)
      findings.push(
        `${kind}.moment: there is no picture ${moment}, only ${[...scenes.keys()].join(", ")}`,
      );
    else if (!things.has(focus))
      findings.push(
        `${kind}.focus: ${focus} is not there at the moment ${moment}`,
      );
    else {
      const { view } = sizes[kind];
      const before = inTheWay(
        things,
        cover[kind],
        ahead.get(moment) ?? [0, -1],
        view[0] / view[1],
        kind === "thumbnail"
          ? measure(cover.thumbnail.title, font, view).taken
          : undefined,
      );
      if (before)
        findings.push(
          `${kind}: ${before} stands between the camera and ${focus} or the figure, look from another side`,
        );
    }
  }
  // Words like NEW, x100 or the name of another game would promise something.
  if (plain(cover.thumbnail.title.lines.join(" ")) !== plain(title))
    findings.push(`thumbnail.title: the only words are the title "${title}"`);
  if (cover.thumbnail.figure?.side === cover.thumbnail.title.at)
    findings.push(
      "thumbnail.figure: stands behind the title, take the other side",
    );
  return { findings, cover };
}

/** How wide capitals are in shares of their size. Others are drawn in bold DejaVu. */
const widths: Record<string, number> = { LuckiestGuy: 0.62, FredokaOne: 0.66 };
/** Size and place of the title in a picture of w x h. */
export function measure(
  { lines, at }: Cover["thumbnail"]["title"],
  font: string,
  [w, h]: readonly [number, number],
) {
  const side = at === "left" || at === "right";
  const box = side
    ? { w: w * 0.46, h: h * 0.7, x: at === "left" ? w * 0.26 : w * 0.74 }
    : { w: w * 0.9, h: h * (lines.length > 1 ? 0.36 : 0.24), x: w / 2 };
  const longest = Math.max(...lines.map((l) => l.length));
  // The edge around the letters needs room as well.
  const size = Math.min(
    box.w / (longest * (widths[font] ?? 0.79) + 0.3),
    box.h / (lines.length * 1.02),
  );
  const high = size * 1.02 * lines.length;
  const top = side ? (h - high) / 2 : at === "top" ? h * 0.03 : h * 0.96 - high;
  const share = side ? 0 : high / h + 0.05;
  return {
    x: box.x,
    size,
    high,
    top,
    taken: (at === "top" ? [share, 0] : [0, share]) as [number, number],
  };
}
const esc = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** The title as thick letters with a white and a dark edge. */
export function lettering(
  title: Cover["thumbnail"]["title"],
  font: string,
  [w, h]: [number, number],
) {
  const { lines, colours } = title;
  const { x, size, high, top } = measure(title, font, [w, h]);
  const rows = (style: string) =>
    lines
      .map(
        (l, i) =>
          `<text x="${x}" y="${top + size * (0.86 + i * 1.02)}" text-anchor="middle" font-size="${size}" ${style}>${esc(l.toUpperCase())}</text>`,
      )
      .join("");
  const edge = (color: string, k: number, down = 0) =>
    `<g transform="translate(0 ${down})">${rows(`fill="#${color}" stroke="#${color}" stroke-width="${size * k}" stroke-linejoin="round"`)}</g>`;
  return `<svg width="${w}" height="${h}" style="position:absolute;inset:0;font-family:'${font}','DejaVu Sans',sans-serif;font-weight:900;font-synthesis:none"><defs><linearGradient id="t" x1="0" x2="0" y1="0" y2="1"><stop offset=".25" stop-color="#${colours[0]}"/><stop offset=".8" stop-color="#${colours[1]}"/></linearGradient></defs><g class="fit" data-wide="${Math.round(w * (title.at === "left" || title.at === "right" ? 0.48 : 0.92))}" transform="rotate(-3 ${x} ${top + high / 2})">${edge("14181f", 0.3, size * 0.05)}${edge("ffffff", 0.14)}${rows('fill="url(#t)"')}</g></svg>`;
}
const sizes = {
  icon: { view: [1024, 1024], out: [512, 512], render: 512 },
  thumbnail: { view: [1280, 720], out: [1920, 1080], render: 1280 },
} as const;
/** Fonts the interface of the game uses for titles. */
const fontOf = (spec: GameSpec) =>
  String(
    spec.systems.find((s) => s.id === "ui/style")?.config.title ??
      "LuckiestGuy",
  );
async function draw(
  cover: Cover,
  kind: keyof typeof sizes,
  picture: Picture,
  spec: GameSpec,
  dir: string,
) {
  const shot = cover[kind];
  const scene = JSON.parse(readFileSync(picture.scene!, "utf8")) as Scene;
  const { view, out, render } = sizes[kind];
  const box = thingsIn(scene, spec).get(shot.focus)!;
  const seen = {
    ...scene,
    ...aim(
      box,
      shot,
      scene.ahead,
      view[0] / view[1],
      kind === "thumbnail"
        ? measure(cover.thumbnail.title, fontOf(spec), view).taken
        : undefined,
    ),
    view,
    // The interface and names belong to the game, not on its cover.
    screen: [],
    tags: [],
    ...(kind === "thumbnail"
      ? {
          title: lettering(cover.thumbnail.title, fontOf(spec), [...view]),
          fonts: [fontOf(spec)],
        }
      : {}),
  };
  const file = join(dir, kind + ".json");
  writeFileSync(file, JSON.stringify(seen));
  const raw = join(dir, kind + "-raw.png");
  await run("node", ["scripts/frame.mjs", file, raw, String(render)], {
    cwd: engineRoot,
    maxBuffer: 1 << 24,
    timeout: 240000,
    env: { ...process.env, SAMPLES: "16" },
  });
  const done = join(dir, kind + ".png");
  await sharp(raw)
    .resize(out[0], out[1], { kernel: "lanczos3" })
    .modulate({ saturation: 1.12 })
    .png()
    .toFile(done);
  rmSync(raw);
  rmSync(file);
  return done;
}

const rules = [
  "Somebody scrolls past a hundred games. Icon and thumbnail alone say what players do here and what they get for it.",
  "One thing fills the picture and stands clear before the ground or the sky. Not a view over the whole map, not three things of the same size.",
  "The icon is mostly seen as small as a thumbnail nail: it still has to be understood at 64 pixels. It carries no words.",
  "They show only what players really reach in this game. Everything comes out of the running game, choose the moment that says most.",
  "The figure stands beside the thing, never in front of it, and does not hide what it is.",
  "Horror stays dark and calm, no waving figure, no loud colours.",
];
/** One of every kind, first what the game itself puts into the world. */
function offered(things: Map<string, Box>) {
  const kinds = new Map<string, { id: string; size: number[]; more: number }>();
  for (const [id, b] of things) {
    const size = b.to.map((v, i) => Math.round(v - b.from[i]));
    if (Math.max(...size) > 400 || size[1] < 1) continue;
    const kind = id.replace(/#\d+$/, "");
    const known = kinds.get(kind);
    if (known) known.more++;
    else kinds.set(kind, { id, size, more: 0 });
  }
  return [...kinds.values()]
    .sort(
      (a, b) =>
        Number(a.id.includes("/")) - Number(b.id.includes("/")) ||
        Math.max(...b.size) - Math.max(...a.size),
    )
    .slice(0, 45)
    .map(
      (t) =>
        `${t.id} ${t.size.join("x")}${t.more ? ` and ${t.more} more` : ""}`,
    );
}
export function coverRequest(
  idea: Idea,
  spec: GameSpec,
  scenes: Map<string, Map<string, Box>>,
  pictures: Picture[],
  hits: Bar["hits"],
  last?: { cover: Cover; pictures: Picture[] },
) {
  return {
    task: last
      ? "These are your icon, the icon as small as people see it, and your thumbnail. Answer with the same cover if they are good, otherwise with a better one."
      : "Choose the icon and the thumbnail of this game.",
    rules: [
      ...rules,
      ...verdictsFor("critic"),
      ...(hits.length
        ? [
            "hits are thumbnails of the most played games of this kind. They show how clear and strong a cover is, never what is on yours.",
          ]
        : []),
    ],
    idea: { ...idea, title: spec.meta.title },
    moments: pictures.map(({ name, shows }) => ({
      name,
      shows,
      things: offered(scenes.get(name) ?? new Map()),
    })),
    ...(last ? { last: last.cover } : {}),
    ...(hits.length ? { hits } : {}),
    pictures: (last?.pictures ?? pictures).map(({ name, shows, file }) => ({
      name,
      shows,
      file,
    })),
    schema: z.toJSONSchema(Cover, { io: "input" }),
  };
}
/** Asks for a cover, draws it and shows it to the artist until it stays. */
export async function makeCover(o: {
  ask: (role: "artist", data: unknown) => Promise<unknown>;
  idea: Idea;
  spec: GameSpec;
  pictures: Picture[];
  hits?: Bar["hits"];
  dir: string;
}): Promise<{ cover: Cover; icon: string; thumbnail: string }> {
  mkdirSync(o.dir, { recursive: true });
  // The views from above and on the phone show the same moment as the start.
  const usable = o.pictures.filter(
    (p) => p.scene && !/^(top|phone|shop)/.test(p.name),
  );
  const scenes = new Map<string, Map<string, Box>>();
  const ahead = new Map<string, [number, number]>();
  for (const p of usable) {
    const scene = JSON.parse(readFileSync(p.scene!, "utf8")) as Scene;
    scenes.set(p.name, thingsIn(scene, o.spec));
    ahead.set(p.name, scene.ahead);
  }
  let last: { cover: Cover; pictures: Picture[] } | undefined;
  for (let i = 1; ; i++) {
    const { cover } = await until(
      (failed) =>
        o.ask("artist", {
          ...coverRequest(o.idea, o.spec, scenes, usable, o.hits ?? [], last),
          ...(failed ?? {}),
        }),
      (answer) =>
        reviewCover(answer, o.spec.meta.title, scenes, ahead, fontOf(o.spec)),
    );
    const dir = join(o.dir, String(i));
    if (last && JSON.stringify(last.cover) === JSON.stringify(cover)) break;
    mkdirSync(dir, { recursive: true });
    const [icon, thumbnail] = await Promise.all(
      (["icon", "thumbnail"] as const).map((kind) =>
        draw(
          cover!,
          kind,
          usable.find((p) => p.name === cover![kind].moment)!,
          o.spec,
          dir,
        ),
      ),
    );
    const small = join(dir, "icon-small.png");
    // Shrunk to what a phone shows, then enlarged so that anybody can look at it.
    await sharp(await sharp(icon).resize(64, 64).png().toBuffer())
      .resize(256, 256)
      .png()
      .toFile(small);
    last = {
      cover: cover!,
      pictures: [
        { name: "icon", shows: "Your icon", file: icon },
        { name: "icon-small", shows: "The icon at 64 pixels", file: small },
        { name: "thumbnail", shows: "Your thumbnail", file: thumbnail },
      ],
    };
    if (i >= maxCovers) break;
  }
  const [icon, , thumbnail] = last!.pictures;
  const files = {
    icon: join(o.dir, "icon.png"),
    thumbnail: join(o.dir, "thumbnail.png"),
  };
  copyFileSync(icon.file, files.icon);
  copyFileSync(thumbnail.file, files.thumbnail);
  writeFileSync(
    join(o.dir, "cover.json"),
    JSON.stringify(last!.cover, null, 2) + "\n",
  );
  return { cover: last!.cover, ...files };
}
