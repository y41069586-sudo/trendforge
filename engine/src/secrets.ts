import { blend, partsOf, type Line } from "./models.ts";
import { goodsModel } from "./decor.ts";
import { sceneOf } from "./opening.ts";
import { centerOf, reach, sub, unit, type Vec } from "./scene.ts";
import {
  areaCenter,
  blocks,
  dice,
  headingOf,
  jump,
  siteProblems,
} from "./site.ts";
import { hull } from "./shapes.ts";
import type { World } from "./world.ts";

/**
 * Hides small things on a finished map. A hiding place is measured, not guessed:
 * one can walk there from the entrance, and from where people usually stand
 * something is in the way. The hint says what really stands before it.
 */
export type Find = { name: string; hint: string; area: string; tier: number };
/** A set found completely makes room for a better one in other corners. */
const tiers = [
  { name: "", color: "" },
  { name: "Silver ", color: "cfd8e2" },
  { name: "Golden ", color: "ffc531" },
];

/** Name, shape and colour of what is hidden, by place. */
const book: Record<string, string> = {
  Space:
    "Lost star chart|page|bfe3ff, Moon pearl|pearl|f4f1e6, Silent battery|battery|6fd6ff, Comet shard|crystal|b79bff, Airlock key|key|d6dde3, Speckled space egg|egg|9fe08a, Captain's chip|chip|ff8a5c, Fallen star|star|ffe27a, Meteor ore|ore|8a90a6, Zero gravity potion|potion|6fd6ff, First moon coin|coin|f0c550, Mission log|book|3a7fd0",
  Candy:
    "Secret recipe|page|ffe0ec, Sugar key|key|ff9fc6, Wrapped bonbon|candy|ffd23f, Caramel potion|potion|d98a3a, Jelly egg|egg|8fe08a, Honey drop|honey|f0a83a, Frosted berry|berries|c9417a, Candy star|star|ffd23f, Chocolate coin|coin|8a5a3a, Lost lollipop feather|feather|6fc8ff, Icing crystal|crystal|ffb0d8, Baker's diary|book|b06fd8",
  Lava: "Burnt map|page|d8b98a, Fire opal|crystal|ff6a2b, Miner's key|key|c9a24a, Dragon bone|bone|f0e6d0, Ember potion|potion|ff7a2b, Obsidian ore|ore|3a3440, Ash feather|feather|9a9490, Sunken coin|coin|f0c550, Molten star|star|ffb02e, Smoky pearl|pearl|6b5f6a, Black candle|candle|3a3336, Smith's notebook|book|7a2a2c",
  Magic:
    "Torn spell page|page|efe0ff, Pixie key|key|ffd0f0, Midnight potion|potion|7a4fd0, Wishing star|star|ffe27a, Owl feather|feather|c9a27a, Whispering crystal|crystal|4fc3a1, Moon pearl|pearl|e6e0ff, Fairy mushroom|mushroom|e2314b, Never ending candle|candle|fff0c0, Lucky coin|coin|f0c550, Spotted egg|egg|b8f0d0, Old spell book|book|5a3a8a",
  Snow: "Frozen letter|page|dff1ff, Ice key|key|9fd8ef, Winter star|star|fff0a0, Snow owl feather|feather|ffffff, Mammoth bone|bone|e6dcc4, Blue ice crystal|crystal|57c7ff, Warm candle|candle|ffcf8a, Penguin egg|egg|dfe7ee, Frosted berries|berries|3a86d0, Polar pearl|pearl|eaf6ff, Skier's lost coin|coin|f0c550, Explorer's diary|book|8a3a34",
  Desert:
    "Faded map|page|e6cf9a, Pharaoh's key|key|f0c550, Buried coin|coin|f0c550, Dune crystal|crystal|ffb02e, Ancient bone|bone|efe4cc, Oasis pearl|pearl|bfe8e0, Clay egg|egg|d99a5a, Night candle|candle|f0e0c0, Falcon feather|feather|8a5a3a, Cactus fruit|fruit|e2417a, Sun star|star|ffd23f, Archaeologist's notes|book|7a5233",
  Island:
    "Treasure map|page|e6cf9a, Captain's key|key|d6b04a, Black pearl|pearl|2f3440, Giant shell|shell|ffb59a, Pirate coin|coin|f0c550, Parrot feather|feather|3fc26a, Bottled message|potion|9fe0d0, Sea star|star|ff8f5a, Whale bone|bone|f4ecdc, Coral crystal|crystal|ff7a8a, Lighthouse candle|candle|fff0c0, Logbook|book|3a5a8a",
  Jungle:
    "Temple map|page|d8c89a, Idol key|key|f0c550, Jade crystal|crystal|3fc28a, Toucan feather|feather|ff8a2a, Royal fruit|fruit|ffc12e, Snake egg|egg|cfe6a0, Lost coin|coin|f0c550, Ancient bone|bone|efe4cc, Firefly potion|potion|b8f05a, Vine berries|berries|8a3ac0, Panther star|star|ffe27a, Explorer's journal|book|5a4a2a",
  City: "Rooftop key|key|d6dde3, Lost data chip|chip|2fd6c3, First edition comic|book|ff4f8b, Old subway token|coin|c9a24a, Glowing battery|battery|8fe08a, Neon star|star|ff4f8b, Secret blueprint|page|9fc8ff, Busker's feather|feather|b06fd8, Rare soda|potion|ff5a3a, Forgotten parcel|parcel|c99a62, Mirror crystal|crystal|bfe8ff, Tin robot scrap|scrap|9aa3ad",
  Farm: "Grandma's recipe|page|fff0d0, Barn key|key|c9a24a, Goose egg|egg|ffe9b8, Prize pumpkin|pumpkin|ff8a2a, Lucky feather|feather|ffffff, Honey jar|honey|f0a83a, Old silver coin|coin|cfd6dc, Buried bone|bone|efe4cc, Seed potion|potion|8fe08a, Blue berries|berries|3a5fd0, Fallen star|star|ffe27a, Farmer's almanac|book|5f8f3f",
  Gloom:
    "Torn diary page|page|cfc6ae, Rusty key|key|8a6a4a, Burnt candle|candle|e6dcc0, Raven feather|feather|24262c, Clouded pearl|pearl|9aa3ad, Old doll|doll|8f7a6a, Tarnished coin|coin|9a8a5a, Empty potion|potion|5f7a72, Cracked crystal|crystal|7a8a9a, Small bone|bone|cfc6b4, Sealed book|book|3a2a2c, Dead battery|battery|5a5f66",
  Valley:
    "Folded map|page|f0e4c4, Garden key|key|d6b04a, Clear crystal|crystal|6fc8ff, Four colour feather|feather|3a7fd0, Lucky coin|coin|f0c550, Wild berries|berries|c9314a, Spotted egg|egg|f0e0c0, Forest mushroom|mushroom|e2472b, River pearl|pearl|e6f0f4, Evening star|star|ffe27a, Glass potion|potion|57b36a, Wanderer's notebook|book|8a4a2a",
};
export const kindsOf = (place: string) =>
  (book[place] ?? book.Valley).split(", ").map((row) => {
    const [name, shape, color] = row.split("|");
    return { name, shape, color };
  });

/** One hidden thing, about as large as a head, on a faint ring of light. */
export function keepsake(shape: string, color: string): Line[] {
  const lines = goodsModel(shape, color);
  const parts = partsOf(lines);
  const wide = Math.max(
    ...parts.map((p) => {
      const h = hull(p);
      return Math.max(
        Math.abs(p.offset[0]) + h[0] / 2,
        Math.abs(p.offset[2]) + h[2] / 2,
      );
    }),
  );
  return [
    ...lines,
    `round|0,0.06,0|${[wide * 2 + 1, 0.12, wide * 2 + 1].map((v) => Math.round(v * 100) / 100).join()}|${blend(color, "ffffff", 0.5)}|Neon`,
  ];
}

const cell = 3;
/** How well a spot is hidden, 0 to 1, below this nobody has to search. */
export const wellHidden = 0.45;
type Spot = {
  at: Vec;
  local: [number, number];
  hidden: number;
  behind: string;
};

/** Free spots of an area one can walk to from its entrance, best hidden first. */
function spotsOf(
  world: World,
  room: World["rooms"][number],
  scene: ReturnType<typeof sceneOf>,
  names: Record<string, string>,
): Spot[] {
  const site = world.site!;
  const a = room.area!;
  const c = areaCenter(site, room);
  const front = headingOf(a.turn);
  const [wide, deep] = front[0] ? [a.depth, a.width] : [a.width, a.depth];
  const near = scene.parts
    .map((p) => ({ p, at: centerOf(p), r: reach(p) }))
    .filter(
      ({ at, r }) =>
        Math.abs(at[0] - c[0]) < a.width / 2 + r[0] &&
        Math.abs(at[2] - c[2]) < a.depth / 2 + r[2],
    );
  // The floor is the highest thing one stands on everywhere.
  const floor = Math.max(
    c[1],
    ...near
      .filter((n) => n.p.name === "Floor" && n.p.room === room.id)
      .map((n) => n.at[1] + n.r[1]),
  );
  const solid = near.filter(
    ({ p, at, r }) =>
      p.collide && at[1] + r[1] > floor + 1.2 && at[1] - r[1] < floor + 5,
  );
  const toWorld = (x: number, z: number): Vec => [
    c[0] - front[2] * x - front[0] * z,
    floor,
    c[2] + front[0] * x - front[2] * z,
  ];
  const nx = Math.floor((wide - 8) / 2 / cell),
    nz = Math.floor((deep - 8) / 2 / cell);
  const key = (i: number, j: number) => i * 1000 + j;
  const open = new Map<number, Vec>();
  for (let i = -nx; i <= nx; i++)
    for (let j = -nz; j <= nz; j++) {
      if (a.round && Math.hypot(i / nx, j / nz) > 0.92) continue;
      const w = toWorld(i * cell, j * cell);
      const hit = solid.some(
        ({ at, r }) =>
          Math.abs(at[0] - w[0]) < r[0] + 1.5 &&
          Math.abs(at[2] - w[2]) < r[2] + 1.5,
      );
      if (!hit) open.set(key(i, j), w);
    }
  // Walked from the entrance, so nothing lies behind a closed wall.
  const queue: [number, number][] = [];
  for (let j = -nz; j <= nz && !queue.length; j++)
    if (open.has(key(0, j))) queue.push([0, j]);
  const seen = new Set(queue.map(([i, j]) => key(i, j)));
  for (const [i, j] of queue)
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = key(i + di, j + dj);
      if (Math.abs(j + dj) > nz || seen.has(k) || !open.has(k)) continue;
      seen.add(k);
      queue.push([i + di, j + dj]);
    }
  // Where people stand and look around, with the eye of the camera behind them.
  const eyes = [
    [0, -deep / 2],
    [0, -deep / 4],
    [0, 0],
    [-wide / 4, -deep / 6],
    [wide / 4, -deep / 6],
    [0, deep / 4],
  ].map(([x, z]) => {
    const w = toWorld(x, z);
    return [w[0], floor + 7, w[2]] as Vec;
  });
  const sees = (eye: Vec, target: Vec) => {
    const way = sub(target, eye);
    const far = Math.hypot(...way);
    // What stands right at the camera is moved aside by Roblox.
    const hit = scene.cast(eye, unit(way), far - 1.2);
    return hit && hit.distance > 2 ? scene.parts[hit.index] : undefined;
  };
  return queue
    .map(([i, j]): Spot => {
      const w = open.get(key(i, j))!;
      const target: Vec = [w[0], floor + 1, w[2]];
      const veils = eyes.map((e) => sees(e, target));
      const veil = veils.slice(0, 3).find(Boolean) ?? veils.find(Boolean);
      const [, nth, own] =
        /^(?:Set(\d+)|([A-Za-z]+))_P\d+$/.exec(veil?.name ?? "") ?? [];
      const set = own ?? (nth && a.set?.[+nth]?.model);
      const tall = veil ? centerOf(veil)[1] + reach(veil)[1] - floor : 0;
      return {
        at: w,
        local: [i * cell, j * cell],
        // What one sees while walking in is no secret.
        hidden: veils[0] ? veils.filter(Boolean).length / eyes.length : 0,
        behind: !veil
          ? ""
          : set && names[set]
            ? names[set]
            : tall > jump.speed
              ? "something tall"
              : tall > 5
                ? "something big"
                : "something low",
      };
    })
    .sort((p, q) => q.hidden - p.hidden);
}
/** Words for where a spot is, for somebody who comes in at the front. */
export function whereabouts(x: number, z: number, wide: number, deep: number) {
  const side =
    x > wide / 7 ? "on the left" : x < -wide / 7 ? "on the right" : "";
  const far =
    z > deep / 7
      ? "at the back"
      : z < -deep / 7
        ? "near the entrance"
        : side
          ? ""
          : "in the middle";
  const text = [far, side].filter(Boolean).join(", ");
  return text[0].toUpperCase() + text.slice(1);
}

export function hideFinds(
  world: World,
  options: {
    count: number;
    /** How many sets of that size follow each other, 1 to 3. */
    tiers?: number;
    place: string;
    /** What models of the map are called in a hint, by model name. */
    names?: Record<string, string>;
    /** Areas nothing is hidden in. */
    not?: string[];
  },
): { world: World; finds: Find[] } | undefined {
  const site = world.site;
  if (!site) return;
  const scene = sceneOf(world);
  const roll = dice(world.seed ?? 0, "secrets");
  const rooms = world.rooms.filter(
    (r) =>
      r.area &&
      !["plot", "unlock", "launch", "pen", "arena"].includes(r.area.role) &&
      !options.not?.includes(r.id) &&
      (r.area.set?.length ?? 0) < 74,
  );
  if (!rooms.length) return;
  const lists = rooms.map((room) => ({
    room,
    spots: spotsOf(world, room, scene, {
      Stall: "the stall",
      Board: "the board",
      Centre: "the big thing in the middle",
      ...options.names,
    }).filter((s) => s.hidden >= wellHidden && s.behind),
    used: [] as { spot: Spot; tier: number }[],
  }));
  const kinds = kindsOf(options.place);
  const count = Math.min(options.count, kinds.length);
  const placed: { room: string; spot: Spot; tier: number }[] = [];
  for (let tier = 1; tier <= (options.tiers ?? 1); tier++) {
    const set: typeof placed = [];
    // In turns, so every area has something before one has two.
    for (let round = 0; round < 4 && set.length < count; round++)
      for (const l of lists) {
        if (set.length >= count) break;
        const apart = l.spots.filter((s) =>
          l.used.every(
            (u) =>
              Math.hypot(u.spot.at[0] - s.at[0], u.spot.at[2] - s.at[2]) >
              (u.tier === tier ? 18 : 6),
          ),
        );
        if (!apart.length) continue;
        const best = apart.filter((s) => s.hidden >= apart[0].hidden - 0.17);
        const spot = best[Math.floor(roll() * best.length)];
        l.used.push({ spot, tier });
        set.push({ room: l.room.id, spot, tier });
      }
    // A later set of a handful is no reason to search on.
    if (set.length < (tier > 1 ? count / 2 : 3)) break;
    placed.push(...set);
  }
  if (placed.length < 3) return;
  const models: Record<string, Line[]> = {};
  const sets = new Map<string, NonNullable<(typeof rooms)[0]["area"]>["set"]>();
  const finds: Find[] = [];
  for (const { room: id, spot, tier } of placed) {
    const { shape, color, name } =
      kinds[finds.filter((f) => f.tier === tier).length];
    const { name: rank, color: metal } = tiers[tier - 1];
    const room = rooms.find((r) => r.id === id)!;
    const lines = keepsake(shape, metal ? blend(color, metal, 0.75) : color);
    const size = Math.max(
      ...partsOf(lines).map((p) => Math.abs(p.offset[0]) + hull(p)[0] / 2),
    );
    const model = "Find" + (finds.length + 1);
    const entry = {
      model,
      at: spot.local as [number, number],
      y: 0,
      turn: Math.floor(roll() * 12) * 30,
      scale: Math.max(0.2, Math.round((1.35 / size) * 100) / 100),
    };
    if (blocks(lines, room.area!, entry)) continue;
    models[model] = lines;
    sets.set(id, [...(sets.get(id) ?? []), entry]);
    const [wide, deep] = headingOf(room.area!.turn)[0]
      ? [room.area!.depth, room.area!.width]
      : [room.area!.width, room.area!.depth];
    const where = whereabouts(...spot.local, wide, deep);
    finds.push({
      name: rank ? rank + name[0].toLowerCase() + name.slice(1) : name,
      tier,
      hint: spot.behind ? `${where}, behind ${spot.behind}` : where,
      area: id,
    });
  }
  if (finds.length < 3) return;
  const next: World = {
    ...world,
    rooms: world.rooms.map((r) =>
      sets.has(r.id)
        ? {
            ...r,
            area: {
              ...r.area!,
              set: [...(r.area!.set ?? []), ...sets.get(r.id)!],
            },
          }
        : r,
    ),
    site: { ...site, models: { ...site.models, ...models } },
  };
  return siteProblems(next).length ? undefined : { world: next, finds };
}
