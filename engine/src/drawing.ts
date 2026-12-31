/**
 * A map with everything on it is longer than one answer of a model. So it is
 * drawn like people do it: the plan first, then the things of one place after
 * the other, and a correction only says what changes.
 */
import { z } from "zod";
import { nature } from "./nature.ts";

type Row = Record<string, unknown>;
type Placed = { model?: string; scale?: number };
type Zone = Row & {
  name?: string;
  scenery?: string[];
  place?: { set?: Placed[] };
};
type Room = Row & { id?: string; area?: { set?: Placed[] } };
type Drawn = Row & {
  rooms?: Room[];
  site?: Row & {
    models?: Record<string, unknown>;
    zones?: Zone[];
    sky?: Placed[];
    scatter?: string[];
    goods?: string;
    cover?: string[];
  };
};

/** Only what changes. Everything that is not named stays as it was drawn. */
export const Change = z.strictObject({
  /** New or changed models by name. */
  models: z.record(z.string(), z.unknown()).optional(),
  /** Whole rooms by their id, new ones are added. */
  rooms: z.array(z.looseObject({ id: z.string() })).optional(),
  /** Zones by their name with the fields that change, place as a whole. */
  zones: z.array(z.looseObject({ name: z.string() })).optional(),
  /** Other fields of world.site, each as a whole. */
  site: z.record(z.string(), z.unknown()).optional(),
  /** Other fields of the world, each as a whole. */
  world: z.record(z.string(), z.unknown()).optional(),
  /** Rooms that go away. */
  remove: z.array(z.string()).optional(),
});
export function applyChange(drawn: unknown, answer: unknown): unknown {
  const change = Change.parse(answer);
  const w = structuredClone(drawn) as Drawn;
  Object.assign(w, change.world);
  // Models and figures are books: a page that is not named never gets lost, no
  // matter where in the answer the new ones stand.
  const book = (key: "models" | "figures") => {
    const old = (w.site as Record<string, object | undefined>)[key];
    const own = change.site?.[key] as object | undefined;
    const top = key === "models" ? change.models : undefined;
    return old || own || top ? { [key]: { ...old, ...own, ...top } } : {};
  };
  w.site = {
    ...w.site,
    ...change.site,
    ...book("models"),
    ...book("figures"),
  };
  const rooms = (w.rooms ?? []).filter(
    (r) => !change.remove?.includes(String(r.id)),
  );
  for (const r of change.rooms ?? []) {
    const i = rooms.findIndex((old) => old.id === r.id);
    if (i < 0) rooms.push(r as Room);
    else rooms[i] = r as Room;
  }
  w.rooms = rooms;
  for (const v of change.zones ?? []) {
    const old = w.site.zones?.find((o) => o.name === v.name);
    if (!old) throw Error("There is no zone " + v.name);
    Object.assign(old, v);
  }
  return w;
}

/**
 * A map as it is shown again for a correction. A large one holds a hundred
 * models, only those a finding names are needed in full. Nothing gets lost: the
 * change is applied to the whole map.
 */
export function shownAgain(
  drawn: unknown,
  findings: string[],
  room = 90000,
): unknown {
  const w = drawn as Drawn;
  if (!w?.site?.models || JSON.stringify(w).length <= room) return drawn;
  const said = findings.join("\n");
  const models = Object.fromEntries(
    Object.entries(w.site.models).map(([name, model]) => [
      name,
      new RegExp(`\\b${name}\\b`).test(said)
        ? model
        : `stays as it is, ${Array.isArray(model) ? model.length + " lines" : Object.keys(model as object)[0]}`,
    ]),
  );
  return { ...w, site: { ...w.site, models } };
}

export type Wanted = {
  /** The place these things belong to. */
  place: string;
  about?: Row;
  things: { name: string; used: string }[];
};
/** One answer draws at most so many things. */
export const batch = 14;
/**
 * Rooms of a house have a kind, a light and doors. For a map outside there is
 * only one right answer to that, nobody is sent back because of it.
 */
export function outside(plan: unknown): unknown {
  const w = plan as Drawn & { links?: unknown };
  if (!w?.site || !Array.isArray(w.rooms)) return plan;
  return {
    ...w,
    links: w.links ?? [],
    rooms: w.rooms.map((r) => ({ kind: "yard", light: 1, ...r })),
  };
}
/** What the plan names and nobody drew yet, place by place. */
export function wantedModels(
  drawn: unknown,
  finds: Row[] = [],
  /** Things a story names: model and what it is there for. */
  told: Record<string, string> = {},
  /** Things the rules of this game show by themselves: model and what for. */
  shown: Record<string, string> = {},
): Wanted[] {
  const w = drawn as Drawn;
  const known = new Set(Object.keys(w.site?.models ?? {}));
  const out: Wanted[] = [];
  const add = (place: string, names: Map<string, string>, about?: Row) => {
    const things = [...names]
      .filter(([name]) => !known.has(name))
      .map(([name, used]) => ({ name, used }));
    for (const t of things) known.add(t.name);
    for (let i = 0; i < things.length; i += batch)
      out.push({ place, about, things: things.slice(i, i + batch) });
  };
  const used = (set: Placed[] = []) => {
    const names = new Map<string, string>();
    for (const s of set)
      if (s.model && !names.has(s.model))
        names.set(
          s.model,
          `${set.filter((o) => o.model === s.model).length} times, scale ${s.scale ?? 1}`,
        );
    return names;
  };
  for (const r of w.rooms ?? [])
    add("Area " + r.id, used(r.area?.set), {
      role: (r.area as Row | undefined)?.role,
    });
  (w.site?.zones ?? []).forEach((v, i) => {
    const names = used(v.place?.set);
    for (const s of v.scenery ?? [])
      if (!names.has(s)) names.set(s, "floats beside the way");
    for (const f of finds)
      if (f.zone === i + 1)
        names.set(
          String(f.model),
          `the find ${String(f.name)}, lives here and is carried, 3 to 5 studs`,
        );
    const { place, scenery: _, ...about } = v;
    add("Zone " + v.name, names, {
      ...about,
      ground: (place as Row | undefined)?.color,
    });
  });
  for (const r of w.rooms ?? []) {
    const hides = (r.area as { building?: { hides?: Placed[] } } | undefined)
      ?.building?.hides;
    const names = new Map<string, string>();
    for (const name of used(hides).keys())
      names.set(
        name,
        "somebody hides in it: 5 wide, 8 high, 4 deep, its front at -z has doors or slats",
      );
    add("Area " + r.id, names, { role: "building" });
  }
  add("The story", new Map(Object.entries(told)));
  add("Shown by the rules of the game", new Map(Object.entries(shown)));
  const rest = used(w.site?.sky);
  if (w.site?.goods) rest.set(w.site.goods, "what players collect");
  for (const f of finds)
    if (!rest.has(String(f.model)))
      rest.set(String(f.model), `the find ${String(f.name)}`);
  // What grows on the land by itself is seen more often than anything placed.
  for (const [list, what] of [
    [w.site?.scatter, "grows or lies all over the land, more than 50 times"],
    [w.site?.cover, "low and dense along ways and borders, over 100 times"],
  ] as const)
    for (const name of list ?? [])
      if (!nature.some((n) => n.key === name) && !rest.has(name))
        rest.set(name, `${what}: a clear outline out of few pieces`);
  add("Above and everywhere", rest);
  return out;
}

/**
 * What a new ability shows while one plays is named in its values and stands
 * nowhere on the map: a machine one climbs into, a thing that fills up. These
 * are the things one looks at most, so they are drawn with the others and not
 * left to whoever writes the code.
 */
export function shownModels(
  missing: {
    title: string;
    tune: Record<string, { value: unknown; says: string }>;
  }[],
  draw: string,
  plan: unknown,
): Record<string, string> {
  const rooms = (plan as Drawn)?.rooms ?? [];
  const places = new Set(
    rooms.flatMap((r) => [
      String(r.id),
      ...Object.keys((r.area as { spots?: Row } | undefined)?.spots ?? {}),
    ]),
  );
  const out: Record<string, string> = {};
  for (const m of missing)
    for (const t of Object.values(m.tune))
      for (const text of [t.value].flat())
        if (typeof text === "string")
          for (const name of text.split(/[;,|]/).map((v) => v.trim()))
            if (
              /^[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]+)+$/.test(name) &&
              !places.has(name) &&
              new RegExp(`\\b${name}\\b`).test(draw)
            )
              out[name] ??= `shown while one plays by "${m.title}": ${t.says}`;
  return out;
}

export const Things = z.strictObject({
  models: z.record(z.string(), z.unknown()),
});
export function reviewThings(
  answer: unknown,
  wanted: Wanted,
  problems: (name: string, model: unknown) => string[],
) {
  const parsed = Things.safeParse(answer);
  if (!parsed.success)
    return { findings: ['Return { "models": { "<name>": … } }'], models: {} };
  const { models } = parsed.data;
  return {
    models,
    findings: [
      ...wanted.things
        .filter((t) => !(t.name in models))
        .map((t) => t.name + " is missing"),
      ...Object.keys(models)
        .filter((n) => !wanted.things.some((t) => t.name === n))
        .map((n) => n + " was not asked for"),
      ...Object.entries(models).flatMap(([n, m]) => problems(n, m)),
    ],
  };
}
