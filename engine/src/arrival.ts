/**
 * How somebody arrives: what stands on the screen while the game loads and the
 * first picture with the button. Both are drawn for one idea out of plates, words
 * and its own models (ui/stage). This file knows what has to be readable, the
 * picture itself comes from whoever designs the game.
 */
import { z } from "zod";
import { apart, labHex } from "./alike.ts";
import type { GameSpec } from "./spec.ts";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const n = (min: number, max: number) => z.number().min(min).max(max);
const id = z.string().regex(/^[A-Za-z][A-Za-z0-9]{0,23}$/);
const base = {
  id,
  x: n(-1, 2),
  y: n(-1, 2),
  w: n(0, 3),
  h: n(0, 3),
  ax: n(0, 1).default(0.5),
  ay: n(0, 1).default(0.5),
  turn: n(-360, 360).default(0),
  clear: n(0, 1).default(0),
};
const many = {
  count: z.int().min(1).max(80).default(1),
  cols: z.int().min(1).max(80).default(1),
  dx: n(-1, 1).default(0),
  dy: n(-1, 1).default(0),
  uneven: n(0, 1).default(0),
};
export const Piece = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("plate"),
    ...base,
    ...many,
    color: hex,
    color2: z.union([hex, z.literal("")]).default(""),
    fall: n(-360, 360).default(90),
    round: n(0, 0.5).default(0),
    edge: z.union([hex, z.literal("")]).default(""),
    edgeWide: n(1, 12).default(2),
    wipes: z.boolean().default(false),
  }),
  z.strictObject({
    kind: z.literal("text"),
    ...base,
    ...many,
    color: hex,
    say: z.string().trim().min(1).max(160),
    role: z.enum(["title", "body"]).default("body"),
    side: z.enum(["Left", "Center", "Right"]).default("Left"),
  }),
  z.strictObject({
    kind: z.literal("model"),
    ...base,
    ...many,
    model: z.string().min(1).max(40),
    dark: z.boolean().default(false),
  }),
  z.strictObject({
    kind: z.literal("play"),
    ...base,
    say: z.string().trim().min(2).max(24),
  }),
]);
export type Piece = z.infer<typeof Piece>;
export const Move = z.strictObject({
  who: id,
  what: z.enum([
    "x",
    "y",
    "w",
    "h",
    "turn",
    "clear",
    "wipe",
    "letters",
    "flap",
  ]),
  from: n(-360, 360).default(0),
  to: n(-360, 360).default(1),
  at: n(0, 1).default(0),
  till: n(0, 1).default(1),
  each: n(0, 0.95).default(0),
  way: z.enum(["steady", "soft", "snap", "drop"]).default("soft"),
  again: n(0, 30).default(0),
});
const Picture = z.strictObject({
  because: z
    .string()
    .trim()
    .min(20)
    .max(400)
    .describe(
      "Which thing of this world the picture is, and what one sees happen",
    ),
  scene: z.array(Piece).min(4).max(60),
  moves: z.array(Move).min(2).max(60),
});
export const Arrival = z.strictObject({
  title: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .describe(
      "The name of the game as players read it, in English. Keep the given one if it is English",
    ),
  line: z
    .string()
    .trim()
    .min(12)
    .max(110)
    .describe(
      "One English sentence that says what one does and what for, the way a friend would say it. Stands where {text} is",
    ),
  loading: Picture.extend({
    back: hex.describe("Colour behind everything, also on wider screens"),
    tips: z
      .array(z.string().trim().min(12).max(110))
      .min(3)
      .max(12)
      .describe("What really helps in this game, shown where {tip} stands"),
  }),
  front: Picture,
});
export type Arrival = z.infer<typeof Arrival>;

// What is measured ----------------------------------------------------------
const wide = 16 / 9;
type Box = { l: number; t: number; r: number; b: number };
const boxOf = (p: Piece): Box => {
  const l = p.x - p.w * p.ax;
  const t = p.y - p.h * p.ay;
  return { l, t, r: l + p.w, b: t + p.h };
};
/** A piece as it stands once every move is over. */
function rested(p: Piece, moves: Arrival["front"]["moves"]): Piece {
  const out = { ...p };
  for (const m of moves) {
    if (m.who !== p.id) continue;
    if (m.again > 0) {
      // What breathes for ever is judged at its strongest.
      if (m.what === "clear") out.clear = Math.min(m.from, m.to);
      continue;
    }
    if (m.what === "x" || m.what === "y") out[m.what] += m.to;
    else if (["w", "h", "turn", "clear"].includes(m.what))
      out[m.what as "w"] = m.to;
    else if (m.what === "wipe" && m.to >= 0.95) out.clear = 1;
    else if (m.what === "letters" && m.to < 0.95) out.clear = 1;
  }
  return out;
}
/** Height of the letters in shares of the screen, so that all words fit. */
export function letters(text: string, w: number, h: number): number {
  let best = 0;
  for (let rows = 1; rows <= 6; rows++) {
    const size = h / rows / 1.2;
    // Words do not break anywhere, so a row holds a little less than its length.
    const need =
      (text.length * 0.56 * size) / (rows > 1 ? 0.86 : 1) / (w * wide);
    best = Math.max(best, need <= rows ? size : (size * rows) / need);
  }
  return best;
}
/** A phone held sideways is 375 points high. Below 13 nobody reads. */
const least = 13 / 375;
const holds = (a: Box, x: number, y: number) =>
  x > a.l && x < a.r && y > a.t && y < a.b;

/** Pale letters on yellow differ in colour, but nobody reads them. */
const faint = (ground: string, ink: string): boolean => {
  const [a, b] = [labHex(ground), labHex(ink)];
  return apart(a, b) < 38 || Math.abs(a[0] - b[0]) < 18;
};

type Words = { title: string; text: string; tips: string[] };
function reviewPicture(
  what: "loading" | "front",
  scene: Piece[],
  moves: Arrival["front"]["moves"],
  back: string | undefined,
  words: Words,
  models: Set<string>,
): string[] {
  const out: string[] = [];
  const say = (text: string) => out.push(`${what}: ${text}`);
  const ids = new Set(scene.map((p) => p.id));
  if (ids.size < scene.length) say("two pieces have the same id");
  const nodes = scene.reduce((s, p) => s + ("count" in p ? p.count : 1), 0);
  if (nodes > 220) say(`${nodes} pieces are too many for a phone, 220 at most`);
  for (const p of scene)
    if (p.kind === "model" && !models.has(p.model))
      say(`${p.id}: there is no model ${p.model}`);
  for (const m of moves) {
    const p = scene.find((x) => x.id === m.who);
    if (!p) say(`a move wants ${m.who}, there is no such piece`);
    else if (m.till <= m.at && !m.again)
      say(`${m.who}: a move ends before it begins`);
    else if (["letters", "flap"].includes(m.what) && p.kind !== "text")
      say(`${m.who}: only words have letters`);
    else if (m.what === "wipe" && !(p.kind === "plate" && p.wipes))
      say(`${m.who}: only a plate with wipes can be wiped away`);
  }
  const still = scene.map((p) => rested(p, moves));
  const filled = (t: string) =>
    t
      .replace("{title}", words.title)
      .replace("{text}", words.text)
      .replace(
        "{tip}",
        [...words.tips].sort((a, b) => b.length - a.length)[0] ?? "",
      )
      .replace("{share}", "100");
  still.forEach((p, i) => {
    if ((p.kind !== "text" && p.kind !== "play") || p.clear > 0.4) return;
    const box = boxOf(p);
    if (box.l < -0.01 || box.r > 1.01 || box.t < -0.01 || box.b > 1.01)
      say(`${p.id} reaches out of the picture, on some screens it is cut off`);
    const text = filled(p.say);
    const size = letters(text, p.w, p.h);
    if (size < least)
      say(
        `${p.id}: "${text.slice(0, 40)}" gets letters of ${Math.round(size * 375)} points on a phone, 13 is the least. Fewer words or more room`,
      );
    const [x, y] = [(box.l + box.r) / 2, (box.t + box.b) / 2];
    for (const q of still.slice(i + 1))
      if (
        q.kind !== "text" &&
        q.clear < 0.5 &&
        // A wiper or a thread that passes hides nothing.
        Math.min(q.w * wide, q.h) > 0.05 &&
        holds(boxOf(q), x, y)
      )
        say(`${q.id} covers ${p.id}`);
    // The corners of a text lie outside of a circle first.
    for (const q of still.slice(0, i))
      if (
        q.kind === "plate" &&
        q.round >= 0.45 &&
        q.clear < 0.5 &&
        holds(boxOf(q), x, y)
      ) {
        const o = boxOf(q);
        const tall = Math.min(1, (letters(text, p.w, p.h) * 2.4) / p.h);
        const far = Math.hypot(
          (Math.max(
            Math.abs(box.l - (o.l + o.r) / 2),
            Math.abs(box.r - (o.l + o.r) / 2),
          ) *
            2) /
            q.w,
          ((Math.abs(y - (o.t + o.b) / 2) + (p.h * tall) / 2) * 2) / q.h,
        );
        // A pill is straight in its middle.
        if (q.w * wide < q.h * 1.3 && far > 1.12)
          say(`${p.id} reaches over the edge of the circle ${q.id}`);
      }
    if (p.kind === "play") return;
    // What lies below the words, from their first letter to their last.
    const long =
      size * 0.56 * text.length >= p.w * wide
        ? p.w
        : (size * 0.56 * text.length) / wide;
    const first =
      p.side === "Left"
        ? box.l
        : p.side === "Right"
          ? box.r - long
          : x - long / 2;
    const below = (at: number) =>
      still
        .slice(0, i)
        .filter((q) => {
          if (q.kind !== "plate" || q.clear >= 0.5) return false;
          const o = boxOf(q);
          if (!holds(o, at, y)) return false;
          if (at === x) return true;
          // Lines of a pattern are thinner than a letter.
          if (Math.min(q.w * wide, q.h) < 0.06 || q.count > 1) return false;
          if (q.round < 0.45 || q.w * wide > q.h * 1.3) return true;
          const [u, v] = [at - (o.l + o.r) / 2, y - (o.t + o.b) / 2];
          return Math.hypot((u * 2) / q.w, (v * 2) / q.h) < 0.95;
        })
        .at(-1);
    const under = below(x);
    const seen = new Set<string>();
    for (const at of [
      x,
      ...[0.12, 0.3, 0.7, 0.88].map((k) => first + long * k),
    ]) {
      const q = below(at);
      const tone =
        q?.kind === "plate"
          ? [q.color, at === x ? q.color2 : undefined]
          : [back];
      for (const c of tone)
        if (c && !seen.has(c) && faint(c, p.color)) {
          seen.add(c);
          say(
            `${p.id}: words of ${p.color} on ${c}${q && at !== x ? ` (${q.id}, below a part of them)` : ""} cannot be read`,
          );
        }
    }
    // Nothing is known about the world behind it, so it needs a plate or big letters.
    if (!under && !back && size < 0.05)
      say(
        `${p.id} has no plate below it, over the world small words disappear`,
      );
  });
  const texts = still.filter((p) => p.kind === "text" && p.clear <= 0.4);
  const says = (word: string) =>
    texts.some((p) => p.kind === "text" && p.say.includes(word));
  if (!says("{title}")) say("the name of the game stands nowhere, use {title}");
  if (!says("{text}")) say("nothing says what it is about, use {text}");
  return out;
}

/** What gives a picture its shape, for the comparison with other games. */
export function shapeOf(scene: Piece[], moves: Arrival["front"]["moves"]) {
  const cell = (v: number, of: number) =>
    Math.max(0, Math.min(of - 1, Math.floor(v * of)));
  return [
    ...new Set([
      ...scene.map((p) => {
        const size =
          p.w * p.h > 0.3 ? "large" : p.w * p.h > 0.04 ? "mid" : "small";
        const row = "count" in p && p.count > 3 ? "rows " : "";
        return `${row}${p.kind} ${size} ${cell(p.x, 3)}${cell(p.y, 3)}`;
      }),
      ...moves.map(
        (m) =>
          `${m.what}${m.again ? " sways" : ""} ${scene.find((p) => p.id === m.who)?.kind}`,
      ),
    ]),
  ].sort();
}
export const sameShape = (a: string[], b: string[]) => {
  const both = a.filter((x) => b.includes(x)).length;
  return both / Math.max(1, a.length + b.length - both);
};

export type Shapes = { name: string; loading: string[]; front: string[] };
export function reviewArrival(
  answer: unknown,
  spec: Pick<GameSpec, "meta" | "world">,
  others: Shapes[] = [],
): { findings: string[]; arrival?: Arrival } {
  const parsed = Arrival.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 14)
        .map((x) => x.path.join(".") + ": " + x.message),
    };
  const { loading, front } = parsed.data;
  const models = new Set(Object.keys(spec.world?.site?.models ?? {}));
  const words = {
    title: parsed.data.title,
    text: parsed.data.line,
    tips: loading.tips,
  };
  const out = [
    ...reviewPicture(
      "loading",
      loading.scene,
      loading.moves,
      loading.back,
      words,
      models,
    ),
    ...reviewPicture(
      "front",
      front.scene,
      front.moves,
      undefined,
      words,
      models,
    ),
  ];
  if (loading.scene.some((p) => p.kind === "play"))
    out.push("loading: nobody can press anything while it loads");
  const follows = loading.moves.filter((m) => !m.again);
  const done =
    follows.some((m) => m.till - m.at >= 0.6) ||
    (follows.length > 1 &&
      Math.min(...follows.map((m) => m.at)) <= 0.15 &&
      Math.max(...follows.map((m) => m.till)) >= 0.85);
  if (!done)
    out.push(
      "loading: nothing shows how far it is. Let what happens in the picture follow the loading from the start to the end",
    );
  const plays = front.scene.filter((p) => p.kind === "play");
  if (plays.length !== 1)
    out.push(`front: ${plays.length} buttons to start, it needs exactly one`);
  for (const p of plays)
    if (p.w < 0.14 || p.h < 0.1)
      out.push(`front: ${p.id} is too small for a thumb, at least 0.14 by 0.1`);
  // The world stands behind the first picture, it is the best thing to show.
  let hidden = 0;
  const still = front.scene.map((p) => rested(p, front.moves));
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 12; j++)
      if (
        still.some(
          (p) =>
            p.kind === "plate" &&
            p.clear < 0.35 &&
            p.count === 1 &&
            holds(boxOf(p), (i + 0.5) / 20, (j + 0.5) / 12),
        )
      )
        hidden++;
  if (hidden > 240 * 0.6)
    out.push(
      `front: plates cover ${Math.round(hidden / 2.4)} % of the world, leave at least 40 % free`,
    );
  for (const o of others)
    for (const [what, mine] of [
      ["loading", loading],
      ["front", front],
    ] as const) {
      const same = sameShape(shapeOf(mine.scene, mine.moves), o[what]);
      if (o[what].length && same > 0.5)
        out.push(
          `${what}: built like the one of "${o.name}" (${Math.round(same * 100)} % the same). Take another thing of this world as the picture, not other colours`,
        );
    }
  return { findings: out, arrival: parsed.data };
}

// The question --------------------------------------------------------------
const how = [
  "Both pictures belong to this one idea. Take a thing somebody in this world really has before their eyes while they wait: a fogged pane somebody wipes, a departure board whose letters turn, a menu that fills up line by line. These three are examples, find your own.",
  "What happens in the loading picture IS the loading: the pane gets clear, the board fills, the pot boils over. No bar at the bottom, unless the thing itself has one, like a thermometer.",
  "front is the first picture over the living world: name, one sentence, button. The world stays visible. The button is the brightest and clearest thing, its words are what one does in this game and at most three.",
  "One strong picture beats many small things. Few large shapes, one place for the eye, calm around it. Nothing lies in the middle only because it is the middle.",
  "Coordinates: 0 0 is top left, x and w are shares of the width, y and h of the height, of a stage 16 to 9. ax and ay say which point of the piece lies on x y. from and to of x and y are added to where the piece lies, those of w, h, turn and clear are the value itself: a glow of clear 0.7 breathes from 0.6 to 0.8, never from 0.1 to 0. Pieces may reach over the edge.",
  "A move goes from `from` to `to` while the loading goes from `at` to `till`. For x and y the value is added to the place. again: seconds for once there and back, for what sways or blinks. In front everything builds up within 1.6 seconds, at and till are shares of those.",
  "count, cols, dx and dy lay a piece many times: drops, bulbs, tiles, rows. each lets their moves begin one after the other.",
  "{title} is the name of the game or of the chapter, {text} one sentence, {tip} a tip, {share} the percent. Everything else you write stands there as it is, in English.",
  "The colours and letters come from the style sheet. Words need at least 38 of 100 difference from what lies under them, and 13 points on a phone.",
];
export function arrivalRequest(
  spec: GameSpec,
  idea: unknown,
  last?: { answer: unknown; findings: string[] },
) {
  return {
    task: "Draw the two pictures with which this game begins: what one sees while it loads, and the first picture with the button.",
    how,
    idea,
    title: spec.meta.title,
    text: spec.meta.pitch ?? "",
    models: Object.keys(spec.world?.site?.models ?? {}),
    letters: spec.systems.find((s) => s.id === "ui/style")?.config ?? {},
    ...(last ? { last: last.answer, findings: last.findings } : {}),
    schema: z.toJSONSchema(Arrival, { io: "input" }),
  };
}

const flat = (p: Piece) => ({ ...p });
/** Puts both pictures into the game. */
export function welcomed<T extends Pick<GameSpec, "systems">>(
  spec: T,
  a: Arrival,
): T {
  const set = (id: string, config: Record<string, unknown>) => {
    const old = spec.systems.find((s) => s.id === id);
    return { id, config: { ...(old?.config ?? {}), ...config } };
  };
  const mine = [
    set("ui/loading", {
      name: a.title,
      about: a.line,
      back: a.loading.back,
      tips: a.loading.tips,
      scene: a.loading.scene.map(flat),
      moves: a.loading.moves,
    }),
    set("ui/menu", {
      startScreen: true,
      name: a.title,
      about: a.line,
      scene: a.front.scene.map(flat),
      moves: a.front.moves,
    }),
  ];
  return {
    ...spec,
    // One name everywhere, also on the way from the lobby into a round.
    ...("meta" in spec
      ? { meta: { ...(spec.meta as object), title: a.title } }
      : {}),
    systems: [
      ...spec.systems.map((s) => mine.find((m) => m.id === s.id) ?? s),
      ...mine.filter((m) => !spec.systems.some((s) => s.id === m.id)),
    ],
  } as T;
}
/** The pictures a game has, empty when it still wears the usual ones. */
export function arrivalOf(
  spec: Pick<GameSpec, "systems">,
): Omit<Shapes, "name"> {
  const of = (id: string) => {
    const c = spec.systems.find((s) => s.id === id)?.config as
      | { scene?: Piece[]; moves?: Arrival["front"]["moves"] }
      | undefined;
    return c?.scene?.length ? shapeOf(c.scene, c.moves ?? []) : [];
  };
  return { loading: of("ui/loading"), front: of("ui/menu") };
}
/** What still looks like every other game at the start. */
export function usual(spec: Pick<GameSpec, "systems">): string[] {
  const has = arrivalOf(spec);
  return [
    ...(has.loading.length
      ? []
      : [
          "The loading screen is the one every game gets, it needs a picture of its own",
        ]),
    ...(has.front.length
      ? []
      : [
          "The first picture is the one every game gets, it needs one of its own",
        ]),
  ];
}
/** Asks until both pictures stand. What a game had before stays. */
export async function welcome<T extends GameSpec>(
  spec: T,
  idea: unknown,
  ask: (data: unknown) => Promise<unknown>,
  others: Shapes[] = [],
  before?: Arrival,
): Promise<{ spec: T; arrival?: Arrival; usual?: string[] }> {
  if (before && !reviewArrival(before, spec, others).findings.length)
    return { spec: welcomed(spec, before), arrival: before };
  let last: { answer: unknown; findings: string[] } | undefined;
  for (let i = 0; i < 4; i++) {
    const answer = await ask(arrivalRequest(spec, idea, last));
    const { findings, arrival } = reviewArrival(answer, spec, others);
    if (arrival && !findings.length)
      return { spec: welcomed(spec, arrival), arrival };
    last = { answer, findings: findings.slice(0, 16) };
  }
  return { spec, usual: last!.findings };
}
