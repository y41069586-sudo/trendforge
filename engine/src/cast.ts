import type { Motion } from "./motion.ts";
import { z } from "zod";
import { verdictsFor } from "./bar.ts";
import { countOf, detailHow, lacks, starsOf } from "./detail.ts";
import { craftFor } from "./techniques.ts";
import {
  figureExample,
  figureHow,
  partsWithLimbs,
  Recipe,
  recipeOf,
  recipeProblems,
} from "./figures.ts";
import { loadLibrary, resolveConfig } from "./library.ts";
import { partsOf, sizeOfModel, type Line } from "./models.ts";
import type { Card } from "./steps.ts";
import type { GameSpec } from "./spec.ts";
import { storyScenes } from "./story.ts";

/**
 * Who appears in a game and how its big moments look, designed for this one idea.
 * Two answers of a model: figures, then scenes. Both may be empty, a game without
 * living things gets none. The engine brings no figure and no scene of its own.
 */
type Scene = {
  name: string;
  on: string;
  only: string;
  strength: number;
  seconds: number;
  every: number;
  cast: { who: string; model: string; at: number[] }[];
  cues: {
    at: number;
    long: number;
    what: string;
    who: string;
    act: string;
    size: number;
    to: number[];
    turn: number;
    text: string;
    color: string;
  }[];
};
export type Cast = {
  figures: Record<string, Recipe>;
  /** Who had a word of the engine for a name gets one that belongs to this game. */
  names?: Record<string, { name: string; many: string }>;
  scenes: unknown[];
};
const id = "fx/scenes";
const acts =
  "idle walk run fly swim hop sneak sleep sit dance guard open attack slam cast hurt cheer roar jump appear die wave eat shake spin look".split(
    " ",
  );
const ways = ["", "fall", "spring", "even", "ride", "cut"];
const heard =
  "coins reward gate finish lap slam alert fail deny open collect step hit swing smash hurt tick".split(
    " ",
  );
/** What has to be in a game before an event can happen. */
const sources: Record<string, string[]> = {
  boss: ["npc/foes"],
  angry: ["npc/foes"],
  beaten: ["npc/foes"],
  level: ["player/levels"],
  badge: ["meta/badges"],
  reborn: ["player/rebirth"],
  find: ["player/launch"],
  unlock: ["world/areas", "npc/foes"],
  claimed: ["economy/tycoon"],
  goal: ["story/objectives"],
  finish: ["world/checkpoints"],
  secret: ["world/secrets"],
  chest: ["world/secrets"],
  caught: ["npc/giant", "npc/hunter"],
  event: ["core/events"],
  won: ["core/rules", "core/state", "core/contest", "core/survive"],
  lost: ["core/rules", "core/state", "core/contest", "core/survive"],
  bought: ["monetization/products"],
  join: [],
};
/** These come often, a long scene would be in the way. */
const often = ["level", "badge", "claimed", "unlock", "secret", "caught"];

const systemsOf = (spec: GameSpec) =>
  new Map(spec.systems.map((s) => [s.id, s]));
/** Moments code of this game names, `:Play(player, "Name"`. */
export const called = (spec: GameSpec) => [
  ...new Set(
    spec.custom.flatMap((m) =>
      m.source.includes(id)
        ? [...m.source.matchAll(/:Play\(\s*[^,()]+,\s*"([^"]{1,40})"/g)].map(
            (x) => x[1],
          )
        : [],
    ),
  ),
];
/** Everything that can start a scene in this game, with the names it knows. */
export function momentsOf(spec: GameSpec): Record<string, string[]> {
  const there = systemsOf(spec);
  const rows = (system: string, key: string) =>
    (there.get(system)?.config?.[key] ?? []) as Record<string, unknown>[];
  const names = (list: Record<string, unknown>[]) =>
    list.map((k) => String(k.name ?? "")).filter(Boolean);
  const bosses = names(rows("npc/foes", "kinds").filter((k) => k.boss));
  const known: Record<string, string[]> = {
    boss: bosses,
    angry: bosses,
    beaten: bosses,
    badge: names(rows("meta/badges", "badges")),
    find: [
      "Common",
      "Uncommon",
      "Rare",
      "Epic",
      "Legendary",
      "Mythic",
      "Secret",
    ],
    caught: names([
      ...rows("npc/giant", "kinds"),
      ...rows("npc/hunter", "kinds"),
    ]),
  };
  return Object.fromEntries([
    ...Object.entries(sources)
      .filter(
        ([on, need]) =>
          (!need.length || need.some((s) => there.has(s))) &&
          (!["boss", "angry", "beaten"].includes(on) || bosses.length),
      )
      .map(([on]) => [on, known[on] ?? []]),
    ...called(spec).map((name) => [name, ["called by code of this game"]]),
    ...Object.entries(storyScenes(spec)).map(([name, when]) => [
      name,
      ["call, the story plays it: " + when],
    ]),
  ]);
}

export type Living = {
  name: string;
  used: string;
  size: string;
  /** Comes from the planner of the engine and looks like in every other game. */
  stock: boolean;
  /** A thing players come close to that still looks like a prototype: what it lacks. */
  lacks?: string[];
  /** The lines it is made of now: where it sits and what belongs to it. */
  now?: Line[];
  /** Somebody looked at it from close: what has to change on it. */
  again?: string[];
  /** Stands around often: so many triangles at most. */
  most?: number;
};
/** Things in the hands, before the eyes or around players that are not worked out yet. */
export function roughOf(spec: GameSpec): Living[] {
  const models = (spec.world?.site?.models ?? {}) as Record<string, Line[]>;
  return starsOf(spec).flatMap((s) => {
    const missing = lacks(spec, s);
    if (!missing.length) return [];
    const lines = models[s.name];
    return [
      {
        name: s.name,
        used:
          s.used +
          (s.eyes
            ? `. The eyes are at ${s.eyes.join(", ")}, looking to -z`
            : ""),
        size: placeOf(lines),
        now: lines.slice(0, 60),
        stock: false,
        lacks: missing,
      },
    ];
  });
}
/** How large a thing is and where it sits, a panel may be far from its origin. */
export function placeOf(lines: readonly Line[]) {
  const { wide, high, deep, middle } = sizeOfModel(lines);
  return `${wide} wide, ${high} high, ${deep} deep in studs, its middle at ${middle.join(", ")}`;
}
/**
 * Somebody drawn out of balls and tubes for the code of one game: a head with
 * two eyes at its front, a pair of arms beside the body, a pair of legs below.
 */
export function isPerson(lines: readonly Line[]) {
  const parts = partsOf(lines);
  const { high, wide } = sizeOfModel(lines);
  if (high < 2 || high > 12 || parts.length < 10) return false;
  // Nearly as wide as high is a pile of teddy bears, not somebody.
  if (wide > high * 0.85) return false;
  const low = Math.min(...parts.map((p) => p.offset[1] - p.size[1] / 2));
  const soft = parts.filter((p) => /^(ball|egg|round)$/.test(p.form ?? ""));
  const pair = (from: number, to: number) =>
    soft.some(
      (a) =>
        a.offset[0] > 0.1 &&
        a.offset[1] >= low + high * from &&
        a.offset[1] <= low + high * to &&
        a.size[1] > high * 0.12 &&
        soft.some(
          (b) =>
            Math.abs(a.offset[0] + b.offset[0]) < 0.15 &&
            Math.abs(a.offset[1] - b.offset[1]) < 0.6 &&
            Math.abs(a.size[1] - b.size[1]) < 0.1,
        ),
    );
  const face = soft.some(
    (head) =>
      head.form !== "round" &&
      head.offset[1] > low + high * 0.6 &&
      head.size[1] >= 0.5 &&
      head.size[1] <= 2 &&
      soft.filter(
        (eye) =>
          Math.max(...eye.size) <= head.size[1] * 0.4 &&
          Math.abs(eye.offset[1] - head.offset[1]) < head.size[1] / 2 &&
          eye.offset[2] < head.offset[2] - head.size[2] / 4 &&
          Math.abs(eye.offset[0] - head.offset[0]) > 0.05 &&
          Math.abs(eye.offset[0] - head.offset[0]) < head.size[0] / 2,
      ).length >= 2,
  );
  return face && pair(0, 0.45) && pair(0.45, 0.8);
}
/** Everybody who lives, is found or carried here, and who still looks like stock. */
export function livingOf(spec: GameSpec, planned: boolean): Living[] {
  const site = spec.world?.site;
  const models = (site?.models ?? {}) as Record<string, Line[]>;
  const out = new Map<string, Living>();
  const add = (name: string, used: string, limbs = false) => {
    const lines = models[name];
    if (!lines || out.has(name)) return;
    const own = !!site?.figures?.[name];
    const alive = limbs || !recipeOf(lines).stiff;
    if (!alive && !own) return;
    const { wide, high, deep } = sizeOfModel(lines);
    out.set(name, {
      name,
      used,
      size: `${wide} wide, ${high} high, ${deep} deep in studs`,
      stock: planned && !own,
    });
  };
  const search = (v: unknown, where: string): void => {
    if (Array.isArray(v)) v.forEach((x) => search(x, where));
    else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (typeof o.model === "string")
        add(
          o.model,
          [
            where,
            o.name,
            o.boss ? "boss" : "",
            o.attack ? "attacks: " + String(o.attack) : "",
          ]
            .filter(Boolean)
            .join(", "),
          // Whoever walks, hunts or talks is somebody, however stiff the draft is.
          (typeof o.limbs === "string" && !!o.limbs) ||
            where.startsWith("npc/") ||
            where.startsWith("player/creature"),
        );
      Object.values(o).forEach((x) => search(x, where));
    }
  };
  for (const s of spec.systems) if (s.id !== id) search(s.config, s.id);
  // Code of one game names its people in ways nobody can search for. They are
  // known by their shape, the draft shows how they stand or sit.
  for (const [name, lines] of Object.entries(models))
    if (!out.has(name) && !planned && isPerson(lines)) {
      add(name, "somebody in this game, a person seen from close", true);
      if (out.has(name)) out.get(name)!.now = lines.slice(0, 60);
    }
  return [...out.values()];
}

/** What a finished game already has, so an approved core keeps its figures. */
export function castOf(spec: GameSpec | undefined): Cast | undefined {
  const figures = spec?.world?.site?.figures;
  const scenes = spec?.systems.find((s) => s.id === id)?.config?.scenes;
  if (!spec || (!figures && !Array.isArray(scenes))) return;
  const names: NonNullable<Cast["names"]> = {};
  const find = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(find);
    else if (v && typeof v === "object") {
      const { model, name, many } = v as Record<string, unknown>;
      if (
        typeof model === "string" &&
        figures?.[model] &&
        typeof name === "string"
      )
        names[model] ??= { name, many: typeof many === "string" ? many : name };
      Object.values(v).forEach(find);
    }
  };
  for (const s of spec.systems) if (s.id !== id) find(s.config);
  return {
    figures: { ...figures },
    names,
    scenes: Array.isArray(scenes) ? scenes : [],
  };
}
/** New names everywhere the player reads the old one: lists, goals, badges, signs. */
function rename(spec: GameSpec, names: NonNullable<Cast["names"]>) {
  const words = new Map<string, string>();
  const find = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(find);
    else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      const next = typeof o.model === "string" ? names[o.model] : undefined;
      if (next && typeof o.name === "string") {
        if (typeof o.many === "string" && !o.boss) words.set(o.many, next.many);
        words.set(o.name, next.name);
      }
      Object.values(o).forEach(find);
    }
  };
  for (const s of spec.systems) if (s.id !== id) find(s.config);
  if (!words.size) return;
  const any = new RegExp(
    `\\b(${[...words.keys()]
      .sort((a, b) => b.length - a.length)
      .map((w) => w.replace(/[^\w ]/g, "\\$&"))
      .join("|")})\\b`,
    "g",
  );
  const say = (v: unknown): unknown =>
    typeof v === "string"
      ? v
          .replace(any, (w) => words.get(w)!)
          .replace(/\b[Tt]he (?=The [A-Z])/g, "")
      : Array.isArray(v)
        ? v.map(say)
        : v && typeof v === "object"
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, say(x)]))
          : v;
  for (const s of spec.systems)
    if (s.config) s.config = say(s.config) as typeof s.config;
  for (const r of spec.world?.rooms ?? [])
    if (r.sign) r.sign = say(r.sign) as string;
  if (spec.tests) spec.tests = say(spec.tests) as typeof spec.tests;
}
/** Puts figures and scenes into a finished plan. Parts and joints follow the figure. */
export function dress(spec: GameSpec, cast?: Cast): GameSpec {
  if (!cast) return spec;
  const out = structuredClone(spec);
  const site = out.world?.site;
  if (site) {
    const limbs = new Map<string, string>();
    const many = countOf(spec);
    const stars = new Set(starsOf(spec).map((s) => s.name));
    for (const [name, recipe] of Object.entries(cast.figures)) {
      const made = partsWithLimbs(recipe);
      const old = site.models?.[name];
      // The parts are only seen where meshes are switched off, but each one counts
      // for a house. What stands around often keeps its few.
      const few =
        recipe.stiff &&
        old &&
        old.length < made.lines.length &&
        (many.get(name) ?? 0) > (stars.has(name) ? 3 : 1);
      if (!few) site.models = { ...site.models, [name]: made.lines };
      site.figures = { ...site.figures, [name]: recipe };
      limbs.set(name, made.limbs);
    }
    const joints = (v: unknown): void => {
      if (Array.isArray(v)) v.forEach(joints);
      else if (v && typeof v === "object") {
        const o = v as Record<string, unknown>;
        if (typeof o.limbs === "string" && limbs.has(String(o.model)))
          o.limbs = limbs.get(String(o.model));
        Object.values(o).forEach(joints);
      }
    };
    for (const s of out.systems) if (s.id !== id) joints(s.config);
  }
  rename(out, cast.names ?? {});
  const scenes = out.systems.find((s) => s.id === id);
  if (scenes) scenes.config = { scenes: cast.scenes };
  else out.systems.push({ id, config: { scenes: cast.scenes } });
  return out;
}

const Figures = z.strictObject({
  figures: z.record(z.string(), z.unknown()),
  names: z
    .record(
      z.string(),
      z.strictObject({
        name: z.string().trim().min(2).max(24),
        many: z.string().trim().min(2).max(26),
      }),
    )
    .default({}),
  because: z.string().min(10).max(600),
});
/** At most so many figures in one answer. */
export const troupe = 6;
/** Things take more words each. */
const handful = 4;
export function reviewFigures(
  answer: unknown,
  asked: Living[],
  spec: GameSpec,
): Pick<Cast, "figures" | "names"> & { findings: string[] } {
  const parsed = Figures.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues.map(
        (i) => i.path.join(".") + ": " + i.message,
      ),
      figures: {},
    };
  const findings: string[] = [];
  const figures: Record<string, Recipe> = {};
  const models = (spec.world?.site?.models ?? {}) as Record<string, Line[]>;
  for (const [name, value] of Object.entries(parsed.data.figures)) {
    const problems = asked.some((a) => a.name === name)
      ? recipeProblems(name, value)
      : [`${name}: nobody asked for this figure, add nothing by yourself`];
    findings.push(...problems);
    if (problems.length) continue;
    const recipe = Recipe.parse(value);
    figures[name] = recipe;
    const made = sizeOfModel(partsWithLimbs(recipe).lines);
    const old = sizeOfModel(models[name]);
    const now = made.high;
    const before = old.high;
    // A part of something larger stays where it was, or it floats beside it.
    const sides = [old.wide, old.high, old.deep];
    if (
      asked.find((a) => a.name === name)?.now &&
      made.middle.some(
        (v, k) => Math.abs(v - old.middle[k]) > Math.max(0.6, sides[k] * 0.3),
      )
    )
      findings.push(
        `Figure ${name} has its middle at ${made.middle.join(", ")}, it belongs at ${old.middle.join(", ")}`,
      );
    // A photo or a plate is hardly high at all, there a finger's breadth is nothing.
    if (
      Math.abs(now - before) > 0.25 &&
      (now < before * 0.55 || now > before * 1.8)
    )
      findings.push(
        `Figure ${name} is ${now} studs high, the game counts on about ${before}`,
      );
    if (
      !recipe.stiff &&
      !recipe.pieces.some((p) => p.kind === "eye" || p.kind === "person")
    )
      findings.push(`Figure ${name} has no eyes and is not stiff`);
    // Statues that never blink are what people take for unfinished.
    if (recipe.stiff && recipe.pieces.some((p) => p.kind === "person"))
      findings.push(
        `Figure ${name} is a person and stiff: leave stiff out, then they breathe, look at who comes near and sit or walk when the game moves them`,
      );
  }
  for (const a of asked)
    if ((a.stock || a.lacks || a.again) && !(a.name in parsed.data.figures))
      findings.push(
        a.again
          ? `${a.name} is missing, it has to change: ${a.again.join("; ")}`
          : a.lacks
            ? `${a.name} is still a prototype: ${a.lacks.join("; ")}`
            : `${a.name} still looks like in every other game, design it for this one`,
      );
  if (asked.some((a) => a.lacks)) {
    const now = dress(spec, { figures, scenes: [] });
    for (const star of starsOf(now))
      if (figures[star.name] && asked.some((a) => a.name === star.name))
        findings.push(...lacks(now, star).map((l) => `${star.name}: ${l}`));
  }
  for (const { name, most } of asked)
    if (most && figures[name] && (figures[name].tris ?? Infinity) > most)
      findings.push(
        `${name} stands around often, set tris to ${most} at most and leave round pieces fewer sides`,
      );
  const { names } = parsed.data;
  for (const name of Object.keys(names))
    if (!asked.some((a) => a.name === name && a.stock))
      findings.push(`${name} keeps the name it has`);
  const called = Object.values(names).map((n) => n.name.toLowerCase());
  if (new Set(called).size < called.length)
    findings.push("Two figures have the same name");
  return { findings, figures, names };
}
type Idea = {
  said: string[];
  idea: unknown;
  look?: unknown;
  steps?: Card[];
  motion?: readonly Motion[];
};
/** What bodies and cameras do in every step, for whoever moves them. */
const movesIn = (o: Idea) => ({
  ...(o.motion ? { motion: o.motion } : {}),
  ...(o.steps
    ? {
        steps: o.steps.map((s) => ({
          step: s.name,
          hands: s.hands,
          body: s.body,
          camera: s.camera,
          sound: s.sound,
          answer: s.answer,
        })),
      }
    : {}),
});
type Last = { answer: unknown; findings: string[] };
export const figuresRequest = (
  o: Idea,
  asked: Living[],
  done: Record<string, Recipe>,
  last?: Last,
) => ({
  task: last
    ? "Correct the figures. The findings say what is wrong. Return all of them."
    : asked.some((a) => a.again)
      ? "These things were drawn large and looked at from close. pictures shows them as they are now, photos the real ones, answer the recipes behind them. Work over what must change. Keep what is good, but draw a part anew when mending it would leave it crooked. Return each one whole."
      : asked.some((a) => a.lacks)
        ? "Work out the things players use, hold or sit in. They are drafts now and become the best looking things of the game, every part of them drawn as the real one has it. Figure means the finished sculpted thing here, all of them are stiff."
        : "Design who lives in this game. Every figure is invented for this one idea: whoever sees it knows which game it is from. There is no stock and nothing is taken from another game.",
  customer: o.said,
  idea: o.idea,
  ...movesIn(o),
  ...(o.look ? { look: o.look } : {}),
  figures: asked.map(
    ({ name, used, size, now, stock, lacks, again, most }) => ({
      name,
      used,
      size,
      ...(most ? { tris: most } : {}),
      ...(now ? { now } : {}),
      ...(again
        ? { must: again }
        : lacks
          ? { must: "Is a prototype now: " + lacks.join("; ") }
          : stock
            ? { must: "Is a placeholder now" }
            : { may: "Leave it out if it is good as it is" }),
    }),
  ),
  alreadyDesigned: Object.keys(done),
  ...(asked.some((a) => a.lacks || a.again) ? { detail: detailHow } : {}),
  rules: [
    "First the family: what do all of them have in common because of this world (material, form language, colours of look, one repeated detail), and what makes each one different at first sight, also as a black outline.",
    "What a figure does must be seen in its body: who charges has a heavy head, who throws has long arms, who is slow is wide. The boss is not a larger small one, it is the idea of the game as a monster.",
    "names: a placeholder also has a word of the engine for a name. Give it one that belongs to this world, with many for several of them.",
    "Keep key, use, size and place. now shows the lines it is made of today: it sits exactly there, everything in it that players know by comes back worked out. Draw only who is in figures.",
    "Customer wishes win over everything, also style words like scary, cute or serious.",
  ],
  how: figureHow,
  learned: verdictsFor("things", JSON.stringify([o.said, o.idea])),
  ...craftFor("things", o.said),
  example: figureExample,
  ...(last ? { answer: last.answer, findings: last.findings } : {}),
  schema: {
    type: "object",
    properties: {
      figures: {
        type: "object",
        additionalProperties: z.toJSONSchema(Recipe, { io: "input" }),
      },
      names: {
        type: "object",
        description: "Only for placeholders",
        additionalProperties: {
          type: "object",
          properties: { name: { type: "string" }, many: { type: "string" } },
          required: ["name", "many"],
        },
      },
      because: {
        type: "string",
        description: "The family in one or two sentences",
      },
    },
    required: ["figures", "because"],
  },
});

/** Half as wide as somebody in a coat. */
const girth = 0.8;
/**
 * Who hides from the camera what it goes close to. A bunch of keys on a belt is
 * not seen from the other side of the belly.
 */
export function hiddenBy(
  s: Pick<Scene, "cast" | "cues">,
  see: Scene["cues"][number],
) {
  const [x, , z] = see.to;
  const turn = (see.turn * Math.PI) / 180;
  const way = [-Math.sin(turn), Math.cos(turn)];
  const eye = [x - way[0] * see.size, z - way[1] * see.size];
  if (see.size > 7) return undefined;
  const now = see.at + see.long;
  for (const who of s.cast) {
    // Where they stand by then.
    const spot = s.cues
      .filter((c) => c.what === "move" && c.who === who.who && c.at <= now)
      .reduce((at, c) => (c.at + c.long <= now ? c.to : at), who.at);
    const [dx, dz] = [spot[0] - eye[0], spot[2] - eye[1]];
    const along = dx * way[0] + dz * way[1];
    const beside = Math.abs(dx * way[1] - dz * way[0]);
    const near = Math.hypot(spot[0] - x, spot[2] - z);
    if (
      along > 0 &&
      along < see.size - 0.8 &&
      beside < girth &&
      near > girth &&
      near < 3
    )
      return who.who;
  }
  return undefined;
}

const Scenes = z.strictObject({
  scenes: z.array(z.record(z.string(), z.unknown())).max(24),
  because: z.string().min(10).max(800),
});
export function reviewScenes(answer: unknown, spec: GameSpec) {
  const parsed = Scenes.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues.map(
        (i) => i.path.join(".") + ": " + i.message,
      ),
      scenes: [] as unknown[],
    };
  const findings: string[] = [];
  const { scenes } = parsed.data;
  let full: Scene[] = [];
  try {
    full = resolveConfig(loadLibrary().get(id)!.config, { scenes }, "answer")
      .scenes as Scene[];
  } catch (error) {
    return { findings: [String((error as Error).message)], scenes };
  }
  const models = spec.world?.site?.models ?? {};
  const moments = momentsOf(spec);
  const told = storyScenes(spec);
  const byCode = [...called(spec), ...Object.keys(told)];
  for (const name of Object.keys(told))
    if (!full.some((s) => s.name === name))
      findings.push(`Scene ${name} is missing: ${told[name]}`);
  const speakers = (
    (spec.systems.find((s) => s.id === "audio/voice")?.config?.speakers ??
      []) as { key: string }[]
  ).map((s) => s.key);
  const carries = ["boss", "angry", "beaten", "find"];
  const names = new Set<string>();
  for (const s of full) {
    const where = `Scene ${s.name || "without a name"}`;
    if (!s.name || names.has(s.name))
      findings.push(`${where}: names are given and different`);
    names.add(s.name);
    if (s.on === "call" ? !byCode.includes(s.name) : !(s.on in moments))
      findings.push(
        `${where} would never be seen: ${s.on === "call" ? "no code calls it" : `nothing in this game brings the event ${s.on}`}. There is ${Object.keys(moments).join(", ") || "none"}`,
      );
    const known = moments[s.on];
    if (
      s.only &&
      known?.length &&
      !known.some((k) => k.toLowerCase() === s.only.toLowerCase())
    )
      findings.push(
        `${where}: only names ${s.only}, there is ${known.join(", ")}`,
      );
    const cast = new Set(s.cast.map((c) => c.who));
    for (const c of s.cast) {
      if (
        c.model
          ? !(c.model in models)
          : !carries.includes(s.on) && s.on !== "call"
      )
        findings.push(
          `${where}: ${c.who} has ${c.model ? `the unknown model ${c.model}` : "no model and the event brings none"}`,
        );
    }
    const sees = s.cues.some((c) => c.what === "see");
    if (
      sees &&
      often.includes(s.on) &&
      s.seconds > 3.2 &&
      s.every < 60 &&
      !s.only
    )
      findings.push(
        `${where} takes the camera for ${s.seconds} s and comes often. At most 3 s, or every above 60`,
      );
    // A story may take its time, somebody speaks in it and it can be skipped.
    if (s.name in told && s.seconds > 40)
      findings.push(`${where} is ${s.seconds} s long, at most 40 s`);
    if (
      !(s.name in told) &&
      s.seconds > 9 &&
      s.on !== "join" &&
      s.on !== "finish" &&
      s.on !== "won"
    )
      findings.push(
        `${where} is ${s.seconds} s long, nobody watches more than 9 s`,
      );
    if (!s.cues.length) findings.push(`${where} has no cues`);
    s.cues.forEach((c, i) => {
      const at = `${where}, cue ${i + 1} (${c.what})`;
      const actor = [
        "act",
        "move",
        "turn",
        "grow",
        "shake",
        "show",
        "hide",
      ].includes(c.what);
      if (actor ? !cast.has(c.who) : c.who && !cast.has(c.who))
        findings.push(`${at}: nobody in the cast is ${c.who || "named"}`);
      if (c.what === "act" ? !acts.includes(c.act) : !ways.includes(c.act))
        findings.push(
          `${at}: act ${c.act || "is empty"}, there is ${(c.what === "act" ? acts : ways.slice(1)).join(", ")}`,
        );
      if (c.at >= s.seconds)
        findings.push(`${at} begins after the end of the scene`);
      if (!/^[0-9a-f]{6}$/i.test(c.color))
        findings.push(`${at}: color ${c.color} is no hex`);
      if (c.what === "sound" && !heard.includes(c.text))
        findings.push(
          `${at}: the sound ${c.text} does not exist, there is ${heard.join(", ")}`,
        );
      if (
        c.what === "say" &&
        !speakers.some((k) => c.text.startsWith(k + ": "))
      )
        findings.push(
          `${at}: text is "Speaker: line", speakers are ${speakers.join(", ") || "missing, audio/voice has none"}`,
        );
      if (c.what === "words" && !c.text) findings.push(`${at} says nothing`);
      if (c.what === "see" && c.size < 3)
        findings.push(`${at}: the camera stands inside of what it shows`);
      const before = c.what === "see" && !c.who && hiddenBy(s, c);
      if (before)
        findings.push(
          `${at}: ${before} stands between the camera and what it looks at. Come from the other side, turn is ${c.turn}`,
        );
    });
    // Through a slit one sees nothing for long. It opens or it ends.
    const lids = s.cues
      .filter((c) => c.what === "lids")
      .sort((a, b) => a.at - b.at);
    let slit = 0;
    lids.forEach((c, i) => {
      const next = lids[i + 1];
      const until = next ? next.at + next.long : s.seconds;
      // Fully shut is a picture of its own: black, and only sounds.
      slit = c.size > 0.3 && c.size < 0.97 ? slit + until - c.at : 0;
      if (slit > 2 && (!next || next.size <= 0.3 || next.size >= 0.97))
        findings.push(
          `${where}: one looks through a slit for ${slit.toFixed(1)} seconds and sees nothing of it. Half shut for a second at most, then size 0.2 or less`,
        );
    });
  }
  return { findings: findings.slice(0, 16), scenes };
}
export const sceneHow = [
  "A scene has three beats: something announces itself (dark, gather, shake, a sound), the one strong moment (flash, kick, ring, chunks, the figure strikes), and an end one remembers (it stands there, words, paper falls). Effects start in the same tenth of a second as the movement that causes them.",
  "The stage: x to the side, y up, z back, the camera looks from -z to +z. Studs. A player is 5 high.",
  "see is the camera: distance size, angle turn (0 front, 90 from its left), high above the point to. The first one with long 0 is a cut, several in a row are a drive. Begin close, end wide for something big. Distance about 2.5 times the height of what is shown.",
  "Figures act with act: sleep, look, roar, slam, attack, cheer, jump, dance and so on. move with high is a jump, act fall lands hard. A figure that is moved walks, runs or flies by itself. open lifts lids and doors and throws shells apart (bones Lid, DoorL, Shell).",
  "Measures are those of the models. If the one it is about stands much larger in the game, the engine makes the whole stage as large, camera and effects included.",
  "Strength is set by the event. Write numbers for a middle one, the engine makes them smaller or larger.",
  "Whoever the moment is about stays visible in it: smoke, chunks and glow stand beside, behind (+z) or at the feet, never between camera and face. An effect of size 5 is ten studs wide, compare it with the figure. The last second still shows something: what is left, who won, a joke of this idea.",
  "A dark place swallows its figures: light is a lamp nobody sees, a little in front of the face (-z) and beside it, 0.1 to 0.5. dark over 0.15 for more than a moment leaves nothing to see at night, keep it for the cut at the end.",
  "Colours come from look. Two effects at once are enough, seven are noise. Words are short, in the language of the game.",
];
export const scenesRequest = (o: Idea, spec: GameSpec, last?: Last) => {
  const field = loadLibrary().get(id)!.config.scenes;
  const site = spec.world?.site;
  return {
    task: last
      ? "Correct the scenes. The findings say what is wrong. Return all of them."
      : "Write the big moments of this game as scenes. Only moments that carry this idea, each one invented for it: how it goes could not be in another game. Two or three strong ones beat ten. Return an empty list if the game is better without, for example quiet ones.",
    customer: o.said,
    idea: o.idea,
    ...movesIn(o),
    ...(o.look ? { look: o.look } : {}),
    moments: momentsOf(spec),
    models: Object.fromEntries(
      Object.entries(site?.models ?? {}).map(([k, m]) => {
        const { high, wide } = sizeOfModel(m as Line[]);
        const bones = site?.figures?.[k]?.bones;
        return [
          k,
          `${high} high, ${wide} wide${bones ? ", figure with " + Object.keys(bones).join(", ") : ""}`,
        ];
      }),
    ),
    how: sceneHow,
    rules: [
      "Add no figure, animal or person the game does not have. A machine, a tower or a key can play the main part.",
      "Horror stays quiet until the one moment, no paper, no rockets, no party colours.",
      "Nothing sells anything in a scene.",
    ],
    ...(last ? { answer: last.answer, findings: last.findings } : {}),
    schema: {
      scenes: field,
      because: "string, why these moments and what is special about them",
    },
  };
};
/** Asks for figures, a few at a time, then for scenes. */
export async function castGame(o: {
  idea: Idea;
  spec: GameSpec;
  /** The ground was laid out by the planner, so its creatures are stock. */
  planned: boolean;
  ask: (role: "sculptor" | "animator", data: unknown) => Promise<unknown>;
  until: <T>(
    ask: (last?: Last) => Promise<unknown>,
    check: (answer: unknown) => { findings: string[] } & T,
  ) => Promise<{ findings: string[] } & T>;
  before?: Cast;
  /** Photos of the real things, seen before the first line is drawn. */
  photos?: (names: string[]) => object;
}): Promise<Cast> {
  const cast: Cast = {
    figures: { ...o.before?.figures },
    names: { ...o.before?.names },
    scenes: [],
  };
  const open = livingOf(o.spec, o.planned).filter(
    (l) => !cast.figures[l.name] && !o.spec.world?.site?.figures?.[l.name],
  );
  for (let i = 0; i < open.length; i += troupe) {
    const asked = open.slice(i, i + troupe);
    const { figures, names } = await o.until(
      (last) =>
        o.ask("sculptor", {
          ...figuresRequest(o.idea, asked, cast.figures, last),
          ...o.photos?.(asked.map((a) => a.name)),
        }),
      (answer) => reviewFigures(answer, asked, o.spec),
    );
    Object.assign(cast.figures, figures);
    cast.names = { ...cast.names, ...names };
  }
  // Then the things people come close to. What is still a draft is sculpted.
  const rough = roughOf(dress(o.spec, cast));
  for (let i = 0; i < rough.length; i += handful) {
    const asked = rough.slice(i, i + handful);
    const { figures } = await o.until(
      (last) =>
        o.ask("sculptor", {
          ...figuresRequest(o.idea, asked, cast.figures, last),
          ...o.photos?.(asked.map((a) => a.name)),
        }),
      (answer) => reviewFigures(answer, asked, o.spec),
    );
    Object.assign(cast.figures, figures);
  }
  const dressed = dress(o.spec, cast);
  const { scenes } = await o.until(
    (last) => o.ask("animator", scenesRequest(o.idea, dressed, last)),
    (answer) => reviewScenes(answer, dressed),
  );
  return { ...cast, scenes };
}
