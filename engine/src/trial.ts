/**
 * Measures the developer, not a game: the same way a customer's order goes, with
 * nothing but the prompt. What a person has to add by hand is a missing ability
 * of the engine and never part of a result.
 *
 *   node src/trial.ts                          what there is and what it may cost
 *   node src/trial.ts --only metal --usd 15    one task, needs a paid model
 *   node src/trial.ts --holdout --usd 15       the tasks kept back
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { parseArgs } = await import("node:util");
  const { values } = parseArgs({
    options: {
      only: { type: "string" },
      holdout: { type: "boolean", default: false },
      usd: { type: "string", default: "0" },
      out: { type: "string" },
    },
  });
  const usd = Number(values.usd);
  const chosen = trials().filter((t) =>
    values.only ? t.id === values.only : Boolean(t.holdout) === values.holdout,
  );
  if (!chosen.length) throw Error("No such task");
  if (!usd) {
    for (const t of chosen) console.log(`${t.id.padEnd(14)} ${t.prompt}`);
    console.log(
      `\n${chosen.length} tasks. Nothing was started. With --usd <most per task> and a paid model they run.`,
    );
  } else {
    const { anthropic } = await import("./llm.ts");
    const model = anthropic();
    const base = values.out ?? join("out", "trials", String(Date.now()));
    for (const t of chosen) {
      const r = await tryOut(t, {
        model,
        base,
        usd,
        look: {},
        note: (s) => console.log(`${t.id}: ${s}`),
      });
      console.log(`${t.id}: ${r.ready ? "finished" : "draft"}, $${r.usd}`);
    }
    const all = readdirSync(base).map(
      (d) =>
        JSON.parse(
          readFileSync(join(base, d, "trial.json"), "utf8"),
        ) as TrialResult,
    );
    console.log(JSON.stringify(summary(all), null, 2));
  }
}
