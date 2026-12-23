/**
 * Three concepts before anything is built:
 *
 *   npm run concepts -- start <folder> "<idea>" --desk    ask back with --ask, or --answers file
 *   npm run concepts -- pick <folder> "mische 1 und 3" --desk
 *   npm run concepts -- pick <folder> 2                   needs no model
 *   npm run concepts -- show <folder>
 *
 * With --desk the questions of the engine are answered through files:
 * npm run desk -- next <folder> [answer.json]. --paid uses the approved model.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { Ask } from "../src/concept.ts";
import type { Answers } from "../src/interview.ts";
import { anthropic } from "../src/llm.ts";
import { meter } from "../src/meter.ts";
import { prepare } from "../src/prepare.ts";
import {
  conceptFacts,
  describe,
  fileOf,
  load,
  needsModel,
  pick,
  round,
  store,
} from "../src/session.ts";
import { askBack } from "../src/terminal.ts";
import { desk } from "./desk.ts";

const { values: v, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    desk: { type: "boolean" },
    paid: { type: "boolean" },
    "budget-usd": { type: "string" },
    ask: { type: "boolean" },
    answers: { type: "string" },
  },
});
const [command, target, text] = positionals;
const usage =
  'start <Ordner> "<Idee>" | pick <Ordner> "<Antwort>" | show <Ordner>';

async function main() {
  if (!target || !["start", "pick", "show"].includes(command))
    throw Error(usage);
  const folder = resolve(target);
  if (command === "show") return console.log(describe(load(folder)));
  if (!text) throw Error(usage);
  const skills = fileURLToPath(new URL("../skills", import.meta.url));
  const note = (entry: string) => {
    mkdirSync(folder, { recursive: true });
    appendFileSync(join(folder, "events.log"), entry + "\n");
    console.log(entry);
  };
  const model = v.paid
    ? anthropic()
    : v.desk
      ? desk(join(folder, "questions"), note)
      : undefined;
  const ask: Ask | undefined = model
    ? (agent, data) => talk().ask(agent, data)
    : undefined;
  let counter: ReturnType<typeof meter> | undefined;
  const talk = () => {
    mkdirSync(folder, { recursive: true });
    return (counter ??= meter(model!, {
      dir: folder,
      skills,
      budgetUsd: Number(v["budget-usd"] ?? 0),
      maxTokens: 1_000_000,
      minutes: v.desk ? 360 : 30,
      onAsk: (agent) => note("stage " + agent),
    }));
  };
  try {
    if (command === "pick") {
      const session = await pick(load(folder), text, ask);
      store(folder, session);
    } else {
      if (existsSync(fileOf(folder)))
        throw Error("Dieser Ordner hat schon Konzepte. Weiter mit pick.");
      if (!ask) throw Error(needsModel);
      let answers = v.answers
        ? (JSON.parse(readFileSync(v.answers, "utf8")) as Answers)
        : undefined;
      // Five questions are a talk, twelve are a form.
      if (v.ask) answers = await askBack(text, answers, 5);
      const prepared = await prepare(text, {
        answers,
        dir: join(skills, "studies"),
        ...(process.env.RISEBRICK_LOOK === "off"
          ? { get: () => Promise.reject(Error("switched off")) }
          : {}),
      });
      if (prepared.notes.some((n) => n.startsWith("Roblox could not")))
        console.log(
          "Hinweis: Roblox war nicht erreichbar. Es zählt nur das Wissen aus den 500 angesehenen Spielen.",
        );
      const session = await round(
        {
          idea: text,
          ...(answers ? { answers } : {}),
          wish: {
            said: [prepared.asked || text],
            ...(prepared.reference ? { named: prepared.reference.title } : {}),
          },
          facts: conceptFacts(prepared),
          concepts: [],
          critiques: [],
          refused: [],
        },
        ask,
      );
      store(folder, session);
    }
    const { chosen, concepts } = load(folder);
    console.log("\n" + describe(load(folder)));
    note(
      chosen
        ? `END chosen ${chosen} ${concepts.find((c) => c.n === chosen)!.concept.title}`
        : `END ${concepts.length} concepts ${folder}`,
    );
  } catch (error) {
    if (existsSync(join(folder, "events.log")))
      note("END failed: " + (error as Error).message);
    throw error;
  }
}
try {
  await main();
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
