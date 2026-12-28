/**
 * What can be measured about a finished game without playing it. A vague "it is
 * boring" gets answered with these, not with a feeling. Knows no single game.
 */
import { World } from "./world.ts";
import { limits, reviewNumbers, type Numbers } from "./pace.ts";
import { areaCenter } from "./site.ts";
import type { GameSpec } from "./spec.ts";
import { plainThings } from "./plain.ts";
import { isLittle } from "./who.ts";

export type Measure = { name: string; value: string; about: string };
const numbersIn = (v: unknown): number[] =>
  typeof v === "number"
    ? [v]
    : v && typeof v === "object"
      ? Object.values(v).flatMap(numbersIn)
      : [];
/** Where a goal of the table stands in the game: a system or the values of a mechanic. */
export function standsAt(spec: GameSpec, where: string): number[] | undefined {
  if (where.startsWith("map.")) return undefined;
  const id = where.split(".")[0];
  const key = where.slice(id.length + 1).split(".")[0];
  const system = spec.systems.find((s) => s.id === id)?.config[key];
  const value =
    system ??
    spec.custom.find((m) => m.config && key in m.config)?.config![key];
  return value === undefined ? undefined : numbersIn(value);
}
/** The table keeps saying what really stands in the game after a change. */
export function follow(n: Numbers, before: GameSpec, after: GameSpec): Numbers {
  return {
    ...n,
    goals: n.goals.map((g) => {
      const [a, b] = [standsAt(before, g.in), standsAt(after, g.in)];
      if (!a || !b || a.length !== b.length) return g;
      let from = 0;
      const values = g.values.map((v) => {
        const i = a.indexOf(v, from);
        if (i < 0) return v;
        from = i + 1;
        return b[i];
      });
      return { ...g, values };
    }),
  };
}

const speed = 16;
export function measures(spec: GameSpec, n?: Numbers): Measure[] {
  const out: Measure[] = [];
  const add = (name: string, value: string | number, about: string) =>
    out.push({ name, value: String(value), about });
  const s = (v: number) => `${Math.round(v)} seconds`;
  if (n) {
    add("round", s(n.repeat), "One round of what players do again and again");
    const { slow, fast } = reviewNumbers(n, n.repeat);
    if (slow && fast) {
      add(
        "first-reward",
        s(slow.first),
        `First reward of a new player, at most ${limits.first} are good`,
      );
      add(
        "longest-wait",
        s(slow.drought),
        `Longest time without anything new, at most ${limits.drought} are good`,
      );
      add(
        "longest-wait-practised",
        s(fast.drought),
        "The same for practised players",
      );
      add(
        "new-per-day",
        slow.days.map((d) => d.fresh.length).join(", "),
        "Things a new player sees for the first time, day 1 to 7",
      );
      add(
        "moments-per-day",
        slow.days.map((d) => d.moments).join(", "),
        "Rewards a new player gets, day 1 to 7",
      );
    }
  }
  const config = (id: string) => spec.systems.find((x) => x.id === id)?.config;
  const feel = config("fx/feel");
  add(
    "music",
    String(feel?.music ?? (feel ? "default" : "none")),
    "Volume of the music, 0 to 1",
  );
  add(
    "camera-shake",
    String(feel?.camera ?? (feel ? "default" : "none")),
    "How much the camera reacts, 0 to 1",
  );
  add(
    "spectacle",
    config("fx/spectacle") ? "yes" : "no",
    "Effects that grow with the success of a player",
  );
  const offers = config("economy/shop")?.offers;
  add(
    "goods",
    Array.isArray(offers) ? offers.length : 0,
    "What the shop sells for coins",
  );
  add(
    "players",
    spec.multiplayer ? `${spec.multiplayer.min}-${spec.multiplayer.max}` : "1",
    "Players on one server",
  );
  add(
    "scenarios",
    (spec.scenarios ?? []).length,
    "Things players do that are played and checked",
  );
  const world = spec.world;
  const site = world?.site;
  if (world && site) {
    const rooms = world.rooms.filter((r) => r.area);
    const start = rooms.find((r) => r.area!.role === "start") ?? rooms[0];
    const at = (r: World["rooms"][number]) => areaCenter(site, r);
    if (start) {
      const [x, , z] = at(start);
      add(
        "walks",
        rooms
          .filter((r) => r !== start)
          .map(
            (r) =>
              `${r.id} ${Math.round(Math.hypot(at(r)[0] - x, at(r)[2] - z) / speed)} s`,
          )
          .join(", "),
        "Seconds on foot from the start to each area",
      );
    }
    add(
      "things",
      rooms.map((r) => `${r.id} ${r.area!.set?.length ?? 0}`).join(", "),
      "Things that stand in each area",
    );
    add(
      "models",
      Object.keys(site.models ?? {}).length,
      "Different models in the game",
    );
    add(
      "bare",
      plainThings(World.parse(world), undefined, isLittle(spec)).length,
      "Things that look bare",
    );
  }
  return out;
}
