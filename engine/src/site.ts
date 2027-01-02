import { nature } from "./nature.ts";
import { z } from "zod";
import type { World } from "./world.ts";
import {
  hull,
  materials,
  meshOf,
  pose,
  type Form,
  type Tilt,
} from "./shapes.ts";
import { rgb } from "./places.ts";
import { craftable, type Crafted } from "./craft.ts";
import { buildThing, buildWorkings, thingProblems } from "./things.ts";
import { add, dot, unit, type Vec } from "./scene.ts";
import { joined, mazeAt, mazeProblems, mazeSize } from "./maze.ts";
import {
  boardFonts,
  lettering,
  Building,
  buildingProblems,
  drawBuilding,
  floors,
  markPlaces,
  planOf,
  planText,
  spotMarks,
} from "./building.ts";
import { Recipe, recipeProblems } from "./figures.ts";
import {
  flatLevel,
  grow as growLand,
  Land,
  landNode,
  landProblems,
  waterLevel,
  type LandField,
} from "./terrain.ts";
import { blend, partsOf, pattern } from "./models.ts";
import {
  buildCity,
  City,
  cityBudget,
  cityProblems,
  plan as cityPlan,
} from "./city.ts";

/**
 * Open worlds without rooms. An area is a room of the world plan with a size of
 * its own, so story, triggers, cameras and signs keep working. Routes connect
 * or carry the play: trails, roads, race tracks, runways, rivers, jump courses
 * and rings to fly through. Everything is geometry with ordered gates, no genre.
 */
const key = z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/);
const hex = z.string().regex(/^[0-9a-f]{6}$/);
const cell = z.int().min(-240).max(240);
export const roles = [
  "start",
  "finish",
  "meeting",
  "shop",
  "plot",
  "collect",
  "sell",
  "unlock",
  "arena",
  "refuge",
  "supply",
  "launch",
  "pen",
  "training",
  "gear",
  "den",
  "maze",
  "building",
  "deck",
  "landmark",
  "scenery",
] as const;
const turnWay =
  "Degrees clockwise seen from above: at 0 the front looks north (-z), at 90 east (+x), at 180 south, at -90 west";
/** One model of `Site.models` on an area, in its own axes: front is -z. */
const Placed = z.strictObject({
  model: key,
  at: z.tuple([z.number().min(-120).max(120), z.number().min(-120).max(120)]),
  /** Studs above the floor. */
  y: z.number().min(-20).max(200).default(0),
  /** Degrees around the up axis. */
  turn: z.number().min(-360).max(360).default(0).describe(turnWay),
  scale: z.number().min(0.2).max(16).default(1),
  /** Text on the front of the first part of the model. */
  sign: z.string().min(1).max(24).optional(),
  /** A lamp, a fire, a lit window: its lightest Neon part lights this many studs around. */
  shine: z.number().min(4).max(60).optional(),
});
/** The air as a place: banks of drawn clouds in several heights. */
const Clouds = z
  .strictObject({
    banks: z
      .array(
        z.strictObject({
          models: z.array(key).min(1).max(4),
          from: z.number().min(-400).max(2000),
          to: z.number().min(-400).max(2400),
          much: z.number().min(0.05).max(1),
          small: z.number().min(0.2).max(20),
          large: z.number().min(0.2).max(24),
          near: z.number().min(0).max(2000).default(0),
          reach: z.number().min(200).max(2000).default(1100),
        }),
      )
      .min(1)
      .max(5),
    wind: z.tuple([z.number(), z.number()]).default([3, 1]),
    most: z.int().min(6).max(120).default(72),
    mist: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .default("#eef3f8"),
  })
  .describe(
    "Clouds of the running game. Whoever flies, floats, climbs or falls plays in the air, and there a clear sky is an empty room: nothing shows how fast and how high one is. Give it three banks: small broken clouds (scale 1 to 3) at the height one plays in, near = as far as the start should stay free, large ones above, and towers far away (reach 1800). They drift, never end and turn to white mist around whoever flies in. Weather decides much and the models: fair 0.4, restless 0.7, a storm 0.9 with darker ones. Two to four different models, each up to 3000 tris. Things one flies to for the game need to stand out from them by light or colour.",
  );
/** Somewhere to land: its own ground with what stands on it, front at -z. */
export const Stop = z.strictObject({
  width: z.int().min(60).max(220),
  depth: z.int().min(60).max(180),
  round: z.boolean().default(false),
  color: hex,
  material: z.enum(materials).default("Plastic"),
  /** Colour of the earth, rock or cloud under it. */
  under: hex,
  /** Where the launched object comes down. */
  land: z
    .tuple([z.number().min(-80).max(80), z.number().min(-80).max(80)])
    .default([0, -20]),
  set: z.array(Placed).min(8).max(90),
});
export type Stop = z.infer<typeof Stop>;
export const Area = z.strictObject({
  role: z.enum(roles),
  /** Studs along x and z. */
  width: z.int().min(24).max(224),
  depth: z.int().min(24).max(224),
  round: z.boolean().optional(),
  /** Studs above the ground. */
  height: z.int().min(0).max(160).default(0),
  /**
   * drawn: a floor high up in a house. What carries it is drawn by hand as
   * `set`, and a system such as the story brings people there. In a block of
   * the city it takes the place of the houses it covers.
   */
  stands: z.enum(["ground", "drawn"]).optional(),
  /**
   * One of several areas that are one place, such as the forecourt, the halls
   * and the field of an airport: its edge may lie against another one of them.
   */
  adjoins: z.boolean().optional(),
  color: hex.optional(),
  material: z.enum(materials).optional(),
  /** How the ground is laid. Without it the material decides, see `pavedWith`. */
  laid: z.enum(floors).optional(),
  border: z.enum(["none", "curb", "fence", "hedge", "wall"]).default("none"),
  /** Side of the entrance in quarter turns: 0 north, 1 east, 2 south, 3 west. */
  turn: z.int().min(0).max(3).default(2),
  /** Building at the back of the area. */
  structure: z
    .enum(["none", "hall", "hangar", "tower", "stand", "canopy"])
    .default("none"),
  /** Main color of buildings and trims. */
  accent: hex.optional(),
  /** Enlarges `prop`, for landmarks seen from everywhere. */
  scale: z.number().min(0.5).max(8).default(1),
  /** Growth stages of a plot, things to collect, supplies, or rings of an arena. */
  count: z.int().min(1).max(12).default(5),
  /** What stands in a training area. Weights without it, own: the models of player/training. */
  stations: z.enum(["weights", "treadmills", "own"]).optional(),
  /** Places in a pen, in rows of four. */
  slots: z
    .union([z.literal(12), z.literal(16), z.literal(20), z.literal(24)])
    .optional(),
  /** Id of a window of ui/dock (Shop, Rewards, Collection, Trade, Events) somebody opens at a plate here. */
  opens: key.optional(),
  /** Corridors of a maze: rows of letters, see src/hunt.ts, and its two colours. */
  maze: z
    .strictObject({
      rows: z.string().regex(/^[#.sohd/]{48,900}$/),
      wall: hex,
      trim: hex,
    })
    .optional(),
  /** Rooms, doors, lamps and places to hide of role building, see building.ts. */
  building: Building.optional(),
  /** Named places outside of buildings: x, z, studs above the ground, degrees. */
  spots: Building.shape.spots.removeDefault().optional(),
  /** Words on walls, house fronts, vans: middle of the board, its front at -z. */
  boards: z
    .array(
      z.strictObject({
        text: z.string().min(1).max(60),
        at: z.tuple([
          z.number().min(-112).max(112),
          z.number().min(0).max(80),
          z.number().min(-112).max(112),
        ]),
        size: z.tuple([z.number().min(1).max(80), z.number().min(0.5).max(20)]),
        turn: z.number().min(-360).max(360).default(0).describe(turnWay),
        /** Without a colour only the letters are there. */
        color: hex.optional(),
        ink: hex.default("e9d9a8"),
        font: z.enum(boardFonts).default("Merriweather"),
        /** Columns of a timetable begin at one side, lines are parted by \\n. */
        side: z.enum(["left", "right"]).optional(),
      }),
    )
    .max(80)
    .optional(),
  /** Everything a designer places by hand, on top of what the role brings. */
  set: z.array(Placed).max(240).optional(),
});
export const kinds = [
  "trail",
  "road",
  "track",
  "runway",
  "river",
  "course",
  "rings",
] as const;
export const Route = z.strictObject({
  id: key,
  kind: z.enum(kinds),
  /** Grid x, grid z, studs above the ground. */
  points: z
    .array(z.tuple([cell, cell, z.int().min(0).max(240)]))
    .min(2)
    .max(32),
  closed: z.boolean().default(false),
  width: z.int().min(4).max(56),
  /** Ordered checkpoints. The first is the start, the last of an open route the goal. */
  gates: z.int().min(0).max(24).default(0),
  /** Difficulty of a jump course. */
  level: z.int().min(1).max(5).default(2),
  /** Most steps of the jump course move. */
  moving: z.boolean().optional(),
  /**
   * Walking speed a jump course is made for. It becomes a lane of wide tiles to
   * run on, with gaps only somebody of that speed can jump.
   */
  speed: z.int().min(16).max(110).optional(),
  color: hex.optional(),
});
/** The lines one model is drawn with. */
export const Lines = z.array(z.string().regex(pattern)).min(1).max(90);
export const Site = z.strictObject({
  /** Studs per grid step of areas and routes. */
  step: z.int().min(4).max(16).default(8),
  ground: z.strictObject({
    material: z.enum(materials),
    color: hex,
    /** Large tiles in two close tones. They calm the floor and show speed. */
    checker: z.boolean().optional(),
  }),
  /**
   * `cliffs` closes a compact map with steep walls and giant models behind,
   * `walls` with high stepped blocks of earth like a yard, for studs.
   */
  surround: z
    .enum(["hills", "forest", "sea", "void", "open", "cliffs", "walls"])
    .default("hills"),
  /** Tall houses that look over the edge, in tones of this colour. */
  skyline: hex.optional(),
  /** Streets with houses and shops around the places of the map, see city.ts. */
  city: City.optional(),
  water: hex.default("2f8fb0"),
  /**
   * Grown land instead of a flat sheet: smooth hills, mountains, shores and real
   * water, see terrain.ts. Without it the ground is one plate, right for studs.
   */
  land: Land.optional(),
  /** Models spread over free ground. */
  scatter: z.array(key).max(6).default([]),
  /** Low plants along ways and borders. Without it they follow the ground, empty for a bare lawn. */
  cover: z.array(key).max(4).optional(),
  /** Model of what players collect, from `models`. The first part is touched. */
  goods: key.optional(),
  density: z.int().min(0).max(10).default(5),
  routes: z.array(Route).max(24).default([]),
  /**
   * Models of this world as text lines, see models.ts. Areas place them, the sky
   * and `scatter` use them, and the running game builds them again by name.
   */
  models: z.record(key, Lines).optional(),
  /** Sculpted figures by the name of the model they show, see figures.ts. */
  figures: z.record(key, Recipe).optional(),
  /** Models floating above the map: grid x, studs up, grid z. */
  sky: z
    .array(
      z.strictObject({
        model: key,
        at: z.tuple([cell, z.int().min(30).max(400), cell]),
        turn: z.number().min(-360).max(360).default(0),
        scale: z.number().min(0.2).max(16).default(1),
      }),
    )
    .max(60)
    .optional(),
  /** What fills the air, see world/clouds. */
  clouds: Clouds.optional(),
  /** Places far away that only exist during a flight there, nearest first. */
  zones: z
    .array(
      z.strictObject({
        name: z.string().min(1).max(28),
        from: z.int().min(0).max(1e12),
        /** Metres the counter shows where the zone begins. Without it `from`. */
        height: z.number().min(1).max(1e27).optional(),
        sky: hex,
        glow: hex,
        haze: z.number().min(0).max(0.8),
        clock: z.number().min(0).max(24),
        scenery: z.array(key).min(1).max(8),
        /** Land to fly over. Without it the zone is open air or water. */
        ground: hex.optional(),
        /** A place of its own beside the way. A launch that ends here lands in it. */
        place: Stop.optional(),
      }),
    )
    .min(2)
    .max(12)
    .optional(),
});
export type Site = z.infer<typeof Site>;
export type Route = z.infer<typeof Route>;
type Room = World["rooms"][number];
type Parts = {
  name: string;
  offset: number[];
  size: number[];
  color: number[];
  material?: string;
  form?: Form;
  tilt?: Tilt;
  clear?: number;
}[];
export const partBudget = 6000;
/** What is placed by hand may go beyond, trees that fill the land may not. */
export const partLimit = 10500;
/** Buildings are shown one at a time (library/world/building). */
export const buildingBudget = 4200;

// ---------------------------------------------------------------- positions

export function areaCenter(site: Site, r: Pick<Room, "x" | "z" | "area">): Vec {
  return [r.x * site.step, r.area?.height ?? 0, r.z * site.step];
}
export type Rect = { x: number; z: number; w: number; d: number };
export const rectOf = (site: Site, r: Room): Rect => ({
  x: r.x * site.step,
  z: r.z * site.step,
  w: r.area!.width,
  d: r.area!.depth,
});
/** Distance between a point and a rectangle, 0 inside. */
export const away = (r: Rect, x: number, z: number) =>
  Math.hypot(
    Math.max(0, Math.abs(x - r.x) - r.w / 2),
    Math.max(0, Math.abs(z - r.z) - r.d / 2),
  );
const outward: Vec[] = [
  [0, 0, -1],
  [1, 0, 0],
  [0, 0, 1],
  [-1, 0, 0],
];
export const headingOf = (turn: number) => outward[turn];
/**
 * Where arriving players look, in quarter turns. A start without a road out of it
 * is all there is to see, so they look into it and not through its entrance.
 */
export const facingOf = (w: World): number => {
  if (w.facing !== undefined) return w.facing;
  const turn = w.rooms.find((r) => r.id === w.spawn)?.area?.turn ?? 0;
  const closed = w.rooms.length > 1 && !w.site?.routes.length;
  return closed ? (turn + 2) % 4 : turn;
};

/** The center line of a route as evenly spaced points, bends rounded off. */
export function sample(site: Site, route: Route, every = 6): Vec[] {
  const p = route.points.map(
    ([x, z, y]): Vec => [x * site.step, y, z * site.step],
  );
  const n = p.length;
  const dense: Vec[] = [];
  const straight = n === 2;
  const spans = route.closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const at = (k: number) =>
      route.closed ? p[(k + n) % n] : p[Math.max(0, Math.min(n - 1, k))];
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const steps = straight ? 1 : 24;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      dense.push(
        [0, 1, 2].map((k) =>
          straight
            ? b[k] + (c[k] - b[k]) * t
            : 0.5 *
              (2 * b[k] +
                (c[k] - a[k]) * t +
                (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
                (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
        ) as Vec,
      );
    }
  }
  dense.push(route.closed ? p[0] : p[n - 1]);
  // Catmull-Rom may dip below the ground between two level points.
  for (const v of dense) v[1] = Math.max(0, v[1]);
  const total = lengthOf(dense);
  const count = Math.max(1, Math.round(total / every));
  const out: Vec[] = [];
  let i = 0,
    walked = 0;
  for (let k = 0; k <= count; k++) {
    const goal = (total * k) / count;
    while (i < dense.length - 2 && walked + gap(dense[i], dense[i + 1]) < goal)
      walked += gap(dense[i], dense[++i]);
    const rest = gap(dense[i], dense[i + 1]) || 1;
    out.push(mix(dense[i], dense[i + 1], Math.min(1, (goal - walked) / rest)));
  }
  return out;
}
const gap = (a: Vec, b: Vec) => Math.hypot(...add(b, a, -1));
const lengthOf = (p: Vec[]) =>
  p.slice(1).reduce((s, v, i) => s + gap(p[i], v), 0);
const mix = (a: Vec, b: Vec, t: number) =>
  a.map((v, k) => v + (b[k] - v) * t) as Vec;

export type Gate = { position: Vec; heading: Vec };
/** Ordered gates along a route, evenly spread. */
export function gatesOf(site: Site, route: Route): Gate[] {
  if (!route.gates) return [];
  const line = sample(site, route, 2);
  return Array.from({ length: route.gates }, (_, i) => {
    const t = route.closed
      ? i / route.gates
      : route.gates === 1
        ? 1
        : i / (route.gates - 1);
    const k = Math.min(line.length - 2, Math.round(t * (line.length - 1)));
    return {
      position: line[t === 1 ? line.length - 1 : k],
      heading: unit(add(line[k + 1], line[k], -1)),
    };
  });
}

// ------------------------------------------------------------------- course

/** Default Roblox character: walk speed 16, jump velocity 50, gravity 196.2. */
export const jump = { speed: 16, velocity: 50, gravity: 196.2 };
/** Studs a jump covers when it lands `rise` higher. Undefined if too high. */
export function jumpReach(rise: number, speed = jump.speed) {
  const root = jump.velocity ** 2 - 2 * jump.gravity * rise;
  if (root < 0) return;
  return (speed * (jump.velocity + Math.sqrt(root))) / jump.gravity;
}
export type Step = {
  name: string;
  center: Vec;
  size: Vec;
  heading: Vec;
  gap: number;
  rise: number;
  kind: "pad" | "step" | "beam" | "mover" | "hazard";
};
/**
 * Fills a course with steps that a normal character can reach. Gaps use only a
 * part of the possible jump, more of it with a higher level.
 */
export function courseSteps(site: Site, route: Route, seed: number): Step[] {
  const line = sample(site, route, 1);
  const total = line.length - 1;
  const roll = dice(seed, route.id);
  const at = (s: number) => line[Math.max(0, Math.min(total, Math.round(s)))];
  const heading = (s: number) => {
    const v = add(at(s + 2), at(s - 2), -1);
    return unit([v[0], 0, v[2]]);
  };
  const share = 0.42 + 0.08 * route.level;
  const steps: Step[] = [];
  let s = 0;
  const pad = route.width + 4;
  const put = (kind: Step["kind"], length: number, width: number) => {
    const h = heading(s + length / 2);
    const last = steps.at(-1);
    const c = [...at(s + length / 2)] as Vec;
    c[1] = Math.round(c[1] * 4) / 4;
    const rise = last ? c[1] - last.center[1] : 0;
    steps.push({
      name: "",
      center: c,
      size: [width, 1, length],
      heading: h,
      gap: last
        ? clearance(last, { center: c, size: [width, 1, length], heading: h })
        : 0,
      rise,
      kind,
    });
    s += length;
  };
  const size = Math.max(3.5, route.width * (1.02 - 0.09 * route.level));
  const lengths = {
    step: size,
    beam: size * 1.8,
    mover: size,
    hazard: Math.max(9, size * 1.6),
  };
  // One pad per gate, so every checkpoint is a place to stand.
  const sections = Math.max(1, route.gates - 1);
  if (route.speed) {
    const speed = route.speed;
    const long = Math.max(7, Math.min(22, speed * 0.36));
    for (let n = 0; n <= sections; n++) {
      s = (n / sections) * (total - pad);
      put("pad", pad, pad);
      if (n === sections) break;
      const end = ((n + 1) / sections) * (total - pad);
      const space = end - s;
      const slope = Math.max(0, (at(end)[1] - at(s)[1]) / Math.max(1, space));
      // Wide enough that a slower runner falls short, with room for a late jump.
      const leap =
        (jumpReach(slope * speed * 0.5, speed) ?? speed * 0.3) * 0.88;
      const runs = Math.max(1, Math.round(space / (long * 3.4 + leap)) - 1);
      const each = (space - leap * (runs + 1)) / runs;
      if (each < 5) continue;
      for (let r = 0; r < runs; r++) {
        s += leap;
        const row = Math.max(1, Math.round(each / long));
        const length = (each - (row - 1) * 0.5) / row;
        for (let i = 0; i < row; i++) {
          const trap =
            row > 2 && i === 1 && length > 9 && roll() < 0.12 * route.level;
          put(trap ? "hazard" : "step", length, route.width);
          s += i < row - 1 ? 0.5 : 0;
        }
      }
    }
    return steps.map((v, i) => ({ ...v, name: "Step" + i }));
  }
  for (let n = 0; n <= sections; n++) {
    s = (n / sections) * (total - pad);
    put("pad", pad, pad);
    if (n === sections) break;
    const end = ((n + 1) / sections) * (total - pad);
    const slope = Math.max(0, (at(end)[1] - at(s)[1]) / Math.max(1, end - s));
    const reach = (jumpReach(slope * (size + 7)) ?? 3) * share;
    // As few steps as the reach allows, then equal gaps with a little rhythm.
    const row: Exclude<Step["kind"], "pad">[] = [];
    let used = 0;
    while (end - s - used > reach * (row.length + 1)) {
      const pick = roll() * (3 + route.level);
      const kind =
        row.at(-1) !== "step" || pick <= (route.moving ? 0.6 : 2.8)
          ? "step"
          : route.moving
            ? "mover"
            : pick > 5
              ? "hazard"
              : pick > 3.8
                ? "mover"
                : "beam";
      row.push(kind);
      used += lengths[kind];
    }
    const space = Math.max(0, end - s - used) / (row.length + 1);
    row.forEach((kind, i) => {
      s += space * (i % 2 ? 1.1 : 0.9);
      put(
        kind,
        lengths[kind],
        kind === "beam" ? Math.max(1.6, 3 - 0.3 * route.level) : size,
      );
    });
  }
  return steps.map((v, i) => ({ ...v, name: "Step" + i }));
}
/** Shortest level distance between the edges of two turned platforms. */
export function clearance(
  a: Pick<Step, "center" | "size" | "heading">,
  b: Pick<Step, "center" | "size" | "heading">,
) {
  const corners = (p: typeof a): Vec[] => {
    const side: Vec = [p.heading[2], 0, -p.heading[0]];
    return [-1, 1].flatMap((i) =>
      [-1, 1].map((j) =>
        add(
          add(p.center, side, (i * p.size[0]) / 2),
          p.heading,
          (j * p.size[2]) / 2,
        ),
      ),
    );
  };
  const inside = (p: typeof a, v: Vec) => {
    const d = add(v, p.center, -1);
    const side: Vec = [p.heading[2], 0, -p.heading[0]];
    return Math.hypot(
      Math.max(0, Math.abs(dot(d, side)) - p.size[0] / 2),
      Math.max(0, Math.abs(dot(d, p.heading)) - p.size[2] / 2),
    );
  };
  return Math.min(
    ...corners(a).map((v) => inside(b, v)),
    ...corners(b).map((v) => inside(a, v)),
  );
}

// ------------------------------------------------------------------- checks

const sidesOf = (a: NonNullable<Room["area"]>) =>
  a.turn % 2 ? [a.depth, a.width] : [a.width, a.depth];
/** Spots an area needs for its function: x, z, half width, half depth. */
function reserved(
  a: NonNullable<Room["area"]>,
  roads = true,
): [string, number[]][] {
  const [wide, deep] = sidesOf(a);
  // A plaza is walked around, so its middle may hold what the fountain would.
  const free = a.role === "meeting" && a.round ? deep * 0.34 : deep / 2 - 1;
  // Doors and named spots keep a building walkable, see buildingProblems.
  if (a.role === "building" || a.role === "deck") return [];
  // No road leads to this place, a story brings everybody to its spots.
  if (!roads && (a.spots || a.role === "scenery")) return [];
  // A landmark is looked at, only the spot where people arrive stays free.
  const out: [string, number[]][] =
    a.role === "maze"
      ? [["the way in", [0, 4 - deep / 2, 6, 5]]]
      : a.role === "landmark"
        ? [["the arrival", [0, 8 - deep / 2, 2, 2]]]
        : [["the way in", [0, -deep / 2 + free / 2, 4, free / 2]]];
  if (a.role === "launch") {
    out.push(["the way on", [0, deep / 4 + 1, 4, deep / 4]]);
    for (const [i, x] of padsAt(a).entries())
      out.push(["Launch" + (i + 1), [x, 0, 6, 6]]);
  }
  if (a.role === "pen") {
    out.push(
      ["Drop", [0, -deep / 2 + 12, 5, 5]],
      ["More", [0, deep / 2 - 8, 5, 4]],
    );
    slotsAt(a).forEach(([x, z], i) =>
      out.push(["Slot" + (i + 1), [x, z, 4, 4]]),
    );
  }
  if (a.role === "training")
    stationsAt(a).forEach(([x, z], i) =>
      out.push(["Station" + (i + 1), [x, z, 6, 6]]),
    );
  if (a.role === "gear") out.push(["Gear", [0, -2, 6, 6]]);
  if (a.opens) out.push(["Opens", [0, -4, 4, 4]]);
  return out;
}
const padsAt = (a: NonNullable<Room["area"]>) =>
  Array.from({ length: a.count }, (_, i) => (i - (a.count - 1) / 2) * 15);
const slotsAt = (a: NonNullable<Room["area"]>) => {
  const [wide, deep] = sidesOf(a);
  // Both sides of the middle way, the places close to it first.
  const slots = a.slots ?? 12;
  if (slots === 12)
    return Array.from({ length: 12 }, (_, i) => {
      const row = Math.floor((i % 6) / 2);
      const far = i < 6 ? wide / 2 - 19 : wide / 2 - 8.5;
      return [(i % 2 ? 1 : -1) * far, (row - 0.7) * (deep / 2 - 12) * 0.86];
    });
  // More places fill the pen row by row, from the entrance to the back.
  const rows = slots / 4;
  return Array.from({ length: slots }, (_, i) => {
    const row = Math.floor(i / 4);
    const far = i % 4 < 2 ? wide / 2 - 19 : wide / 2 - 8.5;
    return [
      (i % 2 ? 1 : -1) * far,
      -deep / 2 + 21 + (row * (deep - 36)) / (rows - 1),
    ];
  });
};
const stationsAt = (a: NonNullable<Room["area"]>) => {
  const [wide, deep] = sidesOf(a);
  const row = Math.ceil(a.count / 2);
  return Array.from({ length: a.count }, (_, i) => {
    const line = i < row ? 0 : 1;
    const n = line ? a.count - row : row;
    // The middle stays free, so nobody walks through a station.
    const x = ((i - line * row + 0.5) / n - 0.5) * (wide - 12);
    return [x, line ? deep / 2 - 12 : -deep * 0.04];
  });
};
type Placement = z.input<typeof Placed>;
const edgeOf = "the edge of the area";
/** Whether a jetty or a pier may leave its area here: sea, and no other area. */
function overWater(site: Site, rooms: Room[], r: Room, p: Placement): boolean {
  if (site.surround !== "sea") return false;
  const home = rectOf(site, r);
  const part = partsOf(site.models?.[p.model] ?? []);
  const reach =
    (p.scale ?? 1) *
    Math.max(
      ...part.map((q) => {
        const [w, , d] = hull(q);
        return Math.hypot(
          Math.abs(q.offset[0]) + w / 2,
          Math.abs(q.offset[2]) + d / 2,
        );
      }),
    );
  const quarter = (r.area!.turn * Math.PI) / 2;
  return rooms.every((o) => {
    if (o === r || !o.area) return true;
    const q = rectOf(site, o);
    // Clear on both sides an area could be turned to is clear for sure.
    return [quarter, -quarter].every((t) => {
      const x = home.x + p.at[0] * Math.cos(t) - p.at[1] * Math.sin(t),
        z = home.z + p.at[0] * Math.sin(t) + p.at[1] * Math.cos(t);
      return (
        Math.abs(x - q.x) > q.w / 2 + reach ||
        Math.abs(z - q.z) > q.d / 2 + reach
      );
    });
  });
}
/** What a placed model runs into, empty if it stands well. */
export function blocks(
  lines: readonly string[],
  a: NonNullable<Room["area"]>,
  p: Placement,
  roads = true,
  /** False where nothing lies beside the area but water, a jetty needs that. */
  edge = true,
): string {
  const [wide, deep] = sidesOf(a);
  const { scale: k = 1, y = 0, turn = 0 } = p;
  const keep = reserved(a, roads);
  const t = (turn * Math.PI) / 180;
  for (const part of partsOf(lines)) {
    const [w, h, d] = hull(part).map((v) => (v * k) / 2);
    if (part.offset[1] * k - h + y > 7) continue;
    // Paint on the floor is walked over.
    if (part.offset[1] * k + h + y < 0.5) continue;
    const [ox, oz] = [part.offset[0] * k, part.offset[2] * k];
    const x = p.at[0] + ox * Math.cos(t) - oz * Math.sin(t),
      z = p.at[1] + ox * Math.sin(t) + oz * Math.cos(t);
    const hw = Math.abs(w * Math.cos(t)) + Math.abs(d * Math.sin(t)),
      hd = Math.abs(w * Math.sin(t)) + Math.abs(d * Math.cos(t));
    // A bridge or a balcony may reach out of a floor high up.
    if (
      edge &&
      a.stands !== "drawn" &&
      (Math.abs(x) + hw > wide / 2 + 3 || Math.abs(z) + hd > deep / 2 + 3)
    )
      return edgeOf;
    const block = keep.find(
      ([, [kx, kz, kw, kd]]) =>
        Math.abs(x - kx) < hw + kw - 0.2 && Math.abs(z - kz) < hd + kd - 0.2,
    );
    if (block) return block[0];
  }
  return "";
}
/** Shrinks models that stand in the way and leaves out what still does not fit. */
export function settle<P extends Placement>(
  models: Record<string, readonly string[]>,
  a: NonNullable<Room["area"]>,
  set: P[],
): P[] {
  return set.flatMap((p) => {
    for (const k of [1, 0.85, 0.7, 0.55]) {
      const next = { ...p, scale: Math.round((p.scale ?? 1) * k * 100) / 100 };
      if (next.scale >= 0.25 && !blocks(models[p.model], a, next))
        return [next];
    }
    return [];
  });
}
/** Parts one place on the way may have. It is built while the camera flies. */
export const stopBudget = 1400;
/** A place on the way: known models, on its ground, nothing in the picture of the landing. */
function stopProblems(
  name: string,
  stop: Stop,
  models: Record<string, readonly string[]>,
): string[] {
  const out: string[] = [];
  const [lx, lz] = stop.land;
  const [hw, hd] = [stop.width / 2, stop.depth / 2];
  const inside = (x: number, z: number, spare: number) =>
    stop.round
      ? Math.hypot(x / (hw - spare), z / (hd - spare)) <= 1
      : Math.abs(x) <= hw - spare && Math.abs(z) <= hd - spare;
  if (!inside(lx, lz, 10))
    out.push(`Zone ${name}: land needs 10 studs to every edge of the place`);
  let parts = 0;
  for (const [i, p] of stop.set.entries()) {
    const where = `Zone ${name}, place entry ${i + 1} (${p.model})`;
    if (!models[p.model]) {
      out.push(`${where} uses an unknown model`);
      continue;
    }
    parts += models[p.model].length;
    if (p.y < 6 && !inside(p.at[0], p.at[1], 2))
      out.push(`${where} stands beside the ground`);
    const t = (p.turn * Math.PI) / 180;
    for (const part of partsOf(models[p.model])) {
      const [w, h, d] = hull(part).map((v) => (v * p.scale) / 2);
      const [ox, oy, oz] = part.offset.map((v) => v * p.scale);
      if (oy + h + p.y < 3 || oy - h + p.y > 14) continue;
      const x = p.at[0] + ox * Math.cos(t) - oz * Math.sin(t),
        z = p.at[1] + ox * Math.sin(t) + oz * Math.cos(t);
      const wide = Math.abs(w * Math.cos(t)) + Math.abs(d * Math.sin(t)),
        deep = Math.abs(w * Math.sin(t)) + Math.abs(d * Math.cos(t));
      // The camera stands 20 studs in front of the landing.
      if (
        Math.abs(x - lx) < wide + 6 &&
        z - deep < lz + 6 &&
        z + deep > lz - 22
      ) {
        out.push(
          `${where} stands between the camera and the landing at ${lx}, ${lz}. Keep 6 studs to both sides and 22 in front of it free`,
        );
        break;
      }
    }
  }
  if (parts > stopBudget)
    out.push(
      `Zone ${name}: its place has ${parts} parts, at most ${stopBudget}`,
    );
  return out;
}
/** What is wrong with the lines of one model, before it stands anywhere. */
export function lineProblems(name: string, lines: unknown): string[] {
  const named = key.safeParse(name).success ? [] : [name + ": bad name"];
  const parsed = Lines.safeParse(lines);
  return [
    ...named,
    ...(parsed.error?.issues ?? [])
      .slice(0, 4)
      .map((i) => `${name} line ${Number(i.path[0] ?? -1) + 1}: ${i.message}`),
  ];
}
/** Whether people come in at the edge of areas. In houses, up high and in a single place that says where one begins they do not. */
const hasRoads = (site: Site, rooms: Room[]) =>
  site.routes.length > 0 ||
  !rooms.some(
    (r) =>
      r.area?.building ||
      r.area?.stands === "drawn" ||
      (r.area?.spots?.Arrive && worldsApart(site, rooms)),
  );
/**
 * One place, or several with nothing but void between them: a door, a tunnel
 * or a scene takes players from one to the next and nobody ever walks around.
 */
export function worldsApart(
  site: Pick<Site, "step" | "routes">,
  rooms: readonly Room[],
): boolean {
  if (rooms.length === 1) return true;
  if (site.routes.length || rooms.some((r) => !r.area?.spots || r.area.adjoins))
    return false;
  const half = rooms.map((r) => sidesOf(r.area!).map((v) => v / 2));
  return rooms.every((a, i) =>
    rooms.every(
      (b, j) =>
        j <= i ||
        Math.max(
          Math.abs(a.x - b.x) * site.step - half[i][0] - half[j][0],
          Math.abs(a.z - b.z) * site.step - half[i][1] - half[j][1],
        ) >= 40,
    ),
  );
}
/** Models that are missing or stand where players need room. */
function setProblems(site: Site, rooms: Room[]) {
  const roads = hasRoads(site, rooms);
  const out: string[] = [];
  const models = site.models ?? {};
  const known = (name: string, where: string) => {
    if (!models[name]) out.push(`${where} uses the unknown model ${name}`);
    return !!models[name];
  };
  for (const [name, figure] of Object.entries(site.figures ?? {})) {
    known(name, "A figure");
    out.push(...recipeProblems(name, figure));
  }
  if (site.goods) known(site.goods, "Collecting");
  for (const [k, what] of [
    ...(site.cover ?? []).map((k) => [k, "Ground cover"]),
    ...site.scatter.map((k) => [k, "Scatter"]),
  ])
    if (!models[k] && !nature.some((n) => n.key === k))
      out.push(`${what} ${k} is unknown`);
  for (const s of site.sky ?? []) known(s.model, "The sky");
  for (const b of site.clouds?.banks ?? [])
    for (const m of b.models) known(m, "A bank of clouds");
  for (const zone of site.zones ?? [])
    for (const s of zone.scenery) known(s, "Zone " + zone.name);
  for (const zone of site.zones ?? [])
    if (zone.place) out.push(...stopProblems(zone.name, zone.place, models));
  (site.zones ?? []).forEach((v, i, all) => {
    if (i ? v.from <= all[i - 1].from : v.from !== 0)
      out.push(
        `Zone ${v.name} must start ${i ? "after the one before" : "at 0"}`,
      );
  });
  for (const r of rooms)
    for (const [i, p] of (r.area!.set ?? []).entries()) {
      const where = `Area ${r.id}, set entry ${i + 1} (${p.model})`;
      if (!known(p.model, where)) continue;
      let hit = blocks(models[p.model], r.area!, p, roads);
      if (hit === edgeOf && overWater(site, rooms, r, p))
        hit = blocks(models[p.model], r.area!, p, roads, false);
      if (hit) out.push(`${where} blocks ${hit}, move or shrink it`);
    }
  return out;
}
/** What makes a site unplayable. Each line names the entry and what to change. */
export function siteProblems(w: World): string[] {
  const site = w.site;
  const out = thingProblems(w);
  if (!site)
    return w.rooms.some((r) => r.area)
      ? ["Areas require world.site", ...out]
      : out;
  if (w.outdoor) out.push("Use either site or outdoor");
  if (w.links.length) out.push("A site connects areas with routes, not links");
  const areas = w.rooms.filter((r) => r.area);
  for (const r of w.rooms) {
    if (!r.area) out.push("Room " + r.id + " needs an area");
    if (r.kind !== "yard" || r.floor || r.openAir || r.building || r.hide)
      out.push("Area " + r.id + " must be a plain yard");
    if (r.pickup) out.push("Area " + r.id + " cannot hold a card pickup");
  }
  const ids = [...w.rooms.map((r) => r.id), ...site.routes.map((r) => r.id)];
  if (new Set(ids).size !== ids.length)
    out.push(`Areas and routes need different ids: ${ids.join()}`);
  out.push(...setProblems(site, areas));
  if (site.land) {
    if (!landed(site))
      out.push(
        `site.land goes with surround hills, forest, sea or open, not with ${site.surround}`,
      );
    else if (areas.length === w.rooms.length && areas.length)
      out.push(
        ...landProblems(site.land, landOf(w)!, {
          flats: floorsOf(w),
          step: site.step,
        }),
      );
  }
  if (site.city) {
    if (ids.includes("City"))
      out.push(
        "City is the name of the streets, call the area or route otherwise",
      );
    out.push(
      ...cityProblems(
        site.city,
        site.step,
        areas
          .filter((r) => r.area!.stands !== "drawn")
          .map((r) => ({ id: r.id, rect: rectOf(site, r) })),
      ),
    );
    const c = site.city;
    for (const k of [c.lamp, c.tree, ...c.cars, ...c.things, ...c.roofs])
      if (k && !site.models?.[k]) out.push(`City: no model ${k}`);
  }
  if (out.length) return out;
  for (const { id, area: a } of areas) {
    if ((a!.role === "maze") !== !!a!.maze) {
      out.push(`Area ${id}: role maze and the field maze belong together`);
      continue;
    }
    if (!a!.maze) continue;
    out.push(...mazeProblems(a!.maze.rows).map((p) => `Area ${id}: ${p}`));
    if (sidesOf(a!).join() !== mazeSize(a!.maze.rows).join())
      out.push(
        `Area ${id} must be ${mazeSize(a!.maze.rows).join(" by ")} studs for its maze`,
      );
  }
  const spots = new Set<string>();
  for (const { id, area: a } of areas) {
    if ((a!.role === "building") !== !!a!.building) {
      out.push(
        `Area ${id}: role building and the field building belong together`,
      );
      continue;
    }
    for (const name of Object.keys({ ...a!.spots, ...a!.building?.spots })) {
      if (spots.has(name)) out.push(`Area ${id}: spot ${name} exists twice`);
      spots.add(name);
    }
    if (!a!.building) continue;
    if (a!.turn !== 0) out.push(`Area ${id}: a building has turn 0`);
    out.push(
      ...buildingProblems(
        id,
        a!.building,
        [a!.width, a!.depth],
        site.models ?? {},
        a!.set ?? [],
      ),
    );
  }
  areas.forEach((a, i) => {
    for (const b of areas.slice(i + 1)) {
      const p = rectOf(site, a),
        q = rectOf(site, b);
      const apart = Math.max(
        Math.abs(p.x - q.x) - (p.w + q.w) / 2,
        Math.abs(p.z - q.z) - (p.d + q.d) / 2,
      );
      const touch = a.area!.adjoins && b.area!.adjoins;
      if (apart < (touch ? 0 : 4))
        out.push(
          `Areas ${a.id} and ${b.id} are ${Math.round(apart)} studs apart, move one by ${Math.ceil((8 - apart) / site.step)} grid steps`,
        );
    }
  });
  for (const route of site.routes) {
    const line = sample(site, route);
    const half = route.width / 2;
    const joined = new Set(
      areas
        .filter((r) =>
          [line[0], line.at(-1)!].some(
            (p) => away(rectOf(site, r), p[0], p[2]) <= half + 6,
          ),
        )
        .map((r) => r.id),
    );
    if (route.closed && (route.points.length < 4 || route.kind === "course"))
      out.push("Route " + route.id + ": a loop needs four points and no jumps");
    const flying = route.kind === "rings";
    for (const r of areas) {
      if (flying) continue;
      const rect = rectOf(site, r);
      const hit = line.find(
        (p) =>
          away(rect, p[0], p[2]) < half + 1 &&
          Math.abs(p[1] - r.area!.height) < 14,
      );
      if (hit && (route.closed || !joined.has(r.id)))
        out.push(
          `Route ${route.id} runs through area ${r.id} near ${hit.map((v) => Math.round(v / site.step))}`,
        );
    }
    if (["road", "track", "runway", "trail", "river"].includes(route.kind)) {
      const limit = {
        road: 0.2,
        track: 0.16,
        runway: 0.001,
        trail: 0.6,
        river: 0.001,
      }[route.kind as "road"];
      for (let i = 1; i < line.length; i++) {
        const run = Math.hypot(
          line[i][0] - line[i - 1][0],
          line[i][2] - line[i - 1][2],
        );
        if (Math.abs(line[i][1] - line[i - 1][1]) > limit * run + 0.02) {
          out.push("Route " + route.id + " is too steep for a " + route.kind);
          break;
        }
      }
    }
    if (route.kind === "track" || route.kind === "road") {
      const r = tightest(line, route.closed);
      if (r < route.width * 0.8)
        out.push(
          `Route ${route.id} bends too sharply (${Math.round(r)} studs), space its points further apart`,
        );
      const own = line.length * 6;
      for (let i = 0; i < line.length; i++)
        for (let j = i + 1; j < line.length; j++) {
          const along = Math.min(
            (j - i) * 6,
            route.closed ? own - (j - i) * 6 : 1e9,
          );
          if (
            along > route.width * 3 &&
            Math.abs(line[i][1] - line[j][1]) < 14 &&
            Math.hypot(line[i][0] - line[j][0], line[i][2] - line[j][2]) <
              route.width + 6
          ) {
            out.push("Route " + route.id + " runs into itself");
            i = j = line.length;
          }
        }
    }
    if (route.kind === "course") {
      if (route.gates < 2)
        out.push("Course " + route.id + " needs a start and a goal gate");
      else if ((line.length * 6) / (route.gates - 1) < route.width + 12)
        out.push("Course " + route.id + " is too short for its gates");
      else
        for (const s of courseSteps(site, route, w.seed ?? 0)) {
          const reach = jumpReach(s.rise, route.speed);
          if (reach === undefined || s.gap > reach * 0.95) {
            out.push(
              `Course ${route.id}: ${s.name} asks for ${s.gap.toFixed(1)} studs at ${s.rise.toFixed(1)} height, climb slower`,
            );
            break;
          }
        }
    }
  }
  // The ground is one part, and Roblox cuts parts off at 2048 studs.
  const all = siteBounds(w);
  if (site.surround !== "void" && Math.max(all.w, all.d) > 2000)
    out.push(
      `The map is ${Math.max(all.w, all.d)} studs long with its edge, at most 2000`,
    );
  // Ground level is one surface. Raised areas and islands need a way there.
  const start = areas.find((r) => r.id === w.spawn);
  if (!start) return out;
  const ends = site.routes
    .filter((r) => ["trail", "road", "course"].includes(r.kind))
    .map((route) => {
      const line = sample(site, route);
      return [line[0], line.at(-1)!].map((p) => {
        const near = areas.find(
          (r) =>
            away(rectOf(site, r), p[0], p[2]) <= route.width / 2 + 6 &&
            Math.abs(p[1] - r.area!.height) <= 3,
        );
        return near?.id ?? (p[1] <= 2 && site.surround !== "void" ? "" : "?");
      });
    });
  const ground = (r: Room) => r.area!.height <= 2 && site.surround !== "void";
  // Whoever brings people on board of a vehicle does it with a system. So does
  // a tunnel or a door between two worlds with nothing between them.
  const seen = new Set([
    start.id,
    ...(areas.length > 1 && worldsApart(site, areas)
      ? areas.map((r) => r.id)
      : []),
    ...(ground(start) ? [""] : []),
    ...areas
      .filter((r) => r.area!.role === "deck" || r.area!.stands === "drawn")
      .map((r) => r.id),
  ]);
  for (let n = 0; n < seen.size; ) {
    n = seen.size;
    if (seen.has("")) for (const r of areas) if (ground(r)) seen.add(r.id);
    for (const r of areas) if (seen.has(r.id) && ground(r)) seen.add("");
    for (const [a, b] of ends) {
      if (seen.has(a) && b !== "?") seen.add(b);
      if (seen.has(b) && a !== "?") seen.add(a);
    }
    if (seen.size === n) break;
  }
  for (const r of areas)
    if (!seen.has(r.id))
      out.push(
        `Area ${r.id} cannot be reached, end a trail or course at its edge and height`,
      );
  return out;
}
/** Smallest radius along the center line, seen from above. */
function tightest(line: Vec[], closed: boolean) {
  let least = Infinity;
  for (let i = closed ? 0 : 1; i < line.length - 1; i++) {
    const a = i ? line[i - 1] : line.at(-2)!;
    const turn = Math.abs(bend(a, line[i], line[i + 1]));
    if (turn > 1e-4) least = Math.min(least, gap(line[i], line[i + 1]) / turn);
  }
  return least;
}
function bend(a: Vec, b: Vec, c: Vec) {
  const p = Math.atan2(b[0] - a[0], b[2] - a[2]),
    q = Math.atan2(c[0] - b[0], c[2] - b[2]);
  return Math.atan2(Math.sin(q - p), Math.cos(q - p));
}
/** Repeatable random numbers for one named thing. */
export function dice(seed: number, name: string) {
  let h = seed >>> 0;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ----------------------------------------------------------------- building

type Node = Record<string, unknown>;
type Frame = { at: Vec; x: Vec; y: Vec; z: Vec };
const flat = (at: Vec, turn = 0): Frame => {
  // The frame's front (-z) looks towards the quarter turn.
  const f = outward[turn];
  return { at, x: [-f[2], 0, f[0]], y: [0, 1, 0], z: [-f[0], 0, -f[2]] };
};
/** A frame whose z axis follows `along`, x level to the side. */
export function follow(at: Vec, along: Vec): Frame {
  const zAxis = unit(along);
  const x = unit([zAxis[2], 0, -zAxis[0]]);
  const y: Vec = [
    zAxis[1] * x[2] - zAxis[2] * x[1],
    zAxis[2] * x[0] - zAxis[0] * x[2],
    zAxis[0] * x[1] - zAxis[1] * x[0],
  ];
  return { at, x, y, z: zAxis };
}
/** The same place, looking `degrees` further around. */
function turned(f: Frame, degrees: number): Frame {
  const a = (degrees * Math.PI) / 180;
  const mixed = (p: number, q: number) =>
    f.x.map((v, i) => v * p + f.z[i] * q) as Vec;
  return {
    ...f,
    x: mixed(Math.cos(a), Math.sin(a)),
    z: mixed(-Math.sin(a), Math.cos(a)),
  };
}
type Look = {
  form?: Form;
  tilt?: Tilt;
  solid?: boolean;
  ghost?: boolean;
  clear?: number;
  /** Throws no shadow. */
  airy?: boolean;
};
type Put = (
  name: string,
  pos: number[],
  size: number[],
  color: string | number[],
  material?: string,
  look?: Look,
) => Node;
/**
 * Glass with no transparency is a painted board in Roblox. A thin flat pane is a
 * window: one looks through it. A bottle, a puddle or a block of ice is none.
 */
export function paneClear(
  material: string | undefined,
  form: string | undefined,
  size: number[],
): number | undefined {
  const [thin, short] = [...size].sort((a, b) => a - b);
  return material === "Glass" &&
    (!form || form === "box" || form.startsWith("slope")) &&
    thin <= 0.2 &&
    short >= 0.6
    ? 0.72
    : undefined;
}
/** Adds parts to a model, given in the axes of a frame. */
function builder(model: Node, frame: Frame, prefix = ""): Put {
  return (name, pos, size, color, material = "SmoothPlastic", look = {}) => {
    const { shape, size: dims, rotation } = pose(look.form, size, look.tilt);
    const at = add(
      add(add(frame.at, frame.x, pos[0]), frame.y, pos[1]),
      frame.z,
      pos[2],
    );
    const axes = [frame.x, frame.y, frame.z];
    const turned = [0, 1, 2].flatMap((row) =>
      [0, 1, 2].map(
        (col) =>
          round(
            [0, 1, 2].reduce(
              (s, k) => s + axes[k][row] * rotation[k * 3 + col],
              0,
            ),
          ) + 0,
      ),
    );
    if (prefix + name in model) throw Error("Duplicate part " + prefix + name);
    const clear = look.clear || paneClear(material, look.form, size);
    const part: Node = {
      $className: "Part",
      $properties: {
        Anchored: true,
        Size: dims.map(round),
        ...(shape ? { Shape: shape } : {}),
        CFrame: [...at.map(round), ...turned],
        Color: typeof color === "string" ? rgb(color) : color,
        Material: material,
        ...(look.ghost
          ? {
              CanCollide: false,
              CanQuery: false,
              CanTouch: false,
              Transparency: 1,
              CastShadow: false,
            }
          : {
              ...(look.solid === false ? { CanCollide: false } : {}),
              ...(look.airy ? { CastShadow: false } : {}),
            }),
        ...(clear ? { Transparency: clear } : {}),
      },
      ...meshOf(look.form),
    };
    model[prefix + name] = part;
    return part;
  };
}
const round = (n: number) => Math.round(n * 1e5) / 1e5;
function model(
  put: Put,
  name: string,
  parts: Parts,
  at: number[],
  k = 1,
  tall = k,
  look: Look = {},
) {
  for (const p of parts)
    put(
      name + "_" + p.name,
      p.offset.map((v, i) => v * (i === 1 ? tall : k) + at[i]),
      p.size.map((v, i) => v * (i === 1 ? tall : k)),
      p.color,
      p.material ?? "Metal",
      { ...look, form: p.form, tilt: p.tilt, clear: p.clear },
    );
}

/**
 * Tells players' devices where a round model stands, so that world/skin can lay
 * one smooth surface over it. Shows nothing by itself.
 */
function mark(m: Node, name: string, frame: Frame, key: string, scale: number) {
  builder(m, frame)(
    name + "_Skin",
    [0, 0, 0],
    [1, 1, 1],
    "ffffff",
    "SmoothPlastic",
    { ghost: true },
  );
  const part = m[name + "_Skin"] as Node;
  Object.assign(part.$properties as Node, { Tags: ["Skin"] });
  part.$attributes = { Skin: key, SkinScale: scale };
}
const rounded = (lines: readonly string[]) =>
  lines.filter((l) => /^(ball|egg)\|/.test(l)).length >= 3;
/** Somebody sculpted it, the joiner makes it, or it is round enough to calculate a smooth skin. */
const smoothed = (site: Site, key: string) =>
  site.figures?.[key] !== undefined ||
  rounded(site.models![key]) ||
  craftable(site.models![key]);

/** One thing to pick up. Its first part is touched, the others vanish with it. */
function find(put: Put, name: string, parts: Parts, at: number[], k: number) {
  parts.forEach((p, i) =>
    put(
      i ? `${name}_Bit${i}` : name,
      p.offset.map((v, j) => v * k + at[j]),
      p.size.map((v) => v * k),
      p.color,
      p.material ?? "SmoothPlastic",
      {
        form: p.form,
        tilt: p.tilt,
        clear: p.clear,
        ...(i ? { solid: false } : {}),
      },
    ),
  );
}

export type SiteTools = {
  /** The game brings world/skin along. */
  skins?: boolean;
  /** Meshes the joiner made of walls, frames and doors, by their name. */
  joined?: Record<string, Crafted>;
  assets: Record<string, { parts?: Parts }>;
  /** Sign text on the front of a part. */
  sign: (text: string) => Node;
  furnishings: (r: Room) => {
    parts: {
      name: string;
      position: number[];
      size: number[];
      color: number[];
      material: string;
      form?: Form;
      tilt?: Tilt;
    }[];
    flat: boolean;
  }[];
  paving: (
    r: Room,
  ) =>
    | { material: string; base: number[]; aisle: number[]; dado: number[] }
    | undefined;
};
/** Bounds of everything that is built, for ground, hills and pictures. */
export function siteBounds(w: World) {
  const site = w.site!;
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  const grow = (x: number, z: number, m: number) => {
    x0 = Math.min(x0, x - m);
    x1 = Math.max(x1, x + m);
    z0 = Math.min(z0, z - m);
    z1 = Math.max(z1, z + m);
  };
  for (const r of w.rooms) {
    const b = rectOf(site, r);
    grow(b.x - b.w / 2, b.z - b.d / 2, 0);
    grow(b.x + b.w / 2, b.z + b.d / 2, 0);
  }
  for (const r of site.routes)
    for (const p of sample(site, r)) grow(p[0], p[2], r.width / 2 + 4);
  if (site.city) {
    const c = cityPlan(site.city, site.step).bounds;
    grow(c.x - c.w / 2, c.z - c.d / 2, 0);
    grow(c.x + c.w / 2, c.z + c.d / 2, 0);
  }
  const margin = ["cliffs", "walls"].includes(site.surround) ? 14 : 44;
  return {
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    w: Math.ceil(x1 - x0 + 2 * margin),
    d: Math.ceil(z1 - z0 + 2 * margin),
  };
}

/** Surroundings the land takes over. A yard, cliffs or the void close themselves. */
export const landed = (site: Site) =>
  !!site.land && ["hills", "forest", "sea", "open"].includes(site.surround);
const grown = new WeakMap<World, LandField>();
const floorsOf = (w: World): Rect[] => {
  const site = w.site!;
  const out = w.rooms
    .filter((r) => r.area)
    .map((r) => rectOf(site, r))
    .map((r) => ({ ...r, w: r.w + 6, d: r.d + 6 }));
  if (site.city) out.push(cityPlan(site.city, site.step).bounds);
  return out;
};
/** The land of a map, nothing where the ground is a plate. */
export function landOf(w: World): LandField | undefined {
  const site = w.site;
  if (!site || !landed(site)) return undefined;
  let field = grown.get(w);
  if (!field) {
    field = growLand(site.land!, {
      seed: w.seed ?? 0,
      bounds: siteBounds(w),
      flats: floorsOf(w),
      // A way through the air needs no level ground under it.
      ways: site.routes
        .filter((r) => r.kind !== "rings")
        .map((r) => ({
          half: r.width / 2 + 2,
          line: sample(site, r, 8).filter((p) => p[1] < 8),
        })),
      step: site.step,
      sea: site.surround === "sea",
    });
    grown.set(w, field);
  }
  return field;
}

export function buildSite(w: World, map: Node, tools: SiteTools) {
  const site = w.site!;
  const seed = w.seed ?? 0;
  const bounds = siteBounds(w);
  const land: Node = { $className: "Model" };
  map.Landscape = land;
  const field = landOf(w);
  if (field)
    map.Land = landNode(field, site.land!, site.water, site.surround === "sea");
  landscape(site, seed, bounds, land, w, tools, field);
  for (const route of site.routes) {
    const m: Node = { $className: "Model" };
    map[route.id] = m;
    if (route.kind === "course") course(site, route, seed, m);
    else if (route.kind === "rings") rings(site, route, m);
    else road(site, route, m);
  }
  for (const r of w.rooms) {
    const m: Node = { $className: "Model" };
    map[r.id] = m;
    area(w, r, m, tools);
  }
  if (site.city) {
    const m: Node = { $className: "Model" };
    map.City = m;
    const put = builder(m, flat([0, 0, 0]));
    buildCity(
      site.city,
      site.step,
      w.rooms.map((r) => rectOf(site, r)),
      {
        put,
        roll: dice(seed, "city"),
        sign: tools.sign,
        place: (name, key, at, turn) => {
          const f = turned(flat(at as Vec), turn);
          model(builder(m, f), name, partsOf(site.models![key]), [0, 0, 0]);
          if (tools.skins && smoothed(site, key)) mark(m, name, f, key, 1);
        },
      },
    );
    const n = Object.keys(m).filter((k) => !k.endsWith("_Skin")).length - 1;
    if (n > cityBudget)
      throw Error(
        `City uses ${n} parts of ${cityBudget}, give it fewer blocks or simpler models on the pavement`,
      );
  }
  if (site.sky?.length) {
    const m: Node = { $className: "Model" };
    // A way or an area may be called Sky as well, its gates must stay.
    map[map.Sky ? "Above" : "Sky"] = m;
    site.sky.forEach((s, i) => {
      const at: Vec = [s.at[0] * site.step, s.at[1], s.at[2] * site.step];
      model(
        builder(m, turned(flat(at), s.turn)),
        "Sky" + i,
        partsOf(site.models![s.model]),
        [0, 0, 0],
        s.scale,
        s.scale,
        { solid: false },
      );
      if (tools.skins && smoothed(site, s.model))
        mark(m, "Sky" + i, turned(flat(at), s.turn), s.model, s.scale);
    });
  }
  const houses = new Set(
    w.rooms.filter((r) => r.area?.building).map((r) => r.id),
  );
  // Markers that only tell where a mesh belongs are no parts anybody draws.
  const size = (m: unknown) =>
    typeof m === "object"
      ? Object.keys(m as Node).filter((k) => !k.endsWith("_Skin")).length - 1
      : 0;
  for (const id of houses)
    if (size(map[id]) > buildingBudget)
      throw Error(
        `Building ${id} uses ${size(map[id])} parts of ${buildingBudget}, place less furniture`,
      );
  let count = Object.entries(map).reduce(
    (n: number, [id, m]) =>
      n + (houses.has(id) || (site.city && id === "City") ? 0 : size(m)),
    0,
  );
  // Trees that only fill the land step back for what was placed on purpose.
  const grown = Object.keys(land)
    .filter((k) => /^Scatter\d/.test(k))
    .sort((a, b) => parseInt(b.slice(7)) - parseInt(a.slice(7)));
  // The game adds parts of its own to the map later.
  for (let i = 0; i < grown.length && count > partBudget - 200; i++) {
    delete land[grown[i]];
    count--;
    // Never half a tree.
    const same = (k?: string) => k?.match(/^Scatter\d+/)?.[0];
    while (same(grown[i + 1]) === same(grown[i])) {
      delete land[grown[++i]];
      count--;
    }
  }
  if (count > partLimit)
    throw Error(
      `Site uses ${count} parts of ${partLimit}, lower density or remove routes`,
    );
}

function landscape(
  site: Site,
  seed: number,
  b: Rect,
  land: Node,
  w: World,
  tools: SiteTools,
  field?: LandField,
) {
  const put = builder(land, flat([0, 0, 0]));
  const roll = dice(seed, "landscape");
  const { color, material } = site.ground;
  if (site.surround === "void") {
    // Low clouds give a sense of height without hiding the way.
    for (let i = 0; i < 26; i++) {
      const x = b.x + (roll() - 0.5) * (b.w + 160),
        z = b.z + (roll() - 0.5) * (b.d + 160),
        y = -46 - roll() * 50;
      for (let k = 0; k < 3; k++) {
        const s = 16 + roll() * 16;
        put(
          `Cloud${i}_${k}`,
          [x + (k - 1) * 13, y + (k % 2) * 3, z + roll() * 8],
          [s, s, s],
          "eef4fa",
          "SmoothPlastic",
          { form: "ball", solid: false },
        );
      }
    }
    return;
  }
  if (field) {
    // The land grows when the game starts. Until then these carry whoever is there.
    floorsOf(w).forEach((r, i) =>
      put(
        i ? "Footing" + i : "Ground",
        [r.x, -1.6, r.z],
        [Math.min(2040, r.w), 2, Math.min(2040, r.d)],
        color,
        material,
        { clear: 1, airy: true },
      ),
    );
    beyond(site, field, put);
  } else {
    put("Ground", [b.x, -1, b.z], [b.w, 2, b.d], color, material);
    const lying = pavedWith(site, {}, material);
    if (lying === "meadow" || lying === "earth")
      (land.Ground as Node).$attributes = { Relief: lying };
  }
  if (field) {
    // Hills, shore and islands are part of the land.
  } else if (site.surround === "sea") {
    coast(b, color, material, put, roll);
    put(
      "Shallows",
      [b.x, -3.6, b.z],
      [b.w + 110, 1, b.d + 110],
      lighter(site.water, 0.3),
      "SmoothPlastic",
      { solid: false },
    );
    // From a plane, a mast or a tower one sees far. Nobody may see the sea end.
    for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1])
        put(
          i || j ? `Sea${i + 1}${j + 1}` : "Sea",
          [b.x + i * 2040, -4.4, b.z + j * 2040],
          [2040, 1, 2040],
          site.water,
          "SmoothPlastic",
          { solid: false },
        );
  } else if (site.surround === "forest" && !site.scatter.length)
    woods(b, color, put, roll);
  else if (site.surround === "cliffs") cliffs(site, b, put, roll, land, tools);
  else if (site.surround === "walls") walls(site, b, put, roll);
  else if (site.surround !== "open" && material === "Plastic")
    terraces(b, color, put, roll);
  else if (site.surround !== "open") {
    // Half-sunken balls read as hills and close the view at the edge.
    const around = 2 * (b.w + b.d);
    const n = Math.min(44, Math.ceil(around / 46));
    for (let i = 0; i < n; i++) {
      const [x, z] = perimeter(b, i / n);
      const size = 70 + roll() * 60;
      const out = unit([x - b.x, 0, z - b.z]);
      const at = [x + out[0] * size * 0.34, z + out[2] * size * 0.34];
      if (i % 2) {
        // A paler second row suggests distance.
        const far = size * 1.7;
        put(
          "Ridge" + i,
          [x + out[0] * far, -far * 0.16, z + out[2] * far],
          [far * (1.2 + roll() * 0.5), far * (0.8 + roll() * 0.4), far * 1.3],
          rgb(color).map((v, k) => v * 0.5 + [0.58, 0.68, 0.76][k] * 0.5),
          "SmoothPlastic",
          { form: "egg", solid: false, tilt: [0, roll() * 180, 0] },
        );
      }
      put(
        "Hill" + i,
        [at[0], -size * (0.18 + roll() * 0.12), at[1]],
        [size, size, size],
        darker(color, 0.06 + roll() * 0.14),
        material,
        { form: "ball" },
      );
    }
  }

  if (site.skyline && site.surround !== "sea")
    skyline(site.skyline, b, put, roll);
  // Trees go on over the hills behind the places.
  const g = field ? { ...b, w: b.w + 260, d: b.d + 260 } : b;

  const areas = w.rooms.map((r) => rectOf(site, r));
  const lines = site.routes
    .filter((r) => r.kind !== "rings")
    .map((r) => ({ half: r.width / 2, line: sample(site, r, 8) }));
  const free = (x: number, z: number, clear: number) =>
    !areas.some((r) => away(r, x, z) < clear) &&
    !lines.some(({ half, line }) =>
      line.some(
        (p) => p[1] < 24 && Math.hypot(p[0] - x, p[2] - z) < half + clear + 4,
      ),
    );
  if (site.ground.checker) {
    // Large maps get large tiles, the count stays about the same.
    const tile = Math.max(12, Math.round(Math.sqrt((b.w * b.d) / 700)));
    for (let i = 0; i < Math.ceil(b.w / tile); i++)
      for (let j = i % 2; j < Math.ceil(b.d / tile); j += 2) {
        const w = Math.min(tile, b.w - i * tile),
          d = Math.min(tile, b.d - j * tile);
        const x = b.x - b.w / 2 + i * tile + w / 2,
          z = b.z - b.d / 2 + j * tile + d / 2;
        // Tiles that lie completely under an area would never be seen.
        const covered =
          w > 0 &&
          d > 0 &&
          areas.some(
            (r) =>
              Math.abs(x - r.x) + w / 2 <= r.w / 2 &&
              Math.abs(z - r.z) + d / 2 <= r.d / 2,
          );
        if (!covered && w > 0 && d > 0)
          put(
            `Tile${i}_${j}`,
            [x, 0.01, z],
            [w, 0.06, d],
            lighter(color, 0.1),
            material,
            { solid: false },
          );
      }
  }
  // Patches and low mounds break up the flat ground. Patches never overlap.
  const laid: number[][] = [];
  for (
    let i = 0;
    i < (field || ["cliffs", "walls"].includes(site.surround) ? 0 : 46);
    i++
  ) {
    const x = b.x + (roll() - 0.5) * (b.w - 40),
      z = b.z + (roll() - 0.5) * (b.d - 40);
    const size = 18 + roll() * 34;
    // A floor of studs stays one calm plane.
    if (material === "Plastic") break;
    if (i % 3 === 0 && free(x, z, size * 0.34))
      put(
        "Mound" + i,
        [x, -size * 0.41, z],
        [size, size, size],
        darker(color, roll() * 0.1),
        material,
        { form: "ball" },
      );
    else if (
      free(x, z, size / 2) &&
      laid.every(
        (p) =>
          Math.max(Math.abs(p[0] - x), Math.abs(p[1] - z)) > (p[2] + size) / 2,
      )
    ) {
      laid.push([x, z, size]);
      put(
        "Patch" + i,
        [x, 0.01 + i * 0.004, z],
        [size, 0.04, size],
        i % 2 ? darker(color, 0.08) : lighter(color, 0.09),
        material,
        { form: "round", solid: false },
      );
    }
  }
  if (!site.scatter.length || !site.density) return;
  const known = (key: string) =>
    site.models?.[key]
      ? partsOf(site.models[key])
      : // Ground cover is the engine's own geometry, so no plan has to list it.
        (tools.assets[key]?.parts ??
        (nature.find((n) => n.key === key)!.parts as unknown as Parts));
  const reachOf = (parts: Parts) =>
    Math.max(
      ...parts.flatMap((p) =>
        [0, 2].map((k) => Math.abs(p.offset[k]) + hull(p)[k] / 2),
      ),
    );
  let spent = 0;
  /** Everything that stands on the ground so far, as x, z and radius. */
  const stood: number[][] = [];
  // Nothing grows in front of a sign. Both corners stay free, it uses one.
  for (const room of w.rooms) {
    if (!room.sign || !room.area) continue;
    const [wide, deep] = sidesOf(room.area);
    const [fx, , fz] = outward[room.area.turn];
    const c = areaCenter(site, room);
    for (const s of [-1, 1]) {
      const side = s * Math.max(wide / 2 - 9, 10);
      const out = deep / 2 + 6;
      stood.push([c[0] + fx * out - fz * side, c[2] + fz * out + fx * side, 8]);
    }
  }
  const open = (x: number, z: number, clear: number) =>
    free(x, z, clear) &&
    stood.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + clear * 0.6);
  const plant = (
    name: string,
    key: string,
    x: number,
    z: number,
    k: number,
    tall = k,
    room = 3,
  ) => {
    if (!key) return false;
    const parts = known(key);
    const reach = reachOf(parts) * k;
    // Past the edge there is a lower beach or nothing, plants would hover.
    if (
      Math.abs(x - g.x) + reach > g.w / 2 ||
      Math.abs(z - g.z) + reach > g.d / 2
    )
      return false;
    // On grown land they stand where it is neither steep nor wet.
    if (field && (field.at(x, z) < waterLevel + 3 || field.slope(x, z) > 0.62))
      return false;
    const y = field ? field.at(x, z) - field.slope(x, z) * 0.8 : 0;
    if (spent + parts.length > 2100 || !open(x, z, reach + room)) return false;
    spent += parts.length;
    stood.push([x, z, reach]);
    const turn = Math.round(roll() * 360);
    for (const p of parts) {
      const slim = Math.min(p.size[0], p.size[2]) * k < 2.6;
      model(
        builder(land, turned(flat([x, y, z]), turn)),
        `${name}_${key}`,
        [p],
        [0, 0, 0],
        k,
        tall,
        // Crowns collide as boxes, so players walk through leaves instead.
        p.form === "egg" && !slim ? { solid: false } : {},
      );
    }
    return true;
  };
  const [red, green, blue] = rgb(color);
  const grassy =
    material === "Grass" ||
    (material === "Plastic" && green > red && green > blue);
  const low = [
    ...new Set([
      ...site.scatter.filter((k) => reachOf(known(k)) < 3.4),
      ...(site.cover ??
        (grassy ? ["GrassTuft", "FlowerPatch", "Bush"] : ["Rocks"])),
    ]),
  ];
  // A pond close to the middle gives the map a second quiet place.
  if (grassy && low.length && site.surround !== "sea" && !field)
    pond(put, b, site.water, roll, open, plant, stood);

  // On large maps ways and edges get fewer low plants, otherwise nothing is
  // left for the trees between the areas.
  const spots =
    lines.reduce(
      (n, { line }) =>
        n +
        line.reduce((s, p, i) => s + (i ? gap(line[i - 1], p) : 0), 0) / 3.75,
      0,
    ) + areas.reduce((n, r) => n + (2 * (r.w + r.d)) / 17, 0);
  const thin = Math.max(1, (spots * 6) / 1100);
  // Low plants line the ways, so nothing starts right at bare ground.
  lines.forEach(({ half, line }, n) => {
    let run = 0;
    for (let i = 1; i < line.length; i++) {
      run += gap(line[i - 1], line[i]);
      if (run < 7.5 * thin || line[i][1] > 2) continue;
      run = 0;
      const along = unit(add(line[i], line[i - 1], -1));
      for (const s of [-1, 1]) {
        const far = half + 7.5 + roll() * 5;
        plant(
          `Way${n}_${i}${s < 0 ? "L" : "R"}`,
          low[Math.floor(roll() * low.length)],
          line[i][0] - along[2] * far * s,
          line[i][2] + along[0] * far * s,
          0.7 + roll() * 0.5,
          undefined,
          0,
        );
      }
    }
  });
  // A loose border around every area softens its straight edge.
  areas.forEach((r, n) => {
    const around = Math.floor((2 * (r.w + r.d)) / (17 * thin));
    for (let i = 0; i < around; i++) {
      const off = 5.5 + roll() * 3.5;
      const [x, z] = perimeter(
        { x: r.x, z: r.z, w: r.w + off * 2, d: r.d + off * 2 },
        (i + roll() * 0.5) / around,
      );
      const key = low[Math.floor(roll() * low.length)];
      plant(`Edge${n}_${i}`, key, x, z, 0.7 + roll() * 0.6, undefined, 0);
    }
  });
  const pitch = 34 - 2 * site.density;
  const cells: [number, number, number][] = [];
  for (let x = g.x - g.w / 2 + 14; x < g.x + g.w / 2 - 8; x += pitch)
    for (let z = g.z - g.d / 2 + 14; z < g.z + g.d / 2 - 8; z += pitch)
      cells.push([
        x + (roll() - 0.5) * pitch * 0.7,
        z + (roll() - 0.5) * pitch * 0.7,
        roll(),
      ]);
  if (site.surround === "forest")
    for (let i = 0; i < 150; i++) {
      const [x, z] = perimeter({ ...b, w: b.w - 34, d: b.d - 34 }, i / 150);
      cells.push([
        x + (roll() - 0.5) * 22,
        z + (roll() - 0.5) * 22,
        roll() * 0.6,
      ]);
    }
  // Under a part limit the most random cells win, so gaps spread evenly.
  cells.sort((p, q) => p[2] - q[2]);
  cells.forEach(([x, z], i) => {
    const key = site.scatter[Math.floor(roll() * site.scatter.length)];
    const block = key === "CityBlock";
    const k = (block ? 1.5 : 0.95) + roll() * 0.8;
    // Houses of one size read as crates, so they also vary in height.
    const tall = block ? k * (1 + roll() * roll() * 3) : k;
    if (!plant("Scatter" + i, key, x, z, k, tall)) return;
    if (block) return;
    // Groups of different sizes look grown, evenly spaced singles do not.
    const reach = stood.at(-1)![2];
    const angle = roll() * Math.PI * 2;
    for (let n = 0; n < 2; n++) {
      const mate =
        n || reach < 3.4 ? low[Math.floor(roll() * low.length)] : key;
      if (!mate) continue;
      const size =
        mate === key ? k * (0.6 + roll() * 0.25) : 0.7 + roll() * 0.6;
      const far = reach + reachOf(known(mate)) * size + 0.6 + roll() * 2;
      plant(
        `Scatter${i}${"ab"[n]}`,
        mate,
        x + Math.cos(angle + n * 2.2) * far,
        z + Math.sin(angle + n * 2.2) * far,
        size,
        undefined,
        0.4,
      );
    }
  });
}
/** Rock colours that go with a ground, bottom to top. */
function strata(site: Site) {
  const base =
    {
      Grass: "b9795a",
      Sand: "d98f5c",
      Snow: "8fb4dc",
      Slate: "7a6aa6",
    }[site.ground.material as string] ?? "9a8c86";
  // Dull ground belongs to dull rock.
  const [low, , high] = [...rgb(site.ground.color)].sort((p, q) => p - q);
  if (site.ground.material === "Grass" && (high - low) / high < 0.35)
    return ["3a3a3e", "4a494c", "5b595a"].map(rgb);
  return [darker(base, 0.3), darker(base, 0.12), lighter(base, 0.1)];
}
/** Where the grown land ends, a plain sheet goes on to the horizon. */
function beyond(site: Site, f: LandField, put: Put) {
  const sea = site.surround === "sea";
  const far = 2040;
  const [w, d] = [f.cell * (f.columns - 1), f.cell * (f.rows - 1)];
  const across = [
    [f.x - far, far],
    [f.x, w],
    [f.x + w, far],
  ];
  const along = [
    [f.z - far, far],
    [f.z, d],
    [f.z + d, far],
  ];
  let n = 0;
  for (const [i, [x, wide]] of across.entries())
    for (const [k, [z, deep]] of along.entries()) {
      if (i === 1 && k === 1) continue;
      for (let from = 0; from < wide; from += far)
        for (let start = 0; start < deep; start += far) {
          const [sx, sz] = [
            Math.min(far, wide - from),
            Math.min(far, deep - start),
          ];
          put(
            "Beyond" + n++,
            [
              x + from + sx / 2,
              sea ? waterLevel - 0.7 : flatLevel - 1.2,
              z + start + sz / 2,
            ],
            [sx, 1, sz],
            sea ? site.water : site.land!.top[1],
            sea ? "SmoothPlastic" : site.land!.top[0],
            { solid: false },
          );
        }
    }
}
/**
 * The shore of an island: land and sand reach out in steps, so nobody sees the
 * rectangle the map is made of, and small islands lie around it. One of them is an
 * arch to go through, by boat, by plane or swimming.
 */
function coast(
  b: Rect,
  color: string,
  material: string,
  put: Put,
  roll: () => number,
) {
  const sand = "e6d2a0";
  put("Beach", [b.x, -2.1, b.z], [b.w + 26, 2, b.d + 26], sand, "Sand");
  const sides = [
    { x: 0, z: -1, long: b.w, far: b.d },
    { x: 1, z: 0, long: b.d, far: b.w },
    { x: 0, z: 1, long: b.w, far: b.d },
    { x: -1, z: 0, long: b.d, far: b.w },
  ];
  sides.forEach((side, k) => {
    for (let along = 0, i = 0; along < side.long; i++) {
      const wide = Math.min(side.long - along, 22 + roll() * 34);
      const middle = along + wide / 2 - side.long / 2;
      const out = i % 3 === 2 ? 0 : 5 + roll() * 15;
      const beach = 13 + out + 5 + roll() * 12;
      const lay = (
        name: string,
        reach: number,
        y: number,
        tone: string,
        what: string,
      ) =>
        put(
          `${name}${k}_${i}`,
          [
            b.x + side.x * (side.far / 2 + reach / 2) + (side.x ? 0 : middle),
            y,
            b.z + side.z * (side.far / 2 + reach / 2) + (side.x ? middle : 0),
          ],
          side.x ? [reach, 2, wide] : [wide, 2, reach],
          tone,
          what,
        );
      if (out) lay("Cape", out, -1, color, material);
      // A hair lower than the beach under it, two planes at one height flicker.
      lay("Sandbank", beach, -2.14 - (i % 2) * 0.03, sand, "Sand");
      along += wide;
    }
  });
  const stone = "9aa3a8";
  const around = 7;
  const first = roll() * Math.PI * 2;
  for (let i = 0; i < around; i++) {
    const angle = first + ((i + roll() * 0.5) / around) * Math.PI * 2;
    const far = Math.hypot(b.w, b.d) / 2 + 130 + ((i * 3) % around) * 85;
    const x = b.x + Math.cos(angle) * far;
    const z = b.z + Math.sin(angle) * far;
    const k = 0.9 + roll() * 0.7;
    let n = 0;
    const block = (
      at: number[],
      size: number[],
      tone: string | number[],
      what = material === "Plastic" ? "Plastic" : "Slate",
    ) =>
      put(
        `Islet${i}_${n++}`,
        [x + at[0] * k, at[1] * k - 4, z + at[2] * k],
        size.map((v) => v * k),
        tone,
        what,
      );
    if (i % 3 === 1) {
      // Wide enough for a small plane.
      for (const s of [-1, 1]) {
        block([s * 27, 8, 0], [20, 16, 22], stone);
        block([s * 25, 24, 1], [14, 16, 17], lighter(stone, 0.12));
        block([s * 22, 37, 0], [14, 10, 15], stone);
      }
      block([0, 46, 0], [60, 9, 16], lighter(stone, 0.12));
      block([5, 52, 0], [34, 4, 12], color, material);
      continue;
    }
    block([0, 1.6, 0], [52, 4.8, 40], sand, "Sand");
    block([4, 3, -3], [34, 5, 26], color, material);
    block([-11, 5.2, 6], [11, 9, 10], stone);
    block([-7, 3.6, 13], [7, 6, 7], lighter(stone, 0.12));
    const tall = 13 + roll() * 6;
    for (let s = 0; s < 3; s++)
      block(
        [8 + s * 1.3, 5.5 + (s + 0.5) * (tall / 3), -4],
        [2.6 - s * 0.3, tall / 3 + 0.2, 2.6 - s * 0.3],
        "9a6a3c",
        "Wood",
      );
    for (const [dx, dz] of [
      [6, 0],
      [-6, 0],
      [0, 6],
      [0, -6],
    ])
      block(
        [11 + dx, 5.2 + tall, -4 + dz],
        [dx ? 11 : 4, 1.4, dz ? 11 : 4],
        "4fae4a",
        "SmoothPlastic",
      );
    block([11, 6 + tall, -4], [5, 1.8, 5], "5fc257", "SmoothPlastic");
  }
}
/**
 * Steep walls of layered rock around a compact map. Every block has its own
 * height and depth, growth hangs over the edge, and giants look in from behind.
 */
function cliffs(
  site: Site,
  b: Rect,
  put: Put,
  roll: () => number,
  land: Node,
  tools: SiteTools,
) {
  const { color, material } = site.ground;
  const tones = strata(site);
  const flush = { solid: false };
  const sides: [number, number, number, number][] = [
    [0, -1, b.w, b.d],
    [1, 0, b.d, b.w],
    [0, 1, b.w, b.d],
    [-1, 0, b.d, b.w],
  ];
  sides.forEach(([dx, dz, long, across], q) => {
    const n = Math.round((long + 20) / 21);
    const pitch = (long + 20) / n;
    const at = (u: number, out: number, y: number) => [
      b.x + dx * (across / 2 + out) + dz * u,
      y,
      b.z + dz * (across / 2 + out) + dx * u,
    ];
    const dims = (u: number, h: number, out: number) =>
      dx ? [out, h, u] : [u, h, out];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * pitch - (long + 20) / 2;
      const name = `Cliff${q}_${i}`;
      // Neighbours never end in the same plane, equal faces would flicker.
      const own = 0.23 * (i % 3) + 0.07 * q;
      const high = Math.round(25 + roll() * 11 + (i % 3 === 1 ? 5 : 0)) + own;
      let y = -1;
      for (const [k, share] of [0.4, 0.34, 0.26].entries()) {
        const h = high * share;
        // Layers step back and forth, so light catches every edge.
        const back = 1.5 * k + Math.round(roll() * 3) * 0.8 + own;
        put(
          `${name}_${k}`,
          at(u, 9 + back, y + h / 2),
          dims(pitch + 0.8 + (k % 2), h + 0.3, 18),
          tones[k].map((v) => v * (0.94 + roll() * 0.12)),
          "Slate",
        );
        y += h;
      }
      const lip = 2.2 + roll() * 2.6;
      put(
        name + "_Top",
        at(u, 8.6 + own - lip / 2, y + 1.2),
        dims(pitch + 0.6, 2.8, 20 + lip),
        i % 2 ? color : lighter(color, 0.1),
        material,
      );
      // Growth hangs down in tongues of different length.
      for (let k = 0; k < 3; k++) {
        const h = 3 + roll() * 6;
        put(
          `${name}_Vine${k}`,
          at(
            u + ((k + 0.5) / 3 - 0.5) * pitch,
            -1.2 - lip / 2,
            y + 1.6 - h / 2,
          ),
          dims(pitch / 3.4, h, 1.6 + roll()),
          k % 2 ? color : darker(color, 0.1),
          material === "Grass" ? "SmoothPlastic" : material,
          { form: "egg", ...flush },
        );
      }
    }
  });
  // Giants of the same world stand behind the edge and give the place a scale.
  const keys = site.scatter
    .map((k) => ({
      k,
      parts: (site.models?.[k]
        ? partsOf(site.models[k])
        : tools.assets[k].parts!) as Parts,
    }))
    .map((m) => ({
      ...m,
      tall: Math.max(...m.parts.map((p) => p.offset[1] + hull(p)[1] / 2)),
      wide: Math.max(
        ...m.parts.map(
          (p) =>
            Math.max(Math.abs(p.offset[0]), Math.abs(p.offset[2])) +
            Math.max(hull(p)[0], hull(p)[2]) / 2,
        ),
      ),
    }))
    .sort((p, q) => q.tall / q.wide - p.tall / p.wide)
    // Stones and bushes turn into shapeless lumps at this size.
    .filter((m, i) => i === 0 || (m.tall > m.wide * 1.5 && m.tall > 5))
    .slice(0, 3);
  const count = Math.round((b.w + b.d) / 32);
  for (let i = 0; i < count; i++) {
    const far = 40 + (i % 3) * 26 + roll() * 10;
    const [x, z] = perimeter(
      { ...b, w: b.w + far * 2, d: b.d + far * 2 },
      (i + roll() * 0.4) / count,
    );
    const m = keys[i % keys.length];
    const k = Math.min((62 + (i % 3) * 24 + roll() * 16) / m.tall, 46 / m.wide);
    model(
      builder(land, turned(flat([x, -2, z]), roll() * 360)),
      `Giant${i}_${m.k}`,
      m.parts,
      [0, 0, 0],
      k,
      k,
      flush,
    );
  }
}
/**
 * A yard dug into the ground: walls of large earth blocks in steps, a lid of
 * grass that hangs over in teeth, a few trees on top.
 */
function walls(site: Site, b: Rect, put: Put, roll: () => number) {
  const { color } = site.ground;
  const cell = (v: number) => Math.round(v / 2) * 2;
  const sides: [number, number, number, number][] = [
    [0, -1, b.w, b.d],
    [1, 0, b.d, b.w],
    [0, 1, b.w, b.d],
    [-1, 0, b.d, b.w],
  ];
  sides.forEach(([dx, dz, long, across], q) => {
    const n = Math.round((long + 36) / 34);
    const pitch = (long + 36) / n;
    const at = (u: number, out: number, y: number) => [
      b.x + dx * (across / 2 + out) + dz * u,
      y,
      b.z + dz * (across / 2 + out) + dx * u,
    ];
    const dims = (u: number, h: number, out: number) =>
      dx ? [out, h, u] : [u, h, out];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * pitch - (long + 36) / 2;
      // Two steps, the back one higher. Neighbours differ in height and depth.
      for (const [k, [deep, from]] of [
        [28, -1],
        [26, 27],
      ].entries()) {
        const own = 0.11 * (i % 3) + 0.05 * q;
        const h = cell((k ? 40 : 24) + ((i * 7 + q * 3) % 4) * 4) + own;
        const out = from + deep / 2 + ((i + k) % 2) * 2 + own;
        const name = `Wall${q}_${i}_${k}`;
        const grass = (i + k) % 2 ? color : lighter(color, 0.12);
        put(
          name,
          at(u, out, h / 2 - 1),
          dims(pitch + 0.4, h, deep),
          (i + k + q) % 2 ? "8f5f3a" : "9b6942",
          "Plastic",
        );
        // A darker band gives the high face a middle.
        put(
          name + "Band",
          at(u, out - deep / 2 - 0.2, h * 0.36),
          dims(pitch * 0.7, 6, 1.2),
          "7d5231",
          "Plastic",
          { solid: false },
        );
        put(
          name + "Top",
          at(u, out - 1, h),
          dims(pitch + 0.4, 2, deep + 2),
          grass,
          "Plastic",
        );
        const teeth = 4;
        for (let j = 0; j < teeth; j++) {
          const drop = cell(3 + roll() * 7);
          put(
            `${name}Tooth${j}`,
            at(
              u + ((j + 0.5) / teeth - 0.5) * pitch,
              out - deep / 2 - 1.4,
              h - drop / 2 - 0.9,
            ),
            dims(pitch / teeth - (j % 2) * 2, drop, 1.3),
            grass,
            "Plastic",
            { solid: false },
          );
        }
        if ((i + k + q) % 3 === 0) {
          const grow = 1.2 + roll() * 0.6;
          const spot = [u + (roll() - 0.5) * pitch * 0.5, out + 2] as const;
          put(
            name + "Trunk",
            at(spot[0], spot[1], h + 1 + 2.5 * grow),
            [2, 5 * grow, 2],
            "7a4f2e",
            "Plastic",
            { solid: false },
          );
          for (let j = 0; j < 3; j++)
            put(
              `${name}Leaf${j}`,
              at(spot[0], spot[1], h + 1 + (5.6 + j * 3) * grow),
              [(9 - j * 2.4) * grow, 3 * grow, (9 - j * 2.4) * grow],
              darker(color, j % 2 ? 0.16 : 0.3),
              "Plastic",
              { solid: false },
            );
        }
      }
    }
  });
}
/** Houses behind the edge. Rows of windows tell that they are houses. */
function skyline(tone: string, b: Rect, put: Put, roll: () => number) {
  const n = Math.min(26, Math.round((b.w + b.d) / 26));
  for (let i = 0; i < n; i++) {
    const far = 78 + (i % 3) * 30;
    const [x, z] = perimeter(
      { ...b, w: b.w + far * 2, d: b.d + far * 2 },
      (i + 0.3 + roll() * 0.4) / n,
    );
    const w = 26 + Math.round(roll() * 5) * 4,
      h = 84 + ((i * 5) % 7) * 14;
    const wall = i % 3 ? lighter(tone, (i % 4) * 0.09) : darker(tone, 0.12);
    put(`House${i}`, [x, h / 2 - 2, z], [w, h, w], wall, "SmoothPlastic", {
      solid: false,
    });
    // Bands of glass run around, a lift house and a mast stand on the roof.
    const rows = Math.floor((h - 34) / 13);
    for (let k = 0; k < rows; k++)
      put(
        `House${i}Glass${k}`,
        [x, h - 10 - k * 13, z],
        [w + 0.6, 6, w + 0.6],
        (i + k) % 4 ? "bfe6ff" : "ffe9a8",
        "SmoothPlastic",
        { solid: false },
      );
    for (const s of [-1, 1])
      put(
        `House${i}Rib${s < 0 ? "L" : "R"}`,
        [x + s * w * 0.2, h / 2 - 2, z],
        [2.4, h, w + 1.2],
        wall,
        "SmoothPlastic",
        { solid: false },
      );
    put(
      `House${i}Ribs`,
      [x, h / 2 - 2, z],
      [w + 1.2, h, 2.4],
      wall,
      "SmoothPlastic",
      { solid: false },
    );
    put(
      `House${i}Roof`,
      [x, h + 1.5, z],
      [w * 0.5, 7, w * 0.4],
      darker(tone, 0.2),
      "SmoothPlastic",
      { solid: false },
    );
  }
}
/** Hills for a world of studs: stacked blocks of earth, each with a lid of grass. */
function terraces(b: Rect, color: string, put: Put, roll: () => number) {
  const n = Math.min(34, Math.ceil((2 * (b.w + b.d)) / 62));
  const cell = (v: number) => Math.round(v / 2) * 2;
  for (let i = 0; i < n; i++) {
    const [x, z] = perimeter(b, i / n);
    const out = unit([x - b.x, 0, z - b.z]);
    // Every second one stands further back and higher, so the edge has depth.
    const back = i % 2;
    const wide = cell(64 + roll() * 26 + back * 30);
    const away = wide * (0.42 + back * 0.55);
    let [cx, cz] = [cell(x + out[0] * away), cell(z + out[2] * away)];
    let base = -2;
    for (let k = 0; k < 3; k++) {
      const w = cell(wide * (1 - k * 0.27)),
        d = cell(wide * (0.86 - k * 0.24)),
        h = cell((back ? 16 : 9) + roll() * 6);
      put(
        `Hill${i}_${k}`,
        [cx, base + h / 2, cz],
        [w - 2, h, d - 2],
        k % 2 ? "9c6b43" : "8d5f3b",
        "Plastic",
      );
      put(
        `Hill${i}_${k}Top`,
        [cx, base + h + 1, cz],
        [w, 2, d],
        k % 2 ? lighter(color, 0.12) : darker(color, 0.05),
        "Plastic",
      );
      // Grass hangs over the side people look at, in teeth of different length.
      const side = Math.abs(out[0]) > Math.abs(out[2]) ? 0 : 2;
      const face = side ? d : w;
      const span = side ? w : d;
      for (let j = 0; j < 5; j++) {
        const long = cell(2 + roll() * 6);
        const along = ((j + 0.2 + roll() * 0.6) / 5 - 0.5) * span;
        const front = -Math.sign(out[side]) * (face / 2 - 0.4);
        put(
          `Hill${i}_${k}Edge${j}`,
          side
            ? [cx + along, base + h - long / 2 + 0.1, cz + front]
            : [cx + front, base + h - long / 2 + 0.1, cz + along],
          side
            ? [cell(5 + roll() * 6), long, 1]
            : [1, long, cell(5 + roll() * 6)],
          k % 2 ? lighter(color, 0.12) : darker(color, 0.05),
          "Plastic",
          { solid: false },
        );
      }
      // One tree per step, close to the edge.
      const [tx, tz] = side
        ? [cx + (roll() - 0.5) * w * 0.7, cz - Math.sign(out[2]) * d * 0.43]
        : [cx - Math.sign(out[0]) * w * 0.43, cz + (roll() - 0.5) * d * 0.7];
      const grow = 1 + roll() * 0.7;
      const shade = 0.22 + roll() * 0.12;
      const top = base + h + 2;
      put(
        `Hill${i}_${k}Trunk`,
        [tx, top + 2 * grow, tz],
        [1.6, 4 * grow, 1.6],
        "7a4f2e",
        "Plastic",
        { solid: false },
      );
      for (let j = 0; j < 3; j++)
        put(
          `Hill${i}_${k}Leaf${j}`,
          [tx, top + (4.4 + j * 2.6) * grow, tz],
          [(7.4 - j * 2) * grow, 2.6 * grow, (7.4 - j * 2) * grow],
          darker(color, j % 2 ? shade - 0.12 : shade),
          "Plastic",
          { solid: false },
        );
      base += h + 2;
      cx += cell((roll() - 0.5) * wide * 0.16);
      cz += cell((roll() - 0.5) * wide * 0.16);
    }
  }
}
type Plant = (
  name: string,
  key: string,
  x: number,
  z: number,
  k: number,
  tall?: number,
  room?: number,
) => boolean;
/** Water with a rim of stones, reeds and lily pads on the free spot nearest the middle. */
function pond(
  put: Put,
  b: Rect,
  water: string,
  roll: () => number,
  open: (x: number, z: number, clear: number) => boolean,
  plant: Plant,
  stood: number[][],
) {
  let best: { x: number; z: number; r: number; far: number } | undefined;
  for (let i = 0; i < 160; i++) {
    const x = b.x + (roll() - 0.5) * (b.w - 60),
      z = b.z + (roll() - 0.5) * (b.d - 60),
      r = 13 + roll() * 9;
    const far = Math.hypot(x - b.x, z - b.z) - r * 4;
    if ((!best || far < best.far) && open(x, z, r + 4)) best = { x, z, r, far };
  }
  if (!best) return;
  const { x, z, r } = best;
  const flush = { solid: false };
  const disc = (
    name: string,
    dx: number,
    dz: number,
    y: number,
    d: number,
    c: string | number[],
    m: string,
  ) =>
    put(name, [x + dx, y, z + dz], [d, 0.1, d], c, m, {
      form: "round",
      ...flush,
    });
  // Two overlapping circles give an outline that is not a circle.
  const side = r * 0.72;
  for (const [i, [dx, dz, k]] of [
    [0, 0, 1],
    [side, side * 0.35, 0.68],
  ].entries()) {
    disc("PondShore" + i, dx, dz, 0.24, r * 2 * k + 4, "dcc893", "Sand");
    disc(
      "PondWater" + i,
      dx,
      dz,
      0.3,
      r * 2 * k,
      lighter(water, 0.12),
      "SmoothPlastic",
    );
    disc("PondDeep" + i, dx, dz, 0.34, r * 1.3 * k, water, "SmoothPlastic");
  }
  const inside = (px: number, pz: number) =>
    Math.hypot(px, pz) < r - 0.5 ||
    Math.hypot(px - side, pz - side * 0.35) < r * 0.68 - 0.5;
  for (let i = 0; i < 26; i++) {
    const big = i % 2 === 0;
    const a = (i / 26) * Math.PI * 2 + roll() * 0.16;
    const px = (big ? 0 : side) + Math.cos(a) * (big ? r : r * 0.68) * 1.05,
      pz = (big ? 0 : side * 0.35) + Math.sin(a) * (big ? r : r * 0.68) * 1.05;
    if (inside(px, pz)) continue;
    const k = 1.4 + roll() * 1.8;
    put(
      "PondStone" + i,
      [x + px, 0.3, z + pz],
      [k * 1.3, k, k * 1.1],
      i % 3 ? "9aa0aa" : "b3b8bf",
      "Slate",
      { tilt: [roll() * 40 - 20, roll() * 90, roll() * 40 - 20] },
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = roll() * Math.PI * 2,
      d = r * (0.3 + roll() * 0.5),
      k = 2 + roll() * 1.4;
    const at = [Math.cos(a) * d, Math.sin(a) * d];
    put(
      "PondLeaf" + i,
      [x + at[0], 0.44 + i * 0.01, z + at[1]],
      [k, 0.12, k],
      i % 2 ? "5fb45a" : "78c766",
      "SmoothPlastic",
      { form: "round", ...flush },
    );
    if (i % 2)
      put(
        "PondBloom" + i,
        [x + at[0], 0.8, z + at[1]],
        [k * 0.5, 0.6, k * 0.5],
        "ffb3d1",
        "SmoothPlastic",
        { form: "egg", ...flush },
      );
  }
  for (const [i, a] of [2.4, 3, 4.1].entries())
    plant(
      "PondReeds" + i,
      "WaterReeds",
      x + Math.cos(a) * r * 0.86,
      z + Math.sin(a) * r * 0.86,
      1 + roll() * 0.4,
      undefined,
      0,
    );
  stood.push([x, z, r + 2], [x + side, z + side * 0.35, r * 0.68 + 2]);
}
/** Rows of dark firs around a place nobody planted anything in. */
function woods(b: Rect, color: string, put: Put, roll: () => number) {
  const n = Math.min(90, Math.ceil((2 * (b.w + b.d)) / 15));
  for (let i = 0; i < n * 2; i++) {
    const row = i % 2;
    const [x, z] = perimeter(b, (i + roll() * 0.8) / (n * 2));
    const out = unit([x - b.x, 0, z - b.z]);
    const far = (row ? 30 : 6) + roll() * 16;
    const high = (row ? 58 : 40) + roll() * 30;
    const at = [x + out[0] * far, z + out[2] * far];
    // The second row stands in the haze.
    const tone = rgb(color).map(
      (v, k) => v * (row ? 0.75 : 0.5) + [0.02, 0.03, 0.04][k] * (row ? 2 : 1),
    );
    const lean = (roll() - 0.5) * 5;
    const more = { solid: false, tilt: [lean, roll() * 360, lean] };
    put(
      "Trunk" + i,
      [at[0], high * 0.4, at[1]],
      [1.6, high * 0.8, 1.6],
      tone.map((v) => v * 0.7),
      "Wood",
      { ...more, form: "round" },
    );
    // Two skirts, wide below and pointed above. The front row has depth.
    for (const [k, low, tall, wide] of [
      [0, 0.16, 0.5, 0.21],
      [1, 0.4, 0.62, 0.14],
    ])
      for (const cross of row ? [0] : [0, 90]) {
        const turn = i * 47 + k * 40 + cross;
        const a = (turn * Math.PI) / 180;
        const half = high * wide * (0.85 + roll() * 0.3);
        for (const side of [-1, 1])
          put(
            `Fir${i}_${k}${cross ? "x" : ""}${side < 0 ? "a" : "b"}`,
            [
              at[0] + (Math.sin(a) * half * side) / 2,
              high * (low + tall / 2),
              at[1] + (Math.cos(a) * half * side) / 2,
            ],
            [0.5, high * tall, half],
            tone.map((v) => v * (0.88 + roll() * 0.24)),
            "Grass",
            {
              form: side < 0 ? "slope0" : "slope2",
              solid: false,
              tilt: [0, turn, 0],
            },
          );
      }
  }
}
function perimeter(b: Rect, t: number): [number, number] {
  let s = t * 2 * (b.w + b.d);
  if (s < b.w) return [b.x - b.w / 2 + s, b.z - b.d / 2];
  if ((s -= b.w) < b.d) return [b.x + b.w / 2, b.z - b.d / 2 + s];
  if ((s -= b.d) < b.w) return [b.x + b.w / 2 - s, b.z + b.d / 2];
  return [b.x - b.w / 2, b.z + b.d / 2 - (s - b.w)];
}
const darker = (c: string, k: number) => rgb(c).map((v) => v * (1 - k));
export const lighter = (c: string, k: number) =>
  rgb(c).map((v) => v + (1 - v) * k);

const surfaces = {
  trail: { color: "c9a873", material: "Sand", top: 0.12 },
  road: { color: "4a4f57", material: "Concrete", top: 0.18 },
  track: { color: "3a3f47", material: "Concrete", top: 0.24 },
  runway: { color: "42474f", material: "Concrete", top: 0.2 },
  river: { color: "2f8fb0", material: "SmoothPlastic", top: 0.06 },
};
function road(site: Site, route: Route, m: Node) {
  const kind = route.kind as keyof typeof surfaces;
  const look = surfaces[kind];
  const color = route.color ?? (kind === "river" ? site.water : look.color);
  const line = sample(site, route);
  const last = line.length - 1;
  const turnAt = (i: number) => {
    const a = i > 0 ? line[i - 1] : route.closed ? line[last - 1] : undefined;
    const c = i < last ? line[i + 1] : route.closed ? line[1] : undefined;
    return a && c ? bend(a, line[i], c) : 0;
  };
  // Straight stretches become one slab, bends keep short ones.
  const cuts = [0];
  for (let i = 1; i < last; i++)
    if (
      Math.abs(turnAt(i)) > 0.012 ||
      Math.abs(line[i + 1][1] - 2 * line[i][1] + line[i - 1][1]) > 0.02 ||
      i - cuts.at(-1)! >= 10
    )
      cuts.push(i);
  cuts.push(last);
  const thick = site.surround === "void" ? 2 : 1;
  for (let c = 1; c < cuts.length; c++) {
    const a = line[cuts[c - 1]],
      b = line[cuts[c]];
    const run = gap(a, b);
    // The outer edge of a bend opens a gap, so both slabs reach further.
    const lap = Math.max(
      Math.abs(turnAt(cuts[c - 1])),
      Math.abs(turnAt(cuts[c])),
    );
    const extra = route.width * Math.tan(Math.min(0.7, lap) / 2) + 0.1;
    const put = builder(
      m,
      follow(mix(a, b, 0.5), add(b, a, -1)),
      "S" + c + "_",
    );
    put(
      "Deck",
      [0, look.top - thick / 2, 0],
      [route.width, thick, run + extra],
      color,
      look.material,
      kind === "river" ? { solid: false } : {},
    );
    const top = Math.max(a[1], b[1]);
    const open = site.surround === "void" || top > 14;
    // A paler kerb a step lower frames the way.
    if (!open && kind !== "river" && kind !== "runway")
      put(
        "Kerb",
        [0, look.top - 0.05 - thick / 2, 0],
        [route.width + 2, thick, run + extra],
        kind === "trail" ? "efe2c2" : "c9cdd2",
        kind === "trail" ? "Cobblestone" : "Concrete",
      );
    if (kind !== "river" && !open && top > 0.5) {
      // Low stretches rest on a wall of earth, high ones on piers.
      const h = (a[1] + b[1]) / 2 + 1.5;
      put(
        "Bank",
        [0, -h / 2 - 0.05, 0],
        [route.width + 16, h, run + extra + 0.6],
        darker(site.ground.color, 0.08),
        site.ground.material,
      );
    }
    if (open && site.surround !== "void" && c % 2)
      builder(m, flat([a[0], 0, a[2]]), "S" + c + "_")(
        "Pier",
        [0, a[1] / 2 - 0.5, 0],
        [3, a[1] - 1, 3],
        "8d9299",
        "Concrete",
      );
    if (open && kind !== "river")
      for (const s of [-1, 1])
        put(
          s < 0 ? "RailL" : "RailR",
          [s * (route.width / 2 - 0.3), look.top + 1.2, 0],
          [0.4, 2.4, run + 0.1],
          "7a5a3a",
          "Wood",
        );
    if (kind === "river") {
      for (const s of [-1, 1])
        put(
          s < 0 ? "BankL" : "BankR",
          [s * (route.width / 2 + 1), 0.05, 0],
          [2.4, 0.5, run + extra],
          "d8c08a",
          "Sand",
        );
    }
  }
  if (kind === "road" || kind === "runway") {
    for (let i = 1; i < last; i += 3) {
      const put = builder(
        m,
        follow(line[i], add(line[i + 1], line[i - 1], -1)),
        "D" + i + "_",
      );
      put(
        "Dash",
        [0, look.top + 0.03, 0],
        [kind === "runway" ? 1.2 : 0.5, 0.06, 7],
        "f2ead0",
        "SmoothPlastic",
        { solid: false },
      );
      if (kind === "runway")
        for (const s of [-1, 1])
          put(
            s < 0 ? "LampL" : "LampR",
            [s * (route.width / 2 + 1), 0.6, 0],
            [0.7, 1.2, 0.7],
            "ffe08a",
            "Neon",
            { form: "round" },
          );
    }
  }
  if (kind === "runway")
    for (const [end, i, j] of [
      ["A", 0, 1],
      ["B", last, last - 1],
    ] as const) {
      const put = builder(
        m,
        follow(line[i], add(line[j], line[i], -1)),
        "Threshold" + end + "_",
      );
      for (let k = 0; k < 8; k++)
        put(
          "Bar" + k,
          [(k - 3.5) * (route.width / 9), look.top + 0.03, 9],
          [route.width / 18, 0.06, 12],
          "f2f2ea",
          "SmoothPlastic",
          { solid: false },
        );
    }
  if (kind === "track") trackEdges(route, line, turnAt, look.top, m);
  gatesOf(site, route).forEach((g, i) => {
    const frame = follow(g.position, [g.heading[0], 0, g.heading[2]]);
    const put = builder(m, frame);
    put(
      "Gate" + (i + 1),
      [0, 6, 0],
      [route.width + 6, 12, 3],
      "ffffff",
      "SmoothPlastic",
      { ghost: true },
    );
    if (kind === "river") return;
    if (i === 0) gantry(put, route.width, look.top);
    else
      for (const s of [-1, 1]) {
        put(
          `Post${i + 1}${s < 0 ? "L" : "R"}`,
          [s * (route.width / 2 + 3.4), 2.5, 0],
          [0.5, 9, 0.5],
          "f2f2ea",
          "Metal",
          { form: "round" },
        );
        put(
          `Flag${i + 1}${s < 0 ? "L" : "R"}`,
          [s * (route.width / 2 + 3.4), 6, 1.5],
          [0.2, 1.8, 2.8],
          "3aa0ff",
          "Fabric",
          { solid: false },
        );
      }
  });
}
function trackEdges(
  route: Route,
  line: Vec[],
  turnAt: (i: number) => number,
  top: number,
  m: Node,
) {
  const last = line.length - 1;
  for (let i = 0; i < last; i++) {
    const turn = turnAt(i) + turnAt(i + 1);
    const put = builder(
      m,
      follow(mix(line[i], line[i + 1], 0.5), add(line[i + 1], line[i], -1)),
      "E" + i + "_",
    );
    const run = gap(line[i], line[i + 1]);
    const sharp = Math.abs(turn) > 0.16;
    for (const s of [-1, 1]) {
      const x = s * (route.width / 2);
      if (sharp)
        put(
          s < 0 ? "CurbL" : "CurbR",
          [x, top + 0.02, 0],
          [1.6, 0.4, run + 0.3],
          i % 2 ? "d8433b" : "f4f2ea",
        );
      else
        put(
          s < 0 ? "LineL" : "LineR",
          [x - s * 0.8, top + 0.03, 0],
          [0.5, 0.06, run + 0.05],
          "f4f2ea",
          "SmoothPlastic",
          { solid: false },
        );
    }
    // Barriers stand only outside of bends, where cars leave the track.
    if (sharp) {
      const s = turn > 0 ? -1 : 1;
      put(
        "Guard",
        [s * (route.width / 2 + 5), 1.3, 0],
        [1.4, 2.6, run + 1.6],
        i % 2 ? "e9e4d6" : "c9473f",
        "SmoothPlastic",
      );
      if (i % 4 === 0)
        put(
          "Arrow",
          [s * (route.width / 2 + 5), 3.85, 0],
          [0.4, 2.6, 4.6],
          "ffd23f",
          "SmoothPlastic",
        );
    }
  }
}
/** Start line with a checkered strip and an overhead sign with lights. */
function gantry(put: Put, width: number, top: number) {
  const n = Math.max(4, Math.round(width / 2.5));
  for (let k = 0; k < n; k++)
    for (const j of [0, 1])
      put(
        `Check${k}_${j}`,
        [(k + 0.5 - n / 2) * (width / n), top + 0.05, j * 1.6 - 0.8],
        [width / n, 0.06, 1.6],
        (k + j) % 2 ? "16191d" : "f7f5ee",
        "SmoothPlastic",
        { solid: false },
      );
  for (const s of [-1, 1])
    put(
      s < 0 ? "ArchL" : "ArchR",
      [s * (width / 2 + 4), 7, 0],
      [1.6, 14, 1.6],
      "2b333b",
      "Metal",
    );
  put("ArchTop", [0, 13.4, 0], [width + 9.6, 2.8, 1.2], "d8433b", "Metal");
  for (let k = 0; k < 5; k++)
    put(
      "Signal" + k,
      [(k - 2) * 2.2, 13.4, -0.8],
      [1.4, 1.4, 0.6],
      k < 4 ? "ff5140" : "52e07a",
      "Neon",
      { form: "ball" },
    );
}

function course(site: Site, route: Route, seed: number, m: Node) {
  const steps = courseSteps(site, route, seed);
  const main = route.color ?? "4f8fe0";
  const tones = [main, "f2c14e", "e8618c", "57c785", "8f7bff"];
  if (route.speed) channel(site, route, m, main);
  const strip = (i: number) =>
    route.speed
      ? // One colour family per stage reads as one place.
        [main, hexOf(lighter(main, 0.62)), hexOf(lighter(main, 0.3))][i % 3]
      : tones[Math.floor(i / 4) % tones.length];
  const pads = steps.filter((s) => s.kind === "pad");
  steps.forEach((s, i) => {
    const put = builder(m, follow(s.center, s.heading), s.name + "_");
    const [w, h, d] = s.size;
    const pad = s.kind === "pad";
    const base = pad ? "f4f2ea" : strip(i);
    put(
      s.kind === "mover" ? "Mover" : "Top",
      [0, -h / 2, 0],
      [w, h, d],
      base,
      "SmoothPlastic",
    );
    if (s.kind === "mover")
      put(
        "Goal",
        [Math.min(5, w * 0.8), -h / 2, 0],
        [w, h, d],
        base,
        "SmoothPlastic",
        { ghost: true },
      );
    else if (route.speed && !pad) {
      // Three keys lie on the tile and sink into it. Only the tile carries.
      const wide = w / 3;
      for (let k = 0; k < 3; k++)
        put(
          "Key" + (k + 1),
          [(k - 1) * wide, 0.3, 0],
          [wide - 0.9, 0.6, d - 0.9],
          k === 1 ? lighter(base, 0.45) : base,
          "SmoothPlastic",
          { solid: false },
        );
      put(
        "Rim",
        [0, -h - 0.45, 0],
        [w - 1.2, 0.9, d - 1.2],
        darkerHex(base),
        "SmoothPlastic",
      );
    } else
      put(
        "Rim",
        [0, -h - 0.35, 0],
        [w * 0.8, 0.7, d * 0.8],
        darkerHex(base),
        "SmoothPlastic",
      );
    if (s.kind === "hazard")
      put(
        "Kill",
        [0, route.speed ? 0.7 : 0.3, 0],
        [w, 0.7, 1.2],
        "ff3b30",
        "Neon",
        {
          solid: false,
        },
      );
    if (pad) {
      const n = pads.indexOf(s) + 1;
      put(
        "Glow",
        [0, 0.06, 0],
        [w * 0.6, 0.12, d * 0.6],
        n === pads.length ? "ffd23f" : "57e08a",
        "Neon",
        { solid: false },
      );
      put(
        "Pole",
        [w / 2 - 0.5, 3.5, d / 2 - 0.5],
        [0.3, 7, 0.3],
        "cfd8df",
        "Metal",
        { form: "round" },
      );
      put(
        "Banner",
        [w / 2 - 1.8, 6, d / 2 - 0.5],
        [2.4, 1.6, 0.14],
        n === pads.length ? "ffd23f" : "57c785",
        "Fabric",
        { solid: false },
      );
      builder(m, follow(s.center, s.heading))(
        "Gate" + n,
        [0, 5, 0],
        [w, 10, d],
        "ffffff",
        "SmoothPlastic",
        { ghost: true },
      );
    }
  });
}
const hexOf = (c: number[]) =>
  c
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
/** The trough a lane of tiles runs through: glowing ground, walls, pillars. */
function channel(site: Site, route: Route, m: Node, main: string) {
  const line = sample(site, route, 16);
  const half = route.width / 2 + 5;
  const cold = site.ground.material === "Snow";
  // A world with a liquid of its own uses it, all others glow like embers.
  const hot = site.water !== "2f8fb0" ? site.water : cold ? "5fc9ff" : "ff6a3a";
  const stone = darker(main, 0.55);
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const at = mix(a, b, 0.5);
    const put = builder(m, follow(at, add(b, a, -1)), "Lane" + i + "_");
    const long = gap(a, b) + 1.6;
    const drop = Math.min(6.5, Math.max(1.35, at[1] - 0.5));
    put(
      "Kill",
      [0, -drop, 0],
      [half * 2, 0.5, long],
      i % 2 ? hot : hexOf(lighter(hot, 0.16)),
      "Neon",
    );
    put("Bed", [0, -drop - 0.9, 0], [half * 2 + 2, 1.3, long], stone, "Slate");
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      const high = drop + 2.4;
      put(
        "Wall" + n,
        [s * (half + 0.8), 2.4 - high / 2, 0],
        [1.6, high, long],
        i % 2 ? darker(main, 0.25) : darker(main, 0.12),
        "SmoothPlastic",
      );
      put(
        "Rail" + n,
        [s * (half + 0.8), 2.65, 0],
        [2.1, 0.5, long],
        lighter(main, 0.55),
        "Neon",
        { solid: false },
      );
    }
    if (i % 4 === 2 && at[1] > 9)
      for (const s of [-1, 1])
        put(
          "Pillar" + (s < 0 ? "L" : "R"),
          [s * (half - 2), -(at[1] + drop + 1.5) / 2, 0],
          [3, at[1] - drop - 1.5, 3],
          stone,
          "Concrete",
        );
    // Rows of studs on the wall make the speed visible.
    if (i % 2)
      for (const s of [-1, 1])
        put(
          "Stud" + (s < 0 ? "L" : "R"),
          [s * (half + 0.8), 3.5, 0],
          [1.5, 1.3, 1.5],
          i % 4 === 1 ? "ffffff" : main,
          "SmoothPlastic",
          { solid: false, form: "round" },
        );
  }
}
/** A running belt. Each grade is wider lit and carries a larger screen. */
function treadmill(
  put: Put,
  n: string,
  [x, top, z]: number[],
  grade: number,
  tone: string,
  board: Node,
) {
  const deep = darker(tone, 0.4),
    pale = lighter(tone, 0.45);
  const high = 5.4 + grade * 0.35;
  put(n + "Mat", [x, top + 0.1, z], [10, 0.2, 13], darker(tone, 0.5), "Fabric");
  put(n + "Bed", [x, top + 0.6, z], [7.4, 1, 11], deep, "SmoothPlastic");
  // The belt is what players stand on.
  put(n, [x, top + 1.16, z - 0.4], [5, 0.2, 9.4], "2b3038", "SmoothPlastic");
  for (let i = 0; i < 4; i++)
    put(
      n + "Rib" + i,
      [x, top + 1.28, z - 3.9 + i * 2.3],
      [4.6, 0.06, 0.4],
      pale,
      grade > 3 ? "Neon" : "SmoothPlastic",
      { solid: false },
    );
  for (const s of [-1, 1]) {
    const side = s < 0 ? "L" : "R";
    put(
      n + "Edge" + side,
      [x + s * 3.1, top + 1.3, z],
      [0.9, 0.5, 11],
      tone,
      "SmoothPlastic",
    );
    put(
      n + "Post" + side,
      [x + s * 3.1, top + high / 2, z + 4.7],
      [0.7, high, 0.9],
      deep,
      "Metal",
    );
    put(
      n + "Grip" + side,
      [x + s * 3.1, top + 4.3, z + 2.4],
      [0.6, 0.6, 4.4],
      pale,
      "Metal",
    );
    if (grade > 1)
      put(
        n + "Glow" + side,
        [x + s * 3.62, top + 1.3, z],
        [0.14, 0.24, 10.4],
        pale,
        "Neon",
        { solid: false },
      );
  }
  put(
    n + "Desk",
    [x, top + high - 0.7, z + 4.4],
    [6.9, 1.3, 1.6],
    tone,
    "SmoothPlastic",
  );
  put(
    n + "Sign",
    [x, top + high + 1.5, z + 5.2],
    [9, 2.6, 0.5],
    darker(tone, 0.22),
    "SmoothPlastic",
  ).Sign = board;
  // Better machines wear studs like a crown.
  for (let i = 0; i < Math.min(5, grade); i++)
    put(
      n + "Stud" + i,
      [x + (i - (Math.min(5, grade) - 1) / 2) * 1.6, top + high + 3.1, z + 5.2],
      [0.8, 0.8, 0.8],
      pale,
      "Neon",
      { solid: false, form: "ball" },
    );
}
/**
 * A dumbbell from a stack of discs. The grade adds discs, studs and a glowing
 * core, so the next one always looks worth the climb.
 */
function weight(
  put: Put,
  name: string,
  [x, y, z]: number[],
  r: number,
  bar: number,
  grade: number,
  tone: string,
) {
  const pale = lighter(tone, 0.5),
    deep = darker(tone, 0.4);
  put(name + "Bar", [x, y, z], [bar * 2 + 1, 0.5, 0.5], "e6ebf0", "Metal", {
    form: "roundX",
  });
  // Distance from the grip, share of the radius, thickness, colour.
  const discs: [number, number, number, string | number[]][] = [
    [
      [0, 1, 1.5, tone],
      [1.3, 0.6, 1, deep],
    ],
    [
      [0, 0.72, 0.6, pale],
      [0.8, 1, 1, tone],
      [1.6, 0.5, 0.7, deep],
    ],
    [
      [0, 1, 0.6, deep],
      [0.7, 0.86, 0.8, tone],
      [1.5, 0.66, 0.8, pale],
      [2.1, 0.4, 0.6, deep],
    ],
    [
      [0, 0.8, 0.5, "ffffff"],
      [0.8, 1, 1.1, tone],
      [1.7, 0.8, 0.5, "ffffff"],
      [2.2, 0.5, 0.6, tone],
    ],
  ][grade % 4] as [number, number, number, string | number[]][];
  for (const s of [-1, 1]) {
    const k = name + (s < 0 ? "L" : "R");
    discs.forEach(([out, share, thick, color], i) =>
      put(
        `${k}Disc${i}`,
        [x + s * (bar + out), y, z],
        [thick, r * 2 * share, r * 2 * share],
        color,
        "SmoothPlastic",
        { form: "roundX" },
      ),
    );
    const rim = discs.find((d) => d[1] === 1)!;
    const end = discs.at(-1)!;
    if (grade > 1)
      put(
        k + "Core",
        [x + s * (bar + end[0] + 0.2), y, z],
        [0.9, 0.9, 0.9].map((v) => v * (0.7 + grade * 0.12)),
        pale,
        "Neon",
        { form: "ball" },
      );
    // Studs sit on the edge of the largest disc.
    const studs = grade > 2 ? Math.min(10, 4 + grade) : 0;
    for (let i = 0; i < studs; i++) {
      const t = (i / studs) * Math.PI * 2;
      const size = 0.5 + grade * 0.08;
      put(
        `${k}Stud${i}`,
        [
          x + s * (bar + rim[0]),
          y + Math.cos(t) * r * 0.98,
          z + Math.sin(t) * r * 0.98,
        ],
        [size, size, size],
        i % 2 ? "ffffff" : pale,
        grade > 5 ? "Neon" : "SmoothPlastic",
        { form: "ball" },
      );
    }
  }
}
const darkerHex = (c: string) => darker(c, 0.35);

function rings(site: Site, route: Route, m: Node) {
  const radius = route.width / 2;
  gatesOf(site, route).forEach((g, i) => {
    const frame = follow(g.position, g.heading);
    const put = builder(m, frame);
    put(
      "Gate" + (i + 1),
      [0, 0, 0],
      [route.width, route.width, 4],
      "ffffff",
      "SmoothPlastic",
      { ghost: true },
    );
    const n = 12;
    const side = 2 * radius * Math.tan(Math.PI / n);
    for (let k = 0; k < n; k++) {
      const a = (2 * Math.PI * k) / n;
      const x = add([0, 0, 0], frame.x, -Math.sin(a));
      const local: Frame = {
        at: add(
          add(frame.at, frame.x, radius * Math.cos(a)),
          frame.y,
          radius * Math.sin(a),
        ),
        x: add(add([0, 0, 0], frame.x, Math.cos(a)), frame.y, Math.sin(a)),
        y: add(x, frame.y, Math.cos(a)),
        z: frame.z,
      };
      builder(m, local, `Ring${i + 1}_`)(
        "P" + k,
        [0, 0, 0],
        [1.2, side + 0.4, 1.2],
        i ? "ffb02e" : "57e08a",
        "Neon",
        { solid: false },
      );
    }
    if (
      frame.at[1] - radius > 6 &&
      site.surround !== "void" &&
      site.surround !== "sea"
    )
      builder(m, flat([frame.at[0], 0, frame.at[2]]), `Ring${i + 1}_`)(
        "Mast",
        [0, (frame.at[1] - radius) / 2, 0],
        [0.8, frame.at[1] - radius, 0.8],
        "cfd8df",
        "Metal",
        { form: "round" },
      );
  });
}

const padTones: Record<(typeof roles)[number], [string, string]> = {
  start: ["8a8f98", "Concrete"],
  finish: ["d9b45a", "Marble"],
  meeting: ["b8ab92", "Cobblestone"],
  shop: ["9a7a58", "WoodPlanks"],
  plot: ["8f9a86", "Concrete"],
  collect: ["6fa860", "Grass"],
  sell: ["a08b64", "WoodPlanks"],
  unlock: ["7f7a94", "Slate"],
  arena: ["c2a878", "Sand"],
  refuge: ["8b8f98", "Slate"],
  supply: ["8f8a7c", "Concrete"],
  launch: ["cfd8df", "Marble"],
  pen: ["8fce6a", "Grass"],
  training: ["c98a5a", "WoodPlanks"],
  gear: ["8f86b8", "Slate"],
  den: ["8c8f7a", "Slate"],
  maze: ["8c8f7a", "Slate"],
  building: ["2a2622", "Concrete"],
  deck: ["8f979e", "Metal"],
  landmark: ["a39c8e", "Cobblestone"],
  scenery: ["7fae68", "Grass"],
};
/** Places people come to on foot. Everything else has a floor for its job. */
const natures = new Set<string>(["start", "landmark", "scenery", "meeting"]);
/** Large plain squares look unfinished. Studs bring their own surface. */
const pavedWith = (
  site: Site,
  a: { round?: boolean; building?: object },
  material: string,
): (typeof floors)[number] => {
  if (site.ground.material === "Plastic" || a.round) return "none";
  if (material === "Grass" || material === "LeafyGrass") return "meadow";
  if (material === "Ground" || material === "Mud") return "earth";
  // The rooms of a building bring floors of their own.
  if (a.building) return "none";
  return material === "Slate" || material === "Cobblestone"
    ? "cobbles"
    : material === "Concrete"
      ? "cement"
      : material === "Marble"
        ? "tiles"
        : material === "WoodPlanks"
          ? "boards"
          : "none";
};
function area(w: World, r: Room, m: Node, tools: SiteTools) {
  const site = w.site!,
    a = r.area!;
  const center = areaCenter(site, r);
  // On grown land a place is a piece of that land, until its plan paves it.
  const natural = !!site.land && !a.color && !a.material && natures.has(a.role);
  const [tone, stuff] = natural
    ? [site.ground.color, site.ground.material]
    : padTones[a.role];
  const paving = tools.paving(r);
  const world = builder(m, flat(center));
  const top = 0.3;
  world(
    "Floor",
    [0, top - 0.75, 0],
    [a.width, 1.5, a.depth],
    a.color ?? paving?.base ?? tone,
    a.material ?? paving?.material ?? stuff,
    // On a deck the drawn floor carries people, this only says where it is.
    a.role === "deck" ? { ghost: true } : a.round ? { form: "round" } : {},
  );
  const own = pavedWith(site, a, a.material ?? paving?.material ?? stuff);
  // Nobody wants a bare sheet of green or brown, whatever a plan says.
  const wild = own === "meadow" || own === "earth";
  const laid = a.laid && !(wild && a.laid === "none") ? a.laid : own;
  if (laid !== "none" && a.role !== "deck")
    (m.Floor as Node).$attributes = { Relief: laid };
  if (a.role === "deck") {
    // The floor of a vehicle: what carries and closes it is drawn by hand.
  } else if (a.stands === "drawn") {
    // Its house is a model of its own.
  } else if (a.height > 2 || site.surround === "void") support(site, a, world);
  else if (!natural && (site.surround !== "sea" || a.height < 1))
    world(
      "Rim",
      [0, 0.26 - 0.6, 0],
      [a.width + 3, 1.2, a.depth + 3],
      site.ground.material === "Plastic"
        ? darker(a.color ?? site.ground.color, 0.12)
        : // On dark earth a pale edge would be the brightest thing of the night.
          Math.max(...rgb(site.ground.color)) < 0.32
          ? darker(a.color ?? site.ground.color, 0.3)
          : (a.material ?? stuff) === "Grass"
            ? "e9dfc4"
            : "ece8dc",
      site.ground.material === "Plastic" ? "Plastic" : "Concrete",
      a.round ? { form: "round" } : {},
    );
  // Markers used by story, triggers, cameras and sound.
  world("Zone", [0, 6, 0], [a.width, 13, a.depth], "ffffff", "Concrete", {
    ghost: true,
  });
  const [wide, deep] = sidesOf(a);
  const put = builder(m, flat(center, a.turn));
  // The front half stays free of tall features, so people arrive in the open.
  const front = -(deep / 2 - 8);
  // In a building the middle of the front may be a wall, the first spot is free.
  // The same goes for a world of its own that one enters through a tunnel.
  const tunnel =
    w.rooms.length > 1 && !a.spots?.Arrive && worldsApart(site, w.rooms);
  const [first] = Object.values(
    a.building?.spots ??
      (a.role === "deck" || tunnel ? a.spots : undefined) ??
      {},
  );
  const arrival = first ? [0, front] : clearOf(site, a, front, wide);
  put(
    "Waypoint",
    first ? [first[0], 3 + top, first[1]] : [arrival[0], 3 + top, arrival[1]],
    [1, 1, 1],
    "ffffff",
    "Concrete",
    { ghost: true },
  );
  put("Audio", [0, 8, 0], [1, 1, 1], "ffffff", "Concrete", { ghost: true });
  put("Camera", [0, 14, front - 8], [1, 1, 1], "ffffff", "Concrete", {
    ghost: true,
  });
  a.boards?.forEach((s, i) => {
    const board = builder(
      m,
      turned(flat(add(center, [s.at[0], top + s.at[1], s.at[2]])), s.turn),
    )(
      "Words" + i,
      [0, 0, 0],
      [s.size[0], s.size[1], 0.2],
      s.color ?? "ffffff",
      s.color ? "Wood" : "SmoothPlastic",
      { solid: false },
    );
    if (!s.color)
      Object.assign(board.$properties as object, { Transparency: 1 });
    board.Words = lettering(s.text, s.size, s.ink, s.font, "Front", s.side);
  });
  if (a.spots) spotMarks(a.spots, put as never, top);
  if (a.building) {
    const models = site.models ?? {};
    // Its lamps hang in the rooms, this one only marks the area like everywhere.
    put("Lamp", [0, 1, 0], [1, 1, 1], "ffffff", "Concrete", { ghost: true });
    const { joined } = tools;
    drawBuilding(
      a.building,
      put as never,
      top,
      tools.skins && joined
        ? (name, key, at, make, leaf) => {
            // Rooms are their own, doors that look alike share a mesh.
            const id = key.startsWith("Room_") ? key + r.id : key;
            joined[id] ??= make();
            const marker = (leaf ??
              put(name + "_Skin", at, [1, 1, 1], "ffffff", "Concrete", {
                ghost: true,
              })) as Node;
            Object.assign(marker.$properties as Node, { Tags: ["Skin"] });
            marker.$attributes = {
              ...(marker.$attributes as Node),
              Skin: id,
              Joined: name,
              ...(leaf ? { Moves: true } : {}),
            };
          }
        : undefined,
    );
    markPlaces(a.building, models, put as never, top);
    placeSet(site, a, m, tools, center, top);
    for (const h of a.building.hides) {
      const name = "HideBox_" + h.id;
      const frame = turned(
        flat(add(center, [h.at[0], top + 0.1, h.at[1]])),
        h.turn,
      );
      model(builder(m, frame), name, partsOf(models[h.model]), [0, 0, 0]);
      (m[name + "_P0"] as Node).$attributes = { What: h.model };
      if (tools.skins && smoothed(site, h.model))
        mark(m, name, frame, h.model, 1);
    }
    m.Plan = {
      $className: "StringValue",
      $properties: {
        Value: planText(planOf(a.building, models, a.set ?? [])),
      },
      $attributes: { X: center[0], Y: center[1] + top, Z: center[2] },
    };
    return;
  }
  if (a.role === "deck") {
    put("Lamp", [0, 1, 0], [1, 1, 1], "ffffff", "Concrete", { ghost: true });
    // What it stands on until it leaves, world/passing takes it away then.
    if (a.height > 0)
      world(
        "Apron",
        [0, top - a.height - 0.75, 0],
        [a.width, 1.5, a.depth],
        a.accent ?? "5c5754",
        "Concrete",
      );
    placeSet(site, a, m, tools, center, top);
    return;
  }
  // Round areas have no corners, so edge features move onto the circle.
  const radius = Math.min(wide, deep) / 2;
  const lampX = a.round
    ? Math.sqrt(Math.max(0, (radius - 3) ** 2 - (front + 2) ** 2))
    : wide / 2 - 2;
  const lampZ = front + 2,
    metal = "34404b";
  put("Lamp", [lampX, 9.3, lampZ], [1.7, 1.9, 1.7], "ffe3a3", "Neon", {
    form: "round",
    solid: false,
  });
  put("LampMast", [lampX, 4.4, lampZ], [0.55, 8.2, 0.55], metal, "Metal", {
    form: "round",
  });
  for (const [i, [y, d, h]] of [
    [0.5, 1.9, 0.9],
    [1.3, 1.1, 0.8],
    [8.3, 1.9, 0.3],
    [10.3, 2.5, 0.35],
    [10.6, 1.5, 0.4],
  ].entries())
    put(
      "LampTrim" + i,
      [lampX, top + y - 0.3, lampZ],
      [d, h, d],
      metal,
      "Metal",
      {
        form: "round",
      },
    );
  if (r.sign) {
    // Beside the entrance, turned to arriving players, never in the way.
    const x = -(a.round ? radius * 0.62 : Math.max(wide / 2 - 9, 10));
    const z = a.round
      ? 1.5 - Math.sqrt(Math.max(0, radius ** 2 - (Math.abs(x) + 7) ** 2))
      : -deep / 2 - 1.5;
    const accent = a.accent ?? "d8a13b";
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      put(
        "SignPost" + n,
        [x + s * 6.8, 3.9, z],
        [1.2, 7.8, 1.3],
        "8a5f3c",
        "Wood",
      );
      put(
        "SignKnob" + n,
        [x + s * 6.8, 8.1, z],
        [1.4, 1.4, 1.4],
        accent,
        "SmoothPlastic",
        {
          form: "ball",
        },
      );
      put(
        "SignFoot" + n,
        [x + s * 6.8, 0.6, z],
        [2.2, 1.2, 2.2],
        "b9b2a4",
        "Slate",
        {
          tilt: [0, 45, 0],
        },
      );
    }
    put("SignFrame", [x, 5.6, z], [14.4, 4.2, 0.6], "fff6e0", "SmoothPlastic");
    const board = put(
      "SignBoard",
      [x, 5.6, z],
      [13.6, 3.4, 0.9],
      darker(accent, 0.1),
    );
    board.Sign = tools.sign(r.sign);
    // Readable from both sides.
    board.Reverse = turnedSign(tools.sign(r.sign));
  }
  // Studs are their own pattern, lines on them look like a sports ground.
  if (site.ground.material !== "Plastic")
    trims(a, wide, deep, put, top, site.routes.length > 0);
  border(
    a,
    wide,
    deep,
    put,
    site.cover?.includes("DryGrass"),
    site.ground.material === "Plastic",
  );
  const items = tools.furnishings(r);
  const dressed = items.length > 0;
  const tile = builder(m, flat(add(center, [0, top, 0])));
  for (const item of items)
    for (const p of item.parts)
      tile(p.name, p.position, p.size, p.color, p.material, {
        form: p.form,
        tilt: p.tilt,
        ...(item.flat ? { solid: false } : {}),
      });
  if (r.prop) {
    const parts = tools.assets[r.prop].parts!;
    const low = Math.min(...parts.map((p) => p.offset[1] - hull(p)[1] / 2));
    const k = a.scale;
    if (k > 1.5) {
      const reach =
        Math.max(
          ...parts.flatMap((p) =>
            [0, 2].map((i) => Math.abs(p.offset[i]) + hull(p)[i] / 2),
          ),
        ) * k;
      const s = Math.min(reach * 2 + 5, wide - 4, deep - 28);
      put("Plinth", [0, top + 0.6, 0], [s, 1.2, s], "b5afa3", "Marble", {
        form: "round",
      });
      model(put, "Prop", parts, [0, top + 1.2 - low * k, 0], k);
    } else model(put, "Prop", parts, [0, top - low * k, 0], k);
  }
  structure(a, wide, deep, put, top);
  placeSet(site, a, m, tools, center, top);
  for (const t of r.things ?? []) buildThing(t, put, top, tools.sign);
  if (r.things?.some((t) => t.to?.length))
    buildWorkings(r.things, put, top, wide, deep);
  if (
    // A start somebody drew needs no arrows and benches on top.
    !(dressed || (a.role === "start" && drawn(a))) ||
    [
      "plot",
      "sell",
      "unlock",
      "collect",
      "arena",
      "refuge",
      "supply",
      "launch",
      "pen",
      "training",
      "gear",
      "den",
      "maze",
    ].includes(a.role)
  )
    features[a.role]?.({
      back: builder(m, flat(center, (a.turn + 2) % 4)),
      sign: tools.sign,
      put,
      wide,
      deep,
      top,
      a,
      roll: dice(w.seed ?? 0, r.id),
      prop: !!r.prop,
      studs: site.ground.material === "Plastic",
      goods:
        site.goods && site.models?.[site.goods]
          ? partsOf(site.models[site.goods])
          : undefined,
    });
  if (a.opens) door(put, top, a.accent ?? "ffd23f");
}
/** Everything placed by hand, in the axes of its area. */
/** Where somebody can stand: the middle of the front, beside it, or a named place. */
function clearOf(
  site: Site,
  a: NonNullable<Room["area"]>,
  front: number,
  wide: number,
): [number, number] {
  const things = (a.set ?? []).flatMap((s) => {
    const parts = partsOf(site.models?.[s.model] ?? []);
    const turn = (s.turn * Math.PI) / 180;
    return parts.map((p) => ({ s, p, turn }));
  });
  // As high and wide as a person with a little air around them.
  const free = (x: number, z: number) =>
    things.every(({ s, p, turn }) => {
      const [dx, dz] = [(x - s.at[0]) / s.scale, (z - s.at[1]) / s.scale];
      const at = [
        dx * Math.cos(turn) - dz * Math.sin(turn),
        (3.2 - s.y) / s.scale,
        dx * Math.sin(turn) + dz * Math.cos(turn),
      ];
      const tilted = p.tilt?.some((t) => t % 180 !== 0);
      const most = Math.hypot(...p.size) / 2;
      return at.some(
        (v, k) =>
          Math.abs(v - p.offset[k]) >
          (tilted ? most : p.size[k] / 2) + (k === 1 ? 2.5 : 1.8) / s.scale,
      );
    });
  if (things.length)
    for (let x = 0; x < wide / 2 - 4; x += 4)
      for (const side of [x, -x]) if (free(side, front)) return [side, front];
  for (const [x, z, y = 0] of Object.values(a.spots ?? {}))
    if (things.length && Math.abs(y) < 1 && free(x, z)) return [x, z];
  return [0, front];
}
function placeSet(
  site: Site,
  a: NonNullable<Room["area"]>,
  m: Node,
  tools: SiteTools,
  center: Vec,
  top: number,
) {
  let lit = 0;
  /** A lantern under the sky shines, also when nobody thought of saying so. */
  const shines = (s: NonNullable<typeof a.set>[number]) => {
    if (s.shine || !/lantern|lamp|torch/i.test(s.model)) return s.shine;
    const [x, z] = s.at;
    const roofed = a.building?.rooms.some(
      ({ air, box }) =>
        !air && x > box[0] && x < box[2] && z > box[1] && z < box[3],
    );
    return !roofed && lit++ < 12 ? 24 : undefined;
  };
  /** Wide and flat far above everything is the ceiling of a room drawn by hand. The sun still comes in. */
  const ceiling = (s: NonNullable<typeof a.set>[number]) => {
    if (s.y < 30) return false;
    const all = partsOf(site.models![s.model]);
    const span = (k: number) =>
      (Math.max(...all.map((p) => p.offset[k] + p.size[k] / 2)) -
        Math.min(...all.map((p) => p.offset[k] - p.size[k] / 2))) *
      s.scale;
    return span(0) >= 32 && span(2) >= 32 && span(1) <= 14;
  };
  /** High things are only looked at, except where a named place lies beside them. */
  const reached = (s: NonNullable<typeof a.set>[number]) =>
    Object.values(a.spots ?? {}).some(
      ([x, z, y = 0]) =>
        Math.abs(y - s.y) < 12 && Math.hypot(x - s.at[0], z - s.at[1]) < 70,
    );
  (a.set ?? []).forEach((s, i) => {
    const base = flat(center, a.turn);
    const at = [s.at[0], top + s.y, s.at[1]];
    const spot = [base.x, base.y, base.z].reduce(
      (v, axis, k) => add(v, axis, at[k]),
      base.at,
    );
    // Systems look for these by name.
    const name = fixture.test(s.model) ? s.model : "Set" + i;
    model(
      builder(m, turned({ ...base, at: spot }, s.turn)),
      name,
      partsOf(site.models![s.model]),
      [0, 0, 0],
      s.scale,
      s.scale,
      {
        ...((s.y > 12 && a.role !== "deck" && !reached(s)) ||
        hidden.test(s.model)
          ? { solid: false }
          : {}),
        ...(ceiling(s) ? { airy: true } : {}),
      },
    );
    if (tools.skins && smoothed(site, s.model))
      mark(m, name, turned({ ...base, at: spot }, s.turn), s.model, s.scale);
    const first = m[name + "_P0"] as Node;
    // Whoever looks for the wardrobe while playing finds it by its name.
    first.$attributes = { ...(first.$attributes as Node), What: s.model };
    if (s.sign) first.Sign = tools.sign(s.sign);
    const shine = shines(s);
    if (!shine) return;
    const pale = (part: Node) =>
      (((part.$properties as Node).Color as number[]) ?? []).reduce(
        (sum, v) => sum + v,
        0,
      );
    const [bulb] = Object.keys(m)
      .filter((k) => k.startsWith(name + "_P"))
      .map((k) => m[k] as Node)
      .filter((part) => (part.$properties as Node).Material === "Neon")
      .sort((p, q) => pale(q) - pale(p));
    if (bulb)
      bulb.Shine = {
        $className: "PointLight",
        $properties: {
          Range: shine,
          Brightness: 1.2,
          Color: (bulb.$properties as Node).Color,
          Shadows: false,
        },
      };
  });
}
const turnedSign = (sign: Node): Node => ({
  ...sign,
  $properties: { ...(sign.$properties as Node), Face: "Back" },
});
const fixture = /^(?:Stall|Board|Find\d+)$/;
const hidden = /^Find\d+$/;
/** Somebody designed this area. Hidden things and the board are no design. */
const drawn = (a: Look3) =>
  !!a.set?.some((s) => s.model !== "Board" && !hidden.test(s.model));
/** Paths, planters, lamps and lines that give a plain floor scale and direction. */
function trims(
  a: Look3 & { spots?: object },
  wide: number,
  deep: number,
  put: Put,
  top: number,
  roads: boolean,
) {
  const accent = a.accent ?? "d8a13b";
  const hard = !["Grass", "Sand", "Snow"].includes(
    a.material ?? padTones[a.role][1],
  );
  const flush = { solid: false };
  if (!a.round && hard) {
    const line = (name: string, x: number, z: number, w: number, d: number) =>
      put(
        name,
        [x, top + 0.02, z],
        [w, 0.05, d],
        accent,
        "SmoothPlastic",
        flush,
      );
    for (const s of [-1, 1]) {
      line(s < 0 ? "EdgeL" : "EdgeR", s * (wide / 2 - 2.6), 0, 0.5, deep - 4.7);
      line(s < 0 ? "EdgeF" : "EdgeB", 0, s * (deep / 2 - 2.6), wide - 5.7, 0.5);
    }
  }
  // A path leads somewhere. A story brings everybody to its places instead.
  if (a.role !== "scenery" && (roads || !a.spots))
    put(
      "Walk",
      [0, top + 0.01, -deep / 4 - 1],
      [7, 0.04, deep / 2 - 3],
      "e6dcc4",
      "Cobblestone",
      flush,
    );
  if (
    [
      "collect",
      "unlock",
      "plot",
      "arena",
      "refuge",
      "supply",
      "launch",
      "pen",
      "training",
      "gear",
      "den",
      "maze",
    ].includes(a.role) ||
    drawn(a)
  )
    return;
  const inset = a.round ? 0.68 : 1;
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const at = [x * (wide / 2 - 4.6) * inset, z * (deep / 2 - 4.6) * inset];
      const n = (x < 0 ? "W" : "E") + (z < 0 ? "N" : "S");
      put(
        "Planter" + n,
        [at[0], top + 0.8, at[1]],
        [4.4, 1.6, 4.4],
        "8c7a66",
        "Brick",
        { form: "round" },
      );
      put(
        "Soil" + n,
        [at[0], top + 1.62, at[1]],
        [3.7, 0.14, 3.7],
        "5a4130",
        "Grass",
        { form: "round" },
      );
      put(
        "Shrub" + n,
        [at[0], top + 2.4, at[1]],
        [3.5, 2.8, 3.5],
        "57ab50",
        "SmoothPlastic",
        {
          form: "egg",
        },
      );
      put(
        "Lip" + n,
        [at[0], top + 1.5, at[1]],
        [4.8, 0.36, 4.8],
        "e4dac6",
        "Concrete",
        {
          form: "round",
        },
      );
      for (const [i, [dx, y, dz]] of [
        [0.8, 3.5, -0.9],
        [-1, 3.2, -0.7],
        [0.1, 3.9, 0.5],
        [1.3, 2.7, 0.6],
      ].entries())
        put(
          `Bloom${n}${i}`,
          [at[0] + dx, top + y, at[1] + dz],
          [0.95, 0.95, 0.95],
          i % 2 ? "fff3df" : accent,
          "SmoothPlastic",
          { form: "ball", solid: false },
        );
    }
}
type Look3 = NonNullable<Room["area"]>;
/** Building kits with an open front, sized to their area. Origin at the back. */
function structure(
  a: Look3,
  wide: number,
  deep: number,
  put: Put,
  top: number,
) {
  const accent = a.accent ?? "d8a13b";
  const dark = darker(accent, 0.45);
  const w = Math.min(wide - 12, 64);
  if (a.structure === "hangar") {
    // An open bay with an arched roof, a parked plane and a workshop wall.
    const d = Math.min(deep * 0.62, 42),
      z = deep / 2 - d / 2 - 2;
    const wall = 9;
    put(
      "HangarFloor",
      [0, top + 0.05, z],
      [w - 2, 0.1, d],
      "7c838a",
      "Concrete",
      { solid: false },
    );
    put(
      "HangarBack",
      [0, top + wall / 2, z + d / 2],
      [w, wall, 1],
      "cfd4d8",
      "Metal",
    );
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      put(
        "HangarSide" + n,
        [s * (w / 2 - 0.5), top + wall / 2, z],
        [1, wall, d - 1],
        "cfd4d8",
        "Metal",
      );
      put(
        "HangarDoor" + n,
        [s * (w / 2 - 4), top + wall / 2, z - d / 2 - 0.6],
        [8, wall, 0.6],
        accent,
        "Metal",
      );
    }
    // Slabs along the depth form a round roof across the width.
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * (w + 2);
      const edges = [i / n, (i + 1) / n].map(
        (q) => Math.sin(Math.PI * q) * w * 0.17,
      );
      const low = Math.min(...edges),
        high =
          Math.max(...edges) +
          (edges[0] - edges[1] < 1e-9 && edges[1] - edges[0] < 1e-9 ? 1.15 : 1);
      // Every slab reaches from its lower to its upper edge, so none gapes.
      put(
        "HangarRoof" + i,
        [x, top + wall + (low + high) / 2, z - 0.5],
        [(w + 2) / n + 0.1, high - low, d + 2 - (i % 2) * 0.4],
        i % 2 ? accent : dark,
        "Metal",
      );
      if (i % 3 === 1)
        put(
          "HangarLamp" + i,
          [x, top + wall + low - 0.15, z],
          [5, 0.3, 1.4],
          "fff1c9",
          "Neon",
          { solid: false },
        );
      if (low > 0.2)
        put(
          "HangarGable" + i,
          [x, top + wall + low / 2, z + d / 2],
          [(w + 2) / n + 0.1, low, 0.8],
          "cfd4d8",
          "Metal",
        );
    }
    // A small propeller plane waits for its next check.
    const [px, py, pz] = [0, top + 3, z - 1];
    put("PlaneBody", [px, py, pz], [3, 3, 16], accent, "SmoothPlastic", {
      form: "roundZ",
    });
    put("PlaneNose", [px, py, pz - 8.6], [2.4, 2.4, 1.4], "f4f2ea", "Metal", {
      form: "ball",
    });
    put("PlaneProp", [px, py, pz - 9.4], [0.4, 6, 0.2], "2f353c", "Metal", {
      solid: false,
    });
    put("PlaneWing", [px, py + 1.4, pz - 2], [24, 0.4, 4], "f4f2ea");
    put("PlaneTail", [px, py + 0.4, pz + 6.6], [9, 0.3, 2.4], "f4f2ea");
    put("PlaneFin", [px, py + 2.6, pz + 6.8], [0.4, 3.6, 2.4], accent);
    put(
      "PlaneGlass",
      [px, py + 1.5, pz - 4.4],
      [2, 1.2, 2.6],
      "9cd0e6",
      "Glass",
    );
    for (const s of [-1, 1])
      put(
        s < 0 ? "PlaneWheelL" : "PlaneWheelR",
        [px + s * 2.4, top + 0.9, pz - 2.4],
        [0.7, 1.7, 1.7],
        "24272b",
        "SmoothPlastic",
        { form: "roundX" },
      );
    // Tools and barrels line the back wall.
    const side = w / 2 - 6;
    put(
      "ToolChest",
      [-side, top + 1.8, z + d / 2 - 2.4],
      [6, 3.6, 2.4],
      "c9473f",
      "Metal",
    );
    put(
      "ToolBench",
      [side, top + 1.5, z + d / 2 - 2.6],
      [8, 3, 2.8],
      "8a5f3c",
      "Wood",
    );
    put(
      "Engine",
      [side, top + 3.8, z + d / 2 - 2.6],
      [3, 1.8, 1.8],
      "5b6b7a",
      "Metal",
      {
        form: "roundX",
      },
    );
    for (let i = 0; i < 3; i++)
      put(
        "Barrel" + i,
        [-side + 6 + i * 2.6, top + 1.6, z + d / 2 - 2.2],
        [2.2, 3.2, 2.2],
        ["3aa0ff", "f0a83a", "3aa0ff"][i],
        "Metal",
        { form: "round" },
      );
    // A windsock beside the gate shows the scale from far away.
    const sx = w / 2 + 2,
      sz = z - d / 2 - 6;
    put("SockPole", [sx, top + 6, sz], [0.4, 12, 0.4], "f4f2ea", "Metal");
    for (let i = 0; i < 3; i++)
      put(
        "Sock" + i,
        [sx + 1 + i * 1.8, top + 11.4 - i * 0.2, sz],
        [1.8, 1.7 - i * 0.35, 1.7 - i * 0.35],
        i % 2 ? "ffffff" : "ff7a2f",
        "Fabric",
        { solid: false, form: "roundX" },
      );
  }
  if (a.structure === "hall") {
    const d = Math.min(deep * 0.42, 34),
      h = 11,
      z = deep / 2 - d / 2 - 2;
    put(
      "HallBack",
      [0, top + h / 2, z + d / 2 - 0.5],
      [w, h, 1],
      "d9d2c4",
      "Concrete",
    );
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      put(
        "HallSide" + n,
        [s * (w / 2 - 0.5), top + h / 2, z - 0.5],
        [1, h, d - 1],
        "cfc7b8",
        "Concrete",
      );
      put(
        "HallStripe" + n,
        [s * (w / 2 + 0.05), top + 3, z],
        [0.2, 1.2, d - 0.4],
        accent,
      );
      put(
        "HallPost" + n,
        [s * (w / 2 - 0.9), top + h / 2, z - d / 2 - 0.4],
        [1.8, h, 0.8],
        dark,
        "Metal",
      );
    }
    const n = 6,
      step = (d + 3) / n;
    // An arched roof from slabs, higher towards the middle.
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      const y = Math.sin(Math.PI * k) * d * 0.16;
      put(
        "HallRoof" + i,
        [0, top + h + 0.4 + y / 2, z - d / 2 - 1.5 + (i + 0.5) * step],
        [w + 2, 0.8 + y, step],
        i % 2 ? accent : dark,
        "Metal",
      );
    }
    put(
      "HallHeader",
      [0, top + h - 1.2, z - d / 2 - 0.5],
      [w - 3.6, 2.4, 0.6],
      accent,
      "Metal",
    );
    const bays = Math.max(2, Math.floor(w / 13));
    for (let i = 0; i < bays; i++) {
      const x = (i + 0.5 - bays / 2) * (w / bays);
      put(
        "HallLight" + i,
        [x, top + h - 0.3, z],
        [w / bays - 5, 0.3, 1.2],
        "fff1c9",
        "Neon",
        { solid: false },
      );
      put(
        "HallWindow" + i,
        [x, top + 7.4, z + d / 2 - 1.08],
        [w / bays - 5, 2.4, 0.2],
        "9cd0e6",
        "Glass",
        { solid: false },
      );
      put(
        "HallBench" + i,
        [x, top + 1.5, z + d / 2 - 2.6],
        [w / bays - 4, 3, 2.4],
        "5d6875",
        "Metal",
      );
      put(
        "HallTop" + i,
        [x, top + 3.1, z + d / 2 - 2.6],
        [w / bays - 3.6, 0.2, 2.7],
        "b98a55",
        "Wood",
      );
      put(
        "HallBox" + i,
        [x - 1.6, top + 3.8, z + d / 2 - 2.6],
        [2, 1.2, 1.4],
        i % 2 ? "d8433b" : "3aa0ff",
        "Metal",
      );
      put(
        "HallCrate" + i,
        [x + 1.8, top + 4, z + d / 2 - 2.6],
        [1.6, 1.6, 1.6],
        "c69a5e",
        "Wood",
      );
    }
  } else if (a.structure === "tower") {
    const s = Math.min(16, wide * 0.36),
      z = deep / 2 - s / 2 - 5,
      h = 44;
    put("TowerFoot", [0, top + 3, z], [s, 6, s], "8d9299", "Concrete");
    put(
      "TowerDoor",
      [0, top + 2.4, z - s / 2 - 0.1],
      [3.6, 4.8, 0.3],
      dark,
      "Metal",
    );
    put(
      "TowerShaft",
      [0, top + h / 2 + 3, z],
      [s * 0.56, h - 6, s * 0.56],
      "d9d2c4",
      "Concrete",
      { form: "round" },
    );
    for (let i = 0; i < 4; i++)
      put(
        "TowerBand" + i,
        [0, top + 12 + i * 8, z],
        [s * 0.6, 1.2, s * 0.6],
        accent,
        "SmoothPlastic",
        { form: "round" },
      );
    put(
      "TowerNeck",
      [0, top + h + 1, z],
      [s * 0.9, 2, s * 0.9],
      dark,
      "Metal",
      { form: "round" },
    );
    put(
      "TowerDeck",
      [0, top + h + 2.6, z],
      [s * 1.35, 1.2, s * 1.35],
      "5d6875",
      "Metal",
      { form: "round" },
    );
    put(
      "TowerGlass",
      [0, top + h + 5.7, z],
      [s * 1.12, 5, s * 1.12],
      "8fd0e8",
      "Glass",
      { form: "round" },
    );
    put(
      "TowerRoof",
      [0, top + h + 8.8, z],
      [s * 1.35, 1.2, s * 1.35],
      accent,
      "Metal",
      { form: "round" },
    );
    put("TowerMast", [0, top + h + 13, z], [0.5, 7.4, 0.5], "cfd8df", "Metal", {
      form: "round",
    });
    put(
      "TowerBeacon",
      [0, top + h + 17, z],
      [1.4, 1.4, 1.4],
      "ff5a3c",
      "Neon",
      { form: "ball" },
    );
  } else if (a.structure === "stand") {
    const rows = 6;
    for (let i = 0; i < rows; i++) {
      const z = deep / 2 - 3 - (rows - i) * 2.6;
      put(
        "StandStep" + i,
        [0, top + 0.9 + i * 0.9, z],
        [w, 1.8 + i * 1.8, 2.6],
        "b9b3a6",
        "Concrete",
      );
      const seats = Math.floor(w / 9);
      for (let k = 0; k < seats; k++)
        put(
          `StandSeat${i}_${k}`,
          [(k + 0.5 - seats / 2) * (w / seats), top + 2.2 + i * 1.8, z + 0.4],
          [w / seats - 1.4, 0.8, 1.2],
          (i + k) % 3 ? accent : "f4f2ea",
        );
    }
    const back = deep / 2 - 2;
    for (const s of [-1, 0, 1])
      put(
        "StandPost" + (s + 1),
        [s * (w / 2 - 1), top + 9.5, back],
        [1, 19, 1],
        "2b333b",
        "Metal",
      );
    put(
      "StandRoof",
      [0, top + 19.3, back - 7],
      [w + 3, 0.8, 16],
      dark,
      "Metal",
    );
    put(
      "StandFascia",
      [0, top + 18.6, back - 15.2],
      [w + 3, 2, 0.6],
      accent,
      "Metal",
    );
  } else if (a.structure === "canopy") {
    const z = deep / 2 - 10;
    for (const x of [-1, 1])
      for (const q of [-1, 1])
        put(
          `CanopyPost${x < 0 ? "L" : "R"}${q < 0 ? "F" : "B"}`,
          [x * (w / 2 - 1), top + 4.5, z + q * 6.4],
          [0.8, 9, 0.8],
          "5a3f2a",
          "Wood",
        );
    const n = Math.max(4, Math.round(w / 4));
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * (w / n);
      put(
        `CanopyF${i}`,
        [x, top + 10.2, z - 3.8],
        [w / n, 2.6, 7.6],
        i % 2 ? "f4f2ea" : accent,
        "Fabric",
        { form: "slope0" },
      );
      put(
        `CanopyB${i}`,
        [x, top + 10.2, z + 3.8],
        [w / n, 2.6, 7.6],
        i % 2 ? "f4f2ea" : accent,
        "Fabric",
        { form: "slope2" },
      );
    }
  }
}
function support(site: Site, a: NonNullable<Room["area"]>, put: Put) {
  if (site.surround === "void") {
    for (let i = 0; i < 3; i++) {
      const k = 0.86 - i * 0.24;
      put(
        "Rock" + i,
        [0, -3 - i * 5, 0],
        [a.width * k, 5.4, a.depth * k],
        darker("8a8178", i * 0.14),
        "Slate",
        a.round ? { form: "round" } : {},
      );
    }
    return;
  }
  const h = a.height - 1;
  put(
    "Column",
    [0, -1 - h / 2, 0],
    [Math.min(14, a.width / 2), h, Math.min(14, a.width / 2)],
    "8d8a83",
    "Slate",
    { form: "round" },
  );
  put(
    "Capital",
    [0, -2.4, 0],
    [Math.min(a.width, a.depth) * 0.8, 2, Math.min(a.width, a.depth) * 0.8],
    "77736c",
    "Slate",
    { form: "round" },
  );
}
function border(
  a: NonNullable<Room["area"]>,
  wide: number,
  deep: number,
  put: Put,
  dry = false,
  studs = false,
) {
  if (a.border === "none") return;
  const look = {
    curb: [0.8, 1, "d9d5c8", "Concrete"],
    fence: studs
      ? [4.4, 1, "a06a3e", "Plastic"]
      : [3.6, 0.5, dry ? "5e554c" : "f3e6cc", "Wood"],
    hedge: [3.4, 1.8, dry ? "4b4a3c" : "4c9a4c", "Grass"],
    wall: [7, 1.4, "8f897c", "Brick"],
  }[a.border] as [number, number, string, string];
  const [h, t, color, material] = look;
  const opening = Math.min(18, wide * 0.5);
  const side = (name: string, x: number, z: number, w: number, d: number) => {
    if (a.border !== "fence")
      return put(
        "Border" + name,
        [x, 0.3 + h / 2, z],
        [w, h, d],
        color,
        material,
      );
    for (const y of [1.2, 2.6])
      put(
        `Border${name}Bar${y < 2 ? 0 : 1}`,
        [x, 0.3 + y, z],
        [w, studs ? 1 : 0.4, d],
        color,
        material,
      );
    const n = Math.max(2, Math.round(Math.max(w, d) / 9) + 1);
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1) - 0.5;
      put(
        `Border${name}Post${i}`,
        [
          x + (w > d ? k * (w - 0.7) : 0),
          0.3 + h / 2,
          z + (d >= w ? k * (d - 0.7) : 0),
        ],
        [1.2, h + 0.6, 1.2],
        darker(color, 0.12),
        material,
      );
      put(
        `Border${name}Cap${i}`,
        [
          x + (w > d ? k * (w - 0.7) : 0),
          h + 1,
          z + (d >= w ? k * (d - 0.7) : 0),
        ],
        [1.6, 0.5, 1.6],
        a.accent ?? "d8a13b",
        "SmoothPlastic",
      );
    }
  };
  // Shaped ends mark the way in.
  if (a.border === "hedge" || a.border === "wall")
    for (const s of [-1, 1])
      put(
        "BorderEnd" + (s < 0 ? "L" : "R"),
        [s * (opening / 2 + 1.2), h + 1, -deep / 2 + t / 2],
        [3, 3, 3],
        a.border === "hedge" ? lighter(color, 0.12) : "d9d5c8",
        a.border === "hedge" ? "Grass" : "Concrete",
        { form: "ball" },
      );
  side("Back", 0, deep / 2 - t / 2, wide, t);
  for (const s of [-1, 1]) {
    side(
      s < 0 ? "Left" : "Right",
      s * (wide / 2 - t / 2),
      0,
      t,
      deep - 2 * t - 0.02,
    );
    const w = (wide - opening) / 2;
    side(
      s < 0 ? "FrontL" : "FrontR",
      s * (opening / 2 + w / 2),
      -deep / 2 + t / 2,
      w,
      t,
    );
  }
}

type Feature = (f: {
  put: Put;
  wide: number;
  deep: number;
  top: number;
  a: NonNullable<Room["area"]>;
  roll: () => number;
  prop: boolean;
  goods?: Parts;
  /** The world is made of studs, so nothing here is marble or neon. */
  studs: boolean;
  /** Same area seen from behind, for parts that look away from the entrance. */
  back: Put;
  sign: (text: string) => Node;
}) => void;
const button = (
  put: Put,
  name: string,
  x: number,
  z: number,
  top: number,
  color: string,
) => {
  put(name + "Base", [x, top + 0.2, z], [6, 0.4, 6], "2b333b", "Metal", {
    form: "round",
  });
  put(name, [x, top + 0.55, z], [4.8, 0.4, 4.8], color, "Neon", {
    form: "round",
  });
};
/** Machines of a production line in the order upgrades add them. */
export const machines = [
  ["Press", "the press"],
  ["Saw", "the saw"],
  ["Oven", "the oven"],
  ["Cooler", "the cooler"],
  ["Paint", "the paint arch"],
  ["Scanner", "the scanner"],
  ["Pack", "the packer"],
] as const;
/** A round plate that shows whose turn it is, a rack for what is lifted, a sign. */
function ownStation(
  put: Put,
  n: string,
  [x, top, z]: number[],
  accent: string,
  text: Node,
) {
  const round = { form: "round" as const };
  put(n + "Rim", [x, top + 0.15, z], [9, 0.3, 9], "f7f3ea", "Plastic", round);
  put(n + "Glow", [x, top + 0.3, z], [7.6, 0.3, 7.6], "57e08a", "Neon", round);
  put(n, [x, top + 0.5, z], [5, 0.2, 5], "f7f3ea", "Plastic");
  for (const s of [-1, 1]) {
    const side = s < 0 ? "L" : "R";
    put(
      n + "Post" + side,
      [x + s * 3, top + 1.8, z + 3.6],
      [1, 3.6, 1.6],
      "3a3f4b",
      "Plastic",
    );
    put(
      n + "Fork" + side,
      [x + s * 3, top + 3.8, z + 4.4],
      [1, 1.4, 0.6],
      "3a3f4b",
      "Plastic",
    );
  }
  put(
    n + "Board",
    [x, top + 7.6, z + 5.6],
    [10.6, 3.8, 0.6],
    accent,
    "Plastic",
  );
  put(
    n + "Sign",
    [x, top + 7.6, z + 5.3],
    [9.8, 3, 0.5],
    "2b2f3a",
    "SmoothPlastic",
  ).Sign = text;
  put(
    n + "SignPost",
    [x, top + 3.4, z + 5.8],
    [1, 6.8, 0.8],
    "7a4f2e",
    "Plastic",
  );
}
/** Pads of stacked blocks and a board with the best throws, for studs. */
function ramp(
  put: Put,
  back: Put,
  wide: number,
  deep: number,
  top: number,
  a: NonNullable<Room["area"]>,
  sign: (text: string) => Node,
) {
  const accent = a.accent ?? "ffd23f";
  for (const [i, x] of padsAt(a).entries()) {
    const n = "Launch" + (i + 1);
    put(n + "Base", [x, top + 0.2, 0], [12, 0.4, 12], "f7f3ea", "Plastic");
    put(n + "Step", [x, top + 0.45, 0], [10, 0.5, 10], accent, "Plastic");
    back(n, [-x, top + 0.8, 0], [6, 0.3, 6], "ff4b4b", "Plastic");
    // Arrows point the way it goes.
    for (const s of [-1, 1])
      put(
        `${n}Arrow${s < 0 ? "L" : "R"}`,
        // The upper one lies on the other, so their ends do not flicker.
        [x + s * 1, top + 1 + (s > 0 ? 0.03 : 0), 0],
        [0.9, 0.12, 3.6],
        "ffffff",
        "SmoothPlastic",
        { solid: false, tilt: [0, s * -38, 0] },
      );
  }
  // Beside the way on, behind the pads, so it never hides one.
  const x = -(wide / 2 - 14),
    z = deep / 2 - 4;
  put("RecordsBack", [x, top + 8, z], [22, 13, 1], "8a5a34", "Plastic");
  put("RecordsHat", [x, top + 15, z], [24, 1.6, 2.4], accent, "Plastic");
  put(
    "Records",
    [x, top + 8, z - 0.7],
    [20, 11, 0.6],
    "1f2a44",
    "SmoothPlastic",
  ).Sign = sign("HIGHEST ON THIS SERVER");
  for (const s of [-1, 1])
    put(
      s < 0 ? "RecordsLegL" : "RecordsLegR",
      [x + s * 9, top + 1, z],
      [2, 2, 2],
      "8a5a34",
      "Plastic",
    );
}
/** A pen in a world of studs: open grass, wooden posts, a gate with a name. */
function paddock(
  put: Put,
  deep: number,
  top: number,
  a: NonNullable<Room["area"]>,
  sign: (text: string) => Node,
) {
  const accent = a.accent ?? "ffd23f";
  const wood = "8a5a34";
  const floor = a.color ?? padTones.pen[0];
  slotsAt(a).forEach(([x, z], i) => {
    const n = "Slot" + (i + 1);
    put(
      n + "Foot",
      [x, top + 0.1, z],
      [8, 0.2, 8],
      darker(floor, 0.16),
      "Plastic",
    );
    put(n, [x, top + 0.2, z], [6, 0.2, 6], lighter(floor, 0.22), "Plastic");
  });
  const front = -deep / 2,
    back = deep / 2;
  const round = { form: "round" as const };
  put(
    "DropRing",
    [0, top + 0.15, front + 12],
    [10, 0.3, 10],
    "57e08a",
    "Neon",
    round,
  );
  put("Drop", [0, top + 0.35, front + 12], [6, 0.3, 6], "f7f3ea", "Plastic");
  put(
    "MoreRing",
    [0, top + 0.15, back - 8],
    [8, 0.3, 8],
    "3aa0ff",
    "Neon",
    round,
  );
  put("More", [0, top + 0.35, back - 8], [5, 0.3, 5], "f7f3ea", "Plastic");
  put("MoreBoard", [0, top + 5, back - 3.2], [13, 5.4, 0.8], wood, "Plastic");
  put(
    "MoreSign",
    [0, top + 5, back - 3.7],
    [12, 4.4, 0.4],
    "2f7de0",
    "SmoothPlastic",
  ).Sign = sign("New place");
  for (const s of [-1, 1]) {
    const n = s < 0 ? "L" : "R";
    put(
      "MoreLeg" + n,
      [s * 4.6, top + 1.2, back - 3.2],
      [1, 2.4, 1],
      wood,
      "Plastic",
    );
    put(
      "Gate" + n,
      [s * 8.5, top + 5.5, front + 1.4],
      [2.4, 11, 2.4],
      wood,
      "Plastic",
    );
    put(
      "GateFoot" + n,
      [s * 8.5, top + 0.8, front + 1.4],
      [3.6, 1.6, 3.6],
      darker(accent, 0.1),
      "Plastic",
    );
    put(
      "GateHat" + n,
      [s * 8.5, top + 11.8, front + 1.4],
      [3.6, 1.6, 3.6],
      accent,
      "Plastic",
    );
  }
  put("GateTop", [0, top + 11, front + 1.4], [20, 1.6, 1.6], wood, "Plastic");
  put(
    "Owner",
    [0, top + 8.6, front + 1.2],
    [14, 3.6, 0.8],
    accent,
    "SmoothPlastic",
  ).Sign = sign("Free pen");
}
/** A plate in front of whatever stands here opens a window. */
function door(put: Put, top: number, accent: string) {
  const round = { form: "round" as const };
  put("OpensRing", [0, top + 0.15, -4], [8, 0.3, 8], accent, "Neon", round);
  put("Opens", [0, top + 0.35, -4], [5, 0.3, 5], "f7f3ea", "Plastic");
}
/** What the role of an area looks like. Parts keep fixed names, so code finds them. */
const features: Partial<Record<(typeof roles)[number], Feature>> = {
  // Pads look away from the entrance, so launches leave over the back edge.
  launch: ({ put, back, wide, deep, top, a, sign, studs }) => {
    const accent = a.accent ?? "ffd23f";
    if (studs) return ramp(put, back, wide, deep, top, a, sign);
    const dark = darker(accent, 0.45);
    const flush = { solid: false };
    for (const [i, x] of padsAt(a).entries()) {
      const n = "Launch" + (i + 1);
      put(n + "Ring", [x, top + 0.1, 0], [12, 0.2, 12], accent, "Neon", {
        form: "round",
      });
      put(
        n + "Disc",
        [x, top + 0.25, 0],
        [10.6, 0.4, 10.6],
        "2b333b",
        "Metal",
        {
          form: "round",
        },
      );
      back(n, [-x, top + 0.5, 0], [5, 0.3, 5], "f4f7fa", "SmoothPlastic");
      for (let k = 0; k < 3; k++)
        for (const s of [-1, 1])
          put(
            `${n}Arrow${k}${s < 0 ? "L" : "R"}`,
            [x + s * 1.5, top + 0.05, 9 + k * 3],
            [3.4, 0.08, 1.1],
            accent,
            "Neon",
            flush,
          );
    }
    // A low rail with lamps closes the edge the flight crosses.
    const z = deep / 2 - 3;
    // The gap in its middle leads on to whatever lies behind.
    const from = 9,
      long = wide * 0.38 - from;
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      put(
        "Rail" + n,
        [s * (from + long / 2), top + 2.6, z],
        [long, 0.5, 0.7],
        accent,
        "Metal",
      );
      for (let i = 0; i < 4; i++) {
        const x = s * (from + (long * i) / 3);
        put(
          `RailPost${n}${i}`,
          [x, top + 1.3, z],
          [0.8, 2.6, 0.8],
          dark,
          "Metal",
        );
        put(
          `RailLamp${n}${i}`,
          [x, top + 3.4, z],
          [1.2, 1.2, 1.2],
          "fff1c9",
          "Neon",
          { form: "ball", ...flush },
        );
      }
    }
    // Rings on the floor point at the pads from every side.
    for (const [i, r] of [0.94, 0.8, 0.62].entries())
      put(
        "Circle" + i,
        [0, top + 0.02 + i * 0.03, 0],
        [Math.min(wide, deep) * r, 0.04, Math.min(wide, deep) * r],
        // On the ground of the map the rings stay close to the floor, so the finds stand out.
        a.color
          ? lighter(a.color, [0.18, 0.05, 0.3][i])
          : i === 1
            ? "f4f7fa"
            : lighter(accent, i ? 0.55 : 0.25),
        "SmoothPlastic",
        { form: "round", ...flush },
      );
    // Two towers of light frame the pads and carry the board with the records.
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      const x = s * (wide / 2 - 7);
      put("Mast" + n, [x, top + 9, z - 4], [3, 18, 3], "3a424c", "Metal");
      put("MastFoot" + n, [x, top + 0.8, z - 4], [6, 1.6, 6], dark, "Metal");
      for (let i = 0; i < 4; i++)
        put(
          `MastBand${n}${i}`,
          [x, top + 4 + i * 4.4, z - 4],
          [3.5, 0.7, 3.5],
          accent,
          "Neon",
        );
    }
    const x = -(wide / 2 - 14);
    put("RecordsBack", [x, top + 7, z - 9.1], [21, 11.6, 0.8], accent, "Metal");
    put(
      "Records",
      [x, top + 7, z - 9.7],
      [20, 10.6, 0.6],
      "1a2129",
      "SmoothPlastic",
    ).Sign = sign("FURTHEST ON THIS SERVER");
    for (const s of [-1, 1])
      put(
        s < 0 ? "RecordsLegL" : "RecordsLegR",
        [x + s * 7, top + 1, z - 9.1],
        [1, 2, 1],
        "3a424c",
        "Metal",
      );
  },
  pen: ({ put, wide, deep, top, a, sign, studs }) => {
    const accent = a.accent ?? "ffd23f";
    if (studs) return paddock(put, deep, top, a, sign);
    slotsAt(a).forEach(([x, z], i) => {
      const n = "Slot" + (i + 1);
      put(n + "Foot", [x, top + 0.25, z], [7.6, 0.5, 7.6], "f0ead8", "Marble", {
        form: "round",
      });
      put(n, [x, top + 0.6, z], [5.2, 0.3, 5.2], accent, "SmoothPlastic");
    });
    const front = -deep / 2;
    put(
      "DropRing",
      [0, top + 0.12, front + 12],
      [10, 0.24, 10],
      "57e08a",
      "Neon",
      {
        form: "round",
      },
    );
    put(
      "Drop",
      [0, top + 0.35, front + 12],
      [6, 0.3, 6],
      "f4f7fa",
      "SmoothPlastic",
    );
    const back = deep / 2;
    put("MoreRing", [0, top + 0.12, back - 8], [7, 0.24, 7], "3aa0ff", "Neon", {
      form: "round",
    });
    put(
      "More",
      [0, top + 0.35, back - 8],
      [4.4, 0.3, 4.4],
      "f4f7fa",
      "SmoothPlastic",
    );
    put(
      "MoreSign",
      [0, top + 4.4, back - 3.4],
      [11, 4, 0.6],
      "24598f",
      "Wood",
    ).Sign = sign("New place");
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      put(
        "MoreLeg" + n,
        [s * 4.6, top + 1.2, back - 3.4],
        [0.7, 2.4, 0.7],
        "5a3f2a",
        "Wood",
      );
      // An arch with the name of the owner.
      put(
        "Arch" + n,
        [s * 8.5, top + 5.6, front + 1.4],
        [2, 11.2, 2],
        "f0ead8",
        "Marble",
      );
      put(
        "ArchBand" + n,
        [s * 8.5, top + 1, front + 1.4],
        [2.8, 2, 2.8],
        accent,
      );
      put(
        "ArchBall" + n,
        [s * 8.5, top + 13, front + 1.4],
        [3, 3, 3],
        accent,
        "Neon",
        {
          form: "ball",
        },
      );
    }
    put("ArchTop", [0, top + 11.6, front + 1.4], [20, 1.2, 2.6], accent);
    put(
      "Owner",
      [0, top + 9.3, front + 1.4],
      [14, 3.4, 0.8],
      darker(accent, 0.12),
      "Wood",
    ).Sign = sign("Free pen");
  },
  training: ({ put, deep, top, a, sign }) => {
    const accent = a.accent ?? "ff7a5c";
    const tones = [
      "a9b0b8",
      "c9603f",
      "b98a55",
      "4a525c",
      "8a93a0",
      "ffc83d",
      "ff7a3a",
      "b79bff",
    ];
    stationsAt(a).forEach(([x, z], i) => {
      const n = "Station" + (i + 1);
      const tone = tones[i % tones.length];
      if (a.stations === "own")
        return ownStation(put, n, [x, top, z], accent, sign("Training"));
      if (a.stations === "treadmills")
        return treadmill(put, n, [x, top, z], i, tone, sign("Training"));
      put(
        n + "Mat",
        [x, top + 0.12, z],
        [11, 0.24, 9.6],
        darker(tone, 0.35),
        "Fabric",
      );
      put(n, [x, top + 0.3, z - 0.6], [5, 0.2, 5], tone, "SmoothPlastic");
      // Every station shows a larger and richer weight than the one before.
      const r = 1.5 + i * 0.27;
      const y = top + 3 + r * 0.55;
      const bar = r * 0.9 + 1.5;
      weight(put, n, [x, y, z + 3], r, bar, i, tone);
      for (const s of [-1, 1])
        put(
          n + "Rack" + (s < 0 ? "L" : "R"),
          [x + s * (bar - 0.7), (top + y) / 2, z + 3.4],
          [0.5, y - top, 0.5],
          "2b333b",
          "Metal",
        );
      put(
        n + "Sign",
        [x, y + r + 1.6, z + 5.2],
        [10, 2.4, 0.4],
        darker(tone, 0.22),
        "SmoothPlastic",
      ).Sign = sign("Training");
      put(
        n + "SignPost",
        [x, (top + y + r) / 2, z + 5.6],
        [0.6, y + r - top + 1, 0.4],
        accent,
        "Metal",
      );
    });
    void deep;
  },
  gear: ({ put, wide, deep, top, a, sign }) => {
    const accent = a.accent ?? "b79bff";
    put("GearRing", [0, top + 0.12, -2], [10, 0.24, 10], accent, "Neon", {
      form: "round",
    });
    put("Gear", [0, top + 0.35, -2], [6, 0.3, 6], "f4f7fa", "SmoothPlastic");
    // A market stall: bright wood, a striped roof and the trails in jars.
    const z = deep / 2 - 9;
    const wood = "e2ad63",
      beam = "a8683a";
    const half = Math.min(wide / 2 - 5, 11);
    for (let i = 0; i < 3; i++)
      put(
        "GearDesk" + i,
        [0, top + 0.6 + i * 1.1, z - 3.6],
        [half * 2 - 1, 1, 1.6],
        i % 2 ? lighter(wood, 0.12) : wood,
        "Wood",
      );
    put(
      "GearTop",
      [0, top + 3.6, z - 3.2],
      [half * 2 + 0.6, 0.5, 3.4],
      beam,
      "Wood",
    );
    put(
      "GearBack",
      [0, top + 4, z + 4.4],
      [half * 2, 8, 0.6],
      lighter(wood, 0.2),
      "Wood",
    );
    for (const s of [-1, 1])
      for (const f of [-1, 1])
        put(
          `GearPost${s < 0 ? "L" : "R"}${f < 0 ? "F" : "B"}`,
          [s * half, top + (f < 0 ? 4.6 : 5.6), z + f * 4.4],
          [1.1, f < 0 ? 9.2 : 11.2, 1.1],
          beam,
          "Wood",
        );
    const tones = [
      "ff9ac8",
      "8ce04a",
      "ffe15a",
      "8fe3ff",
      "ff7a3a",
      "c58bff",
      "6ff0ff",
    ];
    // Stripes slope towards the customer and end in round flaps.
    const stripes = 9;
    const w = (half * 2 + 3) / stripes;
    for (let i = 0; i < stripes; i++) {
      const x = (i - (stripes - 1) / 2) * w;
      const tone = i % 2 ? "ffffff" : accent;
      put(
        "Awning" + i,
        [x, top + 10.4, z - 0.6],
        [w, 0.5, 12.4],
        tone,
        "SmoothPlastic",
        { tilt: [-12, 0, 0] },
      );
      put(
        "Flap" + i,
        [x, top + 8.7, z - 6.7],
        [w, 2.2, 0.6],
        tone,
        "SmoothPlastic",
        { form: "egg", solid: false },
      );
    }
    tones.forEach((tone, i) => {
      const x = (i / (tones.length - 1) - 0.5) * (half * 2 - 3);
      put("Jar" + i, [x, top + 4.7, z - 3.2], [1.5, 1.7, 1.5], tone, "Neon", {
        form: "round",
      });
      put(
        "JarTop" + i,
        [x, top + 5.7, z - 3.2],
        [0.9, 0.5, 0.9],
        "f4f7fa",
        "SmoothPlastic",
        { form: "round" },
      );
      // The same trail hangs on the wall behind.
      put(
        "Ribbon" + i,
        [x, top + 5, z + 4],
        [1.7, 5.4, 0.3],
        tone,
        "SmoothPlastic",
      );
    });
    put(
      "GearSign",
      [0, top + 14.4, z - 1.4],
      [18, 4, 0.8],
      darker(accent, 0.1),
      "SmoothPlastic",
    ).Sign = sign("Trails");
    for (const s of [-1, 1])
      put(
        s < 0 ? "GearSignL" : "GearSignR",
        [s * 9.4, top + 14.4, z - 1.4],
        [2.2, 5, 1.6],
        "ffffff",
        "SmoothPlastic",
        { form: "egg" },
      );
  },
  start: ({ put, wide, deep, top }) => {
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1])
        put(
          `Arrow${i}${s < 0 ? "L" : "R"}`,
          [s * 2.4, top + 0.03, -deep / 2 + 12 + i * 5],
          [5.4, 0.06, 1.4],
          "ffd23f",
          "SmoothPlastic",
          { solid: false },
        );
    for (const s of [-1, 1]) {
      put(
        s < 0 ? "BenchL" : "BenchR",
        [s * (wide / 2 - 4), top + 1, 2],
        [2, 0.5, 8],
        "8a5f3c",
        "Wood",
      );
      put(
        s < 0 ? "BenchBaseL" : "BenchBaseR",
        [s * (wide / 2 - 4), top + 0.4, 2],
        [1.2, 0.8, 6],
        "2b333b",
        "Metal",
      );
    }
  },
  finish: ({ put, deep, top }) => {
    const z = deep / 2 - 6;
    for (const [i, x, h, c] of [
      [1, 0, 3.4, "f0c550"],
      [2, -5, 2.4, "c9d0d6"],
      [3, 5, 1.6, "c58a4e"],
    ] as const)
      put("Podium" + i, [x, top + h / 2, z], [4.8, h, 4.8], c, "Marble");
    put("CupStem", [0, top + 4.6, z], [0.6, 2.4, 0.6], "f0c550", "Metal", {
      form: "round",
    });
    put("Cup", [0, top + 6.6, z], [2.4, 2.4, 2.4], "ffd86b", "Metal", {
      form: "ball",
    });
    button(put, "Finish", 0, 0, top, "ffd23f");
  },
  shop: ({ put, deep, top }) => {
    const z = deep / 2 - 8;
    put("CounterBase", [0, top + 1.6, z], [12, 3.2, 3], "7a4e2d", "Wood");
    put("Counter", [0, top + 3.35, z], [12.6, 0.3, 3.6], "e8dcc0", "Marble");
    for (const s of [-1, 1])
      put(
        s < 0 ? "AwningPostL" : "AwningPostR",
        [s * 6.4, top + 4.4, z + 1.2],
        [0.5, 8.8, 0.5],
        "5a3f2a",
        "Wood",
      );
    for (let i = 0; i < 6; i++)
      put(
        "Awning" + i,
        [-5.75 + i * 2.3, top + 9, z - 0.4],
        [2.3, 1.6, 6],
        i % 2 ? "f4f2ea" : "3aa06a",
        "Fabric",
        { form: "slope0" },
      );
    for (let i = 0; i < 4; i++)
      put(
        "Ware" + i,
        [-4.2 + i * 2.8, top + 4.3, z],
        [1.6, 1.6, 1.6],
        ["ff6fa8", "ffd23f", "6fd6ff", "8dff9e"][i],
        "SmoothPlastic",
        { form: "ball" },
      );
  },
  // Pads in front, a production line across the plot and a hall that grows
  // around it. Every stage adds one machine the goods pass through.
  plot: ({ put, wide, deep, top, a }) => {
    const front = -deep / 2;
    button(put, "Claim", 0, front + 9, top, "57e08a");
    button(put, "Upgrade", -9, front + 16, top, "3aa0ff");
    button(put, "Rebirth", 9, front + 16, top, "c78bff");
    const accent = a.accent ?? "f0a83a";
    const dark = darker(accent, 0.5);
    const [steel, frame, pale] = ["5b6b7a", "2f353c", "e9e4d6"];
    // The line runs from the hopper on one side to the vault on the other.
    const z = deep * 0.14;
    const from = -wide / 2 + 9,
      to = wide / 2 - 9;
    const long = to - from;
    put("Belt", [0, top + 1.6, z], [long, 0.8, 4], frame, "Metal");
    for (const s of [-1, 1])
      put(
        s < 0 ? "BeltF" : "BeltB",
        [0, top + 1.8, z + s * 2.3],
        [long, 1, 0.5],
        accent,
        "Metal",
      );
    const legs = Math.max(2, Math.round(long / 12));
    for (let i = 0; i < legs; i++)
      put(
        "BeltLeg" + i,
        [from + ((i + 0.5) / legs) * long, top + 0.6, z],
        [1, 1.2, 3.4],
        steel,
        "Metal",
      );
    put("Machine", [from - 2, top + 3.4, z], [6, 6.8, 7], steel, "Metal");
    put("MachineBand", [from - 2, top + 5.8, z], [6.3, 0.8, 7.3], accent);
    put("Hopper", [from - 2, top + 7.8, z], [8, 2, 8.4], dark, "Metal");
    for (let i = 0; i < 3; i++)
      put(
        "Raw" + i,
        [from - 3.6 + i * 1.7, top + 9.2, z + (i - 1) * 1.6],
        [2.2, 2, 2.2],
        i % 2 ? "b98a55" : "a9b0b8",
        "Slate",
        { form: "ball" },
      );
    put("Outlet", [from + 1.4, top + 3.2, z], [1, 2, 3], "ffd23f", "Neon");
    put("Vault", [to + 2, top + 2.6, z], [6, 5.2, 7], "3f7d5c", "Metal");
    put(
      "VaultTrim",
      [to + 2, top + 5.5, z],
      [6.6, 0.6, 7.6],
      "ffd23f",
      "Metal",
    );
    put(
      "VaultWheel",
      [to + 2, top + 3, z - 3.6],
      [2.6, 2.6, 0.5],
      "ffd23f",
      "Metal",
      { form: "roundZ", solid: false },
    );
    // Hall behind the line. It starts as a floor with a back wall.
    const back = deep / 2 - 3;
    const h = 13;
    const bays = Math.max(1, a.count - 1);
    const bay = (long + 8) / bays;
    const left = -(long + 8) / 2;
    const room = back - z;
    {
      const s = "Stage1_";
      put(
        s + "Body",
        [0, top + 0.1, (z + back) / 2],
        [long + 8, 0.2, room],
        "8b9199",
        "DiamondPlate",
      );
      put(s + "Wall", [0, top + 2, back], [long + 8, 4, 0.8], pale, "Concrete");
      put(s + "Rail", [0, top + 4.2, back], [long + 8.4, 0.4, 1.2], accent);
      put(
        s + "Desk",
        [from + 4, top + 1.6, back - 3.4],
        [6, 3.2, 2.4],
        frame,
        "Metal",
      );
      put(
        s + "Screen",
        [from + 4, top + 4.4, back - 2.8],
        [5, 2.2, 0.3],
        "6fd6ff",
        "Neon",
        { solid: false },
      );
    }
    const wide1 = Math.min(6.4, bay * 0.62);
    for (let i = 1; i < a.count; i++) {
      const s = "Stage" + (i + 1) + "_";
      const x = from + (i / a.count) * long + 1;
      const cx = left + (i - 0.5) * bay;
      const posts = (color: string, tall: number) => {
        for (const q of [-1, 1])
          put(
            s + (q < 0 ? "PostF" : "PostB"),
            [x, top + tall / 2, z + q * 3.6],
            [wide1 * 0.8, tall, 1.2],
            color,
            "Metal",
          );
      };
      const kind = machines[(i - 1) % machines.length][0];
      if (kind === "Press") {
        // Press: a heavy head above the belt.
        posts(steel, 9);
        put(s + "Press", [x, top + 9.4, z], [wide1, 1.8, 9.2], accent, "Metal");
        put(
          s + "Piston",
          [x, top + 7.3, z],
          [1.6, 2.6, 1.6],
          "c9d0d6",
          "Metal",
          { form: "round" },
        );
        put(s + "Head", [x, top + 5.6, z], [wide1 * 0.8, 1, 4], dark, "Metal");
      } else if (kind === "Saw") {
        // A round blade cuts across the belt.
        put(s + "Saw", [x, top + 1.5, z + 4.6], [4.4, 3, 3], steel, "Metal");
        put(
          s + "Blade",
          [x, top + 4.6, z + 1],
          [0.4, 4.4, 4.4],
          "d5dbe0",
          "Metal",
          {
            form: "roundX",
            solid: false,
          },
        );
        put(
          s + "Guard",
          [x, top + 5.4, z + 3.4],
          [1.6, 4.8, 1.6],
          accent,
          "Metal",
        );
        put(
          s + "Hub",
          [x, top + 4.6, z + 2.2],
          [1.2, 1.2, 1.2],
          frame,
          "Metal",
          {
            form: "ball",
          },
        );
      } else if (kind === "Oven") {
        // Oven: a glowing tunnel with chimneys.
        posts("8a5a44", 6.6);
        put(
          s + "Oven",
          [x, top + 7, z],
          [wide1 + 1.4, 1.8, 9],
          "8a5a44",
          "Brick",
        );
        put(s + "Glow", [x, top + 5.9, z], [wide1, 0.4, 5], "ff8a3c", "Neon", {
          solid: false,
        });
        for (const q of [-1, 1])
          put(
            s + (q < 0 ? "PipeF" : "PipeB"),
            [x + q * 1.2, top + 11, z + q * 2],
            [1.4, 6.4, 1.4],
            q < 0 ? dark : steel,
            "Metal",
            { form: "round" },
          );
      } else if (kind === "Cooler") {
        // Two fans blow down on the hot goods.
        posts("a9c9d6", 6.4);
        put(s + "Cooler", [x, top + 7, z], [wide1, 1.2, 9], "dcecf2", "Metal");
        for (const q of [-1, 1])
          put(
            s + (q < 0 ? "FanF" : "FanB"),
            [x, top + 8, z + q * 2.2],
            [3.6, 0.8, 3.6],
            "3a86d0",
            "Metal",
            { form: "round" },
          );
        put(
          s + "Mist",
          [x, top + 6.2, z],
          [wide1 * 0.8, 0.3, 4],
          "a8ecff",
          "Neon",
          { solid: false },
        );
      } else if (kind === "Paint") {
        // Paint arch with three tanks.
        posts(pale, 7.4);
        put(s + "Paint", [x, top + 7.8, z], [wide1, 1, 9.2], accent, "Metal");
        for (let q = 0; q < 3; q++)
          put(
            s + "Tank" + q,
            [x, top + 9.8, z + (q - 1) * 2.9],
            [2.5, 3, 2.5],
            ["ff6fa8", "ffd23f", "6fd6ff"][q],
            "SmoothPlastic",
            { form: "round" },
          );
        put(
          s + "Spray",
          [x, top + 7.1, z],
          [wide1 * 0.7, 0.4, 3.4],
          "ffffff",
          "Neon",
          { solid: false },
        );
      } else if (kind === "Scanner") {
        // A light gate with a screen checks every piece.
        posts(frame, 7.6);
        put(
          s + "Scanner",
          [x, top + 8, z],
          [wide1 * 0.8, 0.8, 8.4],
          frame,
          "Metal",
        );
        put(s + "Beam", [x, top + 4.6, z], [0.2, 4.8, 5.6], "57e08a", "Neon", {
          solid: false,
          clear: 0.55,
        });
        put(
          s + "Panel",
          [x, top + 10, z - 1],
          [wide1 * 0.8, 3, 0.5],
          "1e2b33",
          "Metal",
        );
        put(
          s + "Graph",
          [x, top + 10, z - 1.35],
          [wide1 * 0.62, 2.2, 0.2],
          "57e08a",
          "Neon",
          { solid: false },
        );
      } else {
        // Packing arm and finished boxes.
        put(s + "Pack", [x, top + 1.6, z + 5.4], [4, 3.2, 4], accent, "Metal", {
          form: "round",
        });
        put(
          s + "Arm",
          [x, top + 5.8, z + 5.4],
          [1.4, 5.4, 1.4],
          steel,
          "Metal",
        );
        put(
          s + "Reach",
          [x, top + 8.2, z + 2.6],
          [1.2, 1.2, 6.6],
          accent,
          "Metal",
        );
        put(s + "Grip", [x, top + 6.8, z], [2.2, 1.8, 2.2], frame, "Metal");
        for (let q = 0; q < 5; q++)
          put(
            s + "Box" + q,
            [to - 1 - (q % 3) * 3.2, top + 1.5 + (q > 2 ? 2.6 : 0), back - 3],
            [2.6, 2.6, 2.6],
            q % 2 ? "b98a55" : "caa06a",
            "WoodPlanks",
          );
      }
      // One more bay of the hall: wall, glowing window band and roof slope.
      put(
        s + "Body",
        [cx, top + 4 + (h - 4) / 2, back],
        [bay - 0.2, h - 4, 0.8],
        i % 2 ? "cfc7b8" : pale,
        "Concrete",
      );
      put(
        s + "Window",
        [cx, top + 9, back - 0.5],
        [bay * 0.7, 3, 0.2],
        "ffe9a8",
        "Neon",
        { solid: false },
      );
      put(
        s + "Roof",
        [cx, top + h + 1, back - room * 0.3],
        [bay - 0.2, 2, room * 0.62],
        i % 2 ? accent : dark,
        "Metal",
        { form: "slope0" },
      );
      put(
        s + "Column",
        [cx, top + h / 2, back - room * 0.58],
        [0.9, h, 0.9],
        steel,
        "Metal",
      );
    }
  },
  collect: ({ put, wide, deep, top, a, roll, goods }) => {
    const n = a.count * 2;
    const tones = ["6fd6ff", "8dff9e", "ffd23f", "ff8ac0"];
    for (let i = 0; i < n; i++) {
      // Two rows of three or more around a free middle lane.
      const s = i % 2 ? 1 : -1;
      const lane = Math.floor(i / 2);
      const x = s * (wide / 2 - 7 - roll() * Math.max(0, wide / 2 - 16));
      const z = -deep / 2 + 14 + ((lane + 0.5) / a.count) * (deep - 20);
      const tone = tones[Math.floor(roll() * tones.length)];
      if (goods) {
        find(put, `Node${i + 1}`, goods, [x, top, z], 1 + roll() * 0.25);
        continue;
      }
      put(
        `Node${i + 1}_Rock`,
        [x, top + 0.5, z],
        [4, 2.6, 4],
        "6c727b",
        "Slate",
        { form: "round" },
      );
      put(`Node${i + 1}`, [x, top + 3, z], [2.2, 3.4, 2.2], tone, "Neon");
      put(
        `Node${i + 1}_Shard`,
        [x + 1.3, top + 2.4, z + 0.6],
        [1, 1.8, 1],
        tone,
        "Glass",
      );
    }
  },
  sell: ({ put, deep, top }) => {
    button(put, "Sell", 0, 0, top, "ffd23f");
    const z = deep / 2 - 6;
    put("Till", [0, top + 1.7, z], [9, 3.4, 3.4], "8a5f3c", "Wood");
    put("Scale", [0, top + 3.7, z], [3, 0.6, 2.4], "c9d0d6", "Metal");
    for (let i = 0; i < 3; i++)
      put(
        "Coin" + i,
        [-3 + i * 0.5, top + 3.7 + i * 0.4, z],
        [1.8, 0.4, 1.8],
        "f0c550",
        "Metal",
        { form: "round" },
      );
  },
  // Four walls of light. Unlocking hides them for the player who paid.
  unlock: ({ put, wide, deep, top, goods }) => {
    const glow = { clear: 0.45 };
    const y = 5.3;
    put(
      "Barrier1",
      [0, y, -deep / 2 + 0.2],
      [wide, 10, 0.4],
      "8f7bff",
      "Neon",
      glow,
    );
    put(
      "Barrier2",
      [0, y, deep / 2 - 0.2],
      [wide, 10, 0.4],
      "8f7bff",
      "Neon",
      glow,
    );
    put(
      "Barrier3",
      [-wide / 2 + 0.2, y, 0],
      [0.4, 10, deep - 1],
      "8f7bff",
      "Neon",
      glow,
    );
    put(
      "Barrier4",
      [wide / 2 - 0.2, y, 0],
      [0.4, 10, deep - 1],
      "8f7bff",
      "Neon",
      glow,
    );
    put("Price", [0, 1.6, -deep / 2 - 2], [4, 3.2, 1], "2b333b", "Metal");
    // Something worth paying for is visible through the light.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * Math.PI;
      const [x, z] = [Math.sin(a) * wide * 0.3, Math.cos(a) * deep * 0.3];
      if (goods) {
        put("RareRock" + i, [x, top + 0.6, z], [7, 1.2, 7], "4a4560", "Slate", {
          form: "round",
        });
        put("RareGlow" + i, [x, top + 1.24, z], [6, 0.1, 6], "c78bff", "Neon", {
          form: "round",
          solid: false,
        });
        find(put, "Rare" + i, goods, [x, top + 1.2, z], 2.1);
        continue;
      }
      put("RareRock" + i, [x, top + 0.8, z], [6, 3, 6], "4a4560", "Slate", {
        form: "round",
      });
      put(
        "Rare" + i,
        [x, top + 4.6, z],
        [2.4, 6, 2.4],
        i % 2 ? "6fd6ff" : "c78bff",
        "Neon",
      );
      put(
        "RareSide" + i,
        [x + 1.9, top + 3.4, z + 0.8],
        [1.3, 3.4, 1.3],
        "d6ccff",
        "Glass",
      );
    }
    put("Hoard", [0, top + 1.2, 0], [7, 2.4, 5], "7a4e2d", "Wood");
    put("HoardLid", [0, top + 2.8, 0], [7.2, 0.9, 5.2], "f0c550", "Metal");
  },
  // Corridors with walls nobody jumps over. Every quarter has its own trim, so one
  // knows where one is, green pads are safe and lamps show the way back.
  maze: ({ put, wide, deep, top, a, roll }) => {
    const { rows, wall, trim } = a.maze!;
    const cells = rows.split("/").map((r) => [...r]);
    const [w, h] = [cells[0].length, cells.length];
    const at = (n: number, i: number) => mazeAt(n, i);
    const size = (i: number) => (i % 2 ? 12 : 4);
    const quarters = [
      trim,
      blend(trim, "ffffff", 0.45),
      blend(a.accent ?? "ffd23f", trim, 0.15),
      a.accent ?? "ffd23f",
    ];
    const shut = (c: number, r: number) => cells[r]?.[c] === "#";
    let n = 0;
    let lamps = 0;
    const span = (c0: number, c1: number, r0: number, r1: number) => {
      const x0 = at(w, c0) - size(c0) / 2,
        x1 = at(w, c1) + size(c1) / 2;
      const z0 = at(h, r0) - size(r0) / 2,
        z1 = at(h, r1) + size(r1) / 2;
      const along = c1 > c0;
      const long = along ? x1 - x0 : z1 - z0;
      const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
      const name = "Hedge" + n++;
      const high = 13 + (n % 3) * 0.5;
      // Stacked blocks: a broad foot, the wall, a bright cap with bumps.
      const box = (
        part: string,
        y: number,
        thick: number,
        tall: number,
        color: string,
        more = 0,
      ) =>
        put(
          name + part,
          [x, top + y, z],
          along ? [long + more, tall, thick] : [thick, tall, long + more],
          color,
          "Plastic",
        );
      box("", high / 2, 3.2, high, n % 2 ? wall : blend(wall, "ffffff", 0.07));
      box("Foot", 0.7, 4, 1.4, blend(wall, "12101c", 0.28), 0.8);
      const tone = quarters[(x < 0 ? 0 : 1) + (z < 0 ? 0 : 2)];
      box("Band", 9.6, 3.6, 0.7, blend(wall, "ffffff", 0.22));
      box("Cap", high + 0.4, 4, 0.9, tone, 0.8);
      const steps = Math.floor(long / 14);
      for (let i = 0; i < steps; i++) {
        const k = ((i + 0.5) / steps - 0.5) * long + (roll() - 0.5) * 4;
        const [bx, bz] = along ? [x + k, z] : [x, z + k];
        // What hangs on a wall changes, nothing sticks out far enough to stop anybody.
        const face = roll() > 0.5 ? 1 : -1;
        const off = (d: number): [number, number] =>
          along ? [bx, bz + face * d] : [bx + face * d, bz];
        const flat = (l: number, d: number): [number, number] =>
          along ? [l, d] : [d, l];
        const kind = roll();
        if (kind < 0.3 && lamps < 16) {
          lamps++;
          const [lx, lz] = off(1.9);
          put(
            `${name}Arm${i}`,
            [lx, top + 6, lz],
            [0.7, 1.6, 0.7],
            "3a3440",
            "Metal",
            { solid: false },
          );
          put(
            `${name}Lamp${i}`,
            [lx, top + 7.2, lz],
            [1.3, 1.3, 1.3],
            "ffd98a",
            "Neon",
            { solid: false },
          ).Glow = {
            $className: "PointLight",
            $properties: { Range: 26, Brightness: 1.3, Color: rgb("ffca7a") },
          };
        } else if (kind < 0.62) {
          const [px, pz] = off(1.68);
          const [pw, pd] = flat(4.4, 0.24);
          put(
            `${name}Board${i}`,
            [px, top + 5, pz],
            [pw, 3.4, pd],
            tone,
            "Plastic",
            { solid: false },
          );
          const [qx, qz] = off(1.82);
          const [qw, qd] = flat(2, 0.24);
          put(
            `${name}Mark${i}`,
            [qx, top + 5, qz],
            [qw, 1.4, qd],
            blend(tone, "ffffff", 0.6),
            "Plastic",
            { solid: false },
          );
        } else {
          put(
            `${name}Block${i}`,
            [bx, top + high + 1.5, bz],
            [3, 1.4, 3],
            blend(tone, "ffffff", 0.25),
            "Plastic",
          );
        }
      }
    };
    for (let r = 0; r < h; r += 2)
      for (let c = 0; c < w; c++) {
        if (!shut(c, r) || (c > 0 && shut(c - 1, r))) continue;
        let end = c;
        while (shut(end + 1, r)) end++;
        // A post alone belongs to the walls that run the other way.
        if (end > c) span(c, end, r, r);
        else if (!shut(c, r - 1) && !shut(c, r + 1)) span(c, c, r, r);
      }
    for (let c = 0; c < w; c += 2)
      for (let r = 1; r < h; r += 2) {
        if (
          !shut(c, r) ||
          (r > 1 && shut(c, r - 2) && !joined(cells, c, r - 1))
        )
          continue;
        let end = r;
        while (shut(c, end + 2) && !joined(cells, c, end + 1)) end += 2;
        const from = r - 1 >= 0 && !joined(cells, c, r - 1) ? r - 1 : r;
        const to = end + 1 < h && !joined(cells, c, end + 1) ? end + 1 : end;
        span(c, c, from, to);
      }
    let pads = 0;
    let nests = 0;
    for (let r = 1; r < h; r += 2)
      for (let c = 1; c < w; c += 2) {
        const [x, z] = [at(w, c), at(h, r)];
        const what = cells[r][c];
        if (what === "s") {
          const id = "Safe" + ++pads;
          put(
            id + "Rim",
            [x, top + 0.08, z],
            [11.4, 0.16, 11.4],
            "f4f2ea",
            "Plastic",
            { form: "round", solid: false },
          );
          put(id, [x, top + 0.16, z], [10, 0.16, 10], "4fe08a", "Neon", {
            form: "round",
            solid: false,
          }).Glow = {
            $className: "PointLight",
            $properties: { Range: 22, Brightness: 1.4, Color: rgb("7dffb0") },
          };
          put(
            id + "Core",
            [x, top + 0.24, z],
            [6.4, 0.16, 6.4],
            "bff7d3",
            "Plastic",
            { form: "round", solid: false },
          );
          // Seen above the walls from everywhere in the maze.
          put(id + "Beam", [x, top + 17, z], [0.5, 10, 0.5], "4fe08a", "Neon", {
            solid: false,
          });
          put(
            id + "Star",
            [x, top + 23, z],
            [2.6, 2.6, 2.6],
            "8dffb8",
            "Neon",
            { solid: false, tilt: [45, 45, 0] },
          );
        } else if (what === "h") {
          const id = "Nest" + ++nests;
          put(id, [x, top + 0.08, z], [9, 0.16, 9], "3a2430", "Slate", {
            form: "round",
            solid: false,
          });
          put(
            id + "Ring",
            [x, top + 0.14, z],
            [6.4, 0.16, 6.4],
            "ff5a3c",
            "Neon",
            { form: "round", solid: false },
          );
          put(
            id + "Core",
            [x, top + 0.2, z],
            [5.4, 0.16, 5.4],
            "2a1a24",
            "Slate",
            { form: "round", solid: false },
          );
        } else if (what === "o")
          put(
            "Spot" + c + "x" + r,
            [x, top + 0.05, z],
            [5, 0.1, 5],
            blend(a.color ?? "8c8f7a", "ffffff", 0.35),
            "Plastic",
            { form: "round", solid: false },
          );
      }
    // The gate, shut until the maze before is done.
    const front = -deep / 2 + 2;
    for (const s of [-1, 1]) {
      const id = s < 0 ? "L" : "R";
      put(
        "Post" + id,
        [s * 8.2, top + 8, front],
        [4.4, 16, 5],
        blend(wall, "12101c", 0.12),
        "Plastic",
      );
      put(
        "PostFoot" + id,
        [s * 8.2, top + 0.9, front],
        [5.6, 1.8, 6.2],
        blend(wall, "12101c", 0.35),
        "Plastic",
      );
      put(
        "PostCap" + id,
        [s * 8.2, top + 16.5, front],
        [5.4, 1, 6],
        a.accent ?? "ffd23f",
        "Plastic",
      );
      put(
        "Bowl" + id,
        [s * 8.2, top + 17.5, front],
        [3, 1, 3],
        "3a3440",
        "Metal",
        { form: "round" },
      );
      put(
        "Fire" + id,
        [s * 8.2, top + 18.9, front],
        [1.8, 2.4, 1.8],
        "ffb347",
        "Neon",
        { solid: false },
      ).Glow = {
        $className: "PointLight",
        $properties: { Range: 40, Brightness: 2, Color: rgb("ffb866") },
      };
    }
    put("Arch", [0, top + 14.6, front], [12, 2.6, 3.4], trim, "Plastic");
    for (let i = 0; i < 4; i++)
      put(
        "LockBar" + (i + 1),
        [(i - 1.5) * 3, top + 6.6, front],
        [0.8, 13.2, 0.8],
        "4a4452",
        "Metal",
      );
    put("LockBeam", [0, top + 9.6, front], [11.8, 1, 1.2], "5a5364", "Metal", {
      solid: false,
    });
    put(
      "LockPlate",
      [0, top + 5.2, front - 0.8],
      [10.6, 4.4, 0.5],
      "2b2430",
      "Plastic",
      { solid: false },
    );
    void wide;
  },
  // Where enemies live. A low wall shows how far they come, bars shut the gate
  // for everybody who has not earned the way in, and torches mark it from afar.
  den: ({ put, wide, deep, top, a }) => {
    const accent = a.accent ?? "ff6a3d";
    const stone = blend(a.color ?? padTones.den[0], "7d7f8a", 0.6);
    const gate = 9;
    const glow = {
      $className: "PointLight",
      $properties: { Range: 44, Brightness: 2, Color: rgb("ffb866") },
    };
    // Two more fires in the back, so nobody hides in the dark by accident.
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      const [x, z] = [s * (wide / 2 - 5), deep / 2 - 5];
      put("Brazier" + n, [x, top + 2.5, z], [1.4, 5, 1.4], "4a4452", "Metal");
      put("Coals" + n, [x, top + 5.4, z], [3.4, 1, 3.4], "3a3440", "Metal", {
        form: "round",
      });
      put("Flame" + n, [x, top + 6.8, z], [2, 2.4, 2], "ffb347", "Neon", {
        solid: false,
      }).Glow = glow;
    }
    const [w, d] = [wide / 2 - 1.5, deep / 2 - 1.5];
    const wall = (
      name: string,
      x: number,
      z: number,
      long: number,
      along: boolean,
    ) => {
      const n = Math.max(1, Math.round(long / 11));
      for (let i = 0; i < n; i++) {
        const at = ((i + 0.5) / n - 0.5) * long;
        const high = 4 + ((i * 7 + Math.abs(Math.round(x))) % 3) * 0.7;
        put(
          `${name}${i}`,
          [along ? x + at : x, top + high / 2, along ? z : z + at],
          along ? [long / n - 0.3, high, 2.6] : [2.6, high, long / n - 0.3],
          i % 2 ? stone : blend(stone, "ffffff", 0.1),
          "Plastic",
        );
      }
    };
    for (const s of [-1, 1]) {
      const n = s < 0 ? "L" : "R";
      wall(
        "WallF" + n,
        s * (gate + (w - gate) / 2 + 1),
        -d,
        w - gate - 2,
        true,
      );
      wall("WallS" + n, s * w, 0, deep - 3, false);
      put("Post" + n, [s * gate, top + 5, -d], [4, 10, 4], stone, "Plastic");
      put(
        "PostFoot" + n,
        [s * gate, top + 0.8, -d],
        [5.4, 1.6, 5.4],
        darker(stone, 0.15),
        "Plastic",
      );
      put(
        "PostCap" + n,
        [s * gate, top + 10.5, -d],
        [5, 1, 5],
        accent,
        "Plastic",
      );
      put(
        "Bowl" + n,
        [s * gate, top + 11.6, -d],
        [3, 1.2, 3],
        "3a3440",
        "Metal",
        { form: "round" },
      );
      const fire = put(
        "Fire" + n,
        [s * gate, top + 13, -d],
        [1.8, 2.4, 1.8],
        "ffb347",
        "Neon",
        { solid: false },
      );
      fire.Glow = glow;
      put(
        "FireTip" + n,
        [s * gate, top + 14.2, -d],
        [1, 1.6, 1],
        "ffe08a",
        "Neon",
        { solid: false },
      );
    }
    wall("WallB", 0, d, wide - 5, true);
    for (let i = 0; i < 5; i++)
      put(
        "LockBar" + (i + 1),
        [(i - 2) * 2.9, top + 4.4, -d],
        [0.8, 8.8, 0.8],
        "4a4452",
        "Metal",
      );
    put("LockBeam", [0, top + 8.6, -d], [14.2, 1, 1.2], "5a5364", "Metal", {
      solid: false,
    });
    put(
      "LockPlate",
      [0, top + 5.2, -d - 0.8],
      [13, 4.4, 0.5],
      "2b2430",
      "Plastic",
      { solid: false },
    );
  },
  arena: ({ put, wide, deep, top, a, prop }) => {
    const r = Math.min(wide, deep) / 2;
    put(
      "Ring",
      [0, top + 0.04, 0],
      [r * 1.5, 0.08, r * 1.5],
      "d8433b",
      "SmoothPlastic",
      { form: "round", solid: false },
    );
    put(
      "RingInner",
      [0, top + 0.08, 0],
      [r * 1.42, 0.1, r * 1.42],
      "e3cc9d",
      "Sand",
      { form: "round", solid: false },
    );
    // Rings to hold lie on the middle line, each team starts at one end.
    const spots = Math.min(5, Math.max(1, a.count));
    for (let i = 0; i < spots; i++) {
      const x =
        spots === 1 ? 0 : (i / (spots - 1) - 0.5) * r * (spots > 3 ? 1.3 : 1.1);
      if (prop && Math.abs(x) < 10) continue;
      const z = i % 2 && spots > 3 ? r * 0.22 : 0;
      put(
        `Hold${i + 1}Edge`,
        [x, top + 0.2, z],
        [17, 0.3, 17],
        "2b333b",
        "Metal",
        { form: "round", solid: false },
      );
      put(
        "Hold" + (i + 1),
        [x, top + 0.32, z],
        [15, 0.3, 15],
        "ece8da",
        "Neon",
        { form: "round", solid: false },
      );
      put(
        `Hold${i + 1}Core`,
        [x, top + 0.5, z],
        [11, 0.2, 11],
        "3a4048",
        "Slate",
        { form: "round", solid: false },
      );
    }
    for (const s of [1, 2]) {
      const z = (s === 1 ? -1 : 1) * r * 0.72;
      const tone = s === 1 ? "409cff" : "ff5c52";
      put("Base" + s, [0, top + 0.2, z], [20, 0.4, 8], tone, "SmoothPlastic");
      for (const q of [-1, 1]) {
        const x = q * 11.5;
        const n = q < 0 ? "L" : "R";
        put(
          `Base${s}Mast${n}`,
          [x, top + 6, z],
          [0.6, 12, 0.6],
          "c9d0d6",
          "Metal",
        );
        put(
          `Base${s}Flag${n}`,
          [x + q * 2.3, top + 9.8, z],
          [4, 3.6, 0.2],
          tone,
          "Fabric",
          { solid: false },
        );
      }
      // Cover between a base and the rings, open enough to run around.
      for (const [i, x] of [-0.42, 0, 0.42].entries())
        put(
          `Cover${s}${i + 1}`,
          [x * r, top + 2, z * 0.52 + (i === 1 ? z * 0.12 : 0)],
          i === 1 ? [10, 4, 2.4] : [5, 4, 5],
          i === 1 ? "8f897c" : "7a7468",
          "Slate",
          i === 1 ? {} : { form: "round" },
        );
    }
  },
  // The heart everybody keeps running, under the only roof that holds.
  refuge: ({ put, wide, deep, top, a }) => {
    const glow = a.accent ?? "ffd678";
    const cover = Math.min(44, Math.min(wide, deep) - 28);
    put("HeartStep", [0, top + 0.4, 0], [12, 0.8, 12], "4a4f58", "Slate", {
      form: "round",
    });
    put("HeartBase", [0, top + 1.8, 0], [6, 2, 6], "2f353c", "Metal", {
      form: "round",
    });
    put("Heart", [0, top + 5, 0], [4.8, 4.8, 4.8], glow, "Neon", {
      form: "ball",
    });
    put("Shelter", [0, top + 14.4, 0], [cover, 0.8, cover], "5b6b7a", "Metal", {
      form: "round",
    });
    put(
      "ShelterRim",
      [0, top + 13.8, 0],
      [cover + 1.6, 0.6, cover + 1.6],
      "c9d0d6",
      "Metal",
      { form: "round", solid: false },
    );
    // The floor mark shows how far the roof protects.
    put(
      "ShelterMark",
      [0, top + 0.06, 0],
      [cover, 0.12, cover],
      "6f7680",
      "Concrete",
      { form: "round", solid: false },
    );
    for (let i = 0; i < 6; i++) {
      const t = ((i + 0.5) / 6) * 2 * Math.PI;
      const [x, z] = [Math.sin(t), Math.cos(t)].map((v) => v * (cover / 2 - 2));
      put(
        "Pillar" + i,
        [x, top + 6.8, z],
        [1.6, 13.4, 1.6],
        "77808b",
        "Metal",
        { form: "round" },
      );
      if (i % 2) continue;
      const [bx, bz] = [Math.sin(t + 0.2), Math.cos(t + 0.2)].map(
        (v) => v * (cover / 2 - 6),
      );
      put("Crate" + i, [bx, top + 1.2, bz], [2.4, 2.4, 2.4], "8a5f3c", "Wood");
      put(
        "CrateLid" + i,
        [bx, top + 2.5, bz],
        [2.6, 0.2, 2.6],
        "5a3f2a",
        "Wood",
      );
    }
  },
  // Where supplies lie, open to the sky.
  supply: ({ put, wide, deep, top, a }) => {
    const tone = a.accent ?? "ffd678";
    const n = Math.min(8, Math.max(2, a.count));
    for (let i = 0; i < n; i++) {
      const row = i % 2 ? 1 : -1;
      const x = row * Math.min(8, wide / 4);
      const z =
        -deep / 2 +
        12 +
        ((Math.floor(i / 2) + 0.5) / Math.ceil(n / 2)) * (deep - 20);
      put(
        `Cell${i + 1}Rack`,
        [x, top + 0.8, z],
        [3.6, 1.6, 3.6],
        "3a4048",
        "Metal",
      );
      put(`Cell${i + 1}`, [x, top + 2.6, z], [1.8, 2, 1.8], tone, "Neon");
    }
    const z = deep / 2 - 4;
    for (const s of [-1, 1])
      put(
        s < 0 ? "RackPostL" : "RackPostR",
        [s * 7, top + 3, z],
        [0.8, 6, 0.8],
        "5b6b7a",
        "Metal",
      );
    for (const [i, y] of [1.6, 4].entries()) {
      put("Shelf" + i, [0, top + y, z], [13.2, 0.4, 3], "7a828b", "Metal");
      for (let k = 0; k < 4; k++)
        put(
          `Spare${i}${k}`,
          [-4.6 + k * 3.1, top + y + 0.95, z],
          [1.8, 1.5, 1.8],
          (i + k) % 3 ? "8a5f3c" : "c9d0d6",
          (i + k) % 3 ? "Wood" : "Metal",
        );
    }
  },
  meeting: ({ put, wide, deep, top, prop, a }) => {
    // What a designer puts in the middle replaces the fountain.
    if (!prop && !a.set?.some((s) => !s.at[0] && !s.at[1])) {
      // A fountain in three tiers, with a low rim to sit on.
      const round = { form: "round" } as const;
      for (const [i, [y, d, h, c]] of (
        [
          [0.5, 17, 1, "cfc6b4"],
          [1.2, 15.4, 1.2, "f3ecdc"],
          [3.2, 2.6, 3.6, "f3ecdc"],
          [4.9, 7.2, 0.8, "cfc6b4"],
          [6.6, 1.6, 3, "f3ecdc"],
          [8, 3.8, 0.6, "cfc6b4"],
        ] as const
      ).entries())
        put("Basin" + i, [0, top + y, 0], [d, h, d], c, "Marble", round);
      for (const [i, [y, d]] of (
        [
          [1.8, 13.8],
          [5.3, 6.2],
          [8.3, 3],
        ] as const
      ).entries())
        put(
          "Water" + i,
          [0, top + y, 0],
          [d, 0.14, d],
          "5fd0f2",
          "Glass",
          round,
        );
      for (let i = 0; i < 8; i++) {
        // Arcs of water fall from tier to tier.
        const t = (i / 8) * Math.PI * 2;
        put(
          "Jet" + i,
          [Math.sin(t) * 3.7, top + 3.6, Math.cos(t) * 3.7],
          [0.5, 3.6, 0.9],
          "c9f1ff",
          "Glass",
          { form: "egg", solid: false, tilt: [-12, (t * 180) / Math.PI, 0] },
        );
      }
      put("Drop", [0, top + 9.4, 0], [2, 2, 2], "9fe0f0", "Glass", {
        form: "ball",
      });
    }
    for (const [i, x, z] of [
      [0, -1, 0],
      [1, 1, 0],
      [2, -0.6, 1],
      [3, 0.6, 1],
    ] as const) {
      const px = x * (wide / 2 - 4),
        pz = z * (deep / 2 - 4);
      put(
        "Seat" + i,
        [px, top + 1.4, pz],
        z ? [8, 0.5, 2] : [2, 0.5, 8],
        "8a5f3c",
        "Wood",
      );
      put(
        "SeatBase" + i,
        [px, top + 0.55, pz],
        z ? [6, 1.1, 1.2] : [1.2, 1.1, 6],
        "2b333b",
        "Metal",
      );
    }
  },
};
