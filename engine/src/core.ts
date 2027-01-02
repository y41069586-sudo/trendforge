/**
 * The core comes first: one small place, one thing to do, everything it takes
 * to make that feel good. Once the customer approved it, the rest of the game
 * is built around it and the engine puts every approved part back in place, so
 * nobody has to hope that it survived.
 */
import { isDeepStrictEqual } from "node:util";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Kept } from "./abilities.ts";
import type { Blueprint } from "./blueprint.ts";
import {
  digestOf,
  historyOf,
  openGame,
  remember,
  saveGame,
  specOf,
  type Game,
} from "./changes.ts";
import { broken, spell, valueAt, type At } from "./edits.ts";
import { Numbers } from "./pace.ts";
import { areaCenter } from "./site.ts";
import { GameSpec, parseSpec } from "./spec.ts";
import { StyleSheet } from "./stylesheet.ts";

/** What a core has to show. The rest of the concept waits for the build-out. */
export const coreHeart = ["core", "special", "skill"];
const size = { areas: 3, wide: 480 };
const later =
  /^(?:economy\/(?:shop|trade|rewards|passes)|player\/perks|core\/events|camera\/sequence|ui\/menu)$/;

export const coreRules = [
  "This is only the core of the game: one small place and the one thing players do again and again. The customer plays it before anything else is built.",
  "Everything that makes this one action feel good belongs in: the body moves, one hears it, the camera answers, a number or a word says how well it went. Describe all four in feedback.",
  "No shop, no goods, no daily gifts, no events, no codes, no menu, no opening flight, no second activity.",
  `At most ${size.areas} areas, together at most ${size.wide} studs across. Draw them as well as the finished game deserves, they stay.`,
  'One scenario is called "First seconds": the first person in it joins and plays the action the game is about within ten seconds, no walking there first. Strangers see exactly these ten seconds and have to say what one does and why.',
  "Serve core, special and skill, and the look of the concept. Every other point may wait, the engine notes it as open.",
  "Write the mechanic so that it can grow later: what the full game adds comes as new values, not as another version of it.",
];
export const growRules = [
  "The customer played the core and approved it. Build the rest of the game around it. The engine puts every part of core back exactly as it is, so do not plan to change it.",
  "Take over every system, ability and area of the core with its values. Add systems, areas, abilities, extras, goals and what is sold. Values the core did not set may be set now. A list of the core may get longer at its end, such as one more machine or one more place on a round, what it has already stays, only a field its rows left out may be set.",
  "What a core begins with in the middle of things is yours to set: the whole game begins on the ground in front of it. For vehicle/deck that is aloft, home, board, distance and goals, for world/passing the legs. An area of the core that had the role start may become a place on the way.",
  "With story/chapters the story says what to do next and the mechanic of the core is told lead 0 by the engine. A step of kind wait listens to it: system custom/<name of its server module>, signal, and only for one thing of it. A missing ability names its server module like its id (long-grips is LongGrips) and says Done with the spot.",
];

/** Everything the blueprint of a core gets wrong. */
export function reviewCore(b: Blueprint): string[] {
  const findings: string[] = [];
  if (b.extras.length)
    findings.push(
      `core: ${b.extras.map((e) => e.what).join(", ")} belong to the build-out`,
    );
  if (b.monetization.gamePasses.length || b.monetization.products.length)
    findings.push("core: nothing is sold yet");
  const early = b.systems.map((s) => s.id).filter((id) => later.test(id));
  if (early.length)
    findings.push(`core: ${early.join(", ")} belong to the build-out`);
  if (!b.feedback)
    findings.push(
      "core: feedback is missing, say how body, sound, camera and numbers answer the action",
    );
  const feel = b.systems.find((s) => s.id === "fx/feel");
  if (!feel) findings.push("core: without fx/feel nobody hears or feels it");
  else if (feel.config.camera === 0)
    findings.push("core: the camera does not react (fx/feel.camera is 0)");
  if (!b.systems.some((s) => ["ui/hud", "ui/notify"].includes(s.id)))
    findings.push(
      "core: no ui/hud or ui/notify, nobody reads how well it went",
    );
  return findings;
}
/** A core is small. Whether it is fun shows on a small place as well. */
export function reviewPlace(spec: GameSpec): string[] {
  const rooms = (spec.world?.rooms ?? []).filter((r) => r.area);
  const site = spec.world?.site;
  if (!site) return [];
  const findings: string[] = [];
  if (rooms.length > size.areas)
    findings.push(`core: ${rooms.length} areas, at most ${size.areas}`);
  for (const [axis, side] of [
    [0, "width"],
    [2, "depth"],
  ] as const) {
    const ends = rooms.flatMap((r) => {
      const c = areaCenter(site, r)[axis];
      return [c - r.area![side] / 2, c + r.area![side] / 2];
    });
    const wide = Math.max(...ends) - Math.min(...ends);
    if (wide > size.wide)
      findings.push(
        `core: ${Math.round(wide)} studs from end to end, at most ${size.wide}`,
      );
  }
  return findings;
}

/** An approved core: the plan it was built from and the game as it is now. */
export type Core = {
  blueprint: Blueprint;
  spec: GameSpec;
  /** The page it was made from, the rest of the game keeps to it. */
  sheet?: StyleSheet;
  /** The map in the short words it was drawn with. */
  world?: unknown;
  /** Its own mechanic, another machine has never seen it. */
  learned?: Kept;
  /** Addresses of everything that stays. */
  at: At[];
};
/** Left empty for now, so the build-out may fill it. */
const bare = (v: unknown) => v === "" || (Array.isArray(v) && !v.length);
/** The parts of a game that make its core: code with its values, places, what was set. */
export function corePlaces(
  b: Blueprint | undefined,
  spec: GameSpec,
  changed: At[] = [],
): At[] {
  const site = spec.world?.site;
  const used = new Set([
    ...(spec.world?.rooms ?? []).flatMap((r) =>
      (r.area?.set ?? []).map((s) => s.model),
    ),
    ...(site?.sky ?? []).map((s) => s.model),
    ...(site?.scatter ?? []),
  ]);
  // Models the code asks for by name stand in no area.
  const words = JSON.stringify(
    spec.custom.map((m) => [m.config ?? {}, m.source]),
  );
  // Without a blueprint nobody knows what was chosen, so everything set counts.
  const tuned =
    b &&
    new Set(
      [...b.use.map((u) => u.tune), ...b.missing.map((m) => m.tune)].flatMap(
        (t) => Object.keys(t),
      ),
    );
  const set = (b?.systems ?? spec.systems).filter((s) => !later.test(s.id));
  const at: At[] = [
    ...spec.custom.flatMap((m): At[] => [
      ["custom", m.name, "source"],
      ...Object.keys(m.config ?? {})
        .filter((k) => !tuned || tuned.has(k))
        .map((k): At => ["custom", m.name, "config", k]),
    ]),
    ...set.flatMap((s) =>
      Object.keys(s.config).map((k): At => ["systems", s.id, "config", k]),
    ),
    ...(spec.world?.rooms ?? [])
      .filter((r) => r.area)
      .map((r): At => ["world", "rooms", r.id, "area"]),
    ...Object.keys(site?.models ?? {})
      .filter((k) => used.has(k) || new RegExp(`\\b${k}\\b`).test(words))
      .map((k): At => ["world", "site", "models", k]),
    ...(spec.scenarios ?? []).map((s): At => ["scenarios", s.name]),
    ...changed,
  ];
  const seen = new Set<string>();
  return at.filter((a) => {
    const key = JSON.stringify(a);
    const value = valueAt(spec, a);
    if (seen.has(key) || value === undefined || bare(value)) return false;
    seen.add(key);
    return true;
  });
}
type Area = NonNullable<
  NonNullable<GameSpec["world"]>["rooms"][number]["area"]
>;
/** Pieces of the fence that may make room for a way out. */
const gap = 8;
/** Studs around every spot of the core that nothing new stands on. */
const free = 3.5;
/**
 * A place that was played stays as it is, but not walled in: at its edge a few
 * pieces give way to a gate, and further on it gets the spots a way out needs.
 * A game in one single room grows inside of it, clear of where people stood.
 */
function opened(was: Area, now: Area): Area {
  const rooms = was.building?.rooms.map((r) => r.box) ?? [];
  const [w, d] = [was.width / 2, was.depth / 2];
  const box = rooms.length
    ? [
        Math.min(...rooms.map((b) => Math.min(b[0], b[2]))),
        Math.min(...rooms.map((b) => Math.min(b[1], b[3]))),
        Math.max(...rooms.map((b) => Math.max(b[0], b[2]))),
        Math.max(...rooms.map((b) => Math.max(b[1], b[3]))),
      ]
    : [-w, -d, w, d];
  const edge = ({ at: [x, z] }: { at: number[] }) =>
    Math.min(x - box[0], z - box[1], box[2] - x, box[3] - z) < 5;
  const taken = Object.values({ ...was.spots, ...was.building?.spots });
  const clear = ({ at: [x, z], y }: { at: number[]; y?: number }) =>
    // Without spots nobody knows where people stood. High up nobody stands.
    taken.length > 0 &&
    ((y ?? 0) > 8 || taken.every(([a, b]) => Math.hypot(x - a, z - b) >= free));
  const key = (p: unknown) => JSON.stringify(p);
  const [had, has] = [was.set ?? [], now.set ?? []].map(
    (list) => new Set(list.map(key)),
  );
  const gone = (was.set ?? []).filter((p) => !has.has(key(p)));
  const open = gone.length <= gap && gone.every(edge);
  const set = [
    ...(was.set ?? []).filter((p) => !open || has.has(key(p))),
    ...(now.set ?? []).filter((p) => !had.has(key(p)) && (edge(p) || clear(p))),
  ];
  return {
    ...was,
    // Where people began may become a place on the way, the whole game begins elsewhere.
    ...(was.role === "start" ? { role: now.role } : {}),
    // Ground of the whole game may touch its edge.
    ...(now.adjoins ? { adjoins: true } : {}),
    ...(was.set ? { set } : {}),
    ...(was.spots ? { spots: { ...now.spots, ...was.spots } } : {}),
    ...(was.building
      ? {
          building: {
            ...was.building,
            spots: { ...now.building?.spots, ...was.building.spots },
          },
        }
      : {}),
  };
}
/**
 * How long a flight is, where it starts and ends and what lies below belongs to the
 * way around a core, not to how it feels: a core begins in the middle of things, the
 * whole game on the ground in front of it.
 */
const frame: Record<string, string[]> = {
  "vehicle/deck": ["aloft", "home", "board", "distance", "goals"],
  "world/passing": ["legs"],
};
/** What the core began with and the whole game does not, for the scenarios of the core. */
function began(core: GameSpec, now: GameSpec) {
  const from: Record<string, Record<string, unknown>> = {};
  for (const [id, keys] of Object.entries(frame))
    for (const key of keys) {
      const at = ["systems", id, "config", key];
      const [was, is] = [valueAt(core, at), valueAt(now, at)];
      if (
        was !== undefined &&
        is !== undefined &&
        JSON.stringify(was) !== JSON.stringify(is)
      )
        (from[id] ??= {})[key] = was;
    }
  return Object.keys(from).length ? from : undefined;
}
/**
 * What an approved value may become in the whole game. A list grows, a third
 * machine joins the two, but nobody touches the ones that were played. And once
 * a story tells people what to do, the mechanic no longer does.
 */
function grown(
  at: At,
  value: unknown,
  now: unknown,
  spec: GameSpec,
  core: GameSpec,
): unknown {
  if (at[0] === "scenarios" && at.length === 2) {
    const from = began(core, spec);
    return from ? { ...(value as object), from } : value;
  }
  if (at[0] === "world" && at[1] === "rooms" && at[3] === "area" && now)
    return opened(value as Area, now as Area);
  if (at.length !== 4 || at[2] !== "config") return value;
  if (
    at[0] === "systems" &&
    now !== undefined &&
    frame[String(at[1])]?.includes(String(at[3]))
  )
    return now;
  if (
    at[0] === "custom" &&
    at[3] === "lead" &&
    spec.systems.some((s) => s.id === "story/chapters")
  )
    return 0;
  if (!Array.isArray(value) || !Array.isArray(now)) return value;
  // A row that was played keeps every value it had. A field the core left out may be
  // set now, such as the line of the checklist a switch belongs to.
  const row = (was: unknown, is: unknown) =>
    was &&
    is &&
    typeof was === "object" &&
    typeof is === "object" &&
    Object.entries(was).every(
      ([k, v]) =>
        JSON.stringify(v) ===
        JSON.stringify((is as Record<string, unknown>)[k]),
    )
      ? is
      : was;
  return [
    ...(value as unknown[]).map((was, i) => row(was, (now as unknown[])[i])),
    ...(now as unknown[]).slice(value.length),
  ];
}
/** Puts the approved parts into a game built on top of them. */
export function graft(spec: GameSpec, core: Core): GameSpec {
  const next = structuredClone(spec) as unknown as Record<string, unknown>;
  for (const at of core.at) {
    const before = valueAt(core.spec, at);
    if (before === undefined) continue;
    const value = grown(at, before, valueAt(spec, at), spec, core.spec);
    let here = next as Record<string, unknown> | unknown[];
    let there: unknown = core.spec;
    for (const [i, step] of at.entries()) {
      const row: unknown = valueAt(there, [step]);
      const last = i === at.length - 1;
      if (Array.isArray(here)) {
        const known = valueAt(here, [step]);
        if (known === undefined) {
          // A row the new game lost joins again as a whole.
          here.push(structuredClone(row));
          break;
        }
        if (last) {
          here[here.indexOf(known)] = structuredClone(value);
          break;
        }
        here = known as Record<string, unknown>;
      } else {
        if (last) {
          here[step] = structuredClone(value);
          break;
        }
        here = (here[step] ??= Array.isArray(row) ? [] : {}) as Record<
          string,
          unknown
        >;
      }
      there = row;
    }
  }
  return parseSpec(next);
}
/** What the level builder is told when the first areas stand already. */
export const aroundCore = (core: Core) => {
  const rooms = core.at.flatMap((a) =>
    a[0] === "world" && a[1] === "rooms" ? [String(a[2])] : [],
  );
  return `This is the approved core. Add everything else of ground.draw with change. ${rooms.join(", ")} and their models stay as they are, new areas stand around them. Only their edge may open: remove up to ${gap} pieces of fence there, put a gate or an arch in, and add spots. New pieces may join set of an approved place, ${free} studs away from each of its spots. Send set then as the old list plus the new pieces, and spots likewise.`;
};
/** What the blueprint of the whole game must not leave out. */
export function reviewGrown(b: Blueprint, core: Core): string[] {
  const has = new Set(b.systems.map((s) => s.id));
  const lost = core.blueprint.systems
    .map((s) => s.id)
    .filter((id) => !has.has(id));
  const abilities = [
    ...core.blueprint.use.map((u) => u.id),
    ...core.blueprint.missing.map((m) => m.id),
  ].filter((id) => !b.use.some((u) => u.id === id));
  return [
    ...(lost.length
      ? [`The approved core has ${lost.join(", ")}, the game lost it`]
      : []),
    ...(abilities.length
      ? [`use: the approved core is played with ${abilities.join(", ")}`]
      : []),
  ];
}
/** The order of fields and fields without a value say nothing. */
const plain = (v: unknown): unknown =>
  v === undefined ? v : (JSON.parse(JSON.stringify(v)) as unknown);
export const lostFrom = (core: Core, spec: GameSpec) =>
  broken({ what: "core", at: core.at }, core.spec, spec)
    .filter((at) => {
      const now = valueAt(spec, at);
      const may = grown(at, valueAt(core.spec, at), now, spec, core.spec);
      return !isDeepStrictEqual(plain(may), plain(now));
    })
    .map((at) => "The approved core changed at " + spell(at));

export const read = (folder: string, file: string): unknown =>
  existsSync(join(folder, file))
    ? JSON.parse(readFileSync(join(folder, file), "utf8"))
    : undefined;
/** Everything a customer changed on the way belongs to what they approved. */
export function approveCore(game: Game, spec: GameSpec, b?: Blueprint): Game {
  const changed = historyOf(game).flatMap((v) =>
    (v.edits ?? []).map((e) => e.at),
  );
  return remember(
    // Approved again after more changes, the new state counts.
    { ...game, kept: game.kept.filter((k) => !k.core) },
    spec,
    [
      {
        what: game.language === "de" ? "Der Kern" : "The core",
        at: corePlaces(b, spec, changed),
      },
    ],
    true,
  );
}
/** The style sheet a game was made from, older ones have none. */
export function sheetOf(folder: string): { sheet?: StyleSheet } {
  const { data } = StyleSheet.safeParse(read(folder, "stylesheet.json"));
  return data ? { sheet: data } : {};
}
/**
 * Whoever ordered a whole game with one sentence is not asked in between: the
 * gate stands in for them. A shut one approves nothing.
 */
export function passCore(folder: string): Core {
  const gate = read(folder, "gate.json") as { open?: boolean } | undefined;
  if (!gate?.open) throw Error("This core did not pass the gate");
  const game = openGame(folder);
  saveGame(
    folder,
    approveCore(
      game,
      specOf(folder, game),
      read(folder, "blueprint.json") as Blueprint | undefined,
    ),
  );
  return coreOf(folder);
}
/** The approved core of a folder, as the build-out takes it. */
export function coreOf(folder: string): Core {
  const game = openGame(folder);
  const kept = game.kept.find((k) => k.core);
  if (!kept)
    throw Error(
      "Dieser Kern ist noch nicht freigegeben. Erst: npm run change -- <Ordner> --approve",
    );
  const spec = specOf(folder, game);
  return {
    blueprint: read(folder, "blueprint.json") as Blueprint,
    spec,
    ...sheetOf(folder),
    // What was changed on the way stands only in the finished plan.
    world: read(folder, "drawn.json") ?? spec.world,
    learned: read(folder, "abilities.json") as Kept | undefined,
    at: outermost(kept.at),
  };
}
/**
 * What was changed inside an approved place is approved with the place. On its
 * own it would put the old list back over the one that grew.
 */
export const outermost = (all: At[]): At[] =>
  all.filter(
    (at) =>
      !all.some(
        (o) => o.length < at.length && o.every((step, i) => step === at[i]),
      ),
  );
/** The finished game becomes the next version of its core, so one can always go back. */
export function growGame(folder: string, game: Game, build: string): Game {
  const spec = parseSpec(read(build, "spec.json"));
  const lost = lostFrom(coreOf(folder), spec);
  if (lost.length) throw Error(lost.slice(0, 5).join("\n"));
  const n = game.versions.length + 1;
  const base = `spec-${n}.json`;
  writeFileSync(join(folder, base), JSON.stringify(spec, null, 1) + "\n");
  const numbers = Numbers.safeParse(
    (read(build, "blueprint.json") as { numbers?: unknown } | undefined)
      ?.numbers,
  );
  const { open: _, ...rest } = game;
  return {
    ...rest,
    current: n,
    versions: [
      ...game.versions,
      {
        n,
        from: game.current,
        title: game.language === "de" ? "Ausbau" : "Build-out",
        base,
        ...(numbers.success ? { numbers: numbers.data } : {}),
        digest: digestOf(spec),
      },
    ],
  };
}
