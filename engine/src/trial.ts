/**
 * Measures the developer, not a game: the same way a customer's order goes, with
 * nothing but the prompt. What a person has to add by hand is a missing ability
 * of the engine and never part of a result.
 *
 *   node src/trial.ts                          what there is and what it may cost
 *   node src/trial.ts --only metal --usd 15    one task, needs a paid model
 *   node src/trial.ts --holdout --usd 15       the tasks kept back
 *   node src/trial.ts --only metal --arms A,E --usd 15 --most 30
 *                                              the same task in several ways, for comparing
 *
 * --most is the end for everything together. What could cost more does not start.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { readLearned } from "./learned.ts";
import { deliver } from "./deliver.ts";
import type { Model } from "./llm.ts";
import type { Project } from "./project.ts";

const Trial = z.strictObject({
  id: z.string().regex(/^[a-z][a-z-]+$/),
  holdout: z.literal(true).optional(),
  tests: z.array(z.string()).min(1),
  prompt: z.string().min(10).max(4000),
});
export type Trial = z.infer<typeof Trial>;
export const trials = (): Trial[] =>
  z
    .object({ tasks: z.array(Trial) })
    .parse(
      JSON.parse(
        readFileSync(
          new URL("../research/trials.json", import.meta.url),
          "utf8",
        ),
      ),
    ).tasks;

/**
 * One order built in different ways. Between two arms only what stands here is
 * different, so the difference in cost and quality has one cause. What the cache
 * saves needs no arm of its own: every bill holds what it would have been without.
 */
export const arms = {
  A: { what: "as before: one strong model, repeats are sent again", env: {} },
  B: { what: "A, and nothing is sent twice", env: { RISEBRICK_REPEAT: "off" } },
  C: { what: "A, and roles have their own model", env: { roles: true } },
  D: {
    what: "A without the building blocks, to see what reuse is worth",
    env: { RISEBRICK_LIBRARY: "off", RISEBRICK_LEARNED: "off" },
  },
  L: {
    what: "A, but every building block stands in the rules, none is looked up",
    env: { RISEBRICK_SHELF: "list" },
  },
  P: {
    what: "A, but only what the search picks for the order is shown",
    env: { RISEBRICK_SHELF: "pick" },
  },
  E: {
    what: "everything together, the way customers get it",
    env: { RISEBRICK_REPEAT: "off", roles: true },
  },
} as const;
export type Arm = keyof typeof arms;
/** Sets the machine up for one arm and puts it back afterwards. */
export async function inArm<T>(arm: Arm, work: () => Promise<T>): Promise<T> {
  const { roles, ...own } = arms[arm].env as Record<string, string | boolean>;
  const set: Record<string, string | undefined> = {
    RISEBRICK_REPEAT: "on",
    RISEBRICK_LIBRARY: undefined,
    RISEBRICK_LEARNED: process.env.RISEBRICK_LEARNED,
    RISEBRICK_SHELF: undefined,
    RISEBRICK_MODELS: roles ? process.env.RISEBRICK_MODELS : undefined,
    ...(own as Record<string, string>),
  };
  if (roles && !process.env.RISEBRICK_MODELS)
    throw Error(`Arm ${arm} needs RISEBRICK_MODELS, else it is no other way`);
  const before = Object.fromEntries(
    Object.keys(set).map((k) => [k, process.env[k]]),
  );
  const put = (all: Record<string, string | undefined>) => {
    for (const [k, v] of Object.entries(all))
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
  };
  put(set);
  try {
    return await work();
  } finally {
    put(before);
  }
}

/** What the files say about how much is new and how much came from the shelf. */
export function builtOf(files: Project["files"]) {
  let lines = 0,
    modules = 0,
    models = 0,
    scenarios = 0,
    library = 0;
  for (const [path, text] of files)
    if (path.endsWith(".luau")) {
      modules++;
      lines += text.split("\n").filter((l) => /^\s*[^\s-]/.test(l)).length;
    } else if (path.startsWith("models/")) models++;
    else if (path.startsWith("scenarios/")) scenarios++;
    else if (path.startsWith("systems/")) library++;
  return {
    lines,
    modules,
    models,
    scenarios,
    library,
  };
}

/** The state of the engine that made it. Results of two engines are not one. */
const engineNow = () => {
  const git = (...args: string[]) =>
    execFileSync("git", args, {
      cwd: fileURLToPath(new URL("..", import.meta.url)),
      encoding: "utf8",
    }).trim();
  try {
    return {
      commit: git("rev-parse", "--short", "HEAD"),
      changed:
        git("status", "--porcelain", "--", "src", "library", "research")
          .length > 0,
    };
  } catch {
    return { commit: "unknown", changed: true };
  }
};

export async function tryOut(
  trial: Trial,
  o: {
    model: Model;
    base: string;
    usd: number;
    hours?: number;
    look?: Parameters<typeof deliver>[1]["look"];
    arm?: Arm;
    note?: (text: string) => void;
  },
) {
  const began = Date.now();
  const base = join(o.base, trial.id);
  // A second go in the same folder would be a continuation and no measurement.
  if (existsSync(base)) throw Error(`${base} is there already`);
  mkdirSync(base, { recursive: true });
  const { report, project } = await deliver(
    {
      prompt: trial.prompt,
      budgetUsd: o.usd,
      maxTokens: 20_000_000,
      maxHours: o.hours ?? 6,
    },
    {
      model: o.model,
      base,
      look: o.look,
      onStage: (s) => o.note?.(s),
      // Learned from, a task that was kept back would measure nothing any more.
      learn: !trial.holdout,
    },
  );
  const { book } = project;
  const best = project.best;
  const files = best ? project.filesAt(best.n) : project.files;
  const result = {
    id: trial.id,
    holdout: trial.holdout ?? false,
    tests: trial.tests,
    /** A script proves the way. Only a real model is a measurement. */
    scripted: Boolean(o.model.fixture),
    model: o.model.fixture ? "script" : o.model.name,
    arm: o.arm ?? null,
    engine: engineNow(),
    /** Lessons of earlier builds it had. RISEBRICK_LEARNED=off measures without. */
    lessons: readLearned().length,
    state: report.state,
    reason: report.reason,
    ready: report.ready,
    look: report.look,
    checks: {
      passed: report.gates.filter((g) => g.ok).length,
      all: report.gates.length,
    },
    wishes: {
      proven: book.criteria.filter((c) => c.proof).length,
      all: book.criteria.length,
    },
    reviews: book.reviews,
    problems: {
      found: book.problems.length,
      solved: book.problems.filter((p) => p.state === "solved").length,
    },
    /** What was meant, and how much of it somebody else saw in the game. */
    idea: report.idea,
    parts: report.parts,
    versions: book.versions.length,
    turns: book.turns,
    built: builtOf(files),
    minutes: Math.round((Date.now() - began) / 6000) / 10,
    usd: report.cost.usd + report.cost.unconfirmedUsd,
    spent: report.spent,
    learned: report.learned,
    /** Nobody has played it. A person fills this in, never the engine. */
    human: null as null | { studio: boolean; rating: number; words: string },
  };
  writeFileSync(join(base, "trial.json"), JSON.stringify(result, null, 2));
  return result;
}
export type TrialResult = Awaited<ReturnType<typeof tryOut>>;

const mean = (all: number[]) =>
  all.length
    ? Math.round((all.reduce((a, b) => a + b, 0) / all.length) * 100) / 100
    : null;
/** One line for everything. Scripted runs never count. */
export function summary(all: TrialResult[]) {
  const real = all.filter((r) => !r.scripted);
  const of = (rows: TrialResult[]) => ({
    tasks: rows.length,
    finished: rows.filter((r) => r.ready).length,
    drafts: rows.filter((r) => !r.ready && r.checks.all > 0).length,
    wishesProven: mean(
      rows.map((r) => (r.wishes.all ? r.wishes.proven / r.wishes.all : 0)),
    ),
    ideaArrived: mean(
      rows.flatMap((r) => (r.parts?.all ? [r.parts.there / r.parts.all] : [])),
    ),
    ownLines: mean(rows.map((r) => r.built.lines)),
    minutes: mean(rows.map((r) => r.minutes)),
    usd: mean(rows.map((r) => r.usd)),
    ratedByPeople: rows.filter((r) => r.human).length,
    rating: mean(rows.flatMap((r) => (r.human ? [r.human.rating] : []))),
  });
  return {
    measured: real.length > 0,
    engines: [...new Set(real.map((r) => r.engine.commit))],
    open: of(real.filter((r) => !r.holdout)),
    holdout: of(real.filter((r) => r.holdout)),
    scripted: all.length - real.length,
  };
}

/**
 * The arms next to each other. A draft that nobody gets costs as much as a game,
 * so the price is everything spent for one that was finished. With few tasks a
 * difference is chance, and that is said instead of a winner.
 */
export function compare(all: TrialResult[]) {
  const real = all.filter((r) => !r.scripted && r.arm);
  const names = [...new Set(real.map((r) => r.arm as Arm))].sort();
  const sum = (rows: TrialResult[]) => rows.reduce((n, r) => n + r.usd, 0);
  const rows = names.map((arm) => {
    const mine = real.filter((r) => r.arm === arm);
    const ready = mine.filter((r) => r.ready).length;
    const usd = mine.map((r) => r.usd).sort((a, b) => a - b);
    return {
      arm,
      what: arms[arm].what,
      tasks: mine.length,
      finished: ready,
      usdPerFinished: ready
        ? Math.round((sum(mine) / ready) * 100) / 100
        : null,
      usd: { least: usd[0], most: usd.at(-1), mean: mean(usd) },
      wishesProven: mean(
        mine.map((r) => (r.wishes.all ? r.wishes.proven / r.wishes.all : 0)),
      ),
      ideaArrived: mean(
        mine.flatMap((r) =>
          r.parts?.all ? [r.parts.there / r.parts.all] : [],
        ),
      ),
      rating: mean(mine.flatMap((r) => (r.human ? [r.human.rating] : []))),
    };
  });
  // Only tasks that every arm had say anything about the arms.
  const shared = [...new Set(real.map((r) => r.id))].filter((id) =>
    names.every((arm) => real.some((r) => r.id === id && r.arm === arm)),
  );
  return {
    rows,
    shared: shared.length,
    cheaperThanA: Object.fromEntries(
      names.slice(names[0] === "A" ? 1 : names.length).map((arm) => {
        const of = (a: Arm, id: string) =>
          real.find((r) => r.id === id && r.arm === a)!.usd;
        return [arm, shared.filter((id) => of(arm, id) < of("A", id)).length];
      }),
    ),
    says:
      shared.length < 8
        ? "Too few tasks for a statement about the arms. These are single cases."
        : "Read it together with the blind verdicts of people. Cheaper and worse is no saving.",
  };
}

/** The games without a hint of how they were made. The key stays closed until somebody has judged. */
export function blindfold(base: string, all: TrialResult[]) {
  const to = join(base, "blind");
  const key: Record<string, string> = {};
  for (const id of new Set(all.map((r) => r.id))) {
    const mine = all
      .filter((r) => r.id === id && r.arm)
      .map((r) => ({ r, by: randomUUID() }))
      .sort((a, b) => (a.by < b.by ? -1 : 1));
    mine.forEach(({ r }, i) => {
      const from = join(base, r.arm!, id);
      const name = `${id}-${i + 1}`;
      key[name] = r.arm!;
      mkdirSync(join(to, name), { recursive: true });
      // An unfinished one is judged by its pictures, so it is not hidden.
      if (existsSync(join(from, "game.rbxlx")))
        copyFileSync(join(from, "game.rbxlx"), join(to, name, "game.rbxlx"));
      const album = join(from, "project/pictures");
      if (existsSync(album))
        for (const [n, f] of readdirSync(album).sort().slice(-4).entries())
          copyFileSync(join(album, f), join(to, name, `${n + 1}${extname(f)}`));
    });
  }
  writeFileSync(join(base, "blind-key.json"), JSON.stringify(key, null, 2));
  return Object.keys(key);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { parseArgs } = await import("node:util");
  const { values } = parseArgs({
    options: {
      only: { type: "string" },
      holdout: { type: "boolean", default: false },
      usd: { type: "string", default: "0" },
      out: { type: "string" },
      arms: { type: "string" },
      most: { type: "string" },
    },
  });
  const usd = Number(values.usd);
  const chosen = trials().filter((t) =>
    values.only ? t.id === values.only : Boolean(t.holdout) === values.holdout,
  );
  if (!chosen.length) throw Error("No such task");
  const ways = (values.arms?.split(",") ?? []) as Arm[];
  for (const a of ways) if (!(a in arms)) throw Error(`There is no arm ${a}`);
  const worst = usd * chosen.length * Math.max(1, ways.length);
  const most = Number(values.most ?? usd * chosen.length);
  if (worst > most)
    throw Error(
      `This may cost $${worst}, but --most is $${most}. Not started.`,
    );
  if (!usd) {
    for (const t of chosen) console.log(`${t.id.padEnd(14)} ${t.prompt}`);
    console.log(
      `\n${chosen.length} tasks. Nothing was started. With --usd <most per task> and a paid model they run.`,
    );
  } else {
    const { anthropic } = await import("./llm.ts");
    const base = values.out ?? join("out", "trials", String(Date.now()));
    const all: TrialResult[] = [];
    // Task by task and not arm by arm: whoever stops early has whole comparisons.
    for (const t of chosen)
      for (const arm of ways.length ? ways : [undefined]) {
        const go = () =>
          tryOut(t, {
            model: anthropic(),
            base: arm ? join(base, arm) : base,
            usd,
            arm,
            look: {},
            note: (s) => console.log(`${t.id} ${arm ?? ""}: ${s}`),
          });
        const r = arm ? await inArm(arm, go) : await go();
        all.push(r);
        console.log(
          `${t.id} ${arm ?? ""}: ${r.ready ? "finished" : "draft"}, $${r.usd}`,
        );
      }
    console.log(JSON.stringify(summary(all), null, 2));
    if (ways.length) {
      console.log(JSON.stringify(compare(all), null, 2));
      blindfold(base, all);
      console.log(`For a blind verdict: ${join(base, "blind")}`);
    }
  }
}
