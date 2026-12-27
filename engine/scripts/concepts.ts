/**
 * Three concepts before anything is built:
 *
 *   npm run concepts -- ask <folder> "<idea>" --desk      reads at least six real games, then asks at most five questions
 *   npm run concepts -- answer <folder> "1b 2a 3=eigene Worte" --desk     later "verfolgung+ dunkel-", needs no model
 *   npm run concepts -- start <folder> --desk             three concepts from the talk in this folder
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
import { conceive, understand } from "../src/sentence.ts";
import {
  describe,
  fileOf,
  load,
  needsModel,
  pick,
  store,
} from "../src/session.ts";
import {
  groundFor,
  loadTalk,
  outlineFor,
  readAnswers,
  said,
  storeTalk,
  tellTalk,
} from "../src/talk.ts";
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
  'ask <Ordner> "<Idee>" | answer <Ordner> "1b 2a" | start <Ordner> ["<Idee>"] | pick <Ordner> "<Antwort>" | show <Ordner>';

async function main() {
  if (!target || !["ask", "answer", "start", "pick", "show"].includes(command))
    throw Error(usage);
  const folder = resolve(target);
  if (command === "show") return console.log(describe(load(folder)));
  const heard = loadTalk(folder);
  if (!text && !(command === "start" && heard)) throw Error(usage);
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
    if (command === "ask") {
      if (!ask) throw Error(needsModel);
      // The first answer comes with the next command, so nobody waits here.
      const made = await understand(text, ask, folder, { note, asks: true });
      console.log("\n" + tellTalk(made));
      return note(
        made.asking
          ? 'END Fragen gestellt. Weiter mit: answer <Ordner> "1b 2a ..."'
          : "END Keine Fragen ohne Recherche. Weiter mit start",
      );
    }
    if (command === "answer") {
      if (!heard?.asking) throw Error("In diesem Ordner wurde nichts gefragt");
      let next = readAnswers(heard, text);
      const about = heard.outline && said({ ...next, turned: {} });
      const before = heard.outline && said({ ...heard, turned: {} });
      if (!next.outline || String(about) !== String(before)) {
        if (!ask) throw Error(needsModel);
        const { outline: _, ...open } = next;
        // What the customer answered stays, even if the next step fails.
        storeTalk(folder, open);
        next = {
          ...open,
          outline: await outlineFor(open, groundFor(next)!, ask),
        };
      }
      storeTalk(folder, next);
      console.log("\n" + tellTalk(next));
      return note('END Gemerkt. Mit "+" oder "-" ändern oder weiter mit start');
    }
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
      if (v.ask && !heard) answers = await askBack(text, answers, 5);
      const session = await conceive(
        heard?.idea ?? text,
        ask,
        {
          answers,
          dir: join(skills, "studies"),
          ...(process.env.RISEBRICK_LOOK === "off"
            ? { get: () => Promise.reject(Error("switched off")) }
            : {}),
        },
        heard,
        false,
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
