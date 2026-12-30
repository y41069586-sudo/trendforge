import type { Recipe } from "./figures.ts";
import { sizeOfModel, type Line } from "./models.ts";
import type { GameSpec } from "./spec.ts";

/**
 * What carries a game must not look like a first try: the car one sits in, the
 * wheel in front of the eyes, the thing a step of the story is about. This finds
 * those things in any game by how close players come to them and measures how
 * worked out they are. It counts, it does not judge taste.
 */
export type Star = {
  name: string;
  /** inside: people sit in it and look around. hands: moves right before the
   * eyes. used: somebody walks up to it and does something with it. */
  close: "inside" | "hands" | "used";
  used: string;
  /** Eyes of whoever sits in it, in studs of the model, the front is -z. */
  eyes?: number[];
};
export const least = {
  inside: { details: 90, tones: 7, ahead: 26 },
  hands: { details: 6, tones: 3 },
  used: { details: 9, tones: 3 },
};
/** Seen from afar or as part of the ground, nobody walks up to it. */
const scenery = ["world/passing", "world/traffic", "world/atmosphere"];

/** Words under which a mechanic of its own names what one rides in. */
const ridden =
  /^(vehicle|car|truck|boat|ship|plane|cart|kart|sled|bike|train|mount)$/i;

type Row = Record<string, unknown>;
type Detail = { at: readonly number[]; tone: string };
type Placed = { model: string; at: number[]; y: number };
const list = (v: unknown) => (Array.isArray(v) ? v : []) as Row[];
const modelsOf = (spec: GameSpec) =>
  (spec.world?.site?.models ?? {}) as Record<string, Line[]>;
const figuresOf = (spec: GameSpec) =>
  (spec.world?.site?.figures ?? {}) as Record<string, Recipe>;
const main = (c: unknown) => String(Array.isArray(c) ? c[0] : (c ?? ""));

/** Everything drawn on a thing: parts, shapes, panes, lines of paint. */
export function detailsOf(spec: GameSpec, name: string): Detail[] {
  const recipe = figuresOf(spec)[name];
  if (!recipe)
    return (modelsOf(spec)[name] ?? []).map((l) => {
      const [, at, , color, material] = l.split("|");
      return { at: at.split(",").map(Number), tone: color + material };
    });
  const out: Detail[] = [];
  for (const p of recipe.pieces)
    for (const s of "mirror" in p && p.mirror ? [1, -1] : [1]) {
      const add = (at: readonly number[] | undefined, tone: string) =>
        out.push({
          at: at ? [at[0] * s, at[1], at[2]] : [0, 0, 0],
          tone: tone + ("material" in p ? (p.material ?? "") : ""),
        });
      if (p.kind === "soft") {
        for (const f of p.shapes)
          add(f.at ?? f.path?.[Math.floor(f.path.length / 2)], main(f.color));
        for (const f of p.paints ?? []) add(f.at, main(f.color));
      } else if (p.kind === "hull") {
        add(p.at, p.color);
        for (const a of p.areas ?? [])
          for (let i = 0; i < (a.count ?? 1) * (a.side === 0 ? 2 : 1); i++)
            add(undefined, main(a.color ?? "open"));
      } else if (p.kind === "person")
        // The kit does face, hands and seams.
        for (let i = 0; i < 60; i++) add([0, 3, 0], "person" + (i % 8));
      else add(p.at, main("color" in p ? p.color : p.kind));
    }
  return out;
}

/** What the map placed where a step of the story happens. */
export function thingAt(spec: GameSpec, area: string, spot: string) {
  const rooms = spec.world?.rooms ?? [];
  // A house keeps its own spots.
  const at = (r: (typeof rooms)[number]) =>
    ((r.area?.building?.spots ?? {}) as Record<string, number[]>)[spot] ??
    ((r.area?.spots ?? {}) as Record<string, number[]>)[spot];
  const room = rooms.find((r) => r.id === area && at(r)) ?? rooms.find(at);
  const here = room && at(room);
  if (!here) return;
  const models = modelsOf(spec);
  let best:
    | { name: string; far: number; side: number; flat: boolean }
    | undefined;
  for (const p of (room.area?.set ?? []) as Placed[]) {
    const lines = models[p.model];
    if (!lines) continue;
    const { wide, high, deep } = sizeOfModel(lines);
    // A wall or a whole hall is no thing one uses.
    if (Math.max(wide, deep) > 14 || high > 14) continue;
    const far =
      Math.hypot(p.at[0] - here[0], p.at[1] - here[1]) -
      Math.min(wide, deep) / 2;
    // Boards and rails on the ground only count where nothing stands on them.
    const flat = high < 1;
    if (
      far < 3.5 &&
      (!best || (flat === best.flat ? far < best.far : best.flat))
    )
      best = {
        name: p.model,
        flat,
        far,
        // Degrees to the right of where the spot itself looks.
        side: Math.round(
          (Math.atan2(p.at[0] - here[0], here[1] - p.at[1]) * 180) / Math.PI -
            (here[3] ?? 0),
        ),
      };
  }
  return best;
}

/** How often every model stands somewhere, wardrobes to hide in included. */
export function countOf(spec: GameSpec): Map<string, number> {
  const out = new Map<string, number>();
  for (const { area } of spec.world?.rooms ?? [])
    for (const { model } of [
      ...((area?.set ?? []) as { model: string }[]),
      ...(area?.building?.hides ?? []),
    ])
      out.set(model, (out.get(model) ?? 0) + 1);
  return out;
}

/** The things of a game players come close to, whatever kind of game it is. */
export function starsOf(spec: GameSpec): Star[] {
  const models = modelsOf(spec);
  const out = new Map<string, Star>();
  const add = (s: Star) => {
    if (models[s.name] && !out.has(s.name)) out.set(s.name, s);
  };
  for (const s of spec.systems) {
    const c = (s.config ?? {}) as Row;
    if (s.id !== "vehicle/roadcar") continue;
    const seat = list(c.seats)[0] as unknown as number[] | undefined;
    const eyes = seat && [seat[0], seat[1] + Number(c.eyes ?? 2.2), seat[2]];
    for (const car of list(c.cars))
      add({
        name: String(car.model ?? ""),
        close: "inside",
        used: `players sit in it and drive: ${String(car.name ?? "a car")}`,
        eyes,
      });
    add({
      name: String(c.steering ?? ""),
      close: "hands",
      used: "turns right before the eyes of whoever drives",
    });
  }
  const search = (v: unknown, from: string, key: string, words: string) => {
    if (typeof v === "string") {
      if (/^(model|placed|figure|tool|carry)$/.test(key))
        add({ name: v, close: "used", used: [from, words].join(": ") });
    } else if (Array.isArray(v)) v.forEach((x) => search(x, from, key, words));
    else if (v && typeof v === "object") {
      const o = v as Row;
      const said = String(o.text ?? o.name ?? words);
      // A needle is one stroke, the dial around it belongs to the vehicle.
      for (const [k, x] of Object.entries(o))
        if (k !== "needles") search(x, from, k, said);
    }
  };
  for (const s of spec.systems)
    if (!scenery.includes(s.id)) search(s.config, s.id, "", "");
  // Whatever a mechanic of its own names is what the game is about.
  for (const m of spec.custom)
    for (const [key, v] of Object.entries(m.config ?? {}))
      for (const name of [v].flat())
        if (typeof name === "string" && models[name]) {
          const { wide, high, deep } = sizeOfModel(models[name]);
          // Houses along a way are looked at with the place, not alone.
          if (Math.max(wide, high, deep) > 24) continue;
          const drives = ridden.test(key);
          add({
            name,
            close: drives ? "inside" : "used",
            used: drives
              ? "players sit in it and drive all the time, seen from behind and above"
              : `${m.name} uses it as ${key}: ${m.purpose}`,
          });
        }
  for (const s of spec.systems)
    if (s.id === "story/chapters")
      for (const c of list((s.config as Row).chapters))
        for (const step of list(c.steps))
          for (const spot of list(step.spots) as unknown as string[]) {
            const thing = thingAt(spec, String(c.area ?? ""), spot);
            if (thing && !thing.flat)
              add({
                name: thing.name,
                close: "used",
                used: `players stand at it: ${String(step.text ?? "")}`,
              });
          }
  return [...out.values()];
}

const tones = (all: Detail[]) => new Set(all.map((d) => d.tone)).size;
/** The field somebody looks at from a seat: what is in reach before the eyes. */
const before = (all: Detail[], eyes: readonly number[]) =>
  all.filter(({ at }) => {
    const [x, y, z] = at.map((v, i) => v - eyes[i]);
    return Math.abs(x) < 3.4 && y > -2.5 && y < 1.6 && z < -0.4 && z > -3.8;
  });
/** What one thing still lacks, empty if it is worked out. */
export function lacks(spec: GameSpec, star: Star): string[] {
  const all = detailsOf(spec, star.name);
  const need = least[star.close];
  const out: string[] = [];
  const recipe = figuresOf(spec)[star.name];
  if (star.close !== "used" && !recipe)
    out.push(
      "it is put together from plain blocks, sculpt it: round where the real one is round",
    );
  if (all.length < need.details)
    out.push(
      `it has ${all.length} details, at least ${need.details} belong to it`,
    );
  if (tones(all) < need.tones)
    out.push(
      `it has ${tones(all)} colours and materials, ${need.tones} or more tell its parts apart`,
    );
  if (star.eyes) {
    const seen = before(all, star.eyes).length;
    if (seen < least.inside.ahead)
      out.push(
        `whoever sits in it sees ${seen} details in front, ${least.inside.ahead} or more belong there: dials with marks and needles, switches, vents, mirror`,
      );
  }
  return out;
}
/**
 * A hull bent out of many thin plates that lean a little further each, all the
 * way around: round like the real one, no box. Upright plates stay plain.
 */
export function vaulted(lines: readonly string[] = []): boolean {
  const leans = new Set<number>();
  for (const line of lines) {
    const [form, , size, , , tilt] = line.split("|");
    if (form !== "box" || !tilt) continue;
    if (Math.min(...size.split(",").map(Number)) > 0.6) continue;
    const roll = Number(tilt.split(",")[2]);
    leans.add(Math.round((((roll % 360) + 360) % 360) / 15));
  }
  return leans.size >= 10;
}

/** What stands on board of a vehicle one sits in and is still made of blocks. */
export function plainInside(spec: GameSpec): string[] {
  const c = spec.systems.find((s) => s.id === "vehicle/deck")?.config;
  if (c?.view !== "inside") return [];
  const area = spec.world?.rooms.find((r) => r.id === c.deck)?.area;
  const figures = figuresOf(spec);
  return [
    ...new Set(((area?.set ?? []) as Placed[]).map((p) => p.model)),
  ].filter((m) => {
    const lines = spec.world?.site?.models?.[m] as Line[] | undefined;
    // Prints and stains on the floor are no furniture.
    return !figures[m] && !vaulted(lines) && !(lines && lying(lines));
  });
}
const lying = (lines: Line[]) => sizeOfModel(lines).high < 0.35;
/** A cockpit made of many models around the seat of whoever steers. */
function cockpit(spec: GameSpec, fine: readonly string[]): string[] {
  const c = spec.systems.find((s) => s.id === "vehicle/deck")?.config as
    | Row
    | undefined;
  if (c?.view !== "inside") return [];
  const area = spec.world?.rooms.find((r) => r.id === c.deck)?.area;
  const seat = (area?.spots as Record<string, number[]> | undefined)?.[
    String(c.wheel)
  ];
  if (!area || !seat) return [];
  const out: string[] = [];
  let seen = [c.lights, c.checks, c.buttons].reduce<number>(
    (n, v) => n + list(v).length,
    0,
  );
  // A live screen shows a dozen values, a printed panel its rows.
  seen += 8 * list(c.screens).length;
  for (const p of (area.set ?? []) as Placed[]) {
    const [x, z] = [p.at[0] - seat[0], p.at[1] - seat[1]];
    if (Math.hypot(x, z) > 14) continue;
    seen += detailsOf(spec, p.model).filter(
      ({ at }) => Math.hypot(at[0] + x, at[2] + z) < 9,
    ).length;
  }
  if (seen < 140)
    out.push(
      `The cockpit around ${String(c.wheel)} shows ${seen} details, 140 or more belong there: screens, rows of switches, levers, overhead panel, seats, frames of the windows`,
    );
  // What looks like a switch has to be one.
  const keys = list(c.buttons).length;
  if (keys < 12)
    out.push(
      `${keys} buttons in the cockpit can be touched, 12 or more belong there: battery, pumps, lights, seat belt signs, autopilot, calls (buttons of vehicle/deck)`,
    );
  const about = JSON.stringify([spec.meta, spec.design]);
  if (
    list(c.screens).some((s) => s.show === "glass") &&
    !/fighter|dogfight|combat|air force|military|war\b/i.test(about)
  )
    out.push(
      "A green glass with marks before the eyes turns the seat into a fighter jet, this vehicle is none: leave the screen glass away",
    );
  // Flat screens came late. What is older has round glasses with needles.
  const kind = JSON.stringify([spec.meta.pitch, spec.meta.theme]);
  if (
    list(c.screens).some((s) =>
      /^(flight|map|engines|mode|computer|side)$/.test(String(s.show)),
    ) &&
    /\b(old|vintage|antique|19[0-6]\ds?|steam|airship|zeppelin|biplane|triplane|propeller)\b/i.test(
      kind,
    )
  )
    out.push(
      "Flat screens sit in an old vehicle: give it a row of round instruments with needles instead (screens with show dial, each with another `of`: speed, level, height, compass, climb, power, fuel)",
    );
  // Everybody on board lives in here, plain boxes look like a draft.
  const boxes = plainInside(spec).filter((m) => !fine.includes(m));
  if (boxes.length > 3)
    out.push(
      `Inside the vehicle still stand plain blocks: ${boxes.slice(0, 8).join(", ")}. Seats, walls, ceiling, doors and kitchen are soft and rounded, sculpt them`,
    );
  return out;
}
/** The same by name, for whoever can sculpt it. */
export const roughNames = (
  spec: GameSpec,
  fine: readonly string[] = [],
): { name: string; why: string }[] => {
  const stars = starsOf(spec).flatMap((s) => {
    const missing = lacks(spec, s);
    return missing.length ? [{ name: s.name, why: missing.join("; ") }] : [];
  });
  const boxes = plainInside(spec).filter(
    (m) => !fine.includes(m) && !stars.some((s) => s.name === m),
  );
  return [
    ...stars,
    ...(boxes.length > 3
      ? boxes.map((name) => ({
          name,
          why: "it stands on board where everybody lives, and nobody has looked at it alone yet",
        }))
      : []),
  ];
};
/**
 * Things players come close to that still look like a first try. How many forms
 * something has is only a guess: whoever saw a part alone and found it ready is right.
 */
export const roughThings = (
  spec: GameSpec,
  fine: readonly string[] = [],
): string[] => [
  ...starsOf(spec).flatMap((s) => {
    const missing = lacks(spec, s);
    return missing.length
      ? [`${s.name} (${s.used}) looks like a prototype: ${missing.join("; ")}`]
      : [];
  }),
  ...cockpit(spec, fine),
];
/** Said to whoever sculpts such a thing. */
export const detailHow = [
  "These things carry the game, players stand before them, hold them or sit in them. Look at how the real one is built before you draw: which parts it is assembled from, in which order, what is round, what is folded, what is screwed on, what one touches.",
  "Three layers, all of them: the large form with a clear outline, then the parts it is made of (doors, lids, frames, handles, feet, hinges), then what makes it real (joints between panels, screws, dials with marks and needles, seams, labels, vents, wear at the edges).",
  "What people sit in is one hull with areas for panes, doors, paint and trim, inside in a light colour so that it is not dark, plus everything around the seats: dashboard with cowl, dials, knobs, vents, radio, gear lever, pedals, mirror, seats with side bolsters and headrests, door panels with handles. The eyes named at the thing look at all of it from half a metre away.",
  "A room people travel in (cabin, cockpit, compartment) is one soft shell in a light colour: walls bend into the ceiling, windows have deep rounded rims, light runs along the edges, seats are padded with wings at the head, lockers are rounded. Know which kind it is: an airliner has two seats, a broad hood, screens side by side, a pedestal between and a panel above, never the narrow tub and the green glass of a fighter jet. Whatever is older than screens has a row of round dials with needles, never a flat display. Whatever looks like a switch can be pressed.",
  "What turns round is round: rims as form ring, bodies as lathe or can with 28 sides or more, edges of blocks with round. A ring of boxes is no wheel. A can, block or lathe stands upright along y, a ring stands up too and its hole looks along z (size: outer width, thickness of the tube), tilt [90,0,0] lays it flat.",
  "Nothing floats, nothing sticks through a wall or a pane. stiff true. Keep the place where it is used, its size and its front (-z).",
];
