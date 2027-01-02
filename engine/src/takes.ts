/**
 * Three versions of the core action, tried before anything is drawn. A model
 * writes each as a small rule toy, the engine plays it with hands of different
 * skill and counts: does practice pay, does it answer at once, is the twentieth
 * time another one than the first. What falls through is no choice, among the
 * rest the director takes one and says why. Knows no genre and no single game.
 */
import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { z } from "zod";
import type { Concept } from "./concept.ts";
import { ENGINE_DIR } from "./gates.ts";

const run = promisify(execFile);
const line = (min: number, max: number) => z.string().trim().min(min).max(max);
export const Take = z.strictObject({
  name: line(3, 50),
  hands: line(20, 260).describe(
    "What the hands do from second to second, with which thing",
  ),
  answer: line(20, 260).describe(
    "What the world answers, how one sees and hears it",
  ),
  grows: line(20, 260).describe(
    "What is different the twentieth time, because the player got better or the world changed",
  ),
  other: line(15, 200).describe("What sets it apart from the other two"),
  code: z.string().min(300).max(9000),
});
export type Take = z.infer<typeof Take>;
export const Takes = z.strictObject({ takes: z.array(Take).length(3) });

const Round = z.object({
  score: z.number(),
  seconds: z.number(),
  silent: z.number(),
  answer: z.number().optional(),
  said: z
    .array(
      z.object({
        at: z.number(),
        what: z.string(),
        value: z.number().optional(),
      }),
    )
    .or(z.record(z.string(), z.never()).transform(() => [])),
});
const Played = z.array(z.object({ name: z.string(), rounds: z.array(Round) }));
export type Played = z.infer<typeof Played>;

export const bounds = {
  /** Seconds between the first press and the first answer. */
  answer: 0.6,
  /** Seconds in which a player with practice gets no answer at all. */
  silent: 7,
  /** Different courses in twenty tries. */
  courses: 10,
  /** How much more practice brings, measured against the span to a master. */
  practice: 0.12,
  /** What a beginner gets at least: whoever wins nothing at first leaves. */
  first: 0.1,
};
export type Numbers = {
  /** Mean result of each player, the master is 1 and doing nothing is 0. */
  skill: Record<string, number>;
  answer: number;
  silent: number;
  courses: number;
  /** Kinds of answers the game has. */
  kinds: string[];
  seconds: number;
};
const mean = (list: number[]) =>
  list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
const two = (v: number) => Math.round(v * 100) / 100;
export function count(played: Played): Numbers {
  const of = (name: string) => played.find((p) => p.name === name)!.rounds;
  const raw = Object.fromEntries(
    played.map((p) => [p.name, mean(p.rounds.map((r) => r.score))]),
  );
  const span = raw.master - raw.idle;
  const good = of("practised");
  // Two tries are the same when the same things happen in the same order.
  const course = (r: z.infer<typeof Round>) => {
    const out: string[] = [];
    for (const s of r.said)
      if (out.at(-1)?.split("*")[0] !== s.what) out.push(s.what);
    return out.slice(0, 14).join(" ") + " " + Math.round(r.seconds / 6);
  };
  return {
    skill: Object.fromEntries(
      Object.entries(raw).map(([k, v]) => [
        k,
        span > 1e-6 ? two((v - raw.idle) / span) : 0,
      ]),
    ),
    answer: two(Math.max(...good.map((r) => r.answer ?? 99))),
    silent: two(mean(good.map((r) => r.silent))),
    courses: new Set(good.map(course)).size,
    kinds: [
      ...new Set(
        played.flatMap((p) =>
          p.rounds.flatMap((r) => r.said.map((s) => s.what)),
        ),
      ),
    ],
    seconds: two(mean(good.map((r) => r.seconds))),
  };
}
/** What is wrong with the action itself, whatever it will look like. */
export function weakIn(n: Numbers): string[] {
  const { idle = 0, random = 0, beginner = 0, practised = 0 } = n.skill;
  const out: string[] = [];
  if (!n.skill.master || idle >= n.skill.master)
    out.push("Doing nothing brings as much as playing perfectly");
  else {
    if (random >= practised - 0.05)
      out.push(
        `Pressing at random brings ${random}, practice ${practised}. It does not matter what one does`,
      );
    if (practised - beginner < bounds.practice)
      out.push(
        `A beginner reaches ${beginner} of a master, somebody with practice ${practised}. Nobody gets better at it, so the twentieth time is like the first`,
      );
    if (beginner < Math.max(bounds.first, random))
      out.push(
        `A beginner reaches only ${beginner} of a master, pressing at random ${random}. The first tries have to work a little, otherwise people leave before they learn it: wider, slower or more forgiving at the start`,
      );
    if (beginner > 0.9)
      out.push("A beginner is as good as a master at once, nothing to learn");
  }
  if (n.answer > bounds.answer)
    out.push(
      `The first press is answered after ${n.answer} s, at most ${bounds.answer}`,
    );
  if (n.silent > bounds.silent)
    out.push(
      `${n.silent} s pass without any answer, at most ${bounds.silent}. Say what one hears or sees meanwhile`,
    );
  if (n.courses < bounds.courses)
    out.push(
      `Twenty tries run in only ${n.courses} different ways, ${bounds.courses} are needed. Let what happens depend on more than one thing`,
    );
  if (n.kinds.length < 4)
    out.push(
      `The world knows only ${n.kinds.length} answers (${n.kinds.join(", ")}), at least 4`,
    );
  return out;
}

export async function playTake(code: string, file: string): Promise<Played> {
  writeFileSync(file, JSON.stringify({ code }));
  const { stdout } = await run("lune", ["run", "scripts/takes.luau", file], {
    cwd: ENGINE_DIR,
    timeout: 60_000,
    maxBuffer: 1 << 26,
  });
  const mark = "RISEBRICK_TAKE ";
  const got = stdout.split("\n").find((l) => l.startsWith(mark));
  if (!got) throw Error("The take gave no result");
  return Played.parse(JSON.parse(got.slice(mark.length)));
}
export type Tried = { take: Take; numbers?: Numbers; weak: string[] };
export async function tryTakes(
  takes: Take[],
  dir: string,
  play = playTake,
): Promise<Tried[]> {
  mkdirSync(dir, { recursive: true });
  return Promise.all(
    takes.map(async (take, i): Promise<Tried> => {
      try {
        const numbers = count(
          await play(take.code, join(dir, `take-${i + 1}.json`)),
        );
        return { take, numbers, weak: weakIn(numbers) };
      } catch (error) {
        const said =
          (error as { stderr?: string }).stderr || (error as Error).message;
        return { take, weak: ["The toy breaks: " + said.trim().slice(0, 500)] };
      }
    }),
  );
}

const how = [
  "The code is one Luau module without require and without Roblox: return { start(seed) -> state, step(state, input, dt, say), best(state) -> input, score(state) -> number, over(state) -> boolean }. Available: math, table, string.format, ipairs, pairs, type, assert.",
  "input is { x = -1..1, y = -1..1, act = boolean }, what a stick and one button give. step runs 30 times a second. A try lasts 15 to 60 seconds, over ends it.",
  "say(event, value?) is every answer of the world somebody sees or hears, one short word each. Say it at the moment it happens: 'grip', 'row', 'near', 'caught'. A held button answers again and again, not once.",
  "best returns what a perfect player would press in this very moment. Beginners play the same later and less exactly, so timing, reading ahead and stopping in time have to matter.",
  "score is what the player wants: more is better, doing nothing brings the least.",
  "start(seed) makes every try a little different: where danger stands, how fast it is, what comes next. Only calculate with the seed, math.random is not repeatable.",
  "Three versions, three different things for the hands: not one with other numbers. One may be bold.",
  "Only what the core action needs. No shop, no story, no levels.",
];
export async function chooseTake(o: {
  concept: Concept;
  said: string[];
  sheet?: unknown;
  dir: string;
  ask: (agent: "tinker" | "director", data: unknown) => Promise<unknown>;
  play?: typeof playTake;
}): Promise<{ tried: Tried[]; chosen?: Take; because: string }> {
  let last: { answer: unknown; findings: string[] } | undefined;
  let tried: Tried[] = [];
  for (let i = 0; i < 3; i++) {
    const answer = await o.ask("tinker", {
      task: last
        ? "Correct the versions the findings name. Return all three."
        : "Invent three versions of the core action of this game and write each as a small toy one can play without pictures. The engine lets five players of different skill try them, then the best one is built.",
      customer: o.said,
      core: o.concept.core,
      special: o.concept.special,
      ...(o.concept.law ? { law: o.concept.law.rule } : {}),
      feeling: o.concept.mood,
      rules: how,
      ...(last ?? {}),
      schema: z.toJSONSchema(Takes, { io: "input" }),
    });
    const parsed = Takes.safeParse(answer);
    if (!parsed.success) {
      last = {
        answer,
        findings: parsed.error.issues
          .slice(0, 8)
          .map((x) => x.path.join(".") + ": " + x.message),
      };
      continue;
    }
    tried = await tryTakes(
      parsed.data.takes,
      join(o.dir, String(i + 1)),
      o.play,
    );
    if (tried.filter((t) => !t.weak.length).length >= 2) break;
    last = {
      answer,
      findings: tried.flatMap((t, n) =>
        t.weak.map((w) => `Version ${n + 1} (${t.take.name}): ${w}`),
      ),
    };
  }
  const standing = tried.filter((t) => !t.weak.length);
  if (!standing.length)
    return {
      tried,
      because: "None of the versions is fun on its own numbers",
    };
  const Choice = z.strictObject({
    take: z.enum(standing.map((t) => t.take.name) as [string, ...string[]]),
    because: line(30, 500),
  });
  const { data } = Choice.safeParse(
    await o.ask("director", {
      task: "These versions of the core action were played. Take the one whose feeling is closest to what the customer wants and that still surprises the twentieth time. The numbers say what is true, not what is fun.",
      customer: o.said,
      feels: o.concept.core.feels,
      special: o.concept.special,
      ...(o.concept.law ? { law: o.concept.law.rule } : {}),
      versions: standing.map(({ take: { code: _, ...t }, numbers }) => ({
        ...t,
        numbers,
      })),
      schema: z.toJSONSchema(Choice),
    }),
  );
  const best =
    standing.find((t) => t.take.name === data?.take) ??
    // Nobody chose: the one in which practice pays most.
    standing.sort(
      (a, b) =>
        b.numbers!.skill.practised -
        b.numbers!.skill.beginner -
        (a.numbers!.skill.practised - a.numbers!.skill.beginner),
    )[0];
  return {
    tried,
    chosen: best.take,
    because: data?.because ?? "Practice pays most in this one",
  };
}
/** What whoever plans and writes the game gets to know about it. */
export const provenOf = (take: Take) => ({
  use: "The core action was tried in three versions, this one is built. Take over what the hands do, the rules and the values of code. Everything else is look, sound and place.",
  ...take,
});

export const tellNumbers = (n: Numbers) =>
  `a beginner reaches ${n.skill.beginner} of a master, practice ${n.skill.practised}, twenty tries ran in ${n.courses} ways, first answer after ${n.answer} s`;
