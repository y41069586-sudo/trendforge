/**
 * Holds every game against every other one. A studio that lets a model draw ends
 * with games that share one face: the same plates, the same letters, the same
 * three colours. Nothing here knows what looks good, it only says when two games
 * could have come from the same hand, and in what.
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { arrivalOf } from "./arrival.ts";
import { GameSpec } from "./spec.ts";

const hexed = z.string().regex(/^#?[0-9a-f]{6}$/i);
const channels = (hex: string) =>
  [0, 2, 4].map((i) => parseInt(hex.replace("#", "").slice(i, i + 2), 16));
export type Lab = [number, number, number];
/** How the eye measures a colour: lightness, red against green, yellow against blue. */
export function labOf(r: number, g: number, b: number): Lab {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (t: number) =>
    t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27) * (t / 116) + 4 / 29;
  const fx = f((0.4124 * x + 0.3576 * y + 0.1805 * z) / 0.9505);
  const fy = f(0.2126 * x + 0.7152 * y + 0.0722 * z);
  const fz = f((0.0193 * x + 0.1192 * y + 0.9505 * z) / 1.089);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export const labHex = (hex: string) =>
  labOf(...(channels(hex) as [number, number, number]));
/** 0 is the same colour, 20 clearly another, 100 black against white. */
export const apart = (a: Lab, b: Lab) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const Shares = z.record(z.string(), z.number());
export const Face = z.strictObject({
  screen: z.strictObject({
    title: z.string(),
    body: z.string(),
    panel: hexed,
    accent: hexed,
    frame: z.string(),
    material: z.string(),
    surface: z.string(),
    catalog: z.string(),
    corner: z.number(),
    place: z.string(),
  }),
  colours: Shares,
  forms: Shares,
  light: z.string(),
  /** How the loading and the first picture are built, empty for the usual ones. */
  begin: z
    .strictObject({ loading: z.array(z.string()), front: z.array(z.string()) })
    .default({ loading: [], front: [] }),
});
export type Face = z.infer<typeof Face>;

/** Which drawer a colour belongs to: twelve hues, or dark, grey and light. */
function drawer(hex: string) {
  const [l, a, b] = labHex(hex);
  if (Math.hypot(a, b) < 12) return l < 28 ? "dark" : l < 72 ? "grey" : "light";
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return `h${Math.round(hue / 30) % 12}${l < 45 ? "-" : l > 75 ? "+" : ""}`;
}
const evened = (all: Map<string, number>) => {
  const sum = [...all.values()].reduce((s, v) => s + v, 0) || 1;
  return Object.fromEntries(
    [...all]
      .map(([k, v]) => [k, Math.round((v / sum) * 1000) / 1000] as const)
      .filter(([, v]) => v >= 0.005)
      .sort((x, y) => y[1] - x[1]),
  );
};
export function faceOf(spec: GameSpec): Face {
  const config = (id: string) =>
    (spec.systems.find((s) => s.id === id)?.config ?? {}) as Record<
      string,
      unknown
    >;
  const style = config("ui/style");
  const text = (key: string, or: string) => String(style[key] ?? or);
  const colours = new Map<string, number>();
  const forms = new Map<string, number>();
  const add = (to: Map<string, number>, key: string, by: number) =>
    to.set(key, (to.get(key) ?? 0) + by);
  const site = spec.world?.site;
  const placed = new Map<string, number>();
  for (const r of spec.world?.rooms ?? [])
    for (const s of r.area?.set ?? [])
      placed.set(s.model, (placed.get(s.model) ?? 0) + 1);
  if (site?.ground.color) add(colours, drawer(site.ground.color), 4000);
  for (const [name, lines] of Object.entries(site?.models ?? {}))
    for (const line of lines) {
      const [form, , size, color, material, tilt] = line.split("|");
      const [w, h, d] = (size ?? "").split(",").map(Number);
      if (!color || !(w > 0 && h > 0 && d > 0)) continue;
      const times = placed.get(name) ?? 1;
      // What the eye meets is surface. Huge walls may not drown everything else.
      const seen = Math.min(400, w * h + d * h + w * d) * times;
      add(colours, drawer(color), seen);
      const kind = form.startsWith("slope")
        ? "slope"
        : form.startsWith("round")
          ? "round"
          : form;
      const slim = Math.max(w, h, d) / Math.max(0.01, Math.min(w, h, d));
      add(
        forms,
        `${kind} ${slim > 8 ? "slim" : "full"}${tilt && /[1-9]/.test(tilt) ? " leaning" : ""}`,
        times,
      );
      add(forms, "of " + material, times);
    }
  return Face.parse({
    screen: {
      title: text("title", "GothamBlack"),
      body: text("body", "GothamBold"),
      panel: text("panel", "#101317"),
      accent: text("accent", "#a6ff4d"),
      frame: text("frame", "bar"),
      material: text("material", "plain"),
      surface: text("surface", "none"),
      catalog: text("catalog", "cards"),
      corner: Number(style.corner ?? 8),
      place: `${config("ui/hud").stats ?? "top"} ${config("ui/dock").side ?? "right"} ${arrivalOf(spec).loading.length ? "own" : "card"}`,
    },
    colours: evened(colours),
    forms: evened(forms),
    light: `${config("world/atmosphere").preset ?? "none"}`,
    begin: arrivalOf(spec),
  });
}

const overlap = (a: Record<string, number>, b: Record<string, number>) =>
  Object.entries(a).reduce((s, [k, v]) => s + Math.min(v, b[k] ?? 0), 0);
const near = (a: string, b: string, far: number) =>
  Math.max(0, 1 - apart(labHex(a), labHex(b)) / far);
export const limits = {
  colours: 0.72,
  forms: 0.72,
  letters: 0.99,
  windows: 0.6,
} as const;
type Side = keyof typeof limits;
export type Alike = {
  with: string;
  share: Record<Side, number>;
  same: Side[];
  /** What exactly is the same, for whoever has to change it. */
  what: string[];
};
/** How much two games look like one hand, side by side. */
export function alike(a: Face, b: Face, name = "another game"): Alike {
  const [p, q] = [a.screen, b.screen];
  const facts: [string, number][] = [
    [`frame ${p.frame}`, +(p.frame === q.frame)],
    [`material ${p.material}`, +(p.material === q.material)],
    [`relief ${p.surface}`, +(p.surface === q.surface)],
    [`shop as ${p.catalog}`, +(p.catalog === q.catalog)],
    [`corners of ${p.corner}`, +(Math.abs(p.corner - q.corner) <= 2)],
    [`places on the screen (${p.place})`, +(p.place === q.place)],
    [`plates ${p.panel}`, near(p.panel, q.panel, 30)],
    [`accent ${p.accent}`, near(p.accent, q.accent, 45)],
  ];
  const share: Alike["share"] = {
    colours: overlap(a.colours, b.colours),
    forms: overlap(a.forms, b.forms) / 2 + (a.light === b.light ? 0.1 : 0),
    letters: (+(p.title === q.title) + +(p.body === q.body)) / 2,
    windows: facts.reduce((s, [, v]) => s + v, 0) / facts.length,
  };
  // Worlds that nobody drew say nothing about colours and forms.
  if (!Object.keys(a.colours).length || !Object.keys(b.colours).length)
    share.colours = 0;
  if (!Object.keys(a.forms).length || !Object.keys(b.forms).length)
    share.forms = 0;
  const same = (Object.keys(limits) as Side[]).filter(
    (k) => share[k] >= limits[k],
  );
  return {
    with: name,
    share,
    same,
    what: [
      ...(same.includes("letters") ? [`letters ${p.title} and ${p.body}`] : []),
      ...(same.includes("windows")
        ? facts.filter(([, v]) => v > 0.6).map(([what]) => what)
        : []),
      ...(same.includes("colours")
        ? [
            "colours of the world: " +
              Object.keys(a.colours)
                .filter((k) => (b.colours[k] ?? 0) > 0.03)
                .slice(0, 5)
                .map(plainName)
                .join(", "),
          ]
        : []),
      ...(same.includes("forms")
        ? ["forms and materials the things are made of"]
        : []),
    ],
  };
}
const hues = [
  "red",
  "orange",
  "ochre",
  "yellow",
  "yellow-green",
  "green",
  "sea green",
  "turquoise",
  "sky blue",
  "blue",
  "violet",
  "pink",
];
const plainName = (key: string) => {
  const n = /^h(\d+)([-+]?)$/.exec(key);
  return n
    ? (n[2] === "-" ? "dark " : n[2] === "+" ? "pale " : "") + hues[+n[1]]
    : key;
};
/**
 * One side may be close by chance. The same windows and one more side are a
 * house style, and so are windows that differ in next to nothing.
 */
export const tooAlike = (x: Alike) =>
  x.same.length >= 3 ||
  x.share.windows >= 0.8 ||
  (x.same.includes("windows") && x.same.length >= 2);

// All games made so far ----------------------------------------------------
const Shelf = z.array(
  z.strictObject({
    name: z.string(),
    /** Same for all games of one sentence, says nothing about its words. */
    of: z.string().default(""),
    face: Face,
  }),
);
/** Another try at the same idea may look the same. */
export const ofIdea = (prompt: string) =>
  createHash("sha256")
    .update(prompt.split("\n")[0].trim().toLowerCase())
    .digest("hex")
    .slice(0, 12);
export type Faces = z.infer<typeof Shelf>;
const concepts = fileURLToPath(new URL("../concepts", import.meta.url));
/** Finished games of this folder and what the shelf of earlier builds remembers. */
export function faces(shelf?: string, folder = concepts): Faces {
  const all: Faces = [];
  for (const idea of existsSync(folder) ? readdirSync(folder) : [])
    for (const game of existsSync(join(folder, idea, "spiele"))
      ? readdirSync(join(folder, idea, "spiele"))
      : []) {
      const file = join(folder, idea, "spiele", game, "spec.json");
      if (!existsSync(file)) continue;
      const spec = GameSpec.safeParse(JSON.parse(readFileSync(file, "utf8")));
      if (spec.success)
        all.push({
          name: `${idea}/${game}`,
          of: ofIdea(
            "prompt" in spec.data.meta.source
              ? spec.data.meta.source.prompt
              : game,
          ),
          face: faceOf(spec.data),
        });
    }
  if (shelf && existsSync(shelf)) {
    const told = Shelf.safeParse(JSON.parse(readFileSync(shelf, "utf8")));
    if (told.success) all.push(...told.data);
  }
  return all;
}
/** Only how it looks is kept, never whose game it is or what it says. */
export function keepFace(shelf: string, name: string, of: string, face: Face) {
  mkdirSync(dirname(shelf), { recursive: true });
  const told = existsSync(shelf)
    ? Shelf.safeParse(JSON.parse(readFileSync(shelf, "utf8")))
    : undefined;
  const rest = (told?.data ?? []).filter((x) => x.name !== name);
  const next = shelf + ".new";
  writeFileSync(
    next,
    JSON.stringify([...rest, { name, of, face }].slice(-400)) + "\n",
  );
  renameSync(next, shelf);
}
/** The games this one could be mistaken for, closest first. */
export const twins = (face: Face, others: Faces) =>
  others
    .map((o) => alike(face, o.face, o.name))
    .filter(tooAlike)
    .sort((a, b) => b.same.length - a.same.length);
