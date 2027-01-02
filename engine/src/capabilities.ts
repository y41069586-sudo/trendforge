/**
 * What this machine can already do, found by what somebody needs. With a hundred
 * building blocks a list in the prompt is enough. With thousands it is not, so
 * every wish is looked up on its own, on this machine and for nothing, and the
 * model is shown a few names. The whole of one is read when it is wanted.
 *
 * Only what is installed and checked is in here. Projects of other people that
 * were looked at stand in research/outside.json and are never shown as a part.
 */
import { readFileSync } from "node:fs";
import { loadAbilities } from "./abilities.ts";
import { wordsOf } from "./knowhow.ts";
import {
  loadLibrary,
  resolveOrder,
  runtimeApi,
  type LibrarySystem,
} from "./library.ts";
import type { Vision } from "./vision.ts";

type Entry = {
  id: string;
  kind: "system" | "learned" | "project";
  does: string;
  /** Words of the name and the title, they say most. */
  name: Set<string>;
  words: Map<string, number>;
  size: number;
  system?: LibrarySystem;
};
export type Hit = {
  id: string;
  does: string;
  sides?: string;
  /** What it brings along that is not in the project yet. */
  brings?: string[];
  /** Cannot run beside these, by what its manifest says. */
  notWith?: string[];
};
export type Found = {
  hits: (Hit & { score: number })[];
  /** good: made for this. maybe: near it, look before you use it. none: write it. */
  sure: "good" | "maybe" | "none";
  /** What the words rule out. */
  without: string[];
};

const lexicon = JSON.parse(
  readFileSync(new URL("../research/lexicon.json", import.meta.url), "utf8"),
) as { groups: [english: string, german: string][]; empty: string };
const flat = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
type Dictionary = {
  /** Words that say nothing about a part. */
  empty: Set<string>;
  /** English words by English word. */
  english: Map<string, Set<string>>;
  /** And by the beginning of a German one, the longest first. */
  german: [stem: string, means: string[]][];
};
let dictionary: Dictionary | undefined;
/** Made when somebody asks: the files around this one load in any order. */
function words(): Dictionary {
  if (dictionary) return dictionary;
  const english: Dictionary["english"] = new Map();
  const german: Dictionary["german"] = [];
  for (const [en, de] of lexicon.groups) {
    const all = [...new Set(wordsOf(en))];
    // The first word names the thing, the others are other words for it.
    for (const w of all)
      english.set(w, new Set([...(english.get(w) ?? []), all[0]]));
    for (const stem of de.split(" ").filter(Boolean))
      german.push([flat(stem), all]);
  }
  german.sort((a, b) => b[0].length - a[0].length);
  const empty = new Set(
    lexicon.empty.split(" ").flatMap((w) => [flat(w), ...wordsOf(w)]),
  );
  return (dictionary = { empty, english, german });
}
/** What a word means here, the first ones count most. */
function meansOf(raw: string): Map<string, number> {
  const { english, german } = words();
  const out = new Map<string, number>();
  const put = (w: string, n: number) =>
    out.set(w, Math.max(out.get(w) ?? 0, n));
  for (const w of wordsOf(raw))
    // racing loses its ending and race keeps its e.
    for (const form of [w, w + "e"]) {
      put(form, 1);
      for (const e of english.get(form) ?? []) put(e, 0.8);
    }
  // German joins words: Hindernislauf is a Lauf with a Hindernis.
  let rest = flat(raw);
  for (const [stem, means] of german) {
    const at = rest.indexOf(stem);
    if (at < 0 || (at > 0 && stem.length < 5)) continue;
    // A short stem only counts when not much follows it.
    if (stem.length < 4 && rest.length > stem.length + 2) continue;
    means.forEach((w, i) => put(w, i ? 0.55 : 1));
    rest = rest.slice(0, at) + " " + rest.slice(at + stem.length);
  }
  return out;
}

const no =
  /(?:^|[\s,;.(])(?:ohne|kein(?:e[nmrs]?)?|nie(?:mals)?|weder|noch|without|no|never|not|don't want|nicht)\s+/giu;
const turns =
  /[,;.!?()]|\s(?:und|and|or|oder)\s(?=(?:ohne|kein|without|no)\b)|\s(?:aber|sondern|nur|dafür|stattdessen|but|only|just|instead|rather)\s/iu;
const harmless =
  /^(?:nur|only|just|so|zu|too|mehr|more|weniger|less|weit|far|lange|long|einfach|matter|zwischen|ende|endet|enden|ends?|ending)\b/iu;
/** "Ohne Shop, aber mit Haustieren" wants pets and no shop. */
export function heard(text: string): { wants: string; without: string[] } {
  const without: string[] = [];
  let wants = "";
  let at = 0;
  no.lastIndex = 0;
  for (let m; (m = no.exec(text)); ) {
    if (m.index < at) continue;
    const from = m.index + m[0].length;
    const rest = text.slice(from);
    if (harmless.test(rest)) continue;
    const end = turns.exec(rest)?.index ?? rest.length;
    wants += text.slice(at, m.index) + " ";
    without.push(rest.slice(0, end).trim());
    at = from + end;
    no.lastIndex = at;
  }
  return { wants: (wants + text.slice(at)).trim(), without };
}

const first = (s: string) => s.split(/(?<=[.!]) /)[0];
const brief = (s: string, most: number) =>
  s.length <= most ? s : s.slice(0, s.lastIndexOf(" ", most)) + " …";
function entry(
  base: Pick<Entry, "id" | "kind" | "does" | "system">,
  name: string,
  text: string,
): Entry {
  const title = wordsOf(name);
  const body = wordsOf(text);
  const words = new Map<string, number>();
  for (const w of [...title, ...title, ...title, ...body])
    words.set(w, (words.get(w) ?? 0) + 1);
  return { ...base, name: new Set(title), words, size: body.length };
}
/** resumeAtStep is four words to somebody who looks for one of them. */
const spoken = (s: string) => s.replace(/([a-z])([A-Z])/g, "$1 $2");
const entries = new WeakMap<LibrarySystem, Entry>();
function ofSystem(s: LibrarySystem): Entry {
  const old = entries.get(s);
  if (old) return old;
  const api = runtimeApi(s);
  const calls = [
    ...(api.shared ?? []),
    ...(["server", "client"] as const).flatMap((k) => [
      ...(api[k]?.methods ?? []),
      ...(api[k]?.signals ?? []),
    ]),
  ].map((c) => spoken(c.replace(/\(.*/, "")));
  const fields = Object.entries(s.config).map(
    ([k, f]) => `${spoken(k)} ${f.description}`,
  );
  const made = entry(
    { id: s.id, kind: "system", does: first(s.summary), system: s },
    `${s.id.replace(/\W/g, " ")} ${s.title}`,
    `${s.summary} ${s.genres.join(" ")} ${fields.join(" ")} ${calls.join(" ")}`,
  );
  entries.set(s, made);
  return made;
}

/** The own modules of a project, by what their description says they are for. */
export function ofProject(files: Map<string, string>): Entry[] {
  return [...files].flatMap(([path, source]) => {
    const m = /^modules\/(server|client|shared)\/(\w+)\.luau$/.exec(path);
    if (!m) return [];
    let purpose = "";
    try {
      purpose = String(
        (
          JSON.parse(files.get(path.replace(/luau$/, "json")) ?? "{}") as {
            purpose?: string;
          }
        ).purpose ?? "",
      );
    } catch {
      // A broken description is told by the check, not by the search.
    }
    purpose ||= /^--(?!!)\s*(.+)$/m.exec(source)?.[1] ?? "";
    return [
      entry(
        { id: path, kind: "project", does: purpose || `${m[2]} on ${m[1]}` },
        spoken(m[2]),
        `${purpose} ${[...source.matchAll(/^(?:local )?function (?:\w+[.:])?(\w+)/gm)].map((f) => spoken(f[1])).join(" ")}`,
      ),
    ];
  });
}

export type Shelf = {
  all: Entry[];
  rare: Map<string, number>;
  middle: number;
  library: Map<string, LibrarySystem>;
};
export function shelfOf(
  o: {
    library?: Map<string, LibrarySystem>;
    files?: Map<string, string>;
    learned?: string;
  } = {},
): Shelf {
  const library = o.library ?? loadLibrary();
  const all = [
    ...[...library.values()].map(ofSystem),
    ...loadAbilities(o.learned).map((a) =>
      entry(
        { id: "ability/" + a.id, kind: "learned", does: a.say },
        a.title,
        `${a.say} ${a.words.join(" ")}`,
      ),
    ),
    ...(o.files ? ofProject(o.files) : []),
  ];
  const count = new Map<string, number>();
  let size = 0;
  for (const e of all) {
    size += e.size;
    for (const w of e.words.keys()) count.set(w, (count.get(w) ?? 0) + 1);
  }
  return {
    all,
    library,
    middle: size / all.length || 1,
    rare: new Map(
      [...count].map(([w, n]) => [
        w,
        Math.log(1 + (all.length - n + 0.5) / (n + 0.5)),
      ]),
    ),
  };
}

const wordsIn = (text: string) => text.match(/[\p{L}\d']+/gu) ?? [];
/** A word nobody uses here is as rare as can be: it says this is something new. */
const weightOf = (shelf: Shelf, w: string) =>
  shelf.rare.get(w) ?? Math.log(1 + (shelf.all.length + 0.5) / 0.5);
/** Whether an entry is about this and not only mentions it. */
function about(shelf: Shelf, e: Entry, text: string) {
  const { empty } = words();
  return wordsIn(text).some((raw) => {
    if (empty.has(flat(raw))) return false;
    return [...meansOf(raw)].some(
      ([w, n]) =>
        n >= 0.8 && !empty.has(w) && e.name.has(w) && weightOf(shelf, w) > 1,
    );
  });
}
/** What a manifest says it cannot run beside. */
const clash = (s: LibrarySystem) => [
  ...new Set(
    [
      ...s.summary.matchAll(
        /(?:incompatible with|[Dd]o not combine (?:with )?|[Nn]ot together with)([^.]*)/g,
      ),
    ].flatMap((m) => m[1].match(/\b[a-z]+\/[a-z-]+\b/g) ?? []),
  ),
];
function tell(shelf: Shelf, e: Entry, there: Set<string>): Hit {
  const s = e.system;
  if (!s) return { id: e.id, does: brief(e.does, 150) };
  const brings = resolveOrder([s.id], shelf.library).filter(
    (id) => id !== s.id && !there.has(id),
  );
  const notWith = clash(s);
  return {
    id: e.id,
    does: brief(e.does, 150),
    sides: (["server", "client", "shared"] as const)
      .filter((k) => s.sides[k])
      .join("+"),
    ...(brings.length ? { brings } : {}),
    ...(notWith.length ? { notWith } : {}),
  };
}

export function find(
  shelf: Shelf,
  ask: string,
  o: { without?: string[]; there?: Iterable<string>; most?: number } = {},
): Found {
  const { empty } = words();
  const { wants, without } = heard(ask);
  const never = [...without, ...(o.without ?? [])];
  const there = new Set(o.there ?? []);
  const exact = shelf.all.find((e) => e.id === ask.trim());
  if (exact)
    return {
      hits: [{ ...tell(shelf, exact, there), score: 1 }],
      sure: "good",
      without: [],
    };
  // Every word of the question with everything it can mean: the best one counts.
  const asked = wordsIn(wants)
    .filter((raw) => !empty.has(flat(raw)))
    .map((raw) => [...meansOf(raw)].filter(([w]) => !empty.has(w)))
    .filter((m) => m.length);
  const possible = asked.reduce(
    (sum, m) => sum + Math.max(...m.map(([w, n]) => n * weightOf(shelf, w))),
    0,
  );
  const banned = (e: Entry) => never.some((n) => about(shelf, e, n));
  const rows = shelf.all
    .map((e) => {
      const room = 1.2 * (0.25 + (0.75 * e.size) / shelf.middle);
      let score = 0;
      let named = 0;
      for (const m of asked) {
        let best = 0;
        let title = 0;
        for (const [w, n] of m) {
          const often = e.words.get(w) ?? 0;
          if (!often) continue;
          const worth = n * weightOf(shelf, w);
          best = Math.max(best, (worth * often * 2.2) / (often + room));
          if (e.name.has(w)) title = Math.max(title, worth);
        }
        score += best;
        named += title;
      }
      return {
        e,
        score: score + named,
        share: score / (possible * 2.2 || 1),
        named,
      };
    })
    .filter((r) => r.score > 0 && !banned(r.e))
    .sort((a, b) => b.score - a.score || a.e.id.localeCompare(b.e.id));
  const top = rows[0];
  const sure =
    !top || top.share < 0.16
      ? "none"
      : top.named && top.share >= 0.3
        ? "good"
        : "maybe";
  return {
    hits: rows
      .filter((r) => r.score >= top.score * 0.45)
      .slice(0, o.most ?? 5)
      .map((r) => ({
        ...tell(shelf, r.e, there),
        score: Math.round(r.score * 100) / 100,
      })),
    sure,
    without: never,
  };
}

/** The installed systems for a few words, for the agents of the old way. */
export const searchLibrary = (query: string) =>
  find(shelfOf(), query, { most: 8 })
    .hits.filter((h) => !h.id.startsWith("ability/"))
    .map(({ id, does, brings, notWith }) => ({ id, does, brings, notWith }));

/** One thing the game has to do, with what is ready for it. */
export type Need = {
  id: string;
  what: string;
  /** Whose it is: their words, something they agreed to, or only our guess. */
  from: string;
  sure: Found["sure"];
  take: string[];
};
export type Plan = {
  needs: Need[];
  /** What they do not want, and the installed parts that stay out for it. */
  never: { what: string; out: string[] }[];
  open: string[];
  free: string[];
};
/**
 * Every wish on its own, so a word that is everywhere does not push the rare one
 * out. What the customer excluded stays excluded for all of them.
 */
export function planFor(shelf: Shelf, v: Vision, there: string[] = []): Plan {
  const no = v.items.filter((i) => i.force === "never");
  // "No shop" stands in the item as the thing, or as the whole sentence.
  const thing = (what: string) => {
    const { wants, without } = heard(what);
    return without.length ? without : [wants];
  };
  const never = no.map((i) => ({ what: i.what, things: thing(i.what) }));
  for (const i of v.items)
    if (i.force !== "never")
      for (const w of heard(i.what).without)
        never.push({ what: i.what, things: [w] });
  const without = never.flatMap((n) => n.things);
  return {
    needs: v.items
      .filter((i) => i.force !== "never")
      .map((i) => {
        const found = find(shelf, i.what, { without, there, most: 3 });
        return {
          id: i.id,
          what: i.what,
          from: i.from,
          sure: found.sure,
          take: found.sure === "none" ? [] : found.hits.map((h) => h.id),
        };
      }),
    never: never.map(({ what, things }) => ({
      what,
      out: shelf.all
        .filter(
          (e) => e.kind !== "project" && things.some((t) => about(shelf, e, t)),
        )
        .map((e) => e.id),
    })),
    open: [
      ...v.open,
      ...v.against.filter((a) => !a.settled).map((a) => a.what),
    ],
    free: v.ours.map((x) => x.ask),
  };
}
/** The plan as it stands in the first message of a conversation. */
export function tellPlan(shelf: Shelf, plan: Plan, there: string[] = []) {
  const names = [...new Set(plan.needs.flatMap((n) => n.take))];
  const byId = new Map(shelf.all.map((e) => [e.id, e]));
  const has = new Set(there);
  return {
    note: "Found on this machine for each wish of theirs, by words and not by judgement. It is a place to look first and no order: what does not serve the idea stays out, and own code is always allowed. maybe means near it. Nothing found does not mean that nothing is there, search_library can be asked in other words.",
    parts: Object.fromEntries(
      names.map((id) => {
        const { does, sides, brings, notWith } = tell(
          shelf,
          byId.get(id)!,
          has,
        );
        return [
          id,
          [
            brief(does, 110),
            sides,
            brings && `brings ${brings.length}`,
            notWith && `not with ${notWith.join(", ")}`,
          ]
            .filter(Boolean)
            .join("; "),
        ];
      }),
    ),
    wishes: plan.needs.map((n) =>
      n.take.length
        ? `${n.id}: ${n.sure === "maybe" ? "maybe " : ""}${n.take.join(", ")}`
        : `${n.id}: nothing ready, yours to write`,
    ),
    ...(plan.never.length
      ? {
          staysOut: plan.never.map(
            (n) =>
              brief(n.what, 120) +
              (n.out.length ? `: ${n.out.join(", ")}` : ""),
          ),
        }
      : {}),
  };
}

/** list: every part in the rules, as before. pick: only what was found. both. */
export type Showing = "list" | "pick" | "both";
export const showing = (): Showing => {
  const v = process.env.RISEBRICK_SHELF ?? "both";
  if (v !== "list" && v !== "pick" && v !== "both")
    throw Error("RISEBRICK_SHELF is list, pick or both");
  return v;
};
/** As much of the rules as the list may take. About 4,500 tokens. */
const room = 18_000;
/**
 * The list in the rules. It is the same for every game, so it costs a
 * twentieth when it is read again, and it is worth it as long as it is short.
 * When it is not, every part says less, then the names are left, and after that
 * only the shelves.
 */
export function listed(
  library: Map<string, LibrarySystem> = loadLibrary(),
  how: Showing = showing(),
  most = room,
): string {
  const lines = [...library].map(([id, s]) => `- ${id}: ${first(s.summary)}`);
  const whole = lines.join("\n");
  if (how === "list" || (how === "both" && whole.length <= most)) return whole;
  // Too many for whole sentences: fewer words for each, before only names are left.
  if (how === "both")
    for (const words of [140, 110, 80, 55]) {
      const short = [...library]
        .map(([id, s]) => `- ${id}: ${brief(first(s.summary), words)}`)
        .join("\n");
      if (short.length <= most) return short;
    }
  const shelves = new Map<string, string[]>();
  for (const id of library.keys()) {
    const [shelf, name] = id.split("/");
    shelves.set(shelf, [...(shelves.get(shelf) ?? []), name]);
  }
  const names = [...shelves]
    .map(([shelf, all]) => `- ${shelf}/ ${all.join(", ")}`)
    .join("\n");
  if (names.length <= most / 3) return `Only the names, by shelf:\n${names}`;
  return `${library.size} parts on these shelves:\n${[...shelves].map(([s, all]) => `- ${s}/ ${all.length}`).join("\n")}`;
}
