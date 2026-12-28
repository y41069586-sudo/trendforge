import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { planFinds } from "./launch.ts";
import { pattern } from "./models.ts";
import {
  Area,
  blocks,
  dice,
  headingOf,
  rectOf,
  siteProblems,
  sample,
  away,
} from "./site.ts";
import { CustomModule, Scenario, Tuned, type GameSpec } from "./spec.ts";
import { World } from "./world.ts";

/**
 * Something players can do that no building block brings. A model writes it once,
 * the engine proves it in two different games and keeps it. From then on the
 * words that ask for it are enough, without a model.
 *
 * It may use any system of the library, add areas, models and creatures, and
 * bring code. The engine decides where areas stand, so it fits on any map.
 */
const name = z.string().regex(/^[A-Z][A-Za-z0-9]{1,23}$/);
export const Ability = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]{2,39}$/),
  title: z.string().min(3).max(60),
  /** What a player does, one sentence. */
  say: z.string().min(10).max(240),
  /** Phrases that ask for it, lower case, English and German. */
  words: z
    .array(z.string().regex(/^[\p{Ll}\d][\p{Ll}\d' -]{2,40}$/u))
    .min(4)
    .max(24)
    .describe(
      "Short lower case phrases in English and German with which people ask for this mechanic. A phrase also matches longer words that start with it, so give the stem of German verbs in each form (klau, stehl, stiehl). When a later prompt contains one of them, the ability is installed. Avoid words that fit other mechanics too.",
    ),
  /** Trait and planning ids it answers, as the request named them. */
  answers: z
    .array(z.string().max(80))
    .max(8)
    .default([])
    .describe(
      "Ids of findings in facts that this ability fulfils, for example steal. Empty if there are none.",
    ),
  /** Library systems the game must already have. */
  needs: z
    .array(z.string())
    .max(8)
    .default([])
    .describe("Library systems the game must have been built around."),
  /** Library systems it adds. A system that is there keeps its config. */
  systems: z
    .array(
      z.strictObject({
        id: z.string(),
        config: z.record(z.string(), z.unknown()).default({}),
      }),
    )
    .max(10)
    .default([]),
  /** Models of its own, `form|x,y,z|w,h,d|rrggbb|Material` per part. */
  models: z
    .record(name, z.array(z.string().regex(pattern)).min(1).max(60))
    .default({}),
  areas: z
    .array(
      z.strictObject({
        id: name,
        role: Area.shape.role,
        width: Area.shape.width,
        depth: Area.shape.depth,
        copies: z.int().min(1).max(8).default(1),
        count: Area.shape.count.optional(),
        border: Area.shape.border.optional(),
        stations: Area.shape.stations.optional(),
        /** Close to the start or far away from it. */
        spot: z.enum(["near", "far"]).default("near"),
        sign: z.string().min(1).max(24).optional(),
        set: Area.shape.set,
      }),
    )
    .max(4)
    .default([]),
  /** Four creatures per zone with names, looks and income for economy/collection. */
  creatures: z
    .strictObject({ zones: z.int().min(1).max(8) })
    .optional()
    .describe(
      "Only together with economy/collection in systems, for games without creatures: the engine designs four kinds per zone, from common to legendary, zone 1 cheapest. The config kinds is filled in for you.",
    ),
  /** What a designer may turn without touching the code. */
  tune: z
    .record(
      z.string().regex(/^[a-z][A-Za-z0-9]{1,30}$/),
      z.strictObject({ value: Tuned, says: z.string().min(5).max(300) }),
    )
    .default({})
    .describe(
      "Values that decide how it plays: times, distances, prices, names of models. Every module reads them in Init as cfg.key. value is what works in any game, a concept may set its own.",
    ),
  modules: z
    .array(CustomModule.omit({ isolated: true, config: true }))
    .min(1)
    .max(4),
  scenarios: z.array(Scenario).min(1).max(8),
});
export type Ability = z.infer<typeof Ability>;
type Draft = {
  world?: unknown;
  systems: { id: string; config?: Record<string, unknown> }[];
  custom?: GameSpec["custom"];
  scenarios?: GameSpec["scenarios"];
};

const shelf = new URL("../abilities/", import.meta.url);
/** Reviewed abilities first, then what this machine learned. */
export function loadAbilities(folder?: string): Ability[] {
  const found = new Map<string, Ability>();
  for (const dir of [shelf, ...(folder ? [folder] : [])]) {
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).sort()) {
      if (!/^[a-z][a-z0-9-]*\.json$/.test(file)) continue;
      const path = dir instanceof URL ? new URL(file, dir) : join(dir, file);
      const row = Ability.parse(JSON.parse(readFileSync(path, "utf8")).ability);
      if (!found.has(row.id)) found.set(row.id, row);
    }
  }
  return [...found.values()];
}
export type Proof = {
  build: string;
  asked: string;
  attempts: number;
  date: string;
  /** Games of different kinds it passed every local check in. */
  games: { prompt: string; gates: string[]; scenarios: number }[];
  status: string;
};
export function keepAbility(folder: string, ability: Ability, proof: Proof) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    join(folder, ability.id + ".json"),
    JSON.stringify({ ability, proof }, null, 1) + "\n",
    { flag: "wx" },
  );
}

const Kept = z.array(
  z.object({ ability: Ability, proof: z.custom<Proof>((v) => !!v) }),
);
export type Kept = z.infer<typeof Kept>;
/** What a game learned itself, so it can be taken to another machine. */
export function learnedOf(folder: string, ids: string[]): Kept {
  return ids.flatMap((id) => {
    const file = join(folder, id + ".json");
    return existsSync(file)
      ? [JSON.parse(readFileSync(file, "utf8")) as Kept[number]]
      : [];
  });
}
/** Whoever builds on a game knows what it learned, here or elsewhere. */
export function bringAbilities(folder: string, brought: unknown) {
  const there = new Set(loadAbilities(folder).map((a) => a.id));
  for (const { ability, proof } of Kept.parse(brought ?? []))
    if (!there.has(ability.id)) keepAbility(folder, ability, proof);
}

const plain = (s: string) =>
  " " +
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}']+/gu, " ")
    .trim() +
  " ";
const not =
  /(?:no|without|never|kein(?:e|en|em)?|ohne|nie|nicht)(?: \p{L}+)? $/u;
/** The abilities a text asks for. "Without stealing" asks for none. */
export function wanted(
  all: Ability[],
  text: string,
  ids: string[] = [],
): Ability[] {
  const t = plain(text);
  return all.filter((a) => {
    if (a.answers.some((x) => ids.includes(x))) return true;
    return a.words.some((w) => {
      // "steal from others" also means "steal them from others".
      // plain leaves letters, digits and apostrophes, nothing a pattern reads.
      const terms = plain(w).trim().split(" ");
      const gap = terms.length > 2 ? "(?: [\\p{L}\\p{N}']+){0,2} " : " ";
      const hit = new RegExp(" " + terms.join(gap), "u").exec(t);
      return !!hit && !not.test(t.slice(0, hit.index + 1));
    });
  });
}

/** Finds a place for new areas on a finished map, close together and off every way. */
export function placeAreas(world: World, areas: Ability["areas"]): World {
  const site = world.site;
  if (!site) throw Error("Areas need an open world");
  let next = world;
  const hub = world.rooms.find((r) => r.id === world.spawn)!;
  const lines = site.routes
    .filter((r) => r.kind !== "rings")
    .map((r) => ({ half: r.width / 2, line: sample(site, r) }));
  for (const a of areas) {
    let last: { x: number; z: number } | undefined;
    for (let i = 1; i <= a.copies; i++) {
      const id = a.copies > 1 ? a.id + i : a.id;
      if (next.rooms.some((r) => r.id === id))
        throw Error(`Area ${id} exists already`);
      const span =
        Math.ceil((Math.max(a.width, a.depth) + 8) / site.step / 2) * 2;
      const spots: { x: number; z: number; cost: number }[] = [];
      for (let x = -96; x <= 96; x += 2)
        for (let z = -96; z <= 96; z += 2) {
          const far = Math.hypot(x - hub.x, z - hub.z);
          // Copies form rows, so a group reads as one place.
          const row = last
            ? Math.min(Math.abs(x - last.x), Math.abs(z - last.z)) * 0.6 +
              Math.abs(Math.hypot(x - last.x, z - last.z) - span) * 0.8
            : 0;
          spots.push({
            x,
            z,
            cost: (a.spot === "far" ? Math.abs(far - 70) : far) + row,
          });
        }
      spots.sort((p, q) => p.cost - q.cost);
      const taken = next.rooms.map((r) => rectOf(site, r));
      const spot = spots.find(({ x, z }) => {
        const turn = towards(hub.x - x, hub.z - z);
        const room = make(a, id, x, z, turn);
        const rect = rectOf(site, room);
        if (
          taken.some(
            (t) =>
              Math.abs(t.x - rect.x) - (t.w + rect.w) / 2 < 8 &&
              Math.abs(t.z - rect.z) - (t.d + rect.d) / 2 < 8,
          ) ||
          lines.some(({ half, line }) =>
            line.some((p) => away(rect, p[0], p[2]) < half + 6),
          )
        )
          return false;
        const tried = World.parse({ ...next, rooms: [...next.rooms, room] });
        if (siteProblems(tried).length) return false;
        next = tried;
        return true;
      });
      if (!spot)
        throw Error(
          `No free ground for area ${id} (${a.width} x ${a.depth}): ${siteProblems(World.parse({ ...next, rooms: [...next.rooms, make(a, id, 96, 96, 0)] }))[0] ?? "make it smaller"}`,
        );
      last = spot;
    }
  }
  return next;
}
/** The quarter turn whose front looks along a direction. */
function towards(dx: number, dz: number) {
  let best = 0;
  for (let t = 1; t < 4; t++) {
    const of = (k: number) => headingOf(k)[0] * dx + headingOf(k)[2] * dz;
    if (of(t) > of(best)) best = t;
  }
  return best;
}
function make(
  a: Ability["areas"][number],
  id: string,
  x: number,
  z: number,
  turn: number,
) {
  const { role, width, depth, count, border, stations, set } = a;
  const side = turn % 2 === 1;
  return {
    id,
    x,
    z,
    kind: "yard" as const,
    light: 2,
    area: {
      role,
      width: side ? depth : width,
      depth: side ? width : depth,
      turn,
      ...(count ? { count } : {}),
      ...(border ? { border } : {}),
      ...(stations ? { stations } : {}),
      ...(set ? { set } : {}),
    },
    ...(a.sign ? { sign: a.sign } : {}),
  } as World["rooms"][number];
}

/** Puts an ability into a planned game. Throws what does not fit. */
export function install(
  spec: Draft,
  ability: Ability,
  numbers: Record<string, Tuned> = {},
) {
  const a = structuredClone(ability);
  const strange = Object.keys(numbers).filter((k) => !a.tune[k]);
  if (strange.length)
    throw Error(`${a.id} has no ${strange.join(", ")} in tune`);
  const config = Object.fromEntries(
    Object.entries(a.tune).map(([k, t]) => [k, numbers[k] ?? t.value]),
  );
  const has = (id: string) => spec.systems.some((s) => s.id === id);
  const lacks = a.needs.filter((id) => !has(id));
  if (lacks.length)
    throw Error(
      `${a.id} needs ${lacks.join(", ")}, which this game does not have. Move what works on its own from needs to systems`,
    );
  if (Object.keys(a.models).length || a.areas.length || a.creatures) {
    let world = World.parse(spec.world);
    const site = world.site;
    if (!site) throw Error(`${a.id} needs an open world`);
    // A map around an approved core already has them, sometimes worked over.
    const names = Object.keys(a.models);
    const there = names.filter((k) => site.models?.[k]);
    const clash = there.find(
      (k) => JSON.stringify(site.models?.[k]) !== JSON.stringify(a.models[k]),
    );
    if (clash && !(names.length > 2 && there.length === names.length))
      throw Error(`Model name ${clash} is taken`);
    let models = { ...a.models, ...site.models };
    // A map that was drawn for this ability already has its places.
    a.areas = a.areas.filter(
      (area) =>
        !Array.from({ length: area.copies }, (_, i) =>
          area.copies > 1 ? area.id + (i + 1) : area.id,
        ).every((id) =>
          world.rooms.some((r) => r.id === id && r.area?.role === area.role),
        ),
    );
    if (a.creatures) {
      const use = a.systems.find((s) => s.id === "economy/collection");
      if (!use || has("economy/collection"))
        throw Error(
          "creatures belong to an ability that adds economy/collection",
        );
      const finds = planFinds("land", world.seed ?? 1, dice, a.creatures.zones);
      models = { ...models, ...finds.models };
      use.config = { ...use.config, kinds: finds.kinds };
    }
    world = World.parse({ ...world, site: { ...site, models } });
    for (const area of a.areas)
      for (const p of area.set ?? []) {
        if (!models[p.model])
          throw Error(`Area ${area.id} uses the unknown model ${p.model}`);
        const shape = Area.parse({
          role: area.role,
          width: area.width,
          depth: area.depth,
          count: area.count,
          turn: 0,
        });
        const hit = blocks(models[p.model], shape, p);
        if (hit)
          throw Error(
            `Area ${area.id}: ${p.model} at ${p.at} blocks ${hit}, move or shrink it`,
          );
      }
    spec.world = placeAreas(world, a.areas);
  }
  for (const s of a.systems) if (!has(s.id)) spec.systems.push(s);
  const names = new Set((spec.custom ?? []).map((m) => m.name));
  for (const m of a.modules)
    if (names.has(m.name)) throw Error(`Module name ${m.name} is taken`);
  spec.custom = [
    ...(spec.custom ?? []),
    ...a.modules.map((m) =>
      Object.keys(config).length ? { ...m, config } : m,
    ),
  ];
  spec.scenarios = [...(spec.scenarios ?? []), ...a.scenarios];
}
