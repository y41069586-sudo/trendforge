/**
 * The fitting room. Whatever players come close to is drawn alone and large
 * before it goes into the game: from the front, from behind and from the seat.
 * First somebody who knows nothing says what it is, then a critic lays it beside
 * photos of the real one, then the sculptor gets the pictures and what to
 * change. The better version of each thing stays. What is still rough at the
 * end is named, it is never passed over in silence.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { z } from "zod";
import { verdictsFor } from "./bar.ts";
import {
  type Cast,
  dress,
  figuresRequest,
  livingOf,
  placeOf,
  reviewFigures,
  type Living,
} from "./cast.ts";
import { countOf, plainInside, starsOf } from "./detail.ts";
import { Recipe, sculptAll, unpack } from "./figures.ts";
import { type Line, partsOf, sizeOfModel } from "./models.ts";
import { asPlayed, type Model } from "./plain-model.ts";
import { type Photo, photosOf } from "./photos.ts";
import type { GameSpec } from "./spec.ts";

const engineRoot = fileURLToPath(new URL("..", import.meta.url));
const run = promisify(execFile);
/** How often one thing is worked over before it is reported as rough. */
export const maxFittings = 3;
/** More things in one game than anybody looks at closely. */
export const maxThings = 28;
/** So many in one question, every one with its picture and photos. */
const table = 4;
/** Recipes are long, so fewer are worked over at once. */
const bench = 2;

export type Thing = {
  name: string;
  used: string;
  /** Eyes of whoever sits in it. */
  eyes?: number[];
  alive?: boolean;
  /** A part of a place somebody works at, seen from there among the others. */
  among?: { model: string; at: number[]; turn: number; scale: number }[];
  /** It stands around often, so it may have so many triangles. */
  most?: number;
  /** Without a seat it is a part of the outside, this is how large all of it is. */
  whole?: { low: number[]; high: number[] };
};
type Placed = {
  model: string;
  at: number[];
  y?: number;
  turn?: number;
  scale?: number;
};
type Until = <T>(
  ask: (last?: Last) => Promise<unknown>,
  check: (answer: unknown) => { findings: string[] } & T,
) => Promise<{ findings: string[] } & T>;
type Last = { answer: unknown; findings: string[] };
export type Room = {
  idea: { said: string[]; idea: unknown; look?: unknown };
  dir: string;
  ask: (
    role: "reader" | "critic" | "sculptor",
    data: unknown,
  ) => Promise<unknown>;
  until: Until;
  /** Photos of the real things, by the name of the thing. */
  photos?: Record<string, Photo[]>;
  shoot?: typeof portraits;
};

/** A cockpit is no single thing. Its parts are seen together from the seat. */
function deckOf(spec: GameSpec): Thing[] {
  const deck = spec.systems.find((s) => s.id === "vehicle/deck")?.config;
  if (deck?.view !== "inside") return [];
  const area = spec.world?.rooms.find((r) => r.id === deck.deck)?.area;
  const seat = (area?.spots as Record<string, number[]> | undefined)?.[
    String(deck.wheel)
  ];
  if (!seat) return [];
  const [x, z, y] = seat;
  // The same height a player's camera has in the seat.
  const eyes = [x, (y ?? 0) + 4.15, z + 0.1];
  const models = (spec.world?.site?.models ?? {}) as Record<string, Line[]>;
  const near = ((area!.set ?? []) as Placed[]).flatMap((p) => {
    const [sin, cos] = [Math.sin, Math.cos].map((f) =>
      f(((p.turn ?? 0) * Math.PI) / 180),
    );
    const k = p.scale ?? 1;
    // Walls and panels start far away and still stand before the nose.
    const parts = partsOf(models[p.model] ?? []).map(
      ({ offset: [a, b, c] }) => [
        p.at[0] + (a * cos - c * sin) * k - eyes[0],
        (p.y ?? 0) + b * k - eyes[1],
        p.at[1] + (a * sin + c * cos) * k - eyes[2],
      ],
    );
    const reach = Math.min(...parts.map((v) => Math.hypot(...v)));
    const ahead = parts.filter(
      ([a, b, c]) => Math.abs(a) < 5 && Math.abs(b) < 4 && c < 0.5 && c > -8,
    ).length;
    return reach < 14 ? [{ ...p, ahead }] : [];
  });
  const among = near.map((p) => ({
    model: p.model,
    at: [p.at[0], p.y ?? 0, p.at[1]],
    turn: -(p.turn ?? 0),
    scale: p.scale ?? 1,
  }));
  const alive = new Set(livingOf(spec, false).map((l) => l.name));
  return [
    ...new Set(
      near
        .filter((p) => p.ahead)
        .sort((a, b) => b.ahead - a.ahead)
        .map((p) => p.model),
    ),
  ]
    .filter((name) => !alive.has(name))
    .slice(0, 6)
    .map((name) => ({
      name,
      used: `stands before whoever steers ${String(deck.name ?? "it")}`,
      eyes,
      among,
    }));
}
/** Which models of a vehicle show most from around it, what hides inside does not count. */
function seenOutside(set: Placed[], models: Record<string, Line[]>): string[] {
  const dots = set.flatMap((p) => {
    const k = p.scale ?? 1;
    const angle = ((p.turn ?? 0) * Math.PI) / 180;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    return partsOf(models[p.model]).flatMap(({ offset, size, tilt = [] }) => {
      const [a, b, c] = [0, 1, 2].map((i) => ((tilt[i] ?? 0) * Math.PI) / 180);
      const steps = size.map((s) => Math.min(24, Math.ceil((s * k) / 0.5) + 1));
      const out: { model: string; at: number[] }[] = [];
      for (let i = 0; i < steps[0]; i++)
        for (let j = 0; j < steps[1]; j++)
          for (let l = 0; l < steps[2]; l++) {
            const edge = [i, j, l].some((v, n) => !v || v === steps[n] - 1);
            if (!edge) continue;
            let [x, y, z] = [i, j, l].map(
              (v, n) => (v / Math.max(1, steps[n] - 1) - 0.5) * size[n],
            );
            [x, y] = [
              x * Math.cos(c) - y * Math.sin(c),
              x * Math.sin(c) + y * Math.cos(c),
            ];
            [y, z] = [
              y * Math.cos(a) - z * Math.sin(a),
              y * Math.sin(a) + z * Math.cos(a),
            ];
            [z, x] = [
              z * Math.cos(b) - x * Math.sin(b),
              z * Math.sin(b) + x * Math.cos(b),
            ];
            [x, y, z] = [x + offset[0], y + offset[1], z + offset[2]];
            out.push({
              model: p.model,
              at: [
                p.at[0] + (x * cos - z * sin) * k,
                (p.y ?? 0) + y * k,
                p.at[1] + (x * sin + z * cos) * k,
              ],
            });
          }
      return out;
    });
  });
  const share = new Map<string, number>();
  // From the front left, the front right, straight ahead and behind.
  for (const [dx, dz] of [
    [-0.6, -1],
    [0.6, -1],
    [0, -1],
    [0.7, 1],
  ]) {
    const long = Math.hypot(dx, dz);
    const [sx, sz] = [dx / long, dz / long];
    const nearest = new Map<string, { far: number; model: string }>();
    for (const { model, at } of dots) {
      // The camera looks down a little.
      const flat = at[0] * sx + at[2] * sz;
      const far = -(flat * 0.93 + at[1] * 0.36);
      const cell = `${Math.round(at[0] * -sz + at[2] * sx)},${Math.round(at[1] * 0.93 - flat * 0.36)}`;
      const last = nearest.get(cell);
      if (!last || far < last.far) nearest.set(cell, { far, model });
    }
    for (const { model } of nearest.values())
      share.set(model, (share.get(model) ?? 0) + 1 / nearest.size);
  }
  // What hardly shows is not worth a look of its own.
  return [...share]
    .filter(([, v]) => v > 0.08)
    .sort((a, b) => b[1] - a[1])
    .map(([model]) => model);
}
/**
 * What drives or flies is the largest thing of its game. Everybody sees it from
 * outside, so its largest parts are tried on as well, all of them together.
 */
function outsideOf(spec: GameSpec): Thing[] {
  const deck = spec.systems.find((s) => s.id === "vehicle/deck")?.config;
  const area = spec.world?.rooms.find((r) => r.id === deck?.deck)?.area;
  if (!deck || !area) return [];
  const models = (spec.world?.site?.models ?? {}) as Record<string, Line[]>;
  const low = [Infinity, Infinity, Infinity];
  const high = low.map((v) => -v);
  const large = ((area.set ?? []) as Placed[]).flatMap((p) => {
    if (!models[p.model]) return [];
    const { wide, high: tall, deep, middle } = sizeOfModel(models[p.model]);
    const k = p.scale ?? 1;
    const span = Math.hypot(wide, tall, deep) * k;
    if (span < 3) return [];
    const [sin, cos] = [Math.sin, Math.cos].map((f) =>
      f(((p.turn ?? 0) * Math.PI) / 180),
    );
    const [w, d] = [
      Math.abs(wide * cos) + Math.abs(deep * sin),
      Math.abs(wide * sin) + Math.abs(deep * cos),
    ];
    const at = [
      p.at[0] + (middle[0] * cos - middle[2] * sin) * k,
      (p.y ?? 0) + middle[1] * k,
      p.at[1] + (middle[0] * sin + middle[2] * cos) * k,
    ];
    [w, tall, d].forEach((size, i) => {
      low[i] = Math.min(low[i], at[i] - (size * k) / 2);
      high[i] = Math.max(high[i], at[i] + (size * k) / 2);
    });
    return [{ p, span }];
  });
  const alive = new Set(livingOf(spec, false).map((l) => l.name));
  return seenOutside(
    large.map(({ p }) => p),
    models,
  )
    .filter((name) => !alive.has(name))
    .slice(0, 7)
    .map((name) => ({
      name,
      used: `a part of the outside of ${String(deck.name ?? "it")}`,
      among: large.map(({ p }) => ({
        model: p.model,
        at: [p.at[0], p.y ?? 0, p.at[1]],
        turn: -(p.turn ?? 0),
        scale: p.scale ?? 1,
      })),
      whole: { low, high },
    }));
}
/** So many pieces of furniture and scenery get the hands of the sculptor. */
export const maxFurniture = 8;
/**
 * What fills the rooms decides whether a place looks bought or made of boxes:
 * the most seen pieces, by how often they stand there and how large they are.
 * What glows, lies flat, is thin or is a piece of the house itself stays parts.
 */
export function furnitureOf(spec: GameSpec): Thing[] {
  const site = spec.world?.site;
  const models = (site?.models ?? {}) as Record<string, Line[]>;
  return [...countOf(spec)]
    .flatMap(([name, many]) => {
      const lines = models[name];
      if (!lines || lines.length < 5 || lines.some((l) => l.includes("|Neon")))
        return [];
      const { wide, high, deep } = sizeOfModel(lines);
      const [thin, , long] = [wide, high, deep].sort((a, b) => a - b);
      if (high < 1.5 || thin < 0.8 || long < 2.5 || long > 13) return [];
      return [{ name, many, seen: many * Math.sqrt(wide * high) }];
    })
    .sort((a, b) => b.seen - a.seen)
    .slice(0, maxFurniture)
    .map(({ name, many }) => ({
      name,
      used: `stands in the game ${many} times, players walk close past it`,
      most: many > 12 ? 2500 : many > 5 ? 4500 : 7000,
    }));
}
/** What players sit in, hold, meet and walk up to, the closest first. */
export function thingsOf(spec: GameSpec): Thing[] {
  const rank = { inside: 0, hands: 1, used: 3 };
  const stars = starsOf(spec).map((s) => ({
    name: s.name,
    used: s.used,
    order: rank[s.close],
    ...(s.eyes ? { eyes: s.eyes } : {}),
  }));
  const living = livingOf(spec, false)
    .filter((l) => !stars.some((s) => s.name === l.name))
    .map((l) => ({ name: l.name, used: l.used, order: 2, alive: true }));
  const seat = deckOf(spec).map((t) => ({ ...t, order: 0 }));
  const deck = [
    ...seat,
    ...outsideOf(spec)
      .filter((t) => !seat.some((s) => s.name === t.name))
      .map((t) => ({ ...t, order: 0 })),
  ];
  const close = [
    ...deck,
    ...[...stars, ...living].filter(
      (s) => !deck.some((d) => d.name === s.name),
    ),
  ]
    .sort((a, b) => a.order - b.order)
    .slice(0, maxThings - maxFurniture)
    .map(({ order: _, ...t }) => t);
  // On board everything is close, also the small things between the large ones.
  const aboard = plainInside(spec)
    .filter((name) => !close.some((t) => t.name === name))
    .slice(0, 12)
    .map((name) => ({
      name,
      used: "stands on board, everybody lives with it",
    }));
  return [
    ...close,
    ...aboard,
    ...furnitureOf(spec).filter(
      (f) => ![...close, ...aboard].some((t) => t.name === f.name),
    ),
  ];
}

const Names = z.strictObject({
  real: z.record(z.string(), z.string().trim().max(60).nullable()),
});
/** Asks which real thing each one is and gets photos of it. */
export async function gatherPhotos(
  o: Pick<Room, "ask" | "until" | "idea">,
  things: Thing[],
  find: (words: string) => Promise<Photo[]> = photosOf,
): Promise<{ photos: Record<string, Photo[]>; missing?: string }> {
  if (!things.length) return { photos: {} };
  const { real } = await o.until(
    (last) =>
      o.ask("reader", {
        task: "Name the real thing behind each of these, so that photos of it can be looked at before it is drawn. Two to five English words for a photo search, with the view a player has of it: 'airliner cockpit pilot seat', 'old sewing machine'. null for what exists nowhere, like a creature somebody invented.",
        rules: [
          "The exact kind this game means, not its class: 'airliner cockpit', not 'cockpit'.",
          "No brands, no names of games, films or people, nothing the customer said about themselves.",
        ],
        ...o.idea,
        things: things.map(({ name, used }) => ({ name, used })),
        ...(last ?? {}),
        schema: z.toJSONSchema(Names, { io: "input" }),
      }),
    (answer): { findings: string[]; real: Record<string, string | null> } => {
      const parsed = Names.safeParse(answer);
      const real = parsed.success ? parsed.data.real : {};
      return {
        real,
        findings: parsed.success
          ? things
              .filter((t) => !(t.name in real))
              .map((t) => `real: ${t.name} is missing`)
          : parsed.error.issues.map((i) => i.path.join(".") + ": " + i.message),
      };
    },
  );
  const photos: Record<string, Photo[]> = {};
  let missing: string | undefined;
  // One after the other, somebody pays for that server.
  for (const t of things) {
    const words = real[t.name];
    if (!words) continue;
    try {
      photos[t.name] = await find(words);
    } catch (error) {
      missing = (error as Error).message.slice(0, 160);
      break;
    }
  }
  return { photos, ...(missing ? { missing } : {}) };
}

type Shot = { eye: number[]; at: number[]; fov: number };
/** Three looks at one thing: whole, from the other side, and from close. */
export function anglesOf(size: { low: number[]; high: number[] }, t: Thing) {
  const middle = size.low.map((v, i) => (v + size.high[i]) / 2);
  const span = Math.hypot(...size.low.map((v, i) => size.high[i] - v));
  const from = (way: number[], far: number, at = middle): Shot => {
    const long = Math.hypot(...way);
    return {
      eye: at.map((v, i) => v + (way[i] / long) * far),
      at,
      fov: 34,
    };
  };
  const [wide, tall, deep] = size.low.map((v, i) => size.high[i] - v);
  // What lies flat, a photo or an open book, is looked at from above.
  if (!t.eyes && !t.whole && !t.alive && tall < Math.min(wide, deep) * 0.35)
    return [
      from([-0.35, 1.15, -1], span * 1.6),
      from([0.6, 0.6, 1], span * 1.75),
      from([-0.15, 1.6, -1], span * 1.05),
    ];
  const whole = from([-0.6, 0.38, -1], span * 1.75);
  const back = from([0.75, 0.3, 1], span * 1.75);
  if (t.eyes) {
    const [x, y, z] = t.eyes;
    return [
      { eye: t.eyes, at: [x, y - 0.6, z - 2], fov: 80 },
      whole,
      back,
    ] as Shot[];
  }
  if (t.whole) {
    const all = t.whole;
    const far = Math.hypot(...all.low.map((v, i) => all.high[i] - v));
    const at = all.low.map((v, i) => (v + all.high[i]) / 2);
    return [from([-0.6, 0.38, -1], far * 1.05, at), whole, back];
  }
  const high = size.high[1] - size.low[1];
  // A face is what one looks at, of a thing it is the front.
  const near = t.alive
    ? from([-0.25, 0.05, -1], Math.max(1.2, high * 0.62), [
        middle[0],
        size.high[1] - high * 0.16,
        middle[2],
      ])
    : from([-0.3, 0.25, -1], span * 0.95);
  return [whole, back, near];
}

/** Draws every thing alone, three looks on one sheet. */
export async function portraits(
  recipes: Record<string, Recipe>,
  things: Thing[],
  dir: string,
  /** Things put together from parts, drawn as they are. */
  lines: Record<string, Line[]> = {},
): Promise<Photo[]> {
  mkdirSync(dir, { recursive: true });
  const names = new Set(
    things.flatMap((t) => [t.name, ...(t.among ?? []).map((a) => a.model)]),
  );
  const { figures, missing } = sculptAll(
    Object.fromEntries(
      [...names]
        .filter((n) => recipes[n])
        // Older ones leave out what is as usual.
        .map((n) => [n, Recipe.parse(recipes[n])]),
    ),
  );
  if (missing && !Object.keys(figures).length) throw Error(missing);
  const models: Record<string, Model> = {};
  for (const n of names) {
    if (figures[n]) models[n] = unpack(figures[n]);
    else if (lines[n] && !recipes[n]) models[n] = asPlayed(lines[n]);
  }
  const jobs = things.flatMap((t, i) => {
    const model = models[t.name];
    if (!model) return [];
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (const m of model.meshes) {
      // Bones say where they are in the whole thing.
      const { at } = model.bones[m.bone] as { at: number[] };
      for (let p = 0; p < m.at.length; p++) {
        const v = m.at[p] + at[p % 3];
        low[p % 3] = Math.min(low[p % 3], v);
        high[p % 3] = Math.max(high[p % 3], v);
      }
    }
    // The file says nothing, whoever sees it first shall not know the answer.
    return [{ t, i, low, shots: anglesOf({ low, high }, t) }];
  });
  writeFileSync(join(dir, "models.json"), JSON.stringify(models));
  const [w, h] = [600, 400];
  const file = (i: number, k: number) => join(dir, `${i + 1}-${k + 1}.png`);
  // The same thing in the same light was drawn before, also in an earlier build.
  const kept = join(tmpdir(), "risebrick-portraits");
  mkdirSync(kept, { recursive: true });
  const painter = readFileSync(join(engineRoot, "scripts/show.py"), "utf8");
  const draw = async (
    name: string,
    scene: {
      things: { model: string; at?: number[] }[];
      shots: (Shot & { out: string })[];
      [more: string]: unknown;
    },
  ) => {
    const file = join(dir, name + ".json");
    const whole = {
      size: [w, h],
      samples: 20,
      sky: "a9c3dc",
      horizon: "e6edf3",
      ambient: 1.15,
      ...scene,
    };
    writeFileSync(file, JSON.stringify(whole));
    const key = createHash("sha256")
      .update(painter)
      .update(
        JSON.stringify([
          { ...whole, shots: scene.shots.map((s) => ({ ...s, out: "" })) },
          scene.things.map((t) => models[t.model]),
        ]),
      )
      .digest("hex");
    const copies = scene.shots.map(
      (s, k) => [s.out, join(kept, `${key}-${k}.png`)] as const,
    );
    if (copies.every(([, own]) => existsSync(own))) {
      for (const [out, own] of copies) copyFileSync(own, out);
      return;
    }
    await run(
      process.env.RISEBRICK_PYTHON ?? "python3",
      ["scripts/show.py", join(dir, "models.json"), file],
      { cwd: engineRoot, maxBuffer: 1 << 24, timeout: 240_000 },
    );
    for (const [out, own] of copies)
      if (existsSync(out)) {
        // Two builds at once never read half a picture.
        copyFileSync(out, `${own}.${process.pid}`);
        renameSync(`${own}.${process.pid}`, own);
      }
  };
  const queue = jobs.map(({ t, i, low, shots }) => async () => {
    const out = (s: Shot, k: number) => ({ ...s, out: file(i, k) });
    // It stands on the ground, wherever its middle is.
    const up = (v: number[]) => [v[0], v[1] - low[1], v[2]];
    const lifted = shots.map((s) => ({ ...s, eye: up(s.eye), at: up(s.at) }));
    const together = t.among && shots[0];
    const lamp = t.eyes && !together && { at: up(t.eyes), watts: 260 };
    await draw(String(i + 1), {
      ground: "8d959c",
      ...(lamp ? { lamp } : {}),
      things: [{ model: t.name, at: [0, -low[1], 0] }],
      shots: lifted.map(out).slice(together ? 1 : 0),
    });
  });
  // Whatever stands around one seat is seen in one picture.
  const seats = new Map(
    jobs.filter(({ t }) => t.among).map((j) => [String(j.t.eyes), j]),
  );
  for (const { t, i, shots } of seats.values())
    queue.push(() =>
      draw(`${i + 1}-seat`, {
        things: t.among!.filter((a) => models[a.model]),
        // A white plane shows before a darker sky.
        ...(t.eyes
          ? { lamp: { at: t.eyes, watts: 260 } }
          : { sky: "5f7f9f", horizon: "86a0b8" }),
        shots: [{ ...shots[0], out: file(i, 0) }],
      }),
    );
  const front = ({ t, i }: (typeof jobs)[number]) =>
    file(t.among ? seats.get(String(t.eyes))!.i : i, 0);
  await Promise.all(
    Array.from({ length: 2 }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) await job();
    }),
  );
  return Promise.all(
    jobs.map(async (job) => {
      const { t, i } = job;
      const sheet = join(dir, `look-${i + 1}.png`);
      const small = (k: number) =>
        sharp(file(i, k)).resize(300, 200).toBuffer();
      await sharp({
        create: { width: 900, height: 400, channels: 3, background: "#fff" },
      })
        .composite([
          { input: front(job), left: 0, top: 0 },
          { input: await small(1), left: 600, top: 0 },
          { input: await small(2), left: 600, top: 200 },
        ])
        .png()
        .toFile(sheet);
      return {
        name: t.name,
        shows: t.eyes
          ? "Left from the seat, right alone from the front and from behind"
          : t.whole
            ? "Left all of it together, right this part alone from the front and from behind"
            : "Left from the front, right from behind and from close",
        file: sheet,
      };
    }),
  );
}

const words = z.string().trim().min(10).max(400);
const Judged = z.strictObject({
  things: z.array(
    z.strictObject({
      name: z.string(),
      /** Only when it was seen before. */
      better: z.enum(["now", "before"]).optional(),
      /** What the photo of the real one has and this one has not. */
      beside: words.optional(),
      ready: z.boolean(),
      change: z
        .array(
          z.strictObject({
            seen: words.describe("What is wrong and where on it"),
            do: words.describe(
              "Which part gets which form, place, size, colour or material",
            ),
          }),
        )
        .max(8),
    }),
  ),
});
export type Judged = z.infer<typeof Judged>["things"][number];
export function reviewJudged(
  answer: unknown,
  asked: { name: string; photos: number; before: boolean }[],
): { findings: string[]; judged: Judged[] } {
  const parsed = Judged.safeParse(answer);
  if (!parsed.success)
    return {
      judged: [],
      findings: parsed.error.issues.map(
        (i) => i.path.join(".") + ": " + i.message,
      ),
    };
  const { things } = parsed.data;
  const findings: string[] = [];
  for (const a of asked) {
    const j = things.find((t) => t.name === a.name);
    if (!j) {
      findings.push(`${a.name} was not judged`);
      continue;
    }
    if (a.photos && !j.beside)
      findings.push(
        `${a.name}: beside, lay it next to its photos and say what they have that it has not`,
      );
    if (a.before && !j.better)
      findings.push(`${a.name}: better, is it better now or was it before`);
    if (!j.ready && !j.change.length)
      findings.push(`${a.name}: not ready, so change says what to do`);
  }
  for (const t of things)
    if (!asked.some((a) => a.name === t.name))
      findings.push(`${t.name} is none of these things`);
  return { findings, judged: things };
}

const Taken = z.strictObject({
  taken: z.array(z.string().trim().min(3).max(160)),
});
/** Somebody who knows nothing about the game says what the pictures show. */
async function firstSight(o: Room, pictures: Photo[]) {
  const { taken } = await o.until(
    (last) =>
      o.ask("critic", {
        task: "You know nothing about where these pictures come from. Say for each one, in their order, what it shows and what kind of it exactly, the way you would tell a friend. If you hesitate between two things say both. If it looks like toy blocks or like nothing at all, say that.",
        pictures: pictures.map((p, i) => ({
          name: "picture " + (i + 1),
          shows: p.shows,
          file: p.file,
        })),
        ...(last ?? {}),
        schema: z.toJSONSchema(Taken, { io: "input" }),
      }),
    (answer): { findings: string[]; taken: string[] } => {
      const parsed = Taken.safeParse(answer);
      const taken = parsed.success ? parsed.data.taken : [];
      return {
        taken,
        findings: !parsed.success
          ? parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
          : taken.length === pictures.length
            ? []
            : [`taken: ${pictures.length} pictures need as many answers`],
      };
    },
  );
  return Object.fromEntries(pictures.map((p, i) => [p.name, taken[i]]));
}
/** Photos of these things as part of a question. */
export const photosFor = (o: Pick<Room, "photos">, names: string[]) => {
  const photos = names.flatMap((n) =>
    (o.photos?.[n] ?? []).map((p) => ({ ...p, of: n })),
  );
  return photos.length ? { photos } : {};
};

/** Works every thing over until it is ready or the rounds are used up. */
export async function fitThings(
  o: Room,
  spec: GameSpec,
  cast: Cast,
  /** Things to begin with because somebody saw something wrong in the game. */
  seen: Record<string, string[]> = {},
): Promise<{ cast: Cast; open: string[]; fine: string[]; rounds: number }> {
  const shoot = o.shoot ?? portraits;
  let now: Cast = cast;
  const plain = (spec.world?.site?.models ?? {}) as Record<string, Line[]>;
  const all = (c: Cast) =>
    ({
      ...spec.world?.site?.figures,
      ...c.figures,
    }) as Record<string, Recipe | undefined>;
  const only = Object.keys(seen);
  let left = thingsOf(dress(spec, cast)).filter(
    (t) => plain[t.name] && (!only.length || only.includes(t.name)),
  );
  for (const name of only)
    if (plain[name] && !left.some((t) => t.name === name))
      left.push({ name, used: "seen in the game" });
  /** The version before with its picture, per thing. */
  const old = new Map<
    string,
    { recipe: Recipe | undefined; picture: Photo; said: Judged }
  >();
  const open: string[] = [];
  /** Seen alone and from close, and good enough to be paid for. */
  const fine: string[] = [];
  const wrong = new Map<string, Judged>();
  let rounds = 0;
  for (; left.length; rounds++) {
    const pictures = await shoot(
      all(now) as Record<string, Recipe>,
      left,
      join(o.dir, "fitting", `${Date.now()}-${rounds + 1}`),
      plain,
    );
    left = left.filter((t) => pictures.some((p) => p.name === t.name));
    const next: Thing[] = [];
    for (let i = 0; i < left.length; i += table) {
      const some = left.slice(i, i + table);
      const own = pictures.filter((p) => some.some((t) => t.name === p.name));
      const taken = await firstSight(o, own);
      const before = some.flatMap((t) => {
        const b = old.get(t.name);
        return b ? [{ ...b.picture, name: t.name }] : [];
      });
      const { judged } = await o.until(
        (last) =>
          o.ask("critic", {
            task: "These things of a game are drawn alone and large, because players stand before them, hold them or sit in them. Say for each one whether it is ready to be shown to a customer who pays for it, or what has to change.",
            rules: [
              "taken is what somebody who knew nothing took it for. If that is another thing, another kind of it, or toy blocks, it is not ready.",
              "photos show the real one. Compare outline, proportions, which parts there are, how they are arranged, how round they are. A game may be simpler and more colourful than a photo, never of another kind, empty or crooked.",
              "Judge like the customer who complains: does it look bought or like a first try?",
              "do names the part and its form, place, size, colour or material, so that the sculptor can do it without guessing. The largest mistake first, at most eight.",
              "ready true is a promise. Nothing essential is missing, nothing floats, sticks through, flickers or lies in the wrong direction.",
              "Screens and needles stay dark here, they only run in the game. That alone is no mistake, a missing or misplaced one is.",
              ...verdictsFor("things"),
              ...(before.length
                ? [
                    "before is the version from the last round. better: say honestly which of the two is better as a whole.",
                  ]
                : []),
            ],
            ...o.idea,
            things: some.map(({ name, used }) => ({
              name,
              used,
              taken: taken[name],
              ...(seen[name] ? { seenInTheGame: seen[name] } : {}),
              ...(old.get(name) ? { asked: old.get(name)!.said.change } : {}),
            })),
            pictures: own,
            ...photosFor(
              o,
              some.map((t) => t.name),
            ),
            ...(before.length ? { before: { pictures: before } } : {}),
            ...(last ?? {}),
            schema: z.toJSONSchema(Judged, { io: "input" }),
          }),
        (answer) =>
          reviewJudged(
            answer,
            some.map((t) => ({
              name: t.name,
              photos: o.photos?.[t.name]?.length ?? 0,
              before: old.has(t.name),
            })),
          ),
      );
      for (const t of some) {
        const said = judged.find((j) => j.name === t.name)!;
        const b = old.get(t.name);
        if (b && said.better === "before") {
          // Worse than it was: the old one comes back and stays.
          const others = Object.fromEntries(
            Object.entries(now.figures).filter(([name]) => name !== t.name),
          );
          now = {
            ...now,
            figures: b.recipe ? { ...others, [t.name]: b.recipe } : others,
          };
          if (b.said.ready) fine.push(t.name);
          else
            open.push(
              `${t.name}: ${b.said.change.map((c) => c.seen).join(" ")}`,
            );
          continue;
        }
        if (said.ready) {
          fine.push(t.name);
          continue;
        }
        if (rounds >= maxFittings) {
          open.push(`${t.name}: ${said.change.map((c) => c.seen).join(" ")}`);
          continue;
        }
        wrong.set(t.name, said);
        old.set(t.name, {
          recipe: all(now)[t.name],
          picture: own.find((p) => p.name === t.name)!,
          said,
        });
        next.push(t);
      }
    }
    for (let i = 0; i < next.length; i += bench) {
      const some = next.slice(i, i + bench);
      const asked = some.map((t): Living => {
        const lines = (
          dress(spec, now).world!.site!.models as Record<string, Line[]>
        )[t.name];
        return {
          name: t.name,
          used: t.used,
          size: placeOf(lines),
          now: lines.slice(0, 60),
          stock: false,
          ...(t.most ? { most: t.most } : {}),
          again: wrong.get(t.name)!.change.map((c) => `${c.seen} Do: ${c.do}`),
        };
      });
      const mended = await o
        .until(
          (last) =>
            o.ask("sculptor", {
              ...figuresRequest(o.idea, asked, now.figures, last),
              ...(last
                ? {}
                : {
                    answer: {
                      figures: Object.fromEntries(
                        some.map((t) => [t.name, all(now)[t.name]]),
                      ),
                    },
                  }),
              pictures: some.map((t) => old.get(t.name)!.picture),
              ...photosFor(
                o,
                some.map((t) => t.name),
              ),
            }),
          (answer) => reviewFigures(answer, asked, spec),
        )
        // Nobody mends this one thing: it stays as it was and is said so. A whole
        // game does not die of a table.
        .catch((error: Error) => {
          if (!error.message.startsWith("No usable answer")) throw error;
          return error.message;
        });
      if (typeof mended === "string") {
        for (const t of some) open.push(`${t.name}: ${mended}`);
        left = left.filter((t) => !some.includes(t));
        continue;
      }
      now = { ...now, figures: { ...now.figures, ...mended.figures } };
    }
    left = next.filter((t) => left.includes(t));
  }
  return { cast: now, open, fine, rounds };
}
