import { type Need, type Sense, mindFor } from "./mind.ts";
import { stiff } from "./arranged.ts";
import { dead, enliven, hollow, type Answers } from "./inside.ts";
import {
  chooseTake,
  provenOf,
  type Numbers as TakeNumbers,
  type Take,
} from "./takes.ts";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readingOf, type Findings } from "./research.ts";
import { type Art, artHow, directArt, landWanted, offArt } from "./art.ts";
import { barRule, measureLook, verdictsFor, type Bar } from "./bar.ts";
import { craftFor } from "./techniques.ts";
import { z } from "zod";
import {
  type Ability,
  bringAbilities,
  install,
  learnedOf,
  loadAbilities,
} from "./abilities.ts";
import { complete, type Extras } from "./complete.ts";
import { goodGame, type Concept } from "./concept.ts";
import {
  coreTries,
  gameFacts,
  learnAbilities,
  Reading,
  tryGame,
  type Lesson,
} from "./invent.ts";
import { loadLibrary, resolveConfig, resolveOrder } from "./library.ts";
import { castGame, castOf, dress, type Cast } from "./cast.ts";
import { usual, welcome, type Arrival } from "./arrival.ts";
import { layOut, mute, soundGame, type SoundList } from "./sounds.ts";
import type { Edit } from "./edits.ts";
import {
  fitThings,
  gatherPhotos,
  photosFor,
  type Room,
  thingsOf,
} from "./fitting.ts";
import type { Photo } from "./photos.ts";
import { figureExample, figureHow, Recipe, recipeProblems } from "./figures.ts";
import { Kit } from "./kit.ts";
import { Numbers, reviewNumbers, type Week } from "./pace.ts";
import {
  applyChange,
  Change,
  reviewThings,
  shownAgain,
  Things,
  type Wanted,
  outside,
  shownModels,
  wantedModels,
} from "./drawing.ts";
import {
  critiqueRequest,
  ideaOf,
  reviewCritique,
  taught,
  type Critique,
  type Picture,
} from "./eyes.ts";
import { roughThings } from "./detail.ts";
import { plainThings } from "./plain.ts";
import { faceless, hanging, tooClose } from "./nearby.ts";
import { looseWords, makerWords } from "./words.ts";
import { unpackKit } from "./unpack.ts";
import { areaCenter, lineProblems, siteProblems } from "./site.ts";
import { GameSpec, parseSpec, Scenario, Tuned } from "./spec.ts";
import { feeling } from "./style.ts";
import { faceOf, faces, keepFace, ofIdea, twins, type Faces } from "./alike.ts";
import {
  configs,
  measureSheet,
  offSheet,
  standsOut,
  unnoticed,
  type Use,
  pageOf,
  reviewWorn,
  worn,
  writeSheet,
  type StyleSheet,
} from "./stylesheet.ts";
import {
  reviewBuilders,
  stepPoints,
  tellSteps,
  unbuilt,
  writeSteps,
  type Card,
  type Steps,
} from "./steps.ts";
import { compileWorld, grammar, readBrief } from "./world-plan.ts";
import {
  buildingRules,
  storyMap,
  storyModels,
  storyNumbers,
  storyProblems,
  storyRules,
} from "./story.ts";
import { readIdea } from "./interview.ts";
import { creatureOf, isLittle } from "./who.ts";
import { Bet, betRule, betting, reviewBets } from "./bets.ts";
import { Motion, motionHow, reviewMotion, stilts } from "./motion.ts";
import { World } from "./world.ts";
import { roleSchema } from "./agents.ts";
import {
  aroundCore,
  coreHeart,
  coreRules,
  graft,
  growRules,
  lostFrom,
  reviewCore,
  reviewGrown,
  reviewPlace,
  type Core,
} from "./core.ts";

/**
 * From a chosen concept to a game. A model decides and says which point of the
 * concept each decision serves, the engine builds exactly that and nothing it
 * would have added by itself. In the end somebody who did not build it reads the
 * concept next to the game and names what got lost.
 */
const line = (min: number, max: number) => z.string().trim().min(min).max(max);

/** Everything a concept promises, one name per promise. */
/** What a concept says players do, for the pages of the playbook. */
export const doneIn = (c: Concept) => ({
  act: c.act,
  text: [c.pitch, c.core.action, c.special, c.surprise, c.social].join(". "),
});
export function pointsOf(c: Concept): Record<string, string> {
  return {
    core: `${c.core.action} ${c.core.feels}`,
    skill: c.core.skill,
    start: c.start.map((s) => `${s.at} s: ${s.what}`).join(" "),
    special: c.special,
    // What makes it one of a kind has to be felt in the game, not read.
    ...(c.law
      ? {
          law: `${c.law.rule} ${c.law.follows.map((f) => `${f.what}: ${f.how}`).join(" ")}`,
        }
      : {}),
    ...(c.round
      ? {
          round: `${c.round.goes} Another time: ${c.round.dealt.join("; ")}. Lost: ${c.round.lost} After ${c.round.again} s again. Stays: ${c.round.keeps}`,
          number: c.round.number,
          shown: c.round.shown,
          others: c.round.others,
        }
      : {}),
    surprise: c.surprise,
    today: c.back.today,
    tomorrow: c.back.tomorrow,
    week: c.back.week,
    social: `${c.together}, ${c.players.min} to ${c.players.max}: ${c.social}`,
    camera: c.camera,
    mood: `${c.mood}, for ${c.audience}`,
    place: c.look.place,
    light: c.look.light,
    colours: c.look.colours.map((x) => `${x.name} ${x.hex}`).join(", "),
    hero: c.look.hero,
    ...(c.sale
      ? {
          sale: `${c.sale.items.map((i) => i.what).join(", ")}. ${c.sale.fair}`,
        }
      : {}),
    ...Object.fromEntries(c.distance.fresh.map((f, i) => [`fresh${i + 1}`, f])),
    ...Object.fromEntries(
      c.wishes.map((w, i) => [`wish${i + 1}`, `${w.wish}: ${w.how}`]),
    ),
    ...Object.fromEntries(
      (c.ours ?? []).map((x, i) => [
        `ours${i + 1}`,
        `${x.what} (${x.because})`,
      ]),
    ),
  };
}
/** Without these it is another game. */
export const heart = ["core", "special", "law", "round"];

const extras = [
  "opening",
  "shop",
  "passes",
  "goals",
  "daily",
  "codes",
  "events",
  "trade",
  "levels",
  "badges",
  "board",
  "secrets",
] as const satisfies readonly (keyof Extras)[];
const some = z
  .array(z.string().max(20))
  .min(1)
  .describe("Names from points this is there for");
const serves = some.max(4);
const tuneKey = z.string().regex(/^[a-z][A-Za-z0-9]{1,30}$/);
export const Blueprint = z.strictObject({
  theme: line(3, 80),
  genres: z.array(line(3, 30)).min(1).max(3),
  loop: line(20, 400).describe("What players do again and again"),
  progression: z.array(line(5, 200)).min(2).max(8),
  sessionMinutes: z.int().min(3).max(120),
  feedback: z
    .strictObject({
      body: line(10, 200),
      sound: line(10, 200),
      camera: line(10, 200),
      numbers: line(10, 200),
    })
    .optional()
    .describe(
      "What answers the main action: how the body or thing moves, what one hears, what the camera does, which number or word appears",
    ),
  decisions: z
    .array(
      z.strictObject({
        what: line(5, 120),
        choice: line(15, 400),
        because: line(15, 300),
        serves,
      }),
    )
    .min(5)
    .max(18)
    .describe(
      "Every larger decision: map, flow, camera, what players do together, look, numbers, what is sold. What serves no point is left out of the game",
    ),
  ground: z
    .discriminatedUnion("from", [
      z.strictObject({
        from: z.literal("planner"),
        sentence: line(10, 300).describe(
          "Sentences of ready.planner, a place may follow. The planner lays out the map and brings the systems of these activities",
        ),
        serves,
      }),
      z.strictObject({
        from: z.literal("own"),
        draw: line(100, 3000).describe(
          "What the level builder draws: every area with id, role, size, distance and what stands there, routes, landmark, edge of the world",
        ),
        serves,
      }),
    ])
    .describe("Take the planner only if its map is the one the concept means"),
  systems: z
    .array(
      z.strictObject({
        id: z.string(),
        config: z.record(z.string(), z.unknown()).default({}),
        serves,
      }),
    )
    .min(3)
    .max(24),
  style: z
    .record(z.string(), z.unknown())
    .default({})
    .describe("Fields of ui/style that differ from look"),
  extras: z
    .array(z.strictObject({ what: z.enum(extras), serves }))
    .max(8)
    .default([])
    .describe("Ready parts the engine may add. What is not listed stays out"),
  monetization: GameSpec.shape.monetization.describe(
    "Only what concept.sale names. Leave it empty if nothing gives the goods yet",
  ),
  motion: z
    .array(Motion)
    .max(8)
    .default([])
    .describe(
      "How everything moves that goes, drives, flies or opens before everybody's eyes, thought of before it is drawn",
    ),
  use: z
    .array(
      z.strictObject({
        id: z.string(),
        tune: z.record(tuneKey, Tuned).default({}),
        serves,
      }),
    )
    .max(4)
    .default([])
    .describe("Abilities from ready.abilities with the values of this game"),
  missing: z
    .array(
      Reading.shape.missing.unwrap().element.extend({
        // The heart of a game may well be one ability.
        serves: some.max(20),
        tune: z
          .record(tuneKey, z.strictObject({ value: Tuned, says: line(5, 300) }))
          .default({})
          .describe(
            "Values the ability has to offer in tune, with those of this game",
          ),
        scenarios: z
          .array(line(5, 80))
          .min(1)
          .max(6)
          .describe("Names of scenarios it has to pass"),
      }),
    )
    .max(3)
    .default([])
    .describe("What no system and no ability brings. Another agent writes it"),
  numbers: Numbers,
  bets: z
    .array(Bet)
    .max(6)
    .default([])
    .describe(
      "By which numbers one will see that it is fun, said before it is built",
    ),
  steps: z
    .array(
      z.strictObject({
        step: line(2, 40).describe("Name of the card"),
        by: z
          .array(z.string().max(40))
          .min(1)
          .max(8)
          .describe("Ids from systems, use and missing that make it happen"),
      }),
    )
    .max(24)
    .default([])
    .describe("Who builds which card of steps, every card once"),
  scenarios: z
    .array(Scenario)
    .max(4)
    .default([])
    .describe("Played on the finished game, for points library systems carry"),
  proof: z
    .array(z.strictObject({ point: z.string(), scenario: line(1, 80) }))
    .min(1)
    .max(8)
    .describe("Which scenario shows a point in the running game"),
  open: z
    .array(z.strictObject({ point: z.string(), why: line(15, 300) }))
    .max(24)
    .default([])
    .describe("Points this version does not keep yet, honestly"),
});
export type Blueprint = z.infer<typeof Blueprint>;

const bare = (id: string) => id.replace(/^[^.]*\./, "");
/** All plain numbers inside a value, however deep. */
function numbersIn(value: unknown): number[] {
  if (typeof value === "number") return [value];
  if (!value || typeof value !== "object") return [];
  return Object.values(value).flatMap(numbersIn);
}
/** Compares the table with what is really set. Map distances need the map. */
function standing(b: Blueprint, all: Ability[], world?: World) {
  const findings: string[] = [];
  for (const [i, g] of b.numbers.goals.entries()) {
    const where = `numbers.goals.${i}.in`;
    let there: number[] | undefined;
    let slack = 0;
    if (g.in === "map.zones") {
      if (!world) continue;
      there = world.site?.zones?.map((z) => z.from) ?? [];
    } else if (g.in.startsWith("map.")) {
      if (!world) continue;
      const ids = bare(g.in).split(">");
      const rooms = ids.map((id) => world.rooms.find((r) => r.id === id));
      if (ids.length < 2 || rooms.includes(undefined) || !world.site) {
        findings.push(
          `${where}: the map has no way ${ids.join(" > ")}, its areas are ${world.rooms.map((r) => r.id).join(", ")}`,
        );
        continue;
      }
      const at = rooms.map((r) => areaCenter(world.site!, r!));
      let sum = 0;
      there = at
        .slice(1)
        .map((p, k) => (sum += Math.hypot(p[0] - at[k][0], p[2] - at[k][2])));
      slack = 0.12;
    } else if (/^story\.(?:steps|finds)$/.test(g.in)) {
      there = storyNumbers(b.systems, bare(g.in)) ?? [];
    } else {
      const id = g.in.split(".")[0];
      const key = bare(g.in).split(".")[0];
      const ability = b.use.find((u) => u.id === id);
      const known = all.find((a) => a.id === id);
      const value =
        b.systems.find((s) => s.id === id)?.config[key] ??
        b.missing.find((m) => m.id === id)?.tune[key]?.value ??
        (ability && (ability.tune[key] ?? known?.tune[key]?.value));
      if (value === undefined) {
        findings.push(
          `${where}: nothing in this blueprint is set at ${g.in}, a number that stands nowhere is not in the game`,
        );
        continue;
      }
      there = numbersIn(value);
    }
    const lost = g.values.filter(
      (v) => !there.some((t) => Math.abs(t - v) <= Math.abs(v) * slack + 1e-9),
    );
    if (lost.length)
      findings.push(
        `${where}: ${g.in} has ${there.map((v) => Math.round(v * 100) / 100).join(", ")}, not ${lost.join(", ")}`,
      );
  }
  return findings;
}

/** What is wrong with a blueprint before anything is drawn or written. */
export function reviewBlueprint(
  answer: unknown,
  concept: Concept,
  abilities: Ability[],
  o: Pick<Studio, "stage" | "core" | "steps"> = {},
): { findings: string[]; blueprint?: Blueprint; weeks?: Record<string, Week> } {
  const parsed = Blueprint.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 16)
        .map((i) => i.path.join(".") + ": " + i.message),
    };
  const b = parsed.data;
  const findings: string[] = [];
  // What the engine learned in an earlier try is there by now, it is used.
  for (const m of b.missing) {
    const known = abilities.find((a) => a.id === m.id);
    if (!known) continue;
    if (!b.use.some((u) => u.id === m.id))
      b.use.push({
        id: m.id,
        serves: m.serves,
        tune: Object.fromEntries(
          Object.entries(m.tune)
            .filter(([key]) => known.tune[key])
            .map(([key, t]) => [key, t.value]),
        ),
      });
  }
  b.missing = b.missing.filter((m) => !abilities.some((a) => a.id === m.id));
  const points = Object.keys(pointsOf(concept));
  const claims: [string, string[]][] = [
    ...b.decisions.map((d, i) => [`decisions.${i}`, d.serves] as const),
    ["ground", b.ground.serves] as const,
    ...b.systems.map((s) => [s.id, s.serves] as const),
    ...b.extras.map((e) => [`extras ${e.what}`, e.serves] as const),
    ...b.use.map((u) => [u.id, u.serves] as const),
    ...b.missing.map((m) => [m.id, m.serves] as const),
  ].map(([k, v]) => [k, [...v]]);
  for (const [what, list] of claims) {
    const wrong = list.filter((p) => !points.includes(p));
    if (wrong.length)
      findings.push(
        `${what}: the concept has no point ${wrong.join(", ")}. What serves none is left out`,
      );
  }
  // Somebody has to build it. A decision alone is a wish.
  const built = new Set(claims.flatMap(([, list]) => list));
  // A core keeps the heart of the promise, the rest comes with the build-out.
  if (o.stage === "core") {
    findings.push(...reviewCore(b));
    const missing = coreHeart.filter((p) => !built.has(p));
    if (missing.length)
      findings.push(`core: nothing serves ${missing.join(", ")}`);
    const said = new Set(b.open.map((x) => x.point));
    for (const p of points)
      if (!built.has(p) && !said.has(p) && !coreHeart.includes(p))
        b.open.push({
          point: p,
          why: "Comes with the build-out after the core is approved.",
        });
  }
  if (o.core) findings.push(...reviewGrown(b, o.core));
  if (o.steps) findings.push(...reviewBuilders(b, o.steps.steps));
  const later = new Set(b.open.map((o) => o.point));
  const lost = points.filter((p) => !built.has(p) && !later.has(p));
  if (lost.length)
    findings.push(
      `Nothing serves ${lost.join(", ")}. Decide it or say in open why it has to wait`,
    );
  for (const p of later) {
    if (!points.includes(p)) findings.push(`open: there is no point ${p}`);
    if (heart.includes(p))
      findings.push(`open: without ${p} it is another game, it cannot wait`);
  }

  const library = loadLibrary();
  const ids = b.systems.map((s) => s.id);
  // Who one is comes before everything else, a Roblox figure is no ant.
  const creature = creatureOf([
    ...concept.wishes.map((w) => `${w.wish}. ${w.how}`),
    concept.pitch,
    concept.core.action,
  ]);
  if (creature && !ids.includes("player/creature"))
    findings.push(
      `systems: one is a creature here ("${creature}") and would walk around as a Roblox figure. player/creature shows the body, with a model the level builder draws`,
    );
  if (new Set(ids).size !== ids.length)
    findings.push("systems: one of them is listed twice");
  const unknown = ids.filter((id) => !library.has(id));
  if (unknown.length)
    findings.push(`systems: the library has no ${unknown.join(", ")}`);
  for (const s of [...b.systems, { id: "ui/style", config: b.style }]) {
    const known = library.get(s.id);
    if (!known) continue;
    try {
      resolveConfig(known.config, s.config, s.id);
    } catch (error) {
      findings.push((error as Error).message);
    }
  }
  if (b.ground.from === "planner") {
    const read = readBrief(b.ground.sentence);
    if (!read.activities.length || read.open.length)
      findings.push(
        "ground: the planner does not understand this sentence, take one from ready.planner or draw your own map",
      );
  }
  if (!concept.sale) {
    const sold = [
      ...b.extras
        .map((e) => e.what as string)
        .filter((w) => w === "shop" || w === "passes"),
      ...(b.monetization.gamePasses.length || b.monetization.products.length
        ? ["monetization"]
        : []),
    ];
    if (sold.length)
      findings.push(`${sold.join(", ")}: the concept sells nothing`);
  }

  for (const u of b.use) {
    const known = abilities.find((a) => a.id === u.id);
    if (!known) findings.push(`use: there is no ability ${u.id}`);
    else {
      const strange = Object.keys(u.tune).filter((k) => !known.tune[k]);
      if (strange.length)
        findings.push(`use ${u.id}: tune has no ${strange.join(", ")}`);
    }
  }

  const played = new Set([
    ...b.scenarios.map((s) => s.name),
    ...b.missing.flatMap((m) => m.scenarios),
    ...abilities
      .filter((a) => b.use.some((u) => u.id === a.id))
      .flatMap((a) => a.scenarios.map((s) => s.name)),
  ]);
  for (const s of b.scenarios)
    if (s.covers)
      findings.push(
        `scenarios: "${s.name}" covers a module, those come with the ability`,
      );
  for (const p of b.proof) {
    if (!points.includes(p.point))
      findings.push(`proof: there is no point ${p.point}`);
    if (!played.has(p.scenario))
      findings.push(`proof: nobody plays a scenario "${p.scenario}"`);
  }
  if (!b.proof.some((p) => p.point === "special"))
    findings.push(
      "proof: no scenario shows special. It is the reason to build this game",
    );

  // A story is told once. It has to begin fast, but it has no seventh day.
  const told = ids.includes("story/chapters");
  if (told && !ids.includes("core/departures") && concept.players.max > 1)
    findings.push(
      "systems: a story for several players needs core/departures. Without a place where they meet, whoever comes ten seconds later stands outside and watches",
    );
  if (told)
    findings.push(
      ...storyProblems(
        {
          systems: b.systems,
          custom: modulesOf(b, abilities, o.core),
        } as unknown as GameSpec,
        true,
      ),
    );
  const numbers = reviewNumbers(
    b.numbers,
    concept.core.seconds,
    o.stage === "core" || told,
  );
  findings.push(...numbers.findings, ...standing(b, abilities));
  return {
    findings,
    blueprint: b,
    ...(numbers.slow && numbers.fast
      ? { weeks: { slow: numbers.slow, fast: numbers.fast } }
      : {}),
  };
}

const plain = (hex: string) => hex.replace("#", "").toLowerCase();
/** Words the style rules can read: they know moods and places, not this game. */
const tells = (c: Concept) =>
  `${c.mood} ${c.title}. ${c.look.place} ${c.look.light}`;
export const moodOf = (c: Concept, sheet?: StyleSheet) => {
  const accents = c.look.colours.map((x) => plain(x.hex));
  return worn(feeling(tells(c), { accents }), sheet);
};
/** The concept as everybody who draws reads it: with the page they all share. */
const dressed = ({ concept, sheet }: Pick<Studio, "concept" | "sheet">) =>
  sheet
    ? {
        ...concept,
        look: { ...concept.look, sheet: pageOf(sheet) } as Concept["look"],
      }
    : concept;
const sheetHow = [
  "look.sheet is the page everybody works from. Every outline follows shapes, every surface one of materials with its wear, the three colours only do their job and quiet tones carry the rest.",
  "Every entry of look.sheet.traces is a model with exactly that name, placed by set where it says.",
  "Compose the looks of look.sheet.views: goal in the clear, calm around it, something at the rim in front, something far behind. The first one is what a player sees on joining.",
  "Things stand the way people use them: a chair pushed back, a pile half gone, turned to whoever works there. Loose things never stand in even rows or all at right angles.",
];
/** The page and the art direction on it, for whoever draws. */
const drawnHow = (look: Concept["look"]) =>
  "sheet" in look
    ? [...sheetHow, ...artRules((look.sheet as Partial<StyleSheet>).art)]
    : artRules();
const artRules = (art?: Art) =>
  art
    ? artHow(art)
    : [
        "Bright, funny and busy games may be built of studs: ground and large blocks of the material Plastic, small details of SmoothPlastic, trees and hills of stacked blocks. Everything else uses the materials things have in life and no studs.",
      ];
/** Blocks of the material Plastic carry studs, somebody has to draw them. */
const studded = (w?: World) =>
  w?.site?.ground.material === "Plastic" ||
  Object.values(w?.site?.models ?? {}).some((m) =>
    m.some((l) => l.split("|")[4] === "Plastic"),
  );
/** The finished plan of a concept. Nothing is in it that the blueprint does not name. */
export function compose(
  c: Concept,
  b: Blueprint,
  use: Ability[],
  prompt: string,
  world?: unknown,
  sheet?: StyleSheet,
): GameSpec {
  const mood = moodOf(c, sheet);
  const none = { only: [] as (keyof Extras)[] };
  const planned =
    b.ground.from === "planner"
      ? compileWorld(b.ground.sentence, undefined, undefined, none)
      : undefined;
  const systems = new Map<string, Record<string, unknown>>(
    (planned?.systems ?? []).map((s) => [s.id, s.config ?? {}]),
  );
  for (const s of b.systems)
    systems.set(s.id, { ...systems.get(s.id), ...s.config });
  // With a page for everybody nobody changes the windows on their own.
  systems.set("ui/style", { ...mood.style, ...(sheet ? {} : b.style) });
  if (
    studded((planned?.world ?? world) as World | undefined) &&
    !systems.has("world/studs")
  )
    systems.set("world/studs", {});
  // Toy blocks in plain daylight look washed out next to the games people know.
  // Whoever decided on an art direction decided on the light as well.
  const light = systems.get("world/atmosphere");
  if (
    light &&
    !sheet?.art &&
    systems.has("world/studs") &&
    (light.preset ?? "day") === "day"
  )
    systems.set("world/atmosphere", { ...light, preset: "vivid" });
  // The screen, the sound and the light follow the same feeling unless told otherwise.
  const under = (id: string, config: Record<string, unknown>) => {
    if (systems.has(id)) systems.set(id, { ...config, ...systems.get(id) });
  };
  under("fx/feel", mood.feel);
  under("ui/guide", mood.guide);
  under("ui/hud", { accent: mood.style.accent });
  // The view the concept speaks of, and the look at the hands of whoever works at
  // something this game brings along.
  const view = { shoulder: "shoulder", "first-person": "first" }[
    c.camera as string
  ];
  if ((view || use.length) && !systems.has("story/chapters"))
    systems.set("camera/modes", {
      ...(view ? { start: view } : {}),
      ...systems.get("camera/modes"),
    });
  const spec = {
    version: 3 as const,
    meta: {
      title: c.title,
      pitch: c.pitch,
      genres: b.genres,
      theme: b.theme,
      source: { kind: "prompt" as const, prompt },
    },
    design: {
      coreLoop: b.loop,
      progression: b.progression,
      storyBeats: [],
      sessionMinutes: b.sessionMinutes,
    },
    multiplayer: {
      ...c.players,
      cutscenes: "individual" as const,
      progress:
        c.together === "helping" ? ("team" as const) : ("individual" as const),
      death: "checkpoint" as const,
    },
    world: (planned?.world ?? world) as World | undefined,
    systems: [...systems].map(([id, config]) => ({ id, config })),
    monetization: b.monetization,
    scenarios: b.scenarios,
    custom: [] as GameSpec["custom"],
    assets: [],
    story: [],
    tests: [] as GameSpec["tests"],
  };
  for (const a of use) {
    const wanted =
      b.use.find((u) => u.id === a.id)?.tune ??
      Object.fromEntries(
        Object.entries(b.missing.find((m) => m.id === a.id)?.tune ?? {}).map(
          ([k, t]) => [k, t.value],
        ),
      );
    install(spec, a, wanted);
  }
  // What was drawn is finished. Nobody puts a market into it because of its name.
  for (const room of spec.world?.rooms ?? [])
    if (room.area?.set?.length)
      room.dressing ??= {
        purpose: room.sign ?? room.id,
        emptyReason: "Drawn completely for this concept",
        items: [],
      };
  spec.tests = [
    {
      metric: "scenariosPassed",
      op: "gte",
      value: Math.max(1, spec.scenarios.length),
    },
  ];
  const whole = complete(spec, tells(c), mood, wishes(c, b));
  if (sheet)
    for (const s of whole.systems)
      s.config = { ...s.config, ...configs(sheet)[s.id] };
  return parseSpec(whole);
}
/** What the engine may add by itself in a game made from a concept. */
export const wishes = (c: Concept, b: Blueprint) => ({
  only: b.extras.map((e) => e.what),
  line: c.pitch.length <= 90 ? c.pitch : undefined,
});

/**
 * A second thing to do that no line and no mark ever mentions is not in the game
 * for most players. They do the first one until they leave.
 */
export function callsProblems(spec: GameSpec) {
  const calls =
    (spec.systems.find((s) => s.id === "ui/guide")?.config.calls as
      | { spot: string }[]
      | undefined) ?? [];
  const spots = new Map<string, { area: string; at: readonly number[] }>();
  for (const { id, area } of spec.world?.rooms ?? [])
    for (const [name, at] of Object.entries({
      ...area?.spots,
      ...area?.building?.spots,
    }))
      spots.set(name, { area: id, at: at as readonly number[] });
  const out = calls
    .filter((c) => !spots.has(c.spot))
    .map((c) => `ui/guide calls: the map has no spot ${c.spot}`);
  const start = spots.get("Arrive") ?? spots.get("Start");
  // A story tells the next task itself.
  if (!start || tellsWay(spec)) return out;
  const near = (name: string) => {
    const s = spots.get(name)!;
    return (
      s.area === start.area &&
      Math.hypot(s.at[0] - start.at[0], s.at[1] - start.at[1]) < inSight
    );
  };
  for (const m of spec.custom.filter((m) => m.side === "server")) {
    const own = [...spots.keys()].filter((name) =>
      new RegExp(`["; ]${name}["; ]`).test(JSON.stringify(m.config ?? {})),
    );
    if (
      own.length &&
      // Whatever sets a goal, or says what to do right now and where, leads by itself.
      !/"(?:GoalAt|FocusAt|NowAt)"/.test(m.source) &&
      own.filter(near).length * 2 < own.length &&
      !calls.some((c) => own.includes(c.spot))
    )
      out.push(
        `ui/guide calls: ${m.name} is done at ${own.slice(0, 4).join(", ")}, far from where everybody arrives, and nothing tells a player so. Name its spot, a line and the second after which it calls`,
      );
  }
  return out;
}
/** Studs in which somebody who has just arrived sees a thing by themselves. */
const inSight = 60;
const tellsWay = (spec: GameSpec) =>
  spec.systems.some((s) =>
    ["story/chapters", "story/objectives"].includes(s.id),
  );

/** What can be seen without a model: colours, distances and the promised scenarios. */
export function reviewGame(
  c: Concept,
  b: Blueprint,
  spec: GameSpec,
  abilities: Ability[],
  written = true,
) {
  const findings = spec.world ? standing(b, abilities, spec.world) : [];
  findings.push(...callsProblems(spec));
  const { places: _, ...world } = spec.world ?? {};
  const used = JSON.stringify([
    world,
    spec.systems.map((s) => s.config),
    spec.custom.map((m) => m.config ?? {}),
  ]).toLowerCase();
  for (const { name, hex } of c.look.colours)
    if (!used.includes(plain(hex)))
      findings.push(
        `The colour ${name} (${hex}) of the concept is nowhere in the game`,
      );
  if (written)
    for (const p of b.proof)
      if (!spec.scenarios?.some((s) => s.name === p.scenario))
        findings.push(`${p.point}: the scenario "${p.scenario}" is missing`);
  return findings;
}

export const Verdict = z.strictObject({
  points: z
    .array(
      z.strictObject({
        point: z.string(),
        kept: z
          .enum(["kept", "changed", "lost"])
          .describe(
            "changed: something comes close to it, lost: a player would not notice it",
          ),
        where: z
          .array(z.string().max(80))
          .max(6)
          .describe("Names from game that show it, empty if it is lost"),
        because: line(15, 300),
      }),
    )
    .min(1),
  missed: line(20, 500).describe("What somebody who loved the concept misses"),
});
export type Verdict = z.infer<typeof Verdict>;
/** Every name a verdict may point at. */
function names(spec: GameSpec) {
  return new Set([
    ...(spec.world?.rooms.map((r) => r.id) ?? []),
    // The rooms of a house are places too.
    ...(spec.world?.rooms.flatMap(
      (r) => r.area?.building?.rooms.map((q) => q.id) ?? [],
    ) ?? []),
    ...(spec.world?.site?.routes.map((r) => r.id) ?? []),
    ...Object.keys(spec.world?.site?.models ?? {}),
    ...(spec.world?.site?.zones?.map((z) => z.name) ?? []),
    ...[...spec.monetization.gamePasses, ...spec.monetization.products].map(
      (p) => p.name,
    ),
    ...spec.systems.map((s) => s.id),
    ...spec.custom.flatMap((m) => [m.name, "custom/" + m.name]),
    ...(spec.scenarios ?? []).map((s) => s.name),
  ]);
}
export function reviewVerdict(
  answer: unknown,
  c: Concept,
  b: Blueprint,
  spec: GameSpec,
  steps: Card[] = [],
) {
  const parsed = Verdict.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 12)
        .map((i) => i.path.join(".") + ": " + i.message),
    };
  const findings: string[] = [];
  const points = Object.keys({ ...pointsOf(c), ...stepPoints(steps) });
  const said = parsed.data.points.map((p) => p.point);
  if (said.join() !== [...new Set(said)].join())
    findings.push("points: one point is judged twice");
  const quiet = points.filter((p) => !said.includes(p));
  if (quiet.length) findings.push(`points: nothing about ${quiet.join(", ")}`);
  const strange = said.filter((p) => !points.includes(p));
  if (strange.length) findings.push(`points: no point ${strange.join(", ")}`);
  const there = names(spec);
  const later = new Set(b.open.map((o) => o.point));
  for (const p of parsed.data.points) {
    const wrong = p.where.filter((w) => !there.has(w));
    if (wrong.length)
      findings.push(`${p.point}: the game has no ${wrong.join(", ")}`);
    if (p.kept !== "lost" && !p.where.length)
      findings.push(`${p.point}: say where it is, or it is lost`);
    if (p.kept === "kept" && later.has(p.point))
      findings.push(`${p.point}: the blueprint itself says it has to wait`);
  }
  return { findings, verdict: parsed.data };
}

const rules = [
  "You lead a small, very good studio. The concept is decided and the customer loves it. Your work is that nothing of it gets lost on the way into the game.",
  "Name the point of the concept each decision serves. Points called wish are what the customer said and are fixed. All others are the work of this studio, points called ours were added after playing the concept in the mind: reach what they are for, another way there is welcome.",
  "What makes a point stronger may be added without being asked: how people see it, how it answers, who is around, what it leads to. Say in because what the player gets from it. What is there only because games usually have it goes, whether it is a coin, a shop, an event or a crowd.",
  "Build special and core first and most carefully. special needs a scenario that shows it in the running game.",
  "Nobody adds anything after you. What you do not name will not be there, also what seems obvious to you.",
  "Take what the library has with its real config. What is missing is written as an ability by a colleague who does not know the concept as well as you: describe it exactly, without names or places of this game, so it fits other games too. What only this game has goes into tune.",
  "If the idea says who one IS (an ant, a shark, a toaster), player/creature is in systems with that model, its limbs named as far as they are known. Everybody sees and plays the creature, never a Roblox figure in its place.",
  "motion comes before anything is drawn: watch the real thing in your mind, foot by foot, and go one step further than walking. How does it set off, get round, stop, what does a load, a slope or a wall do to it, where does it fail and how does one see that coming? What only slides along or tramples on the spot looks broken, however good its model is.",
  betRule,
  "Areas get short ids without spaces. If tune names areas, use exactly the ids of ground.draw.",
  "Numbers are a design of their own: how long a round takes, what it brings, how far the next goal is. The engine plays seven days with them. Every number has to stand somewhere in the game.",
  "More than one thing to do: ui/guide stands in systems with calls. Every thing that does not lie on the first way gets its spot, a line in the words of this world and the second of play after which it calls whoever has not found it. The first new thing comes within the second minute, then one at least every two minutes.",
  "Say honestly in open what this version does not do yet.",
  "Texts players read are in the language of the concept.",
];
type Last = { answer: unknown; findings: string[] };
export function blueprintRequest(
  concept: Concept,
  said: string[],
  abilities: Ability[],
  o: {
    last?: Last;
    lost?: { blueprint: Blueprint; findings: string[] };
  } & Pick<
    Studio,
    "stage" | "core" | "found" | "sheet" | "steps" | "sense" | "needs"
  > = {},
) {
  const first = (s: string) => s.split(/(?<=\.) /)[0];
  return {
    task: o.last
      ? "Correct your blueprint. Change only what the findings name and return all of it."
      : o.lost
        ? "The game was built after your blueprint and the comparison says what got lost. Return the whole blueprint again so that it is really in the game. Abilities that were written since are in ready.abilities now, list them in use."
        : o.stage === "core"
          ? "Turn the heart of this concept into a blueprint of its core, the engine builds it first."
          : o.core
            ? "The core of this concept is played and approved. Turn the whole concept into a blueprint around it."
            : "Turn this concept into a blueprint the engine can build.",
    customer: said,
    concept,
    points: pointsOf(concept),
    goodGame,
    rules: [
      ...rules,
      ...(o.stage === "core" ? coreRules : o.core ? growRules : []),
      ...(o.steps
        ? [
            "steps is the decided way through the game. Every card gets built: say in steps which systems and abilities make it happen, draw its place under exactly its id, and give it the action, answer, failure and second player it names. A card nobody builds makes the game unfinished.",
          ]
        : []),
      ...(o.sheet
        ? [
            "sheet is decided. ground.draw names its hero, its views and its traces with the exact names of the things, style stays empty.",
          ]
        : []),
      // The core is one small place without chapters, its story comes with the rest.
      ...(o.stage !== "core" && wantsStory(said) ? storyRules : []),
    ],
    ...craftFor("lead", said, doneIn(concept)),
    ...mindFor(o, "lead"),
    ...(o.steps ? { steps: o.steps } : {}),
    ...(o.found ? { found: readingOf(o.found) } : {}),
    ...(o.core ? { core: { blueprint: o.core.blueprint } } : {}),
    ready: {
      planner: grammar,
      systems: Object.fromEntries(
        [...loadLibrary()].map(([id, s]) => [id, first(s.summary)]),
      ),
      abilities: abilities.map(({ id, say, tune, scenarios }) => ({
        id,
        say,
        tune,
        scenarios: scenarios.map((s) => s.name),
      })),
      more: "search_library with an exact id returns the config and methods of a system.",
    },
    // What can be measured afterwards.
    betting: betting(),
    look: moodOf(concept, o.sheet).style,
    ...(o.sheet ? { sheet: pageOf(o.sheet) } : {}),
    ...(o.lost ? { built: o.lost } : {}),
    ...(o.last ?? {}),
    schema: z.toJSONSchema(Blueprint, { io: "input" }),
  };
}
/** Did the customer ask for a story, in any words? */
const wantsStory = (said: string[]) =>
  readIdea(said.join(" ")).acts.includes("story");
const hitsOf = (bar?: Bar) =>
  bar?.hits.length ? { bar: barRule, hits: bar.hits } : {};
function levelRequest(
  c: Concept,
  b: Blueprint,
  ways: string[],
  last?: { world: unknown; findings: string[] },
  bar?: Bar,
  said: string[] = [],
  steps: Card[] = [],
  mind: Pick<Studio, "sense" | "needs"> = {},
) {
  return {
    task: last
      ? "Correct the map. Keep what works and change what the findings name. Return only that as change: models by name, rooms and zones as a whole by id and name, other fields under site and world. New models may be left out, you are asked for them."
      : "Draw the map of this concept as world.site: rooms are plain yards with an area, routes carry the ways. It is a place somebody made to be played in, not areas on a lawn: every way, height, gap and corner is there for something players do. One landmark is seen from the start, the ground is calm, colour lies on what matters, very large things stand at the edge, whole groups of things belong together. Models are built for this game from 15 to 80 layered parts and placed by hand with set. A map can be full and still look empty: every thing shows what it is for and somebody could use it.",
    draw: b.ground.from === "own" ? b.ground.draw : b.ground.sentence,
    look: c.look,
    start: c.start,
    loop: b.loop,
    ...(ways.length
      ? {
          distances: ways,
        }
      : {}),
    ...(storyMap(b.systems) ? { story: storyMap(b.systems) } : {}),
    ...(b.motion?.length ? { motion: b.motion } : {}),
    ...(steps.length
      ? {
          steps: steps.map((s) => ({
            place: s.place,
            thing: s.thing,
            hands: s.hands,
            where: s.where,
            way: s.way,
            light: s.light,
            answer: s.answer,
          })),
        }
      : {}),
    learned: verdictsFor("map", [...said, JSON.stringify(c)].join(" ")),
    ...craftFor("map", said, doneIn(c)),
    ...mindFor(mind, "map"),
    ...hitsOf(bar),
    how: [
      ...drawnHow(c.look),
      "Position in studs is grid x or z times site.step, the grid goes from -240 to 240. Areas keep 8 studs between their edges and stay off the routes.",
      "In an area x and z start at its middle, the front (entrance) is -z. set places models by at [x, z], y, turn, scale. The way in from the front to the middle stays free.",
      "Model lines: form|x,y,z|w,h,d|rrggbb|Material, optional |tiltx,tilty,tiltz. Forms: box, round (upright cylinder), roundX, roundZ, ball, egg, slope0 to slope3. Ground is y 0.",
      "Use the three colours of look with their exact hex on what matters.",
      "A joiner works on the lines before anybody sees them, by their material: Wood gets bevelled edges, large faces of it a frame with panels, WoodPlanks single boards. A round of Wood taller than wide is a turned leg, of Marble a fluted column, of WoodPlanks a barrel, of Metal it gets rims. A flat upright box of Fabric hangs in folds or as a garment, a low one is a cushion, a round of Fabric a wound roll. So give every line the material it really has. SmoothPlastic only gets its edges broken, use it for paint, paper and porcelain. Neon and Plastic stay blocks.",
      "Draw the thing, not a sign for it: a bottle has body, neck, stopper and label, a shoe toe, shaft, heel and sole, a chair legs, rungs and a back that leans. A row of equal boxes on a shelf is no goods. Things of one kind differ in form, size and colour, gaps belong to it.",
      "Never paint bars that pretend to be writing. What carries words gets them through sign: up to 24 letters on the front of the first line of the model, so that line is the board, clearly wider than high.",
      "A figure is 5 studs tall and 4 wide. A seat has a seat to sit on, a door is 7 high, a counter 4. What turns or flies carries cabins, benches, handles, never bare balls or plates.",
      ...(b.motion?.length ? [motionHow] : []),
      "At night light makes the place: lamps, windows and signs with a Neon part get shine, the studs they light around them. Pools of light with dark between them, brightest where players should go.",
      "No wall shows an empty square of 9 studs, also not at its side or back: windows with frames and sills, beams, shelves, posters, plants. Every building has a path to its door and within 9 studs what its people use: fence, bench, crates, lamp, garden.",
      "People, animals and small stories bring a place to life. Shops and stands carry a name through sign.",
      "Land outside: site.land grows real terrain instead of a flat plate, with surround hills, forest, sea or open. top is what lies on level ground, steep what shows on slopes, shore what lies at the water, cap what covers great heights, each a terrain material and its colour. rises are the forms of this very place, at in grid steps like rooms, wide and high in studs: hill, peak (a mountain with ridges), mesa, dune, island (stands up out of the sea), basin (a hollow, wet below -4). Floors and ways stay level by themselves. Compose it like a painter: one large form as a landmark off the middle, two or three smaller ones that frame the way there, far ones behind each other in the haze, open sight where players look first. Use it in every look but studs, voxels and retro. There a plate is right.",
      "A game in one busy yard: surround walls closes it with stepped earth and grass, skyline puts towers of that colour behind. cover [] keeps the lawn bare. Areas next to each other share the lawn, pens take slots up to 24 and a fence, opens names the window a plate in the area opens (Shop, Rewards, Collection), stations own lets a gym hold your bars.",
      "A launch flies through site.zones. Give each zone a place: ground of its own with what stands on it, drawn like a small map. The object passes these places, comes down at land in the highest one it reached and opens there. Front is -z, the camera stands there, so the largest thing stands at the back in the middle (30 to 50 studs tall), smaller groups left and right, residents of the zone near the landing, the way in front of it free. Every place is a world of its own that one look explains, with its own ground colour, buildings and a small joke. scenery then only floats beside the way. At most 1,400 parts each.",
      "A whole map does not fit into one answer. Decide the plan: rooms with their sets, zones with their places, sky. Name things clearly (IceCave, not Model7) and leave them out of models, you are asked for them place by place afterwards.",
      "A game that lies in a town takes site.city: blocks with streets between them, houses with shops on the ground floor, squares and parks, your own lamps, trees and cars. Blocks named in free belong to the places of the game. A flat high up in a house is an area with stands drawn.",
      "A large real place, such as an airport, a station or a hospital, is several areas with adjoins true that share an edge: forecourt, halls, field. People walk from one into the next. Draw all stations a visitor passes in their order, panes as material Glass70 and similar, the number says how clear.",
      ...(storyMap(b.systems) ? buildingRules : []),
      'Instead of lines a model may name something the engine draws well, in your colours: { "kit": { "kind": "house", … } }. Use it for what surrounds the special things, build the special things yourself.',
    ],
    kit: z.toJSONSchema(Kit, { io: "input" }),
    ...(last
      ? {
          answer: shownAgain(last.world, last.findings),
          findings: last.findings,
        }
      : {}),
    schema: last
      ? {
          type: "object",
          properties: { change: z.toJSONSchema(Change, { io: "input" }) },
          required: ["change"],
        }
      : roleSchema("level-builder"),
  };
}
const kitProblems = (name: string, model: unknown) => {
  if (Array.isArray(model)) return lineProblems(name, model);
  if (model && typeof model === "object" && "figure" in model)
    return recipeProblems(name, model.figure);
  const kit = z.strictObject({ kit: Kit }).safeParse(model);
  return kit.success
    ? []
    : kit.error.issues
        .slice(0, 4)
        .map((i) => `${name} ${i.path.join(".")}: ${i.message}`);
};
/** The things of one place, asked for on their own. */
function thingsRequest(
  c: Concept,
  b: Blueprint,
  wanted: Wanted,
  drawn: string[],
  last?: Last,
  bar?: Bar,
  said: string[] = [],
) {
  const sheet = drawnHow(c.look).length;
  const { how, kit } = levelRequest(c, b, []);
  return {
    task: `Draw the things of ${wanted.place}. The plan of the map stands already and says how often and how large each one is used. One look has to say what each thing is, and together they are one place of its own.`,
    draw: b.ground.from === "own" ? b.ground.draw : b.ground.sentence,
    look: c.look,
    ...wanted,
    ...(b.motion?.length ? { motion: b.motion } : {}),
    alsoThere: drawn,
    learned: verdictsFor("things", [...said, JSON.stringify(c)].join(" ")),
    ...craftFor("things", said),
    ...hitsOf(bar),
    how: [
      ...how.slice(0, sheet),
      ...how.slice(sheet + 2, sheet + 11),
      how.at(-1),
      "At most 90 lines for one thing. The largest thing of a place deserves most of them, small ones need 5 to 20.",
      "Creatures have a face with two eyes at the front (-z), feet on the ground and one thing nobody else has.",
      ...figureHow,
    ],
    kit,
    figure: z.toJSONSchema(Recipe, { io: "input" }),
    example: figureExample,
    ...(last ?? {}),
    schema: z.toJSONSchema(Things, { io: "input" }),
  };
}
export function compareRequest(
  c: Concept,
  b: Blueprint,
  spec: GameSpec,
  last?: Last,
  steps: Card[] = [],
) {
  const site = spec.world?.site;
  return {
    task: "You did not build this. Read the concept point by point next to the finished game and say what of it a player would really meet. Believe only what is in game, not what the blueprint intended. A sentence in a description is not a feature.",
    points: { ...pointsOf(c), ...stepPoints(steps) },
    game: {
      ...(site ? gameFacts(spec) : { title: spec.meta.title }),
      rooms: spec.world?.rooms.map((r) => ({
        id: r.id,
        sign: r.sign,
        role: r.area?.role,
        things: [...new Set(r.area?.set?.map((s) => s.model))],
      })),
      surround: site?.surround,
      zones: site?.zones?.map((z) => z.name),
      configs: spec.systems.map((s) => [
        s.id,
        JSON.stringify(s.config).slice(0, 600),
      ]),
      modules: spec.custom.map(({ name, side, purpose, config }) => ({
        name,
        side,
        purpose,
        config,
      })),
      scenarios: spec.scenarios,
      sold: spec.monetization,
    },
    saysItself: b.open,
    ...(last ?? {}),
    schema: z.toJSONSchema(Verdict, { io: "input" }),
  };
}

/**
 * A list that a repair only made longer never arrives: the game keeps its own
 * shorter one. The storm in the restaurant came without a word because of that.
 */
export const lengthened = (
  wanted: Record<string, { value: Tuned }>,
  tune: Record<string, { value: Tuned }>,
) =>
  Object.entries(wanted).flatMap(([k, { value: ours }]) => {
    const theirs = tune[k]?.value;
    return Array.isArray(ours) &&
      Array.isArray(theirs) &&
      theirs.length > ours.length &&
      ours.every((x, i) => x === theirs[i])
      ? [
          `tune.${k} has ${theirs.length} values, but this game sets its own ${ours.length} and the rest stays empty. Put the new ones under a key of their own.`,
        ]
      : [];
  });

export const maxDrafts = 4;
export async function until<T>(
  ask: (last?: Last) => Promise<unknown>,
  check: (answer: unknown) => { findings: string[] } & T,
) {
  let last: Last | undefined;
  for (let i = 0; i < maxDrafts; i++) {
    const answer = await ask(last);
    const result = check(answer);
    if (!result.findings.length) return result;
    last = { answer, findings: result.findings.slice(0, 16) };
  }
  throw Error("No usable answer: " + last!.findings.slice(0, 3).join("; "));
}
export type Studio = {
  concept: Concept;
  /** What the customer said, in their words. */
  said: string[];
  /** What reading real games of this exact kind found out. */
  found?: Findings;
  /** What the wish means, thought through before the concept. */
  sense?: Sense;
  /** What this game lives from, after somebody played it in their mind. */
  needs?: Need[];
  /** The one page everybody works from. */
  sheet?: StyleSheet;
  /** How the games made so far look. Left out, all of them are read. */
  others?: Faces;
  /** Pictures of the best games of this kind, seen before anything is drawn. */
  bar?: Bar;
  /** Only the core for now. */
  stage?: "core";
  /** The approved core the rest is built around. */
  core?: Core;
  /** The way through the game, one card for every step. */
  steps?: Steps;
  /** The version of the core action that was tried and won, and its numbers. */
  take?: { take: Take; numbers?: TakeNumbers; because: string };
  folder: string;
  dir: string;
  build: string;
  /** What the customer said about looks alone, apart from the game. */
  looks?: string;
  ask: (
    role:
      | "art-director"
      | "stylist"
      | "lead"
      | "guest"
      | "level-builder"
      | "reader"
      | "inventor"
      | "keeper"
      | "critic"
      | "artist"
      | "changer"
      | "sculptor"
      | "animator"
      | "sounder"
      | "welcomer"
      | "resident"
      | "listener"
      | "tinker"
      | "viewer"
      | "judge"
      | "director",
    data: unknown,
  ) => Promise<unknown>;
  local: <T>(stage: string, fn: () => T) => Promise<T>;
  save: (file: string, data: unknown) => void;
  /** Whether pictures can be made here, then every thing is looked at alone. */
  eyes?: boolean;
  /** Photos of the real things, by the name of the thing. */
  photos?: Record<string, Photo[]>;
  /** Why there are none. */
  noPhotos?: string;
  shoot?: Room["shoot"];
};
export type Design = {
  blueprint: Blueprint;
  world?: unknown;
  /** The map as it was written, kits still in their short words. */
  drawn?: unknown;
  use: string[];
  /** Figures and scenes designed for this game. */
  cast?: Cast;
  /** What things without a task answer. */
  answers?: Answers;
  /** What one hears in this world. */
  sounds?: SoundList;
  /** Why it has no sounds of its own. */
  mute?: string[];
  /** What one sees while it loads and the first picture with the button. */
  arrival?: Arrival;
  /** Why it begins like every other game. */
  usual?: string[];
  /** Small changes after somebody looked at it, applied last. */
  polish?: Edit[][];
  /** Things that were still rough after the last fitting. */
  rough?: string[];
  /** Things somebody saw from close and found ready. */
  fine?: string[];
  lessons: Lesson[];
  weeks?: Record<string, Week>;
  spec: GameSpec;
};
/** Things the plan names without drawing them, place by place. */
async function drawThings(o: Studio, b: Blueprint, plan: unknown) {
  const finds = b.systems.flatMap((s) =>
    Object.values(s.config).flatMap((v) =>
      Array.isArray(v)
        ? v.filter((row) => typeof row?.model === "string" && row.model)
        : [],
    ),
  ) as Record<string, unknown>[];
  let world = plan;
  const told = storyModels(b.systems);
  const shown = shownModels(
    b.missing,
    "draw" in b.ground ? b.ground.draw : b.ground.sentence,
    plan,
  );
  for (const wanted of wantedModels(plan, finds, told, shown)) {
    const site = (world as { site?: { models?: Record<string, unknown> } })
      .site;
    if (!site) break;
    const { models } = await until(
      (last) =>
        o.ask(
          "level-builder",
          thingsRequest(
            dressed(o),
            b,
            wanted,
            Object.keys(site.models ?? {}),
            last,
            o.bar,
            o.said,
          ),
        ),
      (answer) => reviewThings(answer, wanted, kitProblems),
    );
    world = applyChange(world, { models });
  }
  return world;
}
/** Asks for the map until it stands, passes every check and shows no bare things. */
async function drawMap(
  o: Studio,
  b: Blueprint,
  ways: string[],
  stands: (world: unknown) => Promise<string[]>,
  last?: { world: unknown; findings: string[] },
): Promise<{ world: unknown; drawn: unknown }> {
  for (let i = 0; i < maxDrafts; i++) {
    const answer = (await o.ask(
      "level-builder",
      levelRequest(dressed(o), b, ways, last, o.bar, o.said, o.steps?.steps, o),
    )) as { world?: unknown; change?: unknown };
    // Asked again with its own short words. Unpacked kits are thousands of lines.
    let drawn = answer.world;
    if (last && answer.change)
      try {
        drawn = applyChange(last.world, answer.change);
      } catch (error) {
        const why = error instanceof Error ? error.message : "unusable";
        last.findings = [...last.findings, "change: " + why.slice(0, 300)];
        continue;
      }
    if (!drawn || typeof drawn !== "object") {
      last = {
        world: drawn ?? {},
        findings: ["Return the map as world with rooms and site."],
      };
      continue;
    }
    drawn = await drawThings(o, b, outside(drawn));
    const world = unpackKit(drawn);
    const parsed = World.safeParse(world);
    const findings = parsed.success
      ? await stands(world)
      : parsed.error.issues
          .slice(0, 16)
          .map((x) => x.path.join(".") + ": " + x.message);
    // Things and words can only be looked at on a map that stands.
    if (parsed.success && !siteProblems(parsed.data).length)
      findings.push(
        ...(o.sheet?.art
          ? offArt(
              o.sheet.art,
              (drawn as { site?: { models?: Record<string, unknown> } }).site
                ?.models ?? {},
            )
          : []),
        ...(o.sheet?.art ? landWanted(o.sheet.art, parsed.data.site) : []),
        ...plainThings(
          parsed.data,
          o.core?.spec.world,
          isLittle({
            meta: {
              pitch: [
                o.concept.pitch,
                ...o.concept.wishes.map((w) => w.wish),
              ].join(". "),
              theme: b.theme,
            },
            systems: b.systems,
          }),
        ),
        ...looseWords(parsed.data),
      );
    if (!findings.length) return { world, drawn };
    last = { world: drawn, findings: findings.slice(0, 16) };
    o.save(`map-findings-${i + 1}.json`, findings);
  }
  throw Error("No playable map: " + last!.findings.slice(0, 3).join("; "));
}
/** What is written for one game is called like its ability: long-grips is LongGrips. */
export const moduleName = (id: string) =>
  id.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase());
/** The code a story can wait for before anything is written. */
const modulesOf = (b: Blueprint, abilities: Ability[], core?: Core) => [
  ...(core?.spec.custom ?? []),
  ...b.use.flatMap((u) => abilities.find((a) => a.id === u.id)?.modules ?? []),
  ...b.missing.map(({ id }) => ({
    name: moduleName(id),
    side: "server",
    source: "S.Done = 1",
  })),
];
/** Everything of this blueprint, with the approved core put back in. */
export function make(
  o: Pick<Studio, "concept" | "core" | "sheet">,
  b: Blueprint,
  use: Ability[],
  prompt: string,
  world?: unknown,
) {
  const spec = compose(o.concept, b, use, prompt, world, o.sheet);
  return o.core ? graft(spec, o.core) : spec;
}
/** Numbers of every picture that shows the world, next to what the sheet says. */
async function againstSheet(sheet: StyleSheet, pictures: Picture[]) {
  const numbers = await Promise.all(
    pictures
      // From above and in front of a window one sees other things.
      .filter((p) => !/^(?:top|shop|menu|window)/.test(p.name))
      .map((p) => measureSheet(sheet, p.file, p.name)),
  );
  // In every dark corner one still sees what one could use.
  const hidden = await Promise.all(
    pictures.map(async (p) => {
      if (!p.scene || !existsSync(p.scene)) return [];
      const { uses } = JSON.parse(readFileSync(p.scene, "utf8")) as {
        uses?: Use[];
      };
      return uses?.length
        ? unnoticed(p.name, await standsOut(p.file, uses))
        : [];
    }),
  );
  // A written scene may go close to a face, whoever plays needs a free view.
  const close = pictures
    .filter((p) => !/scene|^(?:top|shop|menu|window)/.test(p.name))
    .flatMap((p) => tooClose(p.name, p.scene))
    .concat(pictures.flatMap((p) => hanging(p.name, p.scene)))
    .concat(faceless(pictures));
  return {
    numbers,
    off: [
      ...offSheet(sheet, numbers),
      ...close.slice(0, 6),
      ...hidden.flat().slice(0, 8),
    ],
  };
}
/**
 * Shows the finished game to a critic. What must change goes to the level
 * builder, everything else of the game stays as it is.
 */
export async function lookAt(
  o: Studio,
  design: Design,
  spec: GameSpec,
  pictures: Picture[],
  before?: { pictures: Picture[]; findings: Critique["findings"] },
): Promise<Critique> {
  const compared = !!o.bar?.hits.length;
  const bar = compared
    ? { ...o.bar!, ours: await measureLook(pictures.map((p) => p.file)) }
    : undefined;
  const page = o.sheet && (await againstSheet(o.sheet, pictures));
  const { critique } = await until(
    (last) =>
      o.ask("critic", {
        ...critiqueRequest(
          ideaOf(dressed(o)),
          spec,
          pictures,
          before,
          bar,
          page,
        ),
        ...craftFor("critic", o.said, doneIn(o.concept)),
        ...(last ?? {}),
      }),
    (answer) =>
      reviewCritique(
        answer,
        pictures,
        !!before,
        compared,
        taught,
        Object.keys(spec.world?.site?.models ?? {}),
      ),
  );
  return critique!;
}
export async function redraw(
  o: Studio,
  design: Design,
  findings: Critique["findings"],
): Promise<Design> {
  const { blueprint: b } = design;
  const known = loadAbilities(o.folder);
  const use = design.use.map((id) => known.find((a) => a.id === id)!);
  const prompt = o.said.join("\n");
  const whole = (world: unknown) => make(o, b, use, prompt, world);
  let round = 0;
  const map = await drawMap(
    o,
    b,
    [],
    (world) =>
      o.local("map-check", () => {
        const trial = tryGame(
          () => whole(world),
          `${o.dir}/maps/look-${o.build}-${Date.now()}-${++round}`,
        );
        return [
          ...trial.findings,
          ...(trial.spec ? reviewGame(o.concept, b, trial.spec, known) : []),
        ];
      }),
    {
      world: design.drawn ?? design.world,
      findings: findings.map(
        (f) =>
          `Seen in the picture ${f.picture}: ${f.seen} ${f.why} ${f.change}`,
      ),
    },
  );
  const alive = await enliven(
    dress(whole(map.world), design.cast),
    ideaOf(dressed(o)),
    (data) => o.ask("resident", data),
    design.answers,
  );
  const sounded = await heard(o, alive.spec, design.sounds);
  return {
    ...design,
    ...map,
    ...alive,
    ...sounded,
    ...(await greeted(o, sounded.spec, design.arrival)),
  };
}
/** Draws how somebody arrives. A core is one single action, it has no door yet. */
const greeted = async (
  o: Studio,
  spec: GameSpec,
  before?: Arrival,
): Promise<{ spec: GameSpec; arrival?: Arrival; usual?: string[] }> =>
  o.stage === "core"
    ? { spec }
    : welcome(
        spec,
        {
          ...(ideaOf(dressed(o)) as object),
          ...(o.sheet ? { sheet: pageOf(o.sheet) } : {}),
        },
        (data) => o.ask("welcomer", data),
        elsewhere(o).map((f) => ({ name: f.name, ...f.face.begin })),
        before,
      );
/** Gives the finished world its sounds, those it had stay if they still fit. */
const heard = (o: Studio, spec: GameSpec, before?: SoundList) =>
  soundGame(
    spec,
    ideaOf(dressed(o)),
    o.sheet?.sound,
    (data) => o.ask("sounder", data),
    before,
  );
/**
 * What can be played before the missing abilities are written: the game without
 * its own scenarios, they are played once everything is there. Where the story
 * waits for something unwritten it is enough for now to get to the spot.
 */
export function unfinished(b: Blueprint): Blueprint {
  if (!b.missing.length) return b;
  const later = new Set(b.missing.map((m) => "custom/" + moduleName(m.id)));
  const systems = structuredClone(b.systems);
  const story = systems.find((s) => s.id === "story/chapters")?.config as
    | { chapters?: { steps?: Record<string, unknown>[] }[] }
    | undefined;
  for (const chapter of story?.chapters ?? [])
    chapter.steps = chapter.steps?.map((s) => {
      if (s.kind !== "wait" || !later.has(String(s.system))) return s;
      const { system: _, signal: __, only: ___, ...rest } = s;
      return { range: 8, ...rest, kind: "reach" };
    });
  return { ...b, systems, scenarios: [] };
}
/** Concept, blueprint, map and code, in this order. `lost` starts a second try. */
export async function designGame(
  o: Studio,
  before?: { design: Design; findings: string[] },
): Promise<Design> {
  const { concept, said, folder } = o;
  const prompt = said.join("\n");
  // Decided before anything is drawn, and kept for every later try.
  if (!o.sheet) {
    const seen = o.looks ? [...said, o.looks] : said;
    const art = await directArt({
      concept,
      said: seen,
      ...(o.found ? { found: readingOf(o.found) } : {}),
      ask: (data) => o.ask("art-director", data),
    });
    o.save("art.json", art);
    o.sheet = await writeSheet({
      concept,
      said: seen,
      art,
      ...(o.found ? { found: readingOf(o.found) } : {}),
      others: elsewhere(o),
      ask: (data) => o.ask("stylist", data),
    });
  }
  o.save("stylesheet.json", o.sheet);
  // Three versions of what one does again and again, before anything is planned.
  if (o.stage === "core" && !o.take && !before) {
    const { tried, chosen, because } = await chooseTake({
      concept,
      said,
      dir: join(o.dir, "takes"),
      ask: o.ask,
    });
    const numbers = tried.find((t) => t.take === chosen)?.numbers;
    if (chosen)
      o.take = { take: chosen, because, ...(numbers ? { numbers } : {}) };
    o.save("takes.json", { because, chosen: chosen?.name, tried });
  }
  // The whole way through the game. A core is one single action, it needs none.
  if (o.stage !== "core" && !o.steps) {
    const { retold, ...steps } = await writeSteps({
      concept,
      said,
      ...(o.core ? { core: { blueprint: o.core.blueprint } } : {}),
      sheet: pageOf(o.sheet),
      ...(o.found ? { found: readingOf(o.found) } : {}),
      ...mindFor(o, "steps"),
      ask: o.ask,
      until,
    });
    o.steps = steps;
    o.save("steps.json", { ...steps, retold });
    o.save("steps.md", tellSteps(steps, retold));
  }
  if (o.core?.learned) bringAbilities(folder, o.core.learned);
  let known = loadAbilities(folder);
  const { blueprint, weeks } = await until(
    (last) =>
      o.ask("lead", {
        ...(o.take ? { proven: provenOf(o.take.take) } : {}),
        ...blueprintRequest(concept, said, known, {
          last,
          stage: o.stage,
          core: o.core,
          sheet: o.sheet,
          steps: o.steps,
          sense: o.sense,
          needs: o.needs,
          ...(before && !last
            ? {
                lost: {
                  blueprint: before.design.blueprint,
                  findings: before.findings,
                },
              }
            : {}),
        }),
      }),
    (answer) => {
      const seen = reviewBlueprint(answer, concept, known, o);
      if (seen.blueprint)
        seen.findings.push(
          ...reviewMotion(
            seen.blueprint.motion,
            seen.blueprint.systems.map((s) => s.id),
          ),
          ...reviewBets(seen.blueprint.bets, {
            mood: concept.mood,
            systems: seen.blueprint.systems.map((s) => s.id),
          }),
        );
      return seen;
    },
  );
  const b = blueprint!;
  o.save("blueprint.json", b);
  o.save("week.json", weeks);
  const chosen = b.use.map((u) => known.find((a) => a.id === u.id)!);
  // Order of dependencies, so an ability finds what another one brings.
  resolveOrder(
    b.systems.map((s) => s.id),
    loadLibrary(),
  );
  let world: unknown;
  let drawn = before?.design.drawn;
  let round = 0;
  /** The game without what still has to be written, through every check. */
  const stands = (candidate: unknown) =>
    o.local("map-check", () => {
      const trial = tryGame(
        () => make(o, unfinished(b), chosen, prompt, candidate),
        `${o.dir}/maps/${++round}`,
      );
      return [
        ...trial.findings,
        ...(trial.spec ? reviewGame(concept, b, trial.spec, known, false) : []),
        ...(trial.spec && o.stage === "core" ? reviewPlace(trial.spec) : []),
        ...(trial.spec && b.ground.from === "own"
          ? [
              ...reviewWorn(o.sheet!, trial.spec),
              ...stiff(trial.spec),
              ...stilts(trial.spec, b.motion ?? []),
              ...hollow(trial.spec),
            ]
          : []),
      ];
    });
  const same =
    before &&
    JSON.stringify(before.design.blueprint.ground) === JSON.stringify(b.ground);
  if (b.ground.from === "own") {
    const ways = b.numbers.goals
      .filter((g) => g.in.startsWith("map."))
      .map(
        (g) =>
          `${bare(g.in)}: ${g.values.join(", ")} studs from the middle of the first area, added up`,
      );
    // The approved places are there already, the rest is drawn around them.
    let last: { world: unknown; findings: string[] } | undefined =
      o.core?.world && !before
        ? { world: o.core.world, findings: [aroundCore(o.core)] }
        : undefined;
    if (same) {
      const findings = await stands(before.design.world);
      if (findings.length)
        last = { world: before.design.world, findings: findings.slice(0, 16) };
      else world = before.design.world;
    }
    if (!world) {
      const map = await drawMap(o, b, ways, stands, last);
      world = map.world;
      drawn = map.drawn;
    }
    o.save("world.json", world);
  } else {
    const findings = await stands(undefined);
    if (findings.length)
      throw Error(
        "The planned ground fails: " + findings.slice(0, 3).join("; "),
      );
  }
  const { lessons, use } = await learnAbilities({
    prompt,
    facts: { concept: pointsOf(concept) },
    folder,
    dir: o.dir,
    build: o.build,
    ask: o.ask,
    local: o.local,
    save: o.save,
    missing: b.missing,
    ...(o.stage === "core" ? { tries: coreTries } : {}),
    use: chosen,
    known,
    title: concept.title,
    brief: b.ground.from === "planner" ? b.ground.sentence : "",
    compose: (abilities) => make(o, b, abilities, prompt, world),
    more: (missing) => {
      const m = b.missing.find((x) => x.id === missing.id)!;
      return {
        serves: m.serves.map((p) => pointsOf(concept)[p]),
        tune: m.tune,
        scenarios: m.scenarios,
        look: dressed(o).look,
        ...(b.motion?.length ? { motion: b.motion } : {}),
        // Whoever writes the rules knows what they have to bring about.
        ...(b.bets?.length ? { bets: b.bets } : {}),
        note: "Offer every key of tune with a value that works in any game, the values here are those of this game. Name scenarios exactly like these, they prove the concept. The first game runs with the values here, the second with yours.",
      };
    },
    review: (ability, missing) => {
      const m = b.missing.find((x) => x.id === missing.id)!;
      const names = ability.scenarios.map((s) => s.name);
      return [
        ...Object.keys(m.tune)
          .filter((k) => !ability.tune[k])
          .map((k) => `tune has no ${k}: ${m.tune[k].says}`),
        ...lengthened(m.tune, ability.tune),
        ...m.scenarios
          .filter((s) => !names.includes(s))
          .map((s) => `The scenario "${s}" is missing`),
      ];
    },
  });
  if (drawn) o.save("drawn.json", drawn);
  o.save("design.json", { use: use.map((a) => a.id), lessons });
  o.save(
    "abilities.json",
    learnedOf(
      folder,
      use.map((a) => a.id),
    ),
  );
  // Everything after this would furnish a game in which one can do nothing.
  if (o.stage === "core") coreLearned(b, lessons);
  known = loadAbilities(folder);
  const spec = await o.local("composition", () =>
    make(o, b, use, prompt, world),
  );
  // Last, when it is known who lives here and which moments there are.
  const idea = {
    said,
    idea: pointsOf(concept),
    look: dressed(o).look,
    ...(o.steps ? { steps: o.steps.steps } : {}),
    ...(b.motion?.length ? { motion: b.motion } : {}),
  };
  const room: Room = { idea, dir: o.dir, ask: o.ask, until };
  if (o.eyes && !o.photos) {
    const { photos, missing } = await gatherPhotos(room, thingsOf(spec));
    o.photos = photos;
    if (missing) {
      o.noPhotos = missing;
      o.save("photos.json", { missing });
    }
  }
  room.photos = o.photos;
  let cast = await castGame({
    idea,
    spec,
    planned: b.ground.from === "planner",
    ask: o.ask,
    until,
    before: before?.design.cast ?? castOf(o.core?.spec),
    ...(o.photos ? { photos: (names) => photosFor(room, names) } : {}),
  });
  let rough: string[] = [];
  let fine: string[] = [];
  // Before anything of it goes into the game it has to pass alone.
  if (o.eyes) {
    const fitted = await fitThings(
      { ...room, ...(o.shoot ? { shoot: o.shoot } : {}) },
      spec,
      cast,
    );
    cast = fitted.cast;
    rough = fitted.open;
    // What stands in an approved core was seen and played already.
    fine = [
      ...new Set([
        ...fitted.fine,
        ...Object.keys(o.core?.spec.world?.site?.models ?? {}),
      ]),
    ];
    o.save("fitting.json", { rounds: fitted.rounds, open: rough, fine });
  }
  o.save("cast.json", cast);
  const alive = await enliven(
    dress(spec, cast),
    idea,
    (data) => o.ask("resident", data),
    before?.design.answers,
  );
  const sounded = await heard(o, alive.spec, before?.design.sounds);
  if (sounded.sounds) {
    o.save("sounds.json", sounded.sounds);
    // Nobody here can hear, so every version lies ready for somebody who can.
    await o.local("sounds", () =>
      layOut(sounded.sounds!, join(o.dir, "klaenge"), concept.title),
    );
  }
  const welcomed = await greeted(o, sounded.spec, before?.design.arrival);
  if (welcomed.arrival) o.save("arrival.json", welcomed.arrival);
  return {
    blueprint: b,
    world,
    drawn,
    use: use.map((a) => a.id),
    lessons,
    weeks,
    cast,
    ...(rough.length ? { rough } : {}),
    ...(fine.length ? { fine } : {}),
    ...alive,
    ...sounded,
    ...welcomed,
  };
}

/** Throws when the action the core is made of could not be written. */
export function coreLearned(b: Pick<Blueprint, "missing">, lessons: Lesson[]) {
  for (const l of lessons) {
    const serves = b.missing.find((m) => m.id === l.id)?.serves ?? [];
    if (!l.kept && serves.includes("core"))
      throw Error(
        `The core action "${l.title}" does not run after ${l.attempts} tries: ${l.findings.at(-1)?.[0]?.split("\n")[0] ?? "no usable answer"}`,
      );
  }
}
/** What the looks of all earlier builds are kept in, next to the abilities. */
const looksOf = (abilities: string) => join(abilities, "..", "looks.json");
/** All games but the earlier tries at this very sentence. */
const elsewhere = (o: Studio) =>
  (o.others ?? faces(looksOf(o.folder))).filter(
    (f) => f.of !== ofIdea(o.said.join("\n")),
  );
/** A finished game is one the next one must not look like. */
export const rememberLook = (o: Studio, spec: GameSpec) =>
  keepFace(looksOf(o.folder), o.build, ofIdea(o.said.join("\n")), faceOf(spec));
/** Holds the finished game against the concept. Issues stop the build. */
export async function compareGame(o: Studio, design: Design, spec: GameSpec) {
  const { concept } = o;
  const b = design.blueprint;
  const cards = o.steps?.steps ?? [];
  const holes = unbuilt(spec, b, cards);
  const issues = [
    ...reviewGame(concept, b, spec, loadAbilities(o.folder)),
    ...(o.stage === "core" ? reviewPlace(spec) : []),
    ...(o.core ? lostFrom(o.core, spec) : []),
    ...roughThings(spec, design.fine),
    ...dead(spec),
    ...makerWords(spec),
    ...(design.mute ?? mute(spec)),
    ...(o.stage === "core" ? [] : (design.usual ?? usual(spec))),
    ...holes,
    ...(o.sheet && b.ground.from === "own" ? reviewWorn(o.sheet, spec) : []),
  ];
  const [twin] = twins(faceOf(spec), elsewhere(o));
  if (twin)
    issues.push(
      `Looks like another of our games: ${twin.what.join(", ")}. Every game has a face of its own`,
    );
  for (const l of design.lessons.filter((l) => !l.kept)) {
    const m = b.missing.find((x) => x.id === l.id);
    const hurt = m?.serves.filter((p) => heart.includes(p)) ?? [];
    if (hurt.length)
      issues.push(
        `${hurt.join(" and ")} depends on ${l.id}, which was not learned: ${l.findings.at(-1)?.[0] ?? ""}`,
      );
  }
  // What is measurably missing needs no opinion.
  if (issues.length)
    return {
      issues,
      open: [] as string[],
      // Only when nothing else is wrong a shorter way helps.
      holes: issues.every((i) => holes.includes(i))
        ? cards
            .map((s) => s.name)
            .filter((n) => holes.some((h) => h.startsWith(n + " ")))
        : [],
    };
  const { verdict } = await until(
    (last) =>
      o.ask("keeper", compareRequest(concept, b, spec, last, o.steps?.steps)),
    (answer) => reviewVerdict(answer, concept, b, spec, o.steps?.steps),
  );
  o.save("comparison.json", verdict);
  const steps = stepPoints(cards);
  const points: Record<string, string> = { ...pointsOf(concept), ...steps };
  const half = verdict!.points.filter(
    (p) => steps[p.point] && p.kept !== "kept",
  );
  return {
    verdict,
    holes: verdict!.points.some(
      (p) => heart.includes(p.point) && p.kept === "lost",
    )
      ? []
      : half.map((p) => p.point.replace(/^step /, "")),
    // A step that is only half there is a hole in the way through the game.
    issues: verdict!.points
      .filter(
        (p) =>
          (heart.includes(p.point) && p.kept === "lost") ||
          (steps[p.point] && p.kept !== "kept"),
      )
      .map(
        (p) =>
          `${p.point} ${p.kept === "lost" ? "got lost" : "is only half there"}: ${p.because} (${points[p.point]})`,
      ),
    open: verdict!.points
      .filter((p) => p.kept !== "kept")
      .map((p) => `Concept ${p.point} ${p.kept}: ${p.because}`),
  };
}

const share = (a: Iterable<string>, b: Iterable<string>) => {
  const [p, q] = [new Set(a), new Set(b)];
  const all = new Set([...p, ...q]);
  return all.size
    ? [...all].filter((x) => p.has(x) && q.has(x)).length / all.size
    : 1;
};
/** How much two games have in common, from 0 to 1: map, flow and look. */
export function likeness(a: GameSpec, b: GameSpec) {
  const map = (s: GameSpec) => {
    const site = s.world?.site;
    return [
      `surround ${site?.surround}`,
      `ground ${site?.ground.color}`,
      ...(s.world?.rooms.map(
        (r) =>
          `${r.area?.role} ${r.x},${r.z} ${r.area?.width}x${r.area?.depth}`,
      ) ?? []),
      ...(site?.routes.map((r) => `${r.kind} ${r.points[0]}`) ?? []),
      ...Object.values(site?.models ?? {}).map((m) => m.join()),
    ];
  };
  // Plumbing is alike in every game, what players do with it is not.
  const flow = (s: GameSpec) => [
    ...s.custom.map((m) => m.name),
    ...s.systems
      .map((x) => x.id)
      .filter((id) =>
        /^(?:economy|npc|vehicle|player|camera|story|meta)\//.test(id),
      ),
    ...s.design.progression,
  ];
  const look = (s: GameSpec) =>
    s.systems
      .filter((x) => ["ui/style", "world/atmosphere"].includes(x.id))
      .flatMap((x) =>
        Object.entries(x.config).map(([k, v]) => `${k}=${JSON.stringify(v)}`),
      );
  return {
    map: share(map(a), map(b)),
    flow: share(flow(a), flow(b)),
    look: share(look(a), look(b)),
  };
}
