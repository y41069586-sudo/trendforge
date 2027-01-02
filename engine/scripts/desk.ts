/**
 * Lets a person or an assistant answer the questions of the engine through
 * files, so a full model build can be tried without an API key:
 *
 *   npm run desk -- start <folder> "<idea>"     runs the build, keep it open
 *   npm run desk -- start <folder> <concepts> 2 builds concept 2 of a session
 *   npm run desk -- start <folder> <concepts> 2 --core        only its core
 *   npm run desk -- start <folder> <concepts> 2 --on <core>   the rest around an approved core
 *   npm run desk -- next <folder>               prints the next open question
 *   npm run desk -- next <folder> answer.json   answers it, prints the next one
 *
 * An answer is {"final": …} or {"tools": [{"name", "input"}]}. The engine checks
 * it exactly like the answer of a paid model. Nothing here uses a paid API.
 */
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { coreOf } from "../src/core.ts";
import { type Model, type Turn, sizeOf } from "../src/llm.ts";
import { buildSentence } from "../src/sentence.ts";
import { chosenOf, fileOf, load, type Session } from "../src/session.ts";

const tokens = (text: string) => Math.ceil(Buffer.byteLength(text) / 3.6);
/** Readers must never see half a file. */
function put(file: string, text: string) {
  writeFileSync(file + ".part", text);
  renameSync(file + ".part", file);
}
type Answer = { final?: unknown; tools?: { name: string; input: unknown }[] };
function parse(text: string): Answer {
  const answer = JSON.parse(text) as Answer | null;
  if (!answer || (!("final" in answer) && !Array.isArray(answer.tools)))
    throw Error('Expected {"final": …} or {"tools": [{"name", "input"}]}');
  return answer;
}

export function desk(folder: string, note: (line: string) => void): Model {
  return {
    name: "answered-through-files",
    protocol: "messages",
    reserve(text: string) {
      const input = Buffer.byteLength(text) + 4096;
      if (input > sizeOf(JSON.parse(text) as Turn).context)
        throw Error("Context limit");
      return { tokens: input + 40000, usd: 0 };
    },
    async complete(text: string, signal: AbortSignal) {
      const { system, messages, tools } = JSON.parse(text) as Turn;
      const first = String(messages[0].content);
      const agent = (JSON.parse(first) as { agent: string }).agent;
      // A build that goes on has a new folder, its questions are the same ones.
      const same = createHash("sha256").update(
        first.replace(
          /-[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}|(?<=fitting\/)\d{13}/g,
          "",
        ),
      );
      // An answer belongs to the pictures it was given for, not to their names.
      for (const [path] of first.matchAll(/\/[^"\\]+\.(?:png|jpe?g)(?=")/g))
        if (existsSync(path)) same.update(readFileSync(path));
      const id = same.digest("hex").slice(0, 6);
      const talk = `${agent.replace(/[^\w-]/g, "_")}-${id}`;
      const n = (messages.length + 1) / 2;
      const last = messages.at(-1)!.content;
      mkdirSync(join(folder, talk), { recursive: true });
      put(
        join(folder, talk, `${n}.request.json`),
        JSON.stringify(
          n === 1
            ? { system, tools, message: JSON.parse(first) }
            : { tool_results: last },
          null,
          1,
        ),
      );
      note(`question ${talk} ${n}`);
      const file = join(folder, talk, `${n}.answer.json`);
      while (!existsSync(file)) {
        signal.throwIfAborted();
        await sleep(300);
      }
      const answer = parse(readFileSync(file, "utf8"));
      const content = answer.tools
        ? answer.tools.map((tool, i) => ({
            type: "tool_use" as const,
            id: `${talk}-${n}-${i}`,
            name: tool.name,
            input: tool.input,
          }))
        : [{ type: "text" as const, text: JSON.stringify(answer.final) }];
      return {
        text: answer.tools ? "" : JSON.stringify(answer.final),
        content,
        stop: answer.tools ? "tool_use" : "end_turn",
        input: tokens(text),
        output: tokens(JSON.stringify(content)),
        usd: 0,
      };
    },
  } as Model;
}

/** The newest question nobody has answered yet. */
export function open(folder: string) {
  if (!existsSync(folder)) return undefined;
  return readdirSync(folder)
    .flatMap((talk) =>
      readdirSync(join(folder, talk))
        .filter((name) => /^\d+\.request\.json$/.test(name))
        .map((name) => join(folder, talk, name)),
    )
    .filter((file) => !existsSync(file.replace(".request.", ".answer.")))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
}
export function answer(folder: string, text: string) {
  const question = open(folder);
  if (!question) throw Error("There is no open question");
  parse(text);
  put(question.replace(".request.", ".answer."), text);
}

/** The concepts this folder already agreed on for the same sentence. */
export function agreed(base: string, idea: string): Session | undefined {
  const folder = join(base, "concepts");
  if (!existsSync(folder)) return undefined;
  return readdirSync(folder)
    .sort()
    .reverse()
    .map((name) => join(folder, name))
    .filter((dir) => existsSync(fileOf(dir)))
    .map((dir) => load(dir))
    .find((s) => s.idea === idea && s.chosen !== undefined);
}

async function main(args: string[]) {
  const { values: v, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      core: { type: "boolean" },
      on: { type: "string" },
      // What the customer wants to see, apart from what they want to play.
      looks: { type: "string" },
    },
  });
  const [command, target, extra, number] = positionals;
  if (!target || !["start", "next"].includes(command))
    throw Error('Use: start <folder> "<idea>" or next <folder> [answer.json]');
  const base = resolve(target);
  const box = join(base, "questions");
  const log = join(base, "events.log");
  if (command === "start") {
    if (!extra) throw Error("Which game should be built?");
    if ((v.core || v.on) && !number)
      throw Error("A core belongs to a chosen concept");
    // An interrupted build goes on: what was answered is not asked again.
    if (
      existsSync(log) &&
      /^END (?!failed)/.test(
        readFileSync(log, "utf8").trim().split("\n").at(-1)!,
      )
    )
      throw Error("This folder was used before");
    const chosen = number ? chosenOf(resolve(extra), number) : undefined;
    mkdirSync(box, { recursive: true });
    // What this build learned before it stopped is learned again from the same
    // answers. Known from the start it would change the first questions.
    const learned = join(base, "skills", "abilities");
    if (existsSync(log) && existsSync(learned))
      renameSync(learned, `${learned}-${Date.now()}`);
    const note = (line: string) => {
      appendFileSync(log, line + "\n");
      console.log(line);
    };
    try {
      const { dir, report } = await buildSentence(
        {
          prompt: chosen?.prompt ?? extra,
          maxTokens: 2_000_000,
          maxHours: 6,
          repairs: 3,
        },
        {
          base,
          model: desk(box, note),
          specialists: true,
          ...(chosen
            ? {
                concept: chosen.concept,
                found: chosen.found,
                sense: chosen.sense,
              }
            : { look: {}, session: agreed(base, extra) }),
          ...(v.looks ? { looks: v.looks } : {}),
          ...(v.core ? { stage: "core" as const } : {}),
          ...(v.on ? { core: coreOf(resolve(v.on)) } : {}),
          onStage: (stage) => note(`stage ${stage}`),
        },
      );
      note(
        `END ${report.status}${report.ready ? "" : " as a draft, " + (report.look ?? "not finished")} ${dir}`,
      );
    } catch (error) {
      note(`END failed: ${(error as Error).message}`);
      process.exitCode = 1;
    }
    return;
  }
  if (extra) answer(box, readFileSync(extra, "utf8"));
  const until = Date.now() + 90_000;
  for (;;) {
    const question = open(box);
    if (question)
      return console.log(`${question}\n${readFileSync(question, "utf8")}`);
    const line = existsSync(log)
      ? readFileSync(log, "utf8").trim().split("\n").at(-1)!
      : "not started";
    if (line.startsWith("END ")) return console.log(line);
    if (Date.now() > until)
      return console.log(`Still working (${line}). Call this again.`);
    await sleep(300);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  await main(process.argv.slice(2));
