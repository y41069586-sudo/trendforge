/**
 * A game under development, the way a developer has it in front of them: a folder
 * of files one can read, search and change one by one, everything that was
 * decided about it, and every version that ever ran. The model that works on it
 * may stop at any time, whoever opens the folder again goes on from here.
 *
 * The files are names in memory. A name a model chose never becomes a path.
 */
import type { Incident } from "./learned.ts";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { partsOf, type Direction, type Look, type Part } from "./imagine.ts";
import type { Acceptance } from "./acceptance.ts";
import type { GateResult } from "./gates.ts";
import type { Journey, Walked } from "./journey.ts";
import type { Overlooked } from "./overlooked.ts";
import { wished, type Vision } from "./vision.ts";
import { parseSpec, SpecError, type GameSpec } from "./spec.ts";

export type Files = Map<string, string>;
/** What may exist, and what each kind is for. */
export const kinds = [
  {
    path: "game.json",
    test: /^game\.json$/,
    about:
      "Title, genres, what the loop is, players, passes and products, order of the start",
  },
  {
    path: "systems/<category>/<name>.json",
    test: /^systems\/[a-z]+\/[a-z0-9-]+\.json$/,
    about: "A system of the library that this game uses, with its settings",
  },
  {
    path: "modules/<server|client|shared>/<Name>.luau",
    test: /^modules\/(?:server|client|shared)\/[A-Za-z_]\w{0,63}\.luau$/,
    about: "Your own code. Any mechanic, any world, any screen",
  },
  {
    path: "modules/<side>/<Name>.json",
    test: /^modules\/(?:server|client|shared)\/[A-Za-z_]\w{0,63}\.json$/,
    about:
      "Optional: purpose in one sentence, config (numbers and names the module reads as cfg in Init), checks",
  },
  {
    path: "scenarios/<name>.json",
    test: /^scenarios\/[a-z0-9][a-z0-9-]{0,79}\.json$/,
    about:
      "What has to be true when somebody plays. Played on every full check",
  },
  {
    path: "models/<Name>.txt",
    test: /^models\/[A-Za-z_]\w{0,63}\.txt$/,
    about:
      "A thing made of forms, one form a line. Built by world/models :Make",
  },
  {
    path: "figures/<Name>.json",
    test: /^figures\/[A-Za-z_]\w{0,63}\.json$/,
    about:
      "The same thing sculpted, with bones: shown instead of the forms of the model with this name",
  },
  {
    path: "world.json",
    test: /^world\.json$/,
    about:
      "Optional: a map described for the map builder of the engine. A game may build its place in modules instead",
  },
] as const;
export const isFile = (path: string) => kinds.some((k) => k.test.test(path));

/** JSON somebody can read and change line by line: short things stay on one. */
export function written(value: unknown, wide = 100, pad = ""): string {
  const flat = JSON.stringify(value);
  if (flat === undefined) return "null";
  if (
    value === null ||
    typeof value !== "object" ||
    flat.length + pad.length <= wide
  )
    return flat;
  const deeper = pad + "  ";
  const [open, close, rows] = Array.isArray(value)
    ? ["[", "]", value.map((v) => written(v ?? null, wide, deeper))]
    : [
        "{",
        "}",
        Object.entries(value)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => JSON.stringify(k) + ": " + written(v, wide, deeper)),
      ];
  return `${open}\n${rows.map((r) => deeper + r).join(",\n")}\n${pad}${close}`;
}
const slug = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "scenario";

export function filesOf(spec: GameSpec): Files {
  const files: Files = new Map();
  const { systems, custom, scenarios, world, drawn, ...game } = spec;
  files.set("game.json", written(game));
  for (const s of systems)
    files.set(`systems/${s.id}.json`, written(s.config ?? {}));
  const { site, ...rest } = world ?? {};
  const { models, figures, ...place } = site ?? {};
  if (world)
    files.set("world.json", written(site ? { ...rest, site: place } : rest));
  for (const [name, lines] of Object.entries(models ?? drawn?.models ?? {}))
    files.set(`models/${name}.txt`, lines.join("\n"));
  for (const [name, one] of Object.entries(figures ?? drawn?.figures ?? {}))
    files.set(`figures/${name}.json`, written(one));
  for (const { name, side, source, ...about } of custom) {
    files.set(`modules/${side}/${name}.luau`, source);
    files.set(`modules/${side}/${name}.json`, written(about));
  }
  for (const s of scenarios ?? []) {
    let name = slug(s.name);
    for (let i = 2; files.has(`scenarios/${name}.json`); i++)
      name = `${slug(s.name)}-${i}`;
    files.set(`scenarios/${name}.json`, written(s));
  }
  return files;
}
/** Everything that is wrong with the form of the files is said with its file. */
export function specOf(files: Files): GameSpec {
  const wrong: string[] = [];
  const read = (path: string): Record<string, unknown> => {
    try {
      const value: unknown = JSON.parse(files.get(path)!);
      if (!value || typeof value !== "object" || Array.isArray(value))
        throw Error("has to be an object");
      return value as Record<string, unknown>;
    } catch (error) {
      wrong.push(`${path}: ${(error as Error).message}`);
      return {};
    }
  };
  if (!files.has("game.json")) throw new SpecError("game.json is missing");
  const systems: unknown[] = [];
  const custom: unknown[] = [];
  const scenarios: unknown[] = [];
  const models: Record<string, string[]> = {};
  const figures: Record<string, unknown> = {};
  for (const [path, text] of files) {
    const [folder, ...more] = path.replace(/\.\w+$/, "").split("/");
    const name = more.at(-1)!;
    if (folder === "systems")
      systems.push({ id: more.join("/"), config: read(path) });
    else if (folder === "scenarios") scenarios.push(read(path));
    else if (folder === "models")
      models[name] = text
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
    else if (folder === "figures") figures[name] = read(path);
    else if (path.endsWith(".luau")) {
      const about = path.replace(/luau$/, "json");
      custom.push({
        purpose: "Part of this game",
        ...(files.has(about) ? read(about) : {}),
        name,
        side: more[0],
        source: text,
      });
    } else if (
      folder === "modules" &&
      !files.has(path.replace(/json$/, "luau"))
    )
      wrong.push(`${path}: there is no module with this name`);
  }
  const { ...game } = read("game.json");
  const own = {
    ...(Object.keys(models).length ? { models } : {}),
    ...(Object.keys(figures).length ? { figures } : {}),
  };
  let world: Record<string, unknown> | undefined;
  let drawn: unknown;
  if (files.has("world.json")) {
    world = read("world.json");
    if (world.site) world = { ...world, site: { ...world.site, ...own } };
  }
  if (!world?.site && Object.keys(own).length) drawn = own;
  if (wrong.length) throw new SpecError(wrong.join("\n"));
  return parseSpec({
    ...game,
    version: 3,
    systems,
    custom,
    ...(world ? { world } : {}),
    ...(drawn ? { drawn } : {}),
    ...(scenarios.length ? { scenarios } : {}),
  });
}
/** A game that starts, and nothing else. Everything in it is somebody's decision. */
export const blank = (request: string): GameSpec =>
  parseSpec({
    version: 3,
    meta: {
      title: "Untitled",
      pitch: "Not decided yet",
      genres: ["open"],
      theme: "open",
      source: { kind: "prompt", prompt: request.slice(0, 4000) || "open" },
    },
    design: { coreLoop: "Not decided yet", sessionMinutes: 15 },
    systems: [{ id: "core/net" }],
  });
export const digestOf = (files: Files) =>
  createHash("sha256")
    .update(JSON.stringify([...files]))
    .digest("hex")
    .slice(0, 16);

// What is known about the game -------------------------------------------------
const text = (most: number) => z.string().trim().min(3).max(most);
const id = z.string().regex(/^[a-z][a-z0-9-]{1,39}$/);
export const Task = z.strictObject({
  id,
  what: text(400),
  needs: z.array(id).max(12).default([]),
  state: z.enum(["open", "doing", "done", "dropped"]).default("open"),
  why: text(400).optional(),
});
export const Criterion = z.strictObject({
  id,
  /** What the customer has to be able to see or do. */
  what: text(400),
  /** The words of the customer it comes from, empty for our own demands. */
  from: z.string().max(400).default(""),
});
export const Problem = z.strictObject({
  id,
  what: text(600),
  weight: z.enum(["blocking", "minor"]).default("blocking"),
  state: z.enum(["open", "solved", "accepted"]).default("open"),
  /** What was tried, also what did not help. */
  tried: z.array(text(400)).max(20).default([]),
  why: text(400).optional(),
  /** Found by the reviewer, so its author may not wave it away. */
  review: z.boolean().optional(),
});
export type Proof = {
  /** scenario: played by the checks. picture and play: seen with own eyes. */
  by: "scenario" | "picture" | "play";
  what: string;
  /** State of the files it was true for. */
  digest: string;
  version: number;
};
export type Version = {
  n: number;
  digest: string;
  why: string;
  /** All checks passed on exactly these files. */
  green: boolean;
  scenarios: number;
  failed?: string[];
  /** The checks that passed and what they were made with. A failure is never kept, it may have been the machine. */
  proof?: { mark: string; gates: GateResult[] };
  at: string;
};
export type Entry = { at: number; kind: string; text: string };
export type Book = {
  request: string;
  /** Later wishes of the customer in their words, oldest first. */
  wishes: string[];
  concept?: unknown;
  research?: unknown;
  /** What the customer imagines: their words, what they agreed to, what we assumed. */
  customer?: Vision;
  /** The way of a player through the whole game, and which moments were walked. */
  journey?: Journey;
  walked?: Walked;
  /** What people who look after one thing each found missing. */
  overlooked?: Overlooked[];
  /** What happened when players died, fell, left and came late, on which files. */
  trouble?: {
    digest: string;
    found: { id: string; weight: "broken" | "look"; what: string }[];
  };
  /** Why something the disturbances found is meant to be so. */
  meant?: Record<string, string>;
  /** Three answers that do not replace each other. */
  acceptance?: Acceptance;
  /** What this game is, in the words of who builds it. */
  vision?: string;
  /** What makes it extraordinary, see src/imagine.ts. Everything built is held against it. */
  direction?: Direction;
  /** The direction while the customer still reads it. */
  draft?: Direction;
  /** Ideas that lost, and what was said against the one that won. */
  passedOver?: { idea: string; lost: string[] }[];
  worries?: string[];
  /** Pages of the documentation somebody looked at for this game. */
  read?: string[];
  /** What went wrong on the way, and which lessons were told (src/learned.ts). */
  met?: Incident[];
  learnedAt?: string;
  helped?: Record<string, { told: number; again: number }>;
  /** How the direction changed on the way, and why. */
  turnsTaken?: string[];
  parts: Part[];
  /** The last time somebody looked who did not know what was meant. */
  look?: Look;
  criteria: (z.infer<typeof Criterion> & { proof?: Proof })[];
  tasks: z.infer<typeof Task>[];
  problems: z.infer<typeof Problem>[];
  /** Decisions, observations, results, one line each. */
  log: Entry[];
  versions: Version[];
  /**
   * What the customer got and went on from: the first one and the last ones.
   * They know this game, so nothing of it may vanish while something is added.
   */
  delivered?: {
    version: number;
    digest: string;
    systems: string[];
    scenarios: string[];
  }[];
  /** The state of the files the last players, pictures and reviews were about. */
  seen: {
    played?: string;
    pictures?: string;
    reviewed?: string;
    /** What the reviewer said not yet to. */
    refused?: string;
  };
  reviews: number;
  /** Turns, over all sessions. */
  turns: number;
  shift: number;
  state: "working" | "paused" | "finished";
};
const fresh = (request: string): Book => ({
  request,
  wishes: [],
  parts: [],
  criteria: [],
  tasks: [],
  problems: [],
  log: [],
  versions: [],
  seen: {},
  reviews: 0,
  turns: 0,
  shift: 0,
  state: "working",
});

type Delivered = NonNullable<Book["delivered"]>;
/** The first one stays for good, of the others the last three. */
const handed = (before: Delivered = [], now: Delivered[number]): Delivered => {
  if (before.at(-1)?.digest === now.digest) return before;
  const all = [...before, now];
  return all.length <= 4 ? all : [all[0], ...all.slice(-3)];
};
/** systems/core/save.json is core/save. */
const named = (files: Iterable<[string, string]>, folder: string) =>
  [...files].flatMap(([p]) =>
    p.startsWith(folder + "/") ? [p.slice(folder.length + 1, -5)] : [],
  );
const Packed = z.object({
  format: z.literal(1),
  files: z.array(z.tuple([z.string().refine(isFile), z.string()])).min(1),
  best: z.array(z.tuple([z.string().refine(isFile), z.string()])).optional(),
  book: z.looseObject({
    request: z.string(),
    wishes: z.array(z.string()),
    versions: z.array(z.looseObject({ n: z.int() })).max(1),
    log: z.array(z.unknown()),
    shift: z.int(),
    turns: z.int(),
  }),
});

export class Project {
  readonly dir: string;
  files: Files;
  book: Book;
  private constructor(dir: string, files: Files, book: Book) {
    this.dir = dir;
    this.files = files;
    this.book = book;
  }
  static exists = (dir: string) => existsSync(join(dir, "book.json"));
  static create(dir: string, request: string, start?: GameSpec) {
    if (Project.exists(dir)) throw Error("There is a project in " + dir);
    mkdirSync(join(dir, "versions"), { recursive: true, mode: 0o700 });
    const p = new Project(
      dir,
      filesOf(start ?? blank(request)),
      fresh(request),
    );
    p.store();
    return p;
  }
  static open(dir: string) {
    const read = (name: string) =>
      JSON.parse(readFileSync(join(dir, name), "utf8"));
    return new Project(dir, new Map(read("files.json")), {
      ...fresh(""),
      ...read("book.json"),
    });
  }
  /**
   * All that is needed to go on with this game on another machine, another day:
   * the files, the notebook and the last version that passed. No conversation
   * and no pictures.
   */
  pack(): string {
    const { best, book } = this;
    return JSON.stringify({
      format: 1,
      files: [...this.files],
      book: { ...book, versions: best ? [best] : [] },
      ...(best ? { best: [...this.filesAt(best.n)] } : {}),
    });
  }
  /** Opens what `pack` made, with a new wish of the customer. */
  static unpack(dir: string, packed: string, wish: string) {
    if (Project.exists(dir)) throw Error("There is a project in " + dir);
    const { files, book, best } = Packed.parse(JSON.parse(packed));
    mkdirSync(join(dir, "versions"), { recursive: true, mode: 0o700 });
    const kept = book as unknown as Book;
    // The same order once more says nothing new: it goes on where it stopped.
    const again =
      kept.request === wish ||
      kept.wishes.includes(wish) ||
      kept.customer?.words.includes(wish);
    const p = new Project(dir, new Map(files), {
      ...fresh(kept.request),
      ...kept,
      wishes: again ? kept.wishes : [...kept.wishes, wish].slice(-20),
      ...(kept.customer && !again
        ? { customer: wished(kept.customer, wish) }
        : {}),
      ...(best && kept.versions.length
        ? {
            delivered: handed(kept.delivered, {
              version: kept.versions[0].n,
              digest: digestOf(new Map(best)),
              systems: named(best, "systems"),
              scenarios: named(best, "scenarios"),
            }),
          }
        : {}),
      acceptance: undefined,
      learnedAt: undefined,
      seen: {},
      reviews: 0,
      state: "paused",
      // What was let through once is not the business of a small wish. A game
      // that was never finished still owes everything it promised.
      parts: (kept.parts ?? []).map((p) =>
        p.state === "there" || kept.state !== "finished"
          ? p
          : { ...p, state: "accepted" as const },
      ),
    });
    const [v] = kept.versions;
    if (v && best) p.keep(`versions/${v.n}.json`, best);
    else p.book.versions = [];
    p.note("wish", again ? "Go on with the same order" : wish);
    p.store();
    return p;
  }
  /** Whole or not at all: a machine may go down in the middle. */
  private keep(name: string, value: unknown) {
    const to = join(this.dir, name);
    writeFileSync(to + ".new", JSON.stringify(value), { mode: 0o600 });
    renameSync(to + ".new", to);
  }
  store() {
    this.keep("files.json", [...this.files]);
    this.keep("book.json", this.book);
  }
  get digest() {
    return digestOf(this.files);
  }
  note(kind: string, line: string) {
    const entry = {
      at: this.book.turns,
      kind,
      text: line.slice(0, 1200),
    };
    this.book.log.push(entry);
    // The book holds what still matters, the file everything.
    appendFileSync(join(this.dir, "log.jsonl"), JSON.stringify(entry) + "\n");
    if (this.book.log.length > 400)
      this.book.log.splice(0, this.book.log.length - 400);
  }
  version(
    why: string,
    green: boolean,
    scenarios: number,
    failed?: string[],
    proof?: Version["proof"],
  ) {
    const last = this.book.versions.at(-1);
    const { digest } = this;
    if (last?.digest === digest) {
      Object.assign(last, { green, scenarios, failed, proof });
      this.store();
      return last;
    }
    const one: Version = {
      n: (last?.n ?? 0) + 1,
      digest,
      why: why.slice(0, 300),
      green,
      scenarios,
      ...(failed?.length ? { failed } : {}),
      ...(proof ? { proof } : {}),
      at: new Date().toISOString(),
    };
    mkdirSync(join(this.dir, "versions"), { recursive: true });
    this.keep(`versions/${one.n}.json`, [...this.files]);
    this.book.versions.push(one);
    this.store();
    return one;
  }
  filesAt(n: number): Files {
    if (!this.book.versions.some((v) => v.n === n))
      throw Error("There is no version " + n);
    return new Map(
      JSON.parse(readFileSync(join(this.dir, `versions/${n}.json`), "utf8")),
    );
  }
  /** Decides what this game is, or changes it for a reason. */
  direct(direction: Direction, because?: string) {
    const { book } = this;
    if (book.direction && because) {
      (book.turnsTaken ??= []).push(because);
      this.note("decision", "The direction changed: " + because);
    }
    book.direction = direction;
    book.parts = partsOf(direction, book.parts);
    this.store();
  }
  /** The newest version on which every check passed. */
  get best() {
    return this.book.versions.findLast((v) => v.green);
  }
  /** Tasks whose needs are done, what is being worked on first. */
  ready() {
    const done = new Set(
      this.book.tasks
        .filter((t) => t.state === "done" || t.state === "dropped")
        .map((t) => t.id),
    );
    return this.book.tasks
      .filter(
        (t) =>
          t.state === "doing" ||
          (t.state === "open" && t.needs.every((n) => done.has(n))),
      )
      .sort(
        (a, b) => Number(b.state === "doing") - Number(a.state === "doing"),
      );
  }
}
