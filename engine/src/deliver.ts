/**
 * From the order of a customer to the game they get, made by the developer. The
 * engine around it reads real games, asks the customer, keeps the budget and
 * hands over the best version there is, with an honest word about what it is.
 */
import { lean, namesAGame } from "./lean.ts";
import { learn, meet, type Learned } from "./learned.ts";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { z } from "zod";
import { writeProject } from "./build.ts";
import { develop, type Ending } from "./developer.ts";
import { canSee, openEyes } from "./eyes.ts";
import { runGates } from "./gates.ts";
import { evidenceOf, technically } from "./acceptance.ts";
import { adjust, aPlayer, imagine, others, type Direction } from "./imagine.ts";
import { plan } from "./journey.ts";
import { knowhow } from "./knowhow.ts";
import type { Model } from "./llm.ts";
import { meter, spent, type Bank, type Bill } from "./meter.ts";
import { Request } from "./pipeline.ts";
import { Project, specOf } from "./project.ts";
import { readingOf, research } from "./research.ts";
import { overlooked } from "./overlooked.ts";
import type { Fetch } from "./study.ts";
import {
  agree,
  beginVision,
  criteriaOf,
  linesOf,
  tellVision,
  understandCustomer,
  type Show,
  type Vision,
} from "./vision.ts";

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
    /** Only for our own games: a customer neither pays for it nor is learned from. */
    learn?: boolean;
    /** The project lives here. If there is one already, the work goes on. */
    base: string;
    /** A project of an earlier order. The prompt is then a new wish for it. */
    packed?: string;
    /** Without it nothing is read outside. */
    look?: { get?: Fetch };
    /** The page of the customer. Without it nobody is asked and we decide. */
    show?: Show;
    onStage?: (stage: string, progress?: number) => void;
    onCost?: (cost: Cost) => void;
    /** Who allows every single request and writes down what it cost. */
    bank?: Bank;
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
    bank: o.bank,
    // It learns after the game is done, and only from our own ones.
    patient: o.learn ? /^learner$/ : undefined,
    onCost: (bill) => o.onCost?.(costOf(bill)),
  });
  const ask = (agent: string, data: unknown) => purse.ask(agent, data);
  let project: Project;
  if (goes) project = Project.open(dir);
  else if (o.packed) project = Project.unpack(dir, o.packed, asked.prompt);
  else project = Project.create(dir, asked.prompt);
  const { book } = project;
  // Everything before the first file. A small wish later needs none of it.
  const first = !book.versions.length && !book.turns;
  const over = (error: unknown) =>
    !purse.left() || /budget|exhausted|usage/i.test((error as Error).message);
  let stopped: string | undefined;
  if (first)
    try {
      await prepare();
    } catch (error) {
      if (!over(error)) throw error;
      // What was understood and invented until here is kept for the next order.
      stopped = (error as Error).message;
      project.note("stopped", stopped);
      project.store();
    }
  const wish = {
    said: book.customer
      ? linesOf(book.customer)
      : book.request.split("\n").filter(Boolean),
    known: book.research,
  };

  /**
   * Understands the customer, finds the idea, lets them read it, and thinks the
   * way through it to its end. Every step is kept, so whoever opens the project
   * after a restart goes on with the next one.
   */
  async function prepare() {
    book.customer ??= beginVision(book.request);
    const keep = (v: Vision) => {
      book.customer = v;
      book.request = v.words.join("\n\n");
      project.store();
    };
    const talk = {
      ask,
      show: o.show,
      keep,
      found: () => book.research,
      note: (text: string) => project.note("problem", text),
    };
    // Real games are read while the customer is asked, nobody waits for it.
    const reading =
      o.look && !book.research && (!lean() || namesAGame(asked.prompt))
        ? research([asked.prompt], ask, join(dir, "recherche"), {
            get: o.look.get,
          }).then(
            (f) => void (book.research = readingOf(f)),
            (error: Error) => {
              o.note?.("Recherche nicht vollständig: " + error.message);
              return over(error) ? error : undefined;
            },
          )
        : undefined;
    if (!book.direction && !book.customer.approved) {
      o.onStage?.("talk", 1);
      keep(await understandCustomer(book.customer, talk));
    }
    o.onStage?.("reference", 2);
    const failed = await reading;
    if (failed) throw failed;
    project.store();
    const wish = () => ({
      said: linesOf(book.customer!),
      known: book.research,
    });
    if (!book.direction)
      try {
        const {
          direction,
          worries,
          others: lost,
        } = await imagine({
          wish: wish(),
          ask,
          dir,
          note: (stage) => o.onStage?.(stage, 4),
          // Most of what there is belongs to the building.
          enough: () => purse.left() > 0.8,
        });
        book.worries = worries;
        book.passedOver = lost;
        o.onStage?.("talk", 5);
        const words = book.customer.words.length;
        const agreed = await agree(book.customer, book.draft ?? direction, {
          ...talk,
          revise: async (d: Direction, v) =>
            (book.draft = await adjust(d, {
              wish: wish(),
              objections: [
                ...v.words.slice(words),
                ...v.refused.map((r) => `Not this: ${r}`),
                ...Object.values(v.answers).flatMap((a) => a.own ?? []),
              ],
              ask,
            })),
        });
        delete book.draft;
        keep(agreed.vision);
        project.direct(agreed.direction);
        project.note("decision", "The idea: " + agreed.direction.idea);
        project.store();
      } catch (error) {
        if (over(error)) throw error;
        // Whoever builds decides it alone then, and finish asks for it.
        project.note(
          "problem",
          "Nobody found an idea: " + (error as Error).message,
        );
      }
    // What they said is held against the game at the end, nobody can drop it.
    for (const c of criteriaOf(book.customer))
      if (!book.criteria.some((x) => x.id === c.id)) book.criteria.push(c);
    const { direction, customer } = book;
    if (direction && !book.journey && purse.left() > 0.5)
      try {
        o.onStage?.("journey", 6);
        const { journey, walk } = await plan({
          said: linesOf(customer),
          customer: tellVision(customer),
          direction,
          parts: book.parts,
          walker: aPlayer(),
          known: [
            "first minute beginning of a game lobby or straight into it",
            "ending round over again reason to come back",
            "losing dying what happens next fair",
            "pace tension rest between moments",
          ]
            .flatMap((q) => knowhow(q, 3))
            .filter((b, i, all) => all.findIndex((x) => x.id === b.id) === i)
            .map(({ from, text }) => `${text} (${from})`),
          ask,
        });
        book.journey = journey;
        if (walk)
          project.note("observation", "Somebody walked the plan: " + walk.told);
        project.store();
      } catch (error) {
        if (over(error)) throw error;
        project.note(
          "problem",
          "Nobody wrote the way: " + (error as Error).message,
        );
      }
    if (direction && !book.overlooked && !lean() && purse.left() > 0.5)
      try {
        o.onStage?.("overlooked", 7);
        const found = await overlooked(
          {
            customer: tellVision(customer),
            direction,
            journey: book.journey,
          },
          ask,
        );
        book.overlooked = found.map((f, i) => ({
          ...f,
          id: `gap-${i + 1}`,
          state: "open",
        }));
        project.store();
      } catch (error) {
        if (over(error)) throw error;
        project.note(
          "problem",
          "Nobody looked for what is missing: " + (error as Error).message,
        );
      }
  }
  const ending: Ending = stopped
    ? { state: "paused", reason: stopped, turns: 0 }
    : await develop({
        model,
        project,
        meter: purse,
        // The customer's advocate and the reviewer still go through the game.
        ...(lean() ? { gaps: false as const } : {}),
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
  // What went wrong on the way may help the next game. It stays beside this one
  // until somebody has read it and takes it over (npm run learn).
  let learned: Learned[] = [];
  for (const w of book.wishes) meet(book, "wish", w);
  if (o.learn && book.met?.length && !book.learnedAt && purse.left() > 0.02)
    try {
      learned = await learn(
        {
          met: book.met,
          versions: book.versions.length,
          private: {
            texts: [
              book.request,
              ...book.wishes,
              ...(book.customer ? linesOf(book.customer) : []),
              ...(book.direction ? [book.direction.idea] : []),
            ],
            names: [
              ...(title ? [title] : []),
              ...book.parts.map((p) => p.id),
              ...[...project.files.keys()].map((f) =>
                f
                  .split("/")
                  .at(-1)!
                  .replace(/\.\w+$/, ""),
              ),
            ],
          },
        },
        ask,
      );
      book.learnedAt = project.digest;
      writeFileSync(
        join(dir, "learned.json"),
        JSON.stringify({ rows: learned, helped: book.helped ?? {} }, null, 2),
        { mode: 0o600 },
      );
    } catch (error) {
      // A game is not worse because nobody learned from it.
      project.note("learned", "nothing: " + (error as Error).message);
    }
  project.store();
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
    /** money: what was agreed is used up. stopped: we said stop, not they. */
    dry: ending.state === "finished" ? undefined : purse.dry(),
    place,
    pack,
    gates,
    issues,
    /** Wished for and not shown to be there yet. The customer goes on from here. */
    open: [
      ...book.criteria.filter((c) => !c.proof),
      // Stopped so early that nobody had written them down as criteria.
      ...(book.customer ? criteriaOf(book.customer) : []).filter(
        (c) => !book.criteria.some((x) => x.id === c.id),
      ),
    ].map((c) => c.what),
    versions: book.versions.length,
    turns: book.turns,
    reviews: book.reviews,
    /** Theirs, good, working: three answers, none stands for another. */
    acceptance: book.acceptance
      ? { ...book.acceptance, technical: technically(book, best?.digest ?? "") }
      : undefined,
    /** What the customer got to decide, and what only we assumed. */
    assumed: (book.customer?.items ?? [])
      .filter((i) => i.from === "assumed")
      .map((i) => i.what),
    evidence: evidenceOf(Boolean(model.fixture), seen),
    studio: "ungesehen" as const,
    publishable: false,
    cost: costOf(purse.cost),
    /** Which phase and which role the money went to. */
    spent: spent(purse.cost),
    learned: learned.length,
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
      learn: true,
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
