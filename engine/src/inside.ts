/**
 * Everything that looks usable is usable. The engine lists doors, switches,
 * phones, seats, vehicles and houses of a drawn world by their names and holds
 * each against what the game does with it. What nobody wired gets an answer of
 * its own (world/handles), and what cannot get one is named.
 */
import { z } from "zod";
import { thingAt } from "./detail.ts";
import type { Edit } from "./edits.ts";
import type { GameSpec } from "./spec.ts";

type Kind =
  | "door"
  | "switch"
  | "call"
  | "store"
  | "seat"
  | "paper"
  | "vehicle"
  | "house";
/** Last word of a name decides: a DoorLamp is a lamp. */
const kinds: [Kind, RegExp][] = [
  ["door", /^(?:door|doors|gate|hatch|shutter|trapdoor|tür|tor)$/],
  [
    "switch",
    /^(?:switch|lever|button|valve|crank|fuse|fusebox|breaker|console|dial|tap|faucet|wheelvalve|terminal|computer|laptop|keyboard|machine)$/,
  ],
  [
    "call",
    /^(?:phone|telephone|booth|radio|bell|intercom|jukebox|tv|television|gramophone|recorder|walkie|megaphone|alarm|clockradio)$/,
  ],
  [
    "store",
    /^(?:drawer|drawers|cabinet|cupboard|wardrobe|locker|fridge|refrigerator|chest|safe|oven|closet|mailbox|toolbox|suitcase|cooler|dresser)$/,
  ],
  ["seat", /^(?:chair|stool|bench|sofa|armchair|couch|seat|hammock|swing)$/],
  [
    "paper",
    /^(?:note|diary|logbook|notebook|newspaper|chart|menucard|postcard|receipt)$/,
  ],
  [
    "vehicle",
    /^(?:plane|biplane|jet|aircraft|airplane|helicopter|car|van|truck|bus|taxi|cab|boat|ship|kayak|train|tram|tractor|submarine|rocket|ufo|sedan|jeep|scooter|motorbike|bicycle|ambulance)$/,
  ],
  [
    "house",
    /^(?:house|cabin|hut|cottage|hotel|motel|diner|villa|shed|garage|hangar|barn|mansion|castle|school|hospital|shop|store|kiosk|station)$/,
  ],
];
/** Only a picture, a far backdrop or openly out of use. */
const scenery =
  /^(?:far|mini|toy|model|painted|poster|sign|broken|wrecked|burnt|ruined|boarded|collapsed|sunken|silhouette|doll|skyline|backdrop|distant)/;
const wordsOf = (name: string) =>
  name
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/[\d_]+/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 1);
/** Endings that say how it is made, not what it is. */
const loose =
  /^(?:open|shut|old|big|small|red|blue|green|white|black|left|right|easy|medium|hard|wooden|metal|with.*)$/;
export function kindOf(name: string): Kind | undefined {
  const w = wordsOf(name);
  if (scenery.test(w[0] ?? "")) return;
  const named = w.filter((x) => !loose.test(x));
  const main = named.at(-1) ?? "";
  // Nobody sits down on a workbench, it has a drawer and tools on it.
  if (
    main === "bench" &&
    /^(?:work|tool|lab|test|saw|planing)$/.test(named.at(-2) ?? "")
  )
    return "store";
  if (main === "workbench") return "store";
  return kinds.find(([, r]) => r.test(main))?.[0];
}

type Placed = {
  model: string;
  at: [number, number];
  y?: number;
  scale?: number;
};
export type Usable = {
  model: string;
  kind: Kind;
  area: string;
  /** How many of them stand in the world. */
  count: number;
  /** What the game does with it, empty if nothing. */
  use: string;
};
/** Whatever stands higher than eyes is decoration, nobody gets a hand on it. */
const reach = { spot: 4.5, high: 5.5 };
const answersOf = (spec: GameSpec) =>
  (spec.systems.find((s) => s.id === "world/handles")?.config?.things ??
    []) as { model: string; act: string }[];

/** Every usable looking thing people can walk up to, and what it is for. */
export function usables(spec: GameSpec): Usable[] {
  const site = spec.world?.site;
  if (!site) return [];
  const rooms = spec.world!.rooms;
  // Everything the game says apart from its drawing.
  const told = JSON.stringify([
    spec.systems.filter((s) => s.id !== "world/handles").map((s) => s.config),
    spec.custom.map((c) => [c.config ?? {}, c.source]),
    spec.scenarios ?? [],
  ]);
  const named = (word: string) =>
    new RegExp(
      `(?<![A-Za-z0-9])${word.replace(/\W/g, "\\$&")}(?![A-Za-z0-9])`,
    ).test(told);
  const answers = answersOf(spec);
  const stall = spec.systems.some((s) => s.id === "economy/shop");
  const out = new Map<string, Usable>();
  for (const r of rooms) {
    if (!r.area) continue;
    const spots = Object.entries({
      ...((r.area.spots ?? {}) as Record<string, number[]>),
      ...((r.area.building?.spots ?? {}) as Record<string, number[]>),
    }).filter(([name]) => named(name) || named("Spot_" + name));
    for (const p of (r.area.set ?? []) as Placed[]) {
      const kind = kindOf(p.model);
      if (!kind) continue;
      // The seat of a chair for giants hangs above everybody as well.
      const low = lowOf(site.models?.[p.model] ?? []) * (p.scale ?? 1);
      if ((p.y ?? 0) + low > reach.high) continue;
      // An arch without wings is a way through, there is nothing to open.
      if (kind === "door" && openWay(site.models?.[p.model] ?? [])) continue;
      const size = reachOf(site.models?.[p.model] ?? []) * (p.scale ?? 1);
      const answer = answers.find((a) => a.model === p.model);
      const large = ["vehicle", "house", "door"].includes(kind);
      const spot = spots.find(([name, at]) =>
        large
          ? Math.hypot(at[0] - p.at[0], at[1] - p.at[1]) < size + reach.spot
          : // The chair beside the stove is not what one uses at the stove.
            thingAt(spec, r.id, name)?.name === p.model,
      );
      const use = answer
        ? "answers: " + answer.act
        : named(p.model) || (p.model === "Shop" && stall)
          ? "part of the game"
          : spot
            ? "spot " + spot[0]
            : "";
      const known = out.get(p.model);
      if (known) {
        known.count++;
        // One of them that works does not excuse the others, but shows what it is.
        known.use ||= use;
      } else
        out.set(p.model, { model: p.model, kind, area: r.id, count: 1, use });
    }
  }
  return [...out.values()];
}
/** Whether one walks upright through the middle of it. */
export function openWay(lines: string[]): boolean {
  let wide = 0;
  for (const l of lines) {
    const [, at, size, , , turn] = l.split("|");
    const p = at?.split(",").map(Number) ?? [];
    const s = size?.split(",").map(Number) ?? [];
    if (p.length < 3 || s.length < 3) continue;
    // A turned board reaches further to the side, never less than this.
    const yaw = ((Number(turn?.split(",")[1]) || 0) * Math.PI) / 180;
    const half =
      (Math.abs(Math.cos(yaw)) * s[0] + Math.abs(Math.sin(yaw)) * s[2]) / 2;
    wide = Math.max(wide, Math.abs(p[0]) + half);
    if (
      Math.abs(p[0]) - half < 1.5 &&
      p[1] - s[1] / 2 < 6 &&
      p[1] + s[1] / 2 > 0.8
    )
      return false;
  }
  return wide > 3;
}
/** The height at which a model begins. */
function lowOf(lines: string[]): number {
  let low = Infinity;
  for (const l of lines) {
    const [, at, size] = l.split("|");
    const y = Number(at?.split(",")[1]);
    const h = Number(size?.split(",")[1]);
    if (y - h / 2 < low) low = y - h / 2;
  }
  return Number.isFinite(low) ? Math.max(0, low) : 0;
}
/** From the middle of a model to its nearer side. */
function reachOf(lines: string[]): number {
  let [x, z] = [0, 0];
  for (const l of lines) {
    const [, at, size] = l.split("|");
    const p = at?.split(",").map(Number) ?? [];
    const s = size?.split(",").map(Number) ?? [];
    if (p.length < 3 || s.length < 3) continue;
    x = Math.max(x, Math.abs(p[0]) + s[0] / 2);
    z = Math.max(z, Math.abs(p[2]) + s[2] / 2);
  }
  return Math.min(x, z);
}

const says: Record<Kind, string> = {
  door: "looks like a door and does not open, nor does it say why",
  switch: "looks like a switch and nothing happens",
  call: "looks as if somebody could call or listen, and it stays silent",
  store: "looks as if something is inside and cannot be opened",
  seat: "looks like a seat and nobody can sit on it",
  paper: "looks written on and cannot be read",
  vehicle:
    "looks as if one could board it, but has no door, no seat and no instruments",
  house: "is a house one cannot enter, and it does not say why",
};
/** Rooms one can walk into and finds nothing in. */
export function hollow(spec: GameSpec): string[] {
  const out: string[] = [];
  for (const r of spec.world?.rooms ?? []) {
    const b = r.area?.building;
    if (!b) continue;
    const things = (r.area!.set ?? []) as Placed[];
    const hides = (b.hides ?? []) as unknown as { at: number[] }[];
    for (const room of b.rooms) {
      // Stairs and lifts are ways, no rooms.
      if (/stair|lift|elevator|corridor|treppe|flur/i.test(room.id)) continue;
      const [x1, z1, x2, z2] = room.box;
      const area = Math.abs((x2 - x1) * (z2 - z1));
      const inside = [...things, ...hides].filter(
        ({ at }) => at[0] > x1 && at[0] < x2 && at[1] > z1 && at[1] < z2,
      ).length;
      // One thing for a closet, more for a hall.
      const need = Math.min(6, Math.max(1, Math.round(area / 150)));
      if (inside < need)
        out.push(
          `The room ${room.sign ?? room.id} in ${r.id} has ${inside} things in ${Math.round(area)} square studs, at least ${need} belong there. An empty room is a house without a life`,
        );
    }
  }
  return out;
}
/** Vehicles somebody steers without anything before their eyes. */
function blindSeats(spec: GameSpec): string[] {
  const has = (id: string) => spec.systems.some((s) => s.id === id);
  const out: string[] = [];
  if (!has("vehicle/aircraft") && !has("vehicle/car")) return out;
  // The small vehicles of the garage bring door, seat, dials and both views, its
  // own test measures that whoever steers sees out and reads the dials.
  const panel =
    has("vehicle/garage") ||
    has("vehicle/controls") ||
    has("vehicle/deck") ||
    has("vehicle/roadcar") ||
    /ui\/gauges|Gauges|Dial\(|SpeedLabel/.test(
      JSON.stringify(spec.custom.map((c) => c.source)),
    );
  if (!panel)
    out.push(
      "A vehicle is steered without a cockpit: no instruments, no view from the seat. Use vehicle/garage, vehicle/roadcar or vehicle/deck, they bring door, seat, panel and views",
    );
  return out;
}
/** Everything that promises something and keeps nothing, each one by itself. */
/** Steps from a waiting place at which one still sees when it goes. */
const nearby = 45;
/** Waiting places without anything to do. Whoever waits there looks at their phone. */
export function idle(spec: GameSpec): string[] {
  const lobby = spec.systems.find((s) => s.id === "core/departures")?.config as
    | { places?: { spot: string; name: string }[]; invite?: string }
    | undefined;
  if (!lobby?.places?.length || !spec.world?.site) return [];
  const works = new Set(
    usables(spec)
      .filter((u) => u.use)
      .map((u) => u.model),
  );
  // Only the way out of the lobby is no pastime.
  const task = new Set([...lobby.places.map((p) => p.spot), lobby.invite]);
  const { places } = lobby;
  const free = spec.world.rooms.some((r) => {
    const spots = (r.area?.spots ?? {}) as Record<string, number[]>;
    return places.some(({ spot }) => {
      const at = spots[spot];
      if (!at) return false;
      const close = (x: number, z: number) =>
        Math.hypot(x - at[0], z - at[1]) < nearby;
      return ((r.area!.set ?? []) as Placed[]).some(
        (p) =>
          works.has(p.model) &&
          close(p.at[0], p.at[1]) &&
          ![...task].some((name) => {
            const own = name && spots[name];
            return own && Math.hypot(p.at[0] - own[0], p.at[1] - own[1]) < 4;
          }),
      );
    });
  });
  return free
    ? []
    : [
        `Nobody has anything to do while they wait at ${places.map((p) => p.name).join(", ")}: put a thing of this game that can be used within ${nearby} studs`,
      ];
}
export const dead = (spec: GameSpec): string[] => [
  ...usables(spec)
    .filter((u) => !u.use)
    .map((u) => `${u.model} in ${u.area} ${says[u.kind]}`),
  ...hollow(spec),
  ...blindSeats(spec),
  ...idle(spec),
];

// Answers for what belongs to no task ----------------------------------------
const Answer = z.strictObject({
  model: z.string().max(40),
  act: z.enum(["open", "switch", "ring", "sit", "read", "knock", "locked"]),
  verb: z.string().trim().min(2).max(24),
  says: z.array(z.string().trim().min(3).max(90)).max(5),
});
export const Answers = z.strictObject({ things: z.array(Answer).max(60) });
export type Answers = z.infer<typeof Answers>;
export const answersRequest = (
  spec: GameSpec,
  idea: unknown,
  last?: { answer: unknown; findings: string[] },
) => ({
  task: "These things of the map look usable and belong to no task. Give each an answer of its own. It never helps or hinders the game, it tells who lives here and what happened just before.",
  idea,
  things: usables(spec)
    .filter((u) => !u.use)
    .map(({ model, kind, area, count }) => ({
      model,
      looks: kind,
      area,
      count,
    })),
  rules: [
    "Every thing of the list once, by its model.",
    "says: what one finds, hears or reads, in the language and voice of this game. Concrete and short, one small story, the second line goes further than the first. Empty for a seat that needs no word.",
    "locked needs a reason somebody in this world would give. A vehicle or house that stays shut says whose it is or why.",
    "Never the same line twice, nothing about controls, no hint that is needed to win.",
    "In a fearful game the lines are quiet and leave a question.",
  ],
  ...(last ?? {}),
  schema: z.toJSONSchema(Answers, { io: "input" }),
});
export function reviewAnswers(answer: unknown, spec: GameSpec) {
  const parsed = Answers.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 10)
        .map((i) => i.path.join(".") + ": " + i.message),
    };
  const { things } = parsed.data;
  const want = usables(spec).filter((u) => !u.use);
  const findings: string[] = [];
  for (const u of want) {
    const mine = things.filter((t) => t.model === u.model);
    if (mine.length !== 1)
      findings.push(
        `${u.model}: ${mine.length ? "answered twice" : "no answer"}`,
      );
    else if (
      !mine[0].says.length &&
      mine[0].act !== "sit" &&
      mine[0].act !== "switch"
    )
      findings.push(
        `${u.model}: says nothing, so nobody knows that it answered`,
      );
    else if (
      ["vehicle", "house"].includes(u.kind) &&
      !["locked", "knock"].includes(mine[0].act)
    )
      findings.push(
        `${u.model}: one cannot really go in, so act is locked or knock with a reason`,
      );
  }
  for (const t of things)
    if (!want.some((u) => u.model === t.model))
      findings.push(`${t.model}: not on the list`);
  const lines = things.flatMap((t) => t.says.map((s) => s.toLowerCase()));
  const twice = lines.find((s, i) => lines.indexOf(s) !== i);
  if (twice) findings.push(`"${twice}" is said twice`);
  return { findings, answers: parsed.data };
}
/** Puts the answers into the game. What was there stays. */
export function answering<
  T extends { systems: { id: string; config?: Record<string, unknown> }[] },
>(spec: T, { things }: Answers): T {
  if (!things.length) return spec;
  const systems = [...spec.systems];
  const add = (id: string, config: Record<string, unknown> = {}) => {
    if (!systems.some((s) => s.id === id)) systems.push({ id, config });
  };
  for (const id of ["world/triggers", "ui/notify", "fx/feel"]) add(id);
  const at = systems.findIndex((s) => s.id === "world/handles");
  const old =
    at < 0 ? [] : ((systems[at].config?.things ?? []) as Answers["things"]);
  const all = [
    ...old,
    ...things.filter((t) => !old.some((o) => o.model === t.model)),
  ];
  const next = {
    id: "world/handles",
    config: { ...(at < 0 ? {} : systems[at].config), things: all },
  };
  if (at < 0) systems.push(next);
  else systems[at] = next;
  return { ...spec, systems };
}

/** Asks whoever knows this world. What was answered before stays. */
export async function enliven<T extends GameSpec>(
  spec: T,
  idea: unknown,
  ask: (data: unknown) => Promise<unknown>,
  before: Answers = { things: [] },
): Promise<{ spec: T; answers: Answers }> {
  const stands = new Set(usables(spec).map((u) => u.model));
  const kept = { things: before.things.filter((t) => stands.has(t.model)) };
  const now = answering(spec, kept);
  if (!usables(now).some((u) => !u.use)) return { spec: now, answers: kept };
  let last: { answer: unknown; findings: string[] } | undefined;
  for (let i = 0; i < 3; i++) {
    const answer = await ask(answersRequest(now, idea, last));
    const { findings, answers } = reviewAnswers(answer, now);
    if (!findings.length) {
      const all = { things: [...kept.things, ...answers!.things] };
      return { spec: answering(spec, all), answers: all };
    }
    last = { answer, findings: findings.slice(0, 12) };
  }
  // Then the check names what stays silent, nothing is made up here.
  return { spec: now, answers: kept };
}

/** The same as small changes, for a game that is changed version by version. */
export function handlesEdits(spec: GameSpec, answers: Answers): Edit[] {
  const next = answering(spec, answers);
  if (next === spec) return [];
  return next.systems.flatMap((s): Edit[] => {
    const old = spec.systems.find((o) => o.id === s.id);
    const what = s.id === "world/handles" ? "Everything answers" : s.id;
    if (!old) return [{ at: ["systems"], what, add: s }];
    return s.id === "world/handles"
      ? [
          {
            at: ["systems", s.id, "config", "things"],
            what,
            set: s.config?.things,
          },
        ]
      : [];
  });
}
