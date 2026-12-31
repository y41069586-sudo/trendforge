/**
 * From the order of a customer to the game they get, made by the developer. The
 * engine around it reads real games, asks the customer, keeps the budget and
 * hands over the best version there is, with an honest word about what it is.
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { z } from "zod";
import { writeProject } from "./build.ts";
import { develop } from "./developer.ts";
import { canSee, openEyes } from "./eyes.ts";
import { runGates } from "./gates.ts";
import { imagine, others } from "./imagine.ts";
import type { Model } from "./llm.ts";
import { meter, type Bill } from "./meter.ts";
import { Request } from "./pipeline.ts";
import { Project, specOf } from "./project.ts";
import { readingOf, research } from "./research.ts";
import { understand, type Reply } from "./sentence.ts";
import type { Fetch } from "./study.ts";
import { said, type Talk } from "./talk.ts";

export type Cost = {
  usd: number;
  unconfirmedUsd: number;
  inputTokens: number;
  outputTokens: number;
};
const costOf = (b: Bill): Cost => ({
  usd: b.usd,
  unconfirmedUsd: b.unconfirmedUsd,
  inputTokens: b.input,
  outputTokens: b.output,
});
/** How far it is, for the bar of the customer. Nobody knows the end before it is there. */
export function progressOf({ book }: Project): number {
  const share = (all: unknown[], done: unknown[]) =>
    all.length ? done.length / all.length : 0;
  const criteria = share(
    book.criteria,
    book.criteria.filter((c) => c.proof),
  );
  const tasks = book.tasks.filter((t) => t.state !== "dropped");
  const done = share(
    tasks,
    tasks.filter((t) => t.state === "done"),
  );
  // An idea that is built and has not arrived is not nearly done.
  const arrived = share(
    book.parts,
    book.parts.filter((p) => p.state === "there" || p.state === "accepted"),
  );
  const plays = book.versions.some((v) => v.green) ? 1 : 0;
  return Math.round(8 + 30 * criteria + 20 * done + 22 * arrived + 15 * plays);
}

export async function deliver(
  input: z.input<typeof Request>,
  o: {
    model: Model;
    /** The project lives here. If there is one already, the work goes on. */
    base: string;
    /** A project of an earlier order. The prompt is then a new wish for it. */
    packed?: string;
    /** Without it nothing is read outside. */
    look?: { get?: Fetch };
    reply?: Reply;
    onStage?: (stage: string, progress?: number) => void;
    onCost?: (cost: Cost) => void;
    note?: (text: string) => void;
    /** Ends after so many turns, for trying things out. */
    turns?: number;
  },
) {
  const asked = Request.parse(input);
  const { model, base } = o;
  if (!model.fixture) await openEyes();
  const dir = join(base, "project");
  const goes = Project.exists(dir);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const skills = join(base, "skills");
  const purse = meter(model, {
    dir,
    skills,
    budgetUsd: asked.budgetUsd,
    maxTokens: asked.maxTokens,
    minutes: asked.maxHours * 60,
    resume: true,
    onCost: (bill) => o.onCost?.(costOf(bill)),
  });
  const ask = (agent: string, data: unknown) => purse.ask(agent, data);
  let project: Project;
  let talk: Talk | undefined;
  if (goes) project = Project.open(dir);
  else if (o.packed) project = Project.unpack(dir, o.packed, asked.prompt);
  else {
    o.onStage?.("reference", 2);
    // Reads games of this kind and asks the customer what only they can say.
    talk = o.look
      ? await understand(asked.prompt, ask, dir, {
          get: o.look.get,
          reply: o.reply,
          note: o.note,
        })
      : undefined;
    project = Project.create(
      dir,
      (talk ? said(talk).join("\n") : asked.prompt).slice(0, 8000),
    );
    if (talk?.findings) project.book.research = readingOf(talk.findings);
    project.store();
  }
  const { book: started } = project;
  const wish = {
    said: started.request.split("\n").filter(Boolean),
    known: started.research,
  };
  // The idea comes before the first file. A small wish later does not need one.
  if (!started.direction && !started.wishes.length && !started.versions.length)
    try {
      const {
        direction,
        worries,
        others: lost,
      } = await imagine({
        wish,
        ask,
        dir,
        note: (stage) => o.onStage?.(stage, 4),
        // Most of what there is belongs to the building.
        enough: () => purse.left() > 0.8,
      });
      started.worries = worries;
      started.passedOver = lost;
      project.direct(direction);
      project.note("decision", "The idea: " + direction.idea);
      project.store();
    } catch (error) {
      if (
        !purse.left() ||
        /budget|exhausted|usage/i.test((error as Error).message)
      )
        throw error;
      // Whoever builds decides it alone then, and finish asks for it.
      project.note(
        "problem",
        "Nobody found an idea: " + (error as Error).message,
      );
    }
  const ending = await develop({
    model,
    project,
    meter: purse,
    turns: o.turns,
    note: (what) => o.onStage?.(what, progressOf(project)),
    helpers: {
      ideas: (about) => {
        const d = project.book.direction;
        return others(about, {
          wish,
          ask,
          ...(d ? { game: `${d.idea} ${d.rule} ${d.voice}` } : {}),
        });
      },
      ...(o.look
        ? {
            games: async (about: string) =>
              readingOf(
                await research([about], ask, join(dir, "recherche"), {
                  get: o.look!.get,
                }),
              ),
          }
        : {}),
    },
  });

  // The customer gets the newest version in which everything passes, checked once more.
  o.onStage?.("delivery", 97);
  const { book } = project;
  const best = project.best;
  const id = `${new Date().toISOString().slice(0, 10)}-${project.digest.slice(0, 12)}`;
  const issues: { text: string }[] = [];
  let gates: ReturnType<typeof runGates> = [];
  let place: string | undefined;
  let title: string | undefined;
  if (best)
    try {
      const spec = specOf(project.filesAt(best.n));
      const built = writeProject(spec, join(dir, "delivery"));
      gates = runGates(built);
      title = spec.meta.title;
      if (gates.every((g) => g.ok)) {
        place = join(dir, "game.rbxlx");
        copyFileSync(built.placeFile, place);
      } else
        issues.push(
          ...gates
            .filter((g) => !g.ok)
            .map((g) => ({ text: g.gate + ": " + g.findings.join(" ") })),
        );
    } catch (error) {
      issues.push({ text: (error as Error).message });
    }
  else issues.push({ text: "No version of this game passed the checks" });
  if (ending.reason) issues.push({ text: ending.reason });
  const finished = ending.state === "finished" && Boolean(place);
  const seen = Boolean(book.seen.pictures) || (finished && canSee());
  const flaws = [
    ...book.criteria.filter((c) => !c.proof).map((c) => c.what),
    ...book.problems
      .filter((p) => p.state === "open" && p.weight === "blocking")
      .map((p) => p.what),
    // What was let through although nobody was convinced is said here too.
    ...book.parts
      .filter((p) => p.state !== "there")
      .map((p) =>
        p.state === "open"
          ? `Nobody saw this in the game: ${p.what}`
          : `Weaker than meant: ${p.what}`,
      ),
  ];
  const pack = join(dir, "pack.json");
  writeFileSync(pack, project.pack(), { mode: 0o600 });
  const report = {
    id,
    title,
    builder: "developer" as const,
    status: place ? ("local-pass" as const) : ("failed" as const),
    /** Whether a customer may get it as finished. Otherwise it is a draft. */
    ready: finished && seen,
    look: !seen
      ? ("unseen" as const)
      : finished
        ? ("good" as const)
        : ("flawed" as const),
    flaws,
    idea: book.direction?.idea,
    parts: {
      all: book.parts.length,
      there: book.parts.filter((p) => p.state === "there").length,
      looks: book.parts.reduce((n, p) => n + p.looks, 0),
    },
    state: ending.state,
    reason: ending.reason,
    place,
    pack,
    gates,
    issues,
    versions: book.versions.length,
    turns: book.turns,
    reviews: book.reviews,
    studio: "ungesehen" as const,
    publishable: false,
    cost: costOf(purse.cost),
  };
  writeFileSync(join(dir, "report.json"), JSON.stringify(report, null, 2));
  return { dir, report, project };
}

/** On this machine: node src/deliver.ts <folder> "<sentence>" [--usd 20] [--wish "…"] */
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { parseArgs } = await import("node:util");
  const { anthropic } = await import("./llm.ts");
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      usd: { type: "string", default: "0" },
      hours: { type: "string", default: "4" },
      tokens: { type: "string", default: "5000000" },
      wish: { type: "string" },
    },
  });
  const [base, sentence] = positionals;
  const old = values.wish && join(base, "project");
  if (!base || !(sentence || old))
    throw Error('Usage: node src/deliver.ts <folder> "<sentence>" --usd 20');
  if (old && Project.exists(old)) {
    const project = Project.open(old);
    project.book.wishes.push(values.wish!);
    project.store();
  }
  const { report } = await deliver(
    {
      prompt: sentence ?? values.wish!,
      budgetUsd: Number(values.usd),
      maxHours: Number(values.hours),
      maxTokens: Number(values.tokens),
    },
    {
      model: anthropic(),
      base,
      look: {},
      onStage: (s, p) => console.log(`${p ?? ""} % ${s}`),
    },
  );
  const { gates, ...short } = report;
  console.log({ ...short, passed: gates.filter((g) => g.ok).length });
  if (existsSync(join(base, "project/book.json")))
    console.log(
      JSON.parse(readFileSync(join(base, "project/book.json"), "utf8"))
        .direction,
    );
}
