/**
 * Small changes to a finished game. Every part of a game has an address, an
 * edit touches one of them and nothing else, and what a customer praised can be
 * held against the result. Knows no genre and no single game.
 */
import { isDeepStrictEqual as same } from "node:util";
import { z } from "zod";
import { castOf, dress, reviewScenes } from "./cast.ts";
import { sizeOfModel } from "./models.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { unpackKit } from "./unpack.ts";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
/** The way to one part: keys, names of rows or their position. */
export const At = z
  .array(z.union([z.string().max(120), z.int().min(0)]))
  .min(1)
  .max(12);
export type At = z.infer<typeof At>;
export const Edit = z
  .strictObject({
    at: At.describe(
      'Address of the part, for example ["systems","fx/feel","config","music"], ["custom","Rules","config","prices",3] or ["world","rooms","Start","area","color"]. A row is named by its id, name or key, otherwise by its position',
    ),
    what: text(3, 90).describe(
      "What this is, in the words of a player and in the language of the customer",
    ),
    set: z.unknown().optional().describe("The new value, also of a new key"),
    add: z.unknown().optional().describe("A row that joins the list at `at`"),
    remove: z.literal(true).optional(),
    find: z
      .string()
      .min(1)
      .max(6000)
      .optional()
      .describe("Text that stands exactly once in the text at `at`"),
    put: z.string().max(12000).optional().describe("What stands there instead"),
  })
  .superRefine((e, ctx) => {
    const ways = [
      e.set !== undefined,
      e.add !== undefined,
      !!e.remove,
      e.find !== undefined && e.put !== undefined,
    ].filter(Boolean).length;
    if (ways !== 1 || (e.find === undefined) !== (e.put === undefined))
      ctx.addIssue({
        code: "custom",
        message: "needs exactly one of set, add, remove or find with put",
      });
  });
export type Edit = z.infer<typeof Edit>;
/** More than this is not a change, it is another game. */
export const most = { edits: 40, text: 40_000 };

type Node = Record<string, unknown> | unknown[];
const isNode = (v: unknown): v is Node => !!v && typeof v === "object";
/** What a row is called. Positions move when something is added, names do not. */
const titles = ["id", "name", "key"] as const;
const titleOf = (row: unknown) =>
  isNode(row) && !Array.isArray(row)
    ? titles.map((t) => row[t]).find((v) => typeof v === "string")
    : undefined;
/** A thing on a map has no name of its own, but it is of a model and stands somewhere. */
const placeOf = (row: unknown) => {
  const { model, at } = (isNode(row) ? row : {}) as {
    model?: unknown;
    at?: unknown;
  };
  return typeof model === "string" &&
    Array.isArray(at) &&
    at.length >= 2 &&
    at.every((v) => typeof v === "number")
    ? { model, x: at[0] as number, z: at.at(-1) as number }
    : undefined;
};
/** Studs a thing may have been moved and still be the same one. */
const nudged = 6;
function standing(rows: unknown[], step: string): number | undefined {
  const [, model, x, z] = step.match(/^(.+) at (-?[\d.]+), (-?[\d.]+)$/) ?? [];
  if (!model) return undefined;
  const near = rows
    .flatMap((row, i) => {
      const p = placeOf(row);
      return p?.model === model
        ? [{ i, far: Math.hypot(p.x - Number(x), p.z - Number(z)) }]
        : [];
    })
    .sort((a, b) => a.far - b.far)[0];
  return near && near.far <= nudged ? near.i : undefined;
}
function slot(node: Node, step: string | number): string | number | undefined {
  if (!Array.isArray(node))
    return Object.hasOwn(node, step) ? String(step) : undefined;
  if (typeof step === "string") {
    const hits = node.flatMap((row, i) => (titleOf(row) === step ? [i] : []));
    if (hits.length) return hits.length === 1 ? hits[0] : undefined;
    if (!/^\d+$/.test(step)) return standing(node, step);
  }
  return Number(step) < node.length ? Number(step) : undefined;
}
const child = (node: Node, key: string | number) =>
  (node as Record<string | number, unknown>)[key];
export function valueAt(root: unknown, at: At): unknown {
  let here = root;
  for (const step of at) {
    if (!isNode(here)) return undefined;
    const key = slot(here, step);
    if (key === undefined) return undefined;
    here = child(here, key);
  }
  return here;
}
/** The same address however it was written: rows by name where they have one. */
export function normal(root: unknown, at: At): At {
  let here = root;
  return at.map((step) => {
    if (!isNode(here)) return step;
    const key = slot(here, step);
    const row = key === undefined ? undefined : child(here, key);
    const list = Array.isArray(here) ? here : undefined;
    here = row;
    if (!list || key === undefined) return step;
    const title = titleOf(row);
    return title && list.filter((r) => titleOf(r) === title).length === 1
      ? title
      : key;
  });
}
/**
 * Edits that are kept for later say which thing they mean, not its number in the
 * list: a map that was drawn anew has other numbers, and the wrong tree would go.
 */
export function lasting(before: unknown, groups: Edit[][]): Edit[][] {
  const root = structuredClone(before);
  const named = (e: Edit): Edit => {
    let here: unknown = root;
    const at = e.at.map((step) => {
      if (!isNode(here)) return step;
      const key = slot(here, step);
      const list = Array.isArray(here);
      here = key === undefined ? undefined : child(here, key);
      const p = list && !titleOf(here) ? placeOf(here) : undefined;
      return p ? `${p.model} at ${p.x}, ${p.z}` : step;
    });
    try {
      change(root, e.at, e);
    } catch {
      // It was applied once already. What this copy cannot follow keeps its address.
      return e;
    }
    return { ...e, at };
  };
  return groups.map((edits) => edits.map(named));
}
export const spell = (at: At) => at.join(" › ");
const within = (outer: At, inner: At) =>
  outer.length <= inner.length &&
  outer.every((step, i) => String(step) === String(inner[i]));

/** Every address at which two games differ, as deep as it goes. */
export function differences(a: unknown, b: unknown, at: At = []): At[] {
  if (same(a, b)) return [];
  if (!isNode(a) || !isNode(b) || Array.isArray(a) !== Array.isArray(b))
    return [at];
  if (Array.isArray(a) && Array.isArray(b)) {
    const names = (rows: unknown[]) => rows.map(titleOf);
    const [p, q] = [names(a), names(b)];
    const named = (n: unknown[]) =>
      n.every(Boolean) && new Set(n).size === n.length;
    if (named(p) && named(q)) {
      const all = [...new Set([...p, ...q])] as string[];
      const kept = q.filter((n) => p.includes(n));
      // Another order can be another game: what comes first is built first.
      if (
        !same(
          kept,
          p.filter((n) => q.includes(n)),
        )
      )
        return [at];
      return all.flatMap((n) =>
        differences(a[p.indexOf(n)], b[q.indexOf(n)], [...at, n]),
      );
    }
    if (a.length !== b.length) return [at];
    return a.flatMap((v, i) => differences(v, b[i], [...at, i]));
  }
  const [p, q] = [a, b] as [Record<string, unknown>, Record<string, unknown>];
  return [...new Set([...Object.keys(p), ...Object.keys(q)])].flatMap((k) =>
    differences(p[k], q[k], [...at, k]),
  );
}

/** Checks do not bend because of a wish. What they expect may be corrected, step by step. */
function forbidden(at: At, e: Edit, root: unknown): string | undefined {
  const [first, , third] = at;
  if (["version", "tests"].includes(String(first)) || at[1] === "source")
    return "is not a part of the game a wish can change";
  if (first === "scenarios") {
    if (at.length === 1 && e.add !== undefined) return undefined;
    // The way to what is expected may get shorter when the game begins elsewhere.
    const step = valueAt(root, at) as { do?: string } | undefined;
    if (
      e.remove &&
      at.length === 4 &&
      at[2] === "steps" &&
      step?.do &&
      step.do !== "expect"
    )
      return undefined;
    const field = String(at.at(-1));
    if (
      at.length !== 5 ||
      !["value", "seconds", "at"].includes(field) ||
      e.set === undefined
    )
      return "is a check. Only value, seconds and at of a step may follow the wish, a step that expects nothing may go, and new scenarios may join";
  }
  if (first === "custom") {
    if (at.length === 2 && e.remove) return "is code other parts rely on";
    if (
      at.length === 3 &&
      ["name", "side", "checks", "isolated"].includes(String(third))
    )
      return "is the contract of this code";
    if (at.length === 3 && third === "source" && e.find === undefined)
      return "is a whole program. Change only the lines it takes with find and put";
  }
  if (at.length === 1 && e.set !== undefined)
    return "is far too much for one change";
}
function change(root: unknown, at: At, e: Edit) {
  const parent = valueAt(root, at.slice(0, -1));
  const step = at.at(-1)!;
  if (!isNode(parent)) throw Error("there is nothing at this address");
  const key = slot(parent, step);
  if (e.set !== undefined) {
    if (key === undefined && Array.isArray(parent))
      throw Error("there is no such row, a new one joins with add");
    (parent as Record<string | number, unknown>)[key ?? step] = structuredClone(
      e.set,
    );
    return;
  }
  if (key === undefined) throw Error("there is nothing at this address");
  const here = child(parent, key);
  if (e.remove) {
    if (Array.isArray(parent)) parent.splice(Number(key), 1);
    else delete (parent as Record<string, unknown>)[key];
  } else if (e.add !== undefined) {
    if (!Array.isArray(here)) throw Error("this is no list, use set");
    const title = titleOf(e.add);
    if (title && here.some((r) => titleOf(r) === title))
      throw Error(`there is already a row ${title}`);
    here.push(structuredClone(e.add));
  } else {
    if (typeof here !== "string") throw Error("this is no text, use set");
    const parts = here.split(e.find!);
    if (parts.length !== 2)
      throw Error(
        `"${e.find!.slice(0, 60)}" stands there ${parts.length - 1} times, it has to be exactly once`,
      );
    (parent as Record<string | number, unknown>)[key] = parts.join(e.put!);
  }
}

/** Something a customer praised or approved. It stays until they say otherwise. */
export const Kept = z.strictObject({
  what: text(3, 120).describe("What they like, in their language"),
  at: z.array(At).min(1).max(400),
  has: text(5, 4000)
    .optional()
    .describe(
      "For one part inside of code: the lines that must stay exactly as they are",
    ),
});
export type Kept = z.infer<typeof Kept>;
/** Everything a praised thing consists of that is not the same any more. */
export function broken(kept: Kept, before: unknown, after: unknown): At[] {
  return kept.at.filter((at) => {
    const [a, b] = [valueAt(before, at), valueAt(after, at)];
    return kept.has && typeof a === "string" && a.includes(kept.has)
      ? !(typeof b === "string" && b.includes(kept.has))
      : !same(a, b);
  });
}

export type Changed = {
  spec: GameSpec;
  /** Every address that may differ now, for the check that nothing else does. */
  touched: At[];
};
/** Applies all edits or none. Throws with every reason why not. */
export function applyEdits(before: GameSpec, edits: Edit[]): Changed {
  const problems: string[] = [];
  if (edits.length > most.edits)
    problems.push(`at most ${most.edits} edits, not ${edits.length}`);
  const written = JSON.stringify(edits).length;
  if (written > most.text)
    problems.push(
      `at most ${most.text} characters, not ${written}. This is a new part of the game, not a change`,
    );
  const next = structuredClone(before);
  const touched: At[] = [];
  edits.forEach((e, i) => {
    const at = normal(next, e.at);
    const say = (why: string) =>
      problems.push(`edits.${i} ${spell(at)}: ${why}`);
    const no = forbidden(at, e, next);
    if (no) return say(no);
    // Modules of one mechanic share their values, so they change together.
    const [first, name, third, ...rest] = at;
    const mates =
      first === "custom" && third === "config"
        ? next.custom.filter((m) =>
            same(m.config, next.custom.find((o) => o.name === name)?.config),
          )
        : [];
    const places: At[] = mates.length
      ? mates.map((m) => ["custom", m.name, "config", ...rest])
      : [at];
    try {
      const old = structuredClone(valueAt(next, at));
      // Said once for each module that shares the value: the first one did it.
      const done = touched.some((t) => same(t, at));
      for (const p of places) {
        change(next, p, e);
        touched.push(p);
      }
      if (e.add === undefined && !done && same(old, valueAt(next, at)))
        say("this is what already stands there");
    } catch (error) {
      say((error as Error).message);
    }
  });
  if (problems.length) throw Error(problems.join("\n"));
  if (next.world) {
    // Whoever draws a thing anew with lines does not want the old figure any more.
    for (const t of touched)
      if (t[0] === "world" && t[2] === "models" && t.length === 4) {
        const { models, figures } = next.world.site ?? {};
        if (figures?.[t[3]] && Array.isArray(models?.[t[3]])) {
          delete figures[t[3]];
          touched.push(["world", "site", "figures", t[3]]);
        }
      }
    next.world = unpackKit(next.world) as GameSpec["world"];
  }
  let spec = parseSpec(next);
  const redrawn = touched.filter((t) => t[2] === "figures" && t[0] === "world");
  if (redrawn.length && spec.world?.site?.figures) {
    // The simple parts and joints of a figure follow its recipe.
    const all = spec.world.site.figures;
    const names = redrawn.flatMap((t) =>
      t[3] ? [String(t[3])] : Object.keys(all),
    );
    const followed = parseSpec(
      dress(spec, {
        ...castOf(spec)!,
        names: {},
        figures: Object.fromEntries(
          names.filter((n) => all[n]).map((n) => [n, all[n]]),
        ),
      }),
    );
    touched.push(...differences(spec, followed));
    spec = followed;
  }
  if (touched.some((t) => t[0] === "systems" && t[1] === "fx/scenes")) {
    const scenes = castOf(spec)?.scenes ?? [];
    const { findings } = reviewScenes(
      { scenes, because: "Changed by the customer" },
      spec,
    );
    if (findings.length) throw Error(findings.join("\n"));
  }
  const stray = differences(before, spec).filter(
    (at) => !touched.some((t) => within(t, at) || within(at, t)),
  );
  if (stray.length)
    throw Error("Changed without being asked: " + stray.map(spell).join("; "));
  return { spec, touched };
}

const short = (v: unknown, n = 80): string => {
  // Rows are told by what they are called.
  const called = (x: unknown) =>
    x && typeof x === "object" && "label" in x ? x.label : titleOf(x);
  if (Array.isArray(v) && v.length && v.every(called))
    return short(v.map(called).join(", "), n);
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s === undefined ? "–" : s.length > n ? s.slice(0, n - 1) + "…" : s;
};
const plain = (v: unknown) =>
  v === undefined || ["string", "number", "boolean"].includes(typeof v);
export type Shown = {
  what: string;
  from: string;
  to: string;
  /** Lines of a program, nothing a customer wants to read. */
  code?: true;
};
/** Numbers that moved while everything around them stayed. */
function moved(a: string, b: string) {
  const number = /-?\d+(?:\.\d+)?/g;
  if (a.replace(number, "#") !== b.replace(number, "#")) return undefined;
  const [p, q] = [a.match(number) ?? [], b.match(number) ?? []];
  const rows = p.flatMap((v, i) => (v === q[i] ? [] : [[v, q[i]]]));
  return rows.length && rows.length <= 3
    ? {
        from: rows.map((r) => r[0]).join(", "),
        to: rows.map((r) => r[1]).join(", "),
      }
    : undefined;
}
/** Before and after from the real values, never from what a model claims. */
export function show(
  before: GameSpec,
  after: GameSpec,
  edits: Edit[],
  de: boolean,
): Shown[] {
  return edits.map((e) => {
    const at = normal(before, e.at);
    const [a, b] = [valueAt(before, at), valueAt(after, normal(after, e.at))];
    const row = (from: string, to: string) => ({ what: e.what, from, to });
    if (e.find !== undefined) {
      const numbers = moved(e.find, e.put!);
      return numbers
        ? { what: e.what, ...numbers }
        : {
            ...row(short(e.find.trim(), 160), short(e.put!.trim() || "–", 160)),
            ...(at[0] === "custom" && at[2] === "source"
              ? { code: true as const }
              : {}),
          };
    }
    if (e.add !== undefined) return row("–", de ? "neu" : "new");
    if (e.remove) return row(de ? "da" : "there", de ? "weg" : "gone");
    if (at.at(-2) === "models" && Array.isArray(b)) {
      const say = (v: unknown) => {
        if (!Array.isArray(v)) return "–";
        const m = sizeOfModel(v as string[]);
        return de
          ? `${m.parts} Teile, ${m.high} hoch, ${m.wide} × ${m.deep} breit`
          : `${m.parts} parts, ${m.high} high, ${m.wide} × ${m.deep} wide`;
      };
      return row(say(a), say(b));
    }
    if (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      b.every(plain)
    ) {
      const other = b.flatMap((v, i) => (same(v, a[i]) ? [] : [i]));
      return row(
        short(other.map((i) => a[i]).join(", ")),
        short(other.map((i) => b[i]).join(", ")),
      );
    }
    return row(short(a), short(b));
  });
}
