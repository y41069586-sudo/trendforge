/**
 * Finds out whether src/imagine.ts invents better than one model asked once. The
 * same wish goes both ways, twice each, and a person reads the results without
 * knowing which is which. No machine gives marks here: a model that judges ideas
 * likes its own, so only the count of shared words is measured, and that says how
 * different two games are and never how good.
 *
 *   npm run inventing                       what would be asked, nothing starts
 *   npm run inventing -- --usd 10           all tasks kept back, needs a paid model
 *   npm run inventing -- --usd 10 --wait    the same for half the price, over night
 *   npm run inventing -- --usd 3 --wish "Make a multiplayer horror game"
 */
import { randomInt } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { Direction, imagine } from "./imagine.ts";
import { until } from "./research.ts";
import { overlap } from "./spark.ts";
import { trials } from "./trial.ts";

type Ask = (agent: string, data: unknown) => Promise<unknown>;
/** Everything the long way knows about answers, and none of its way of finding them. */
export const oneHead = (wish: string, ask: Ask) =>
  until<Direction>(
    (last) =>
      ask("one-head", {
        task: "Design the most original and best Roblox game you can for this wish. Avoid everything generic, think of several ideas first and take the strongest.",
        customer: [wish],
        ...last,
        schema: z.toJSONSchema(Direction, { io: "input" }),
      }),
    (answer) => {
      const parsed = Direction.safeParse(answer);
      return parsed.success
        ? { findings: [], value: parsed.data }
        : {
            findings: parsed.error.issues.map(
              (i) => i.path.join(".") + ": " + i.message,
            ),
          };
    },
  );
const page = (d: Direction) =>
  [
    d.idea,
    `What one does: ${d.joy}`,
    `The rule: ${d.rule}`,
    `With others: ${d.people}`,
    ...d.moments.map((m) => `- ${m.what}`),
    ...d.beings.map((b) => `- ${b.who}: ${b.rule}`),
    `One would say: "${d.tell}"`,
  ].join("\n");
const words = (d: Direction) => `${d.idea} ${d.joy} ${d.rule}`;
const between = (a: Direction, b: Direction) =>
  Math.round((1 - overlap(words(a), words(b))) * 100) / 100;

export async function compare(
  wishes: string[],
  o: {
    ask: Ask;
    dir: string;
    dice?: (max: number) => number;
    /** All wishes side by side. For batches, in which every wave takes long. */
    atOnce?: boolean;
  },
) {
  const dice = o.dice ?? ((max: number) => randomInt(max));
  if (existsSync(o.dir)) throw Error(`${o.dir} is there already`);
  mkdirSync(o.dir, { recursive: true });
  const pages: string[] = [
    "# Which game would you rather play?\n\nRead A and B of each pair and write down A, B or neither. Do not open key.json before.",
  ];
  const key: {
    wish: string;
    /** Which side came from src/imagine.ts. */
    imagined: "A" | "B";
    /** How far apart two customers with the same sentence end up, 0 to 1. */
    apart: { imagined: number; oneHead: number };
    /** What the person said. Filled in by hand. */
    chosen: null | "A" | "B" | "neither";
  }[] = [];
  const both = (wish: string, i: number) =>
    [1, 2].map((n) => async () => {
      const dir = join(o.dir, `${i + 1}-${n}`);
      mkdirSync(dir);
      const imagined = async () =>
        (await imagine({ wish: { said: [wish] }, ask: o.ask, dir, dice }))
          .direction;
      return o.atOnce
        ? Promise.all([imagined(), oneHead(wish, o.ask)])
        : ([await imagined(), await oneHead(wish, o.ask)] as const);
    });
  const running = o.atOnce
    ? wishes.map((w, i) => Promise.all(both(w, i).map((go) => go())))
    : [];
  // Whoever fails is heard when their turn comes, not before.
  for (const r of running) r.catch(() => {});
  for (const [i, wish] of wishes.entries()) {
    const long: Direction[] = [];
    const short: Direction[] = [];
    const [once, twice] = both(wish, i);
    for (const [l, s] of await (running[i] ??
      (async () => [await once(), await twice()])())) {
      long.push(l);
      short.push(s);
    }
    const first = dice(2) === 0;
    const [a, b] = first ? [long[0], short[0]] : [short[0], long[0]];
    pages.push(
      `## ${i + 1}. "${wish}"\n\n### A\n\n${page(a)}\n\n### B\n\n${page(b)}`,
    );
    key.push({
      wish,
      imagined: first ? "A" : "B",
      apart: {
        imagined: between(long[0], long[1]),
        oneHead: between(short[0], short[1]),
      },
      chosen: null,
    });
    // After every pair, so that a stop in the middle loses nothing that was paid.
    writeFileSync(join(o.dir, "blind.md"), pages.join("\n\n") + "\n");
    writeFileSync(join(o.dir, "key.json"), JSON.stringify(key, null, 2) + "\n");
  }
  return key;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { parseArgs } = await import("node:util");
  const { values } = parseArgs({
    options: {
      usd: { type: "string", default: "0" },
      wish: { type: "string" },
      out: { type: "string" },
      // Half the price, and it may take a day.
      wait: { type: "boolean", default: false },
    },
  });
  const wishes = values.wish
    ? [values.wish]
    : trials()
        .filter((t) => t.holdout)
        .map((t) => t.prompt);
  const usd = Number(values.usd);
  if (!usd) {
    for (const w of wishes) console.log(w);
    console.log(
      `\n${wishes.length} wishes, each invented twice in both ways. Nothing was started. With --usd <most in all> and a paid model it runs.`,
    );
  } else {
    const { anthropic } = await import("./llm.ts");
    const { meter } = await import("./meter.ts");
    const dir = values.out ?? join("out", "inventing", String(Date.now()));
    const books = dir + "-cost";
    mkdirSync(books, { recursive: true });
    const purse = meter(anthropic(), {
      dir: books,
      skills: books,
      budgetUsd: usd,
      maxTokens: 20_000_000,
      minutes: values.wait ? 48 * 60 : 240,
      patient: values.wait ? /./ : undefined,
    });
    const key = await compare(wishes, {
      ask: (agent, data) => purse.ask(agent, data),
      dir,
      atOnce: values.wait,
    });
    console.log(
      `${join(dir, "blind.md")} is for reading. $${purse.cost.usd.toFixed(2)}. Two customers with the same wish are apart by`,
      key.map((k) => k.apart),
    );
  }
}
