/**
 * The whole documentation of Roblox for creators, to be asked and read while a
 * game is developed. It is fetched from Roblox (scripts/setup-tools.sh) and never
 * kept in this repository, so it can be renewed without touching the engine.
 *
 * A search answers with passages and says where each one stands, how old it is
 * and how far one may trust it. When little fits it says so: a gap somebody knows
 * of is worth more than a wrong answer that sounds right.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { wordsOf } from "./knowhow.ts";
import { meaningFolder, readMeaning, type Meaning } from "./meaning.ts";

export const licence =
  "Roblox Creator Documentation, text CC BY 4.0, code samples MIT";
type Passage = {
  page: string;
  title: string;
  /** Where in the page: headings from the outside in. */
  under: string;
  text: string;
  size: number;
};
type Page = {
  id: string;
  title: string;
  about: string;
  updated: string;
  text: string;
  /** A lesson for a class room or an interface for web servers helps less. */
  weight: number;
};
type Manual = {
  pages: Map<string, Page>;
  passages: Passage[];
  /** Word to passages with how often it is in them. */
  where: Map<string, [number, number][]>;
  rare: Map<string, number>;
  /** The same over whole pages, a page about something beats one that mentions it. */
  whole: Map<string, Map<string, number>>;
  mean: number;
  fetched: string;
  meaning?: Meaning;
  /** One after the other, made when somebody first asks. */
  vectors?: Float32Array;
};

export const manualFile = () => {
  const set = process.env.RISEBRICK_MANUAL;
  const beside =
    process.env.RISEBRICK_TYPES &&
    join(dirname(process.env.RISEBRICK_TYPES), "manual.txt");
  return [set, beside].find((f) => f && existsSync(f));
};
/** PathfindingService is asked for as path finding service too. */
const spread = (text: string) =>
  text.replace(/\b[A-Za-z]*[a-z][A-Z]\w*/g, (w) =>
    w.length > 60
      ? w
      : `${w} ${w.replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")}`,
  );
const plain = (text: string) =>
  text
    // Security, serialization and the like: only what changes a decision stays.
    .replace(/```json\n(\{[\s\S]*?\n\})\n```/g, (_, body: string) => {
      const type = /"type": "([^"]+)"/.exec(body)?.[1];
      const says = [
        type && `Type: ${type}`,
        /"access": "ReadOnly"/.test(body) && "read only",
        /"deprecated": true/.test(body) && "DEPRECATED",
        /"(?:read|write)": "(?!None)(\w+)"/.exec(body)?.[1] &&
          `needs ${/"(?:read|write)": "(?!None)(\w+)"/.exec(body)![1]}, a game cannot`,
      ].filter(Boolean);
      return says.join(", ");
    })
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`Class\.(?:[\w.:()]+\|)?([\w.:() ]+)`/g, "`$1`")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
const weightOf = (id: string) =>
  /^(education|cloud|avatar|art\/marketplace|matchmaking|production\/(?:ad|promotion|earn))/.test(
    id,
  )
    ? 0.5
    : /^(tutorials\/curriculums|resources|studio|reference\/(?:cloud|engine\/enums))/.test(
          id,
        )
      ? 0.75
      : 1;
const longest = 5000;
let known: { file: string; at: number; manual: Manual } | undefined;

export function readManual(
  raw: string,
  fetched = "",
  meaning?: Meaning,
): Manual {
  const pages = new Map<string, Page>();
  const passages: Passage[] = [];
  const where: Manual["where"] = new Map();
  for (const piece of raw.split(/^<document url="/m).slice(1)) {
    const id = /^\/docs\/en-us\/([^"]+?)(?:\.md)?"/.exec(piece)?.[1];
    if (!id) continue;
    const body = piece
      .slice(piece.indexOf(">\n") + 2)
      .replace(/<\/document>\s*$/, "");
    const [, head = "", rest = body] =
      /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(body) ?? [];
    const field = (name: string) =>
      new RegExp(`^${name}: "?(.*?)"?$`, "m").exec(head)?.[1] ?? "";
    const page: Page = {
      id,
      title: field("title") || field("name") || id,
      about: field("description") || field("summary"),
      updated: field("last_updated").slice(0, 10),
      text: plain(rest),
      weight: weightOf(id),
    };
    pages.set(id, page);
    // Headings inside of code are comments.
    let code = false;
    let path: string[] = [];
    let lines: string[] = [];
    const close = () => {
      const text = lines.join("\n").trim();
      lines = [];
      if (text.length < 40 && path.length !== 1) return;
      for (let at = 0; at < Math.max(1, text.length); at += longest)
        passages.push({
          page: id,
          title: page.title,
          under: path.slice(1).join(" > "),
          text: text.slice(at, at + longest),
          size: 0,
        });
    };
    for (const line of page.text.split("\n")) {
      if (line.startsWith("```")) code = !code;
      const h = code ? null : /^(#{1,4}) (.+)$/.exec(line);
      if (!h) {
        lines.push(line);
        continue;
      }
      close();
      path = [...path.slice(0, h[1].length - 1), h[2]];
    }
    close();
  }
  let all = 0;
  const whole: Manual["whole"] = new Map();
  passages.forEach((p, i) => {
    const title = wordsOf(spread(p.title));
    const under = wordsOf(spread(p.under));
    const about = wordsOf(pages.get(p.page)!.about);
    const text = wordsOf(spread(p.text));
    const count = new Map<string, number>();
    const add = (words: string[], n: number) =>
      words.forEach((w) => count.set(w, (count.get(w) ?? 0) + n));
    add(title, 3);
    add(under, 3);
    add(about, 1);
    add(text, 1);
    p.size = text.length + 20;
    all += p.size;
    const page = whole.get(p.page) ?? new Map<string, number>();
    whole.set(p.page, page);
    for (const [w, n] of count) {
      page.set(w, (page.get(w) ?? 0) + n);
      const list = where.get(w);
      if (list) list.push([i, n]);
      else where.set(w, [[i, n]]);
    }
  });
  const n = passages.length;
  const rare = new Map(
    [...where].map(([w, list]) => [
      w,
      Math.log(1 + (n - list.length + 0.5) / (list.length + 0.5)),
    ]),
  );
  return {
    pages,
    passages,
    where,
    rare,
    whole,
    mean: all / (n || 1),
    fetched,
    meaning,
  };
}
export function manual(): Manual | undefined {
  const file = manualFile();
  if (!file) return undefined;
  const at = statSync(file).mtimeMs;
  const folder = meaningFolder();
  if (known?.file !== file || known.at !== at)
    known = {
      file,
      at,
      manual: readManual(
        readFileSync(file, "utf8"),
        new Date(at).toISOString().slice(0, 10),
        folder ? readMeaning(folder) : undefined,
      ),
    };
  return known.manual;
}

/** Ranks by the words of the question. */
function byWords(m: Manual, question: string): number[] {
  const asked = [...new Set(wordsOf(spread(question)))];
  const idf = (t: string) => m.rare.get(t) ?? 0;
  const total = asked.reduce((s, t) => s + idf(t), 0) || 1;
  const score = new Map<number, number>();
  const hit = new Map<number, number>();
  const pages = new Map<string, number>();
  for (const t of asked) {
    const seen = new Set<string>();
    for (const [i, f] of m.where.get(t) ?? []) {
      const p = m.passages[i];
      const part =
        (idf(t) * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * p.size) / m.mean));
      score.set(i, (score.get(i) ?? 0) + part);
      hit.set(i, (hit.get(i) ?? 0) + idf(t));
      if (seen.has(p.page)) continue;
      seen.add(p.page);
      const n = m.whole.get(p.page)!.get(t)!;
      pages.set(p.page, (pages.get(p.page) ?? 0) + (idf(t) * n) / (n + 8));
    }
  }
  const worth = (i: number) => {
    const { page } = m.passages[i];
    return (
      (score.get(i)! * (0.4 + (0.6 * hit.get(i)!) / total) + pages.get(page)!) *
      m.pages.get(page)!.weight
    );
  };
  return [...score.keys()]
    .map((i) => [i, worth(i)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, deep)
    .map(([i]) => i);
}
/** Ranks by what the question means, also when Roblox has other words for it. */
function byMeaning(m: Manual, question: string): number[] {
  if (!m.meaning) return [];
  const { of, size } = m.meaning;
  m.vectors ??= (() => {
    const all = new Float32Array(m.passages.length * size);
    m.passages.forEach((p, i) => {
      const { about } = m.pages.get(p.page)!;
      all.set(
        of(`${p.title}. ${about} ${p.under}. ${p.text.slice(0, 600)}`),
        i * size,
      );
    });
    return all;
  })();
  const q = of(question);
  const near = m.passages.map((p, i) => {
    let s = 0;
    for (let k = 0, at = i * size; k < size; k++)
      s += q[k] * m.vectors![at + k];
    return [i, s * (0.7 + 0.3 * m.pages.get(p.page)!.weight)];
  });
  return near
    .sort((a, b) => b[1] - a[1])
    .slice(0, deep)
    .map(([i]) => i);
}
const deep = 300;
/**
 * Passages that fit best. Several ways to say the same thing count together, and
 * whatever is found by its words and by its meaning comes first.
 */
export function find(m: Manual, questions: string | string[], most = 6) {
  const score = new Map<number, number>();
  for (const q of [questions].flat())
    for (const list of [byWords(m, q), byMeaning(m, q)])
      list.forEach((i, n) => score.set(i, (score.get(i) ?? 0) + 1 / (10 + n)));
  const taken = new Map<string, number>();
  return [...score]
    .sort((a, b) => b[1] - a[1])
    .map(([i]) => m.passages[i])
    .filter(({ page }) => {
      const n = (taken.get(page) ?? 0) + 1;
      taken.set(page, n);
      return n <= 2;
    })
    .slice(0, most);
}
/** Words of a question that stand nowhere in the documentation. */
const strange = (m: Manual, questions: string[]) => [
  ...new Set(
    questions.flatMap((q) =>
      (q.match(/[\p{L}\d]{3,}/gu) ?? []).filter((w) =>
        wordsOf(w).some((s) => !m.where.has(s)),
      ),
    ),
  ),
];
const kindOf = (id: string) =>
  id.startsWith("reference/")
    ? "reference, written by Roblox beside the engine itself"
    : id.startsWith("updates/")
      ? "news of one week, may be a test or changed since"
      : /^(tutorials|education|resources)/.test(id)
        ? "lesson, shows one way and often the simplest"
        : "guide by Roblox";
const cut = (text: string, most: number) =>
  text.length > most ? text.slice(0, most) + " [more in the page]" : text;
const missing =
  "The documentation is not installed here (scripts/setup-tools.sh). Whatever you know about Roblox is unchecked: say so in the notebook, use lookup_api for names and prefer what the library already does.";

type Answer = {
  source?: string;
  found?: {
    page: string;
    about: string;
    where?: string;
    updated: string;
    kind: string;
    text: string;
  }[];
  unknown?: string;
};
export function askManual(query: string, also: string[] = []): Answer {
  const m = manual();
  if (!m) return { unknown: missing };
  const asked = [query, ...also];
  const odd = strange(m, asked);
  return {
    source: `${licence}. Fetched ${m.fetched}`,
    found: find(m, asked).map((p) => {
      const page = m.pages.get(p.page)!;
      return {
        page: p.page,
        about: page.about,
        ...(p.under ? { where: p.under } : {}),
        updated: page.updated,
        kind: kindOf(p.page),
        text: cut(p.text, 900),
      };
    }),
    ...(odd.length
      ? {
          unknown: `Roblox writes nowhere about: ${odd.join(", ")}. If none of this answers the question, ask again in the words of Roblox or treat it as unknown, never as certain`,
        }
      : {}),
  };
}
/** A page, or one part of it. A long page first shows what is in it. */
export function readPage(id: string, where?: string) {
  const m = manual();
  if (!m) return missing;
  const clean = id
    .replace(/^.*\/docs\//, "")
    .replace(/^en-us\//, "")
    .replace(/\.md$|#.*$/g, "");
  const page =
    m.pages.get(clean) ??
    ["classes", "datatypes", "enums", "libraries"]
      .map((k) => m.pages.get(`reference/engine/${k}/${clean}`))
      .find(Boolean);
  if (!page)
    throw Error(
      `There is no page ${id}. Close to it: ${find(m, clean, 5)
        .map((p) => p.page)
        .join(", ")}`,
    );
  const head = `${page.title} (${page.id}, updated ${page.updated}, ${kindOf(page.id)})\n\n`;
  const parts = m.passages.filter((p) => p.page === page.id);
  if (where) {
    const look = where.toLowerCase();
    const hits = parts.filter((p) => p.under.toLowerCase().includes(look));
    if (!hits.length)
      throw Error(
        `${page.id} has no part ${where}. It has: ${headings(parts)}`,
      );
    return (
      head +
      cut(hits.map((p) => `## ${p.under}\n${p.text}`).join("\n\n"), 24_000)
    );
  }
  return page.text.length <= 24_000
    ? head + page.text
    : `${head}${parts[0]?.text ?? ""}\n\nThis page is long. Read a part of it with where: ${headings(parts)}`;
}
const headings = (parts: Passage[]) =>
  cut(
    [...new Set(parts.map((p) => p.under.split(" > ").at(-1)!))]
      .filter(Boolean)
      .join(" | "),
    6000,
  );
/** What the documentation says about a class or one member of it. */
export function saysAbout(type: string, member?: string): string | undefined {
  const m = manual();
  const page = ["classes", "datatypes", "libraries", "enums"]
    .map((k) => m?.pages.get(`reference/engine/${k}/${type}`))
    .find(Boolean);
  if (!m || !page) return undefined;
  if (!member) return page.about;
  const at = new RegExp(`[.:]${member}(?: |$)`);
  const hit = m.passages.find(
    (p) => p.page === page.id && at.test(p.under.split(" > ").at(-1)!),
  );
  return hit && cut(hit.text, 1800);
}
/** Parts of the engine that a source uses, those a wrong guess about costs most. */
export const usedIn = (source: string) => [
  ...new Set(
    [...source.matchAll(/(?:GetService|Instance\.new)\(\s*"(\w+)"/g)].map(
      (x) => x[1],
    ),
  ),
];
