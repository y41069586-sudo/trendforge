/**
 * The talk about a finished game: the customer says what bothers them, a model
 * names the place and changes only that, and every change is a version one can
 * go back from. What the customer praised is held against every later change.
 *
 * The game stays in its folder: spec.json is version 1, game.json holds what
 * was said and changed since. A version is its list of edits, so it can be
 * built again at any time.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { z } from "zod";
import { verdictsFor } from "./bar.ts";
import {
  applyEdits,
  At,
  broken,
  Edit,
  Kept,
  normal,
  show,
  spell,
  valueAt,
  type Shown,
} from "./edits.ts";
import { shotsOf } from "./eyes.ts";
import { languageOf } from "./interview.ts";
import type { Trial } from "./invent.ts";
import { loadLibrary } from "./library.ts";
import { follow, measures, standsAt } from "./measures.ts";
import { sizeOfModel } from "./models.ts";
import { Goal, Numbers, reviewNumbers } from "./pace.ts";
import { roughThings } from "./detail.ts";
import { plainThings } from "./plain.ts";
import { isLittle } from "./who.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { craftForChange } from "./techniques.ts";
import { World } from "./world.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const Round = Numbers.pick({ repeat: true, slow: true, fast: true, why: true });
const Step = z.strictObject({
  title: line(3, 70).describe(
    "Name of this version, in the customer's language",
  ),
  say: line(15, 600).describe(
    "What the customer will notice, short sentences, no names from the code",
  ),
  edits: z.array(Edit).min(1),
  picture: z
    .string()
    .max(80)
    .optional()
    .describe(
      "Name from pictures that shows the difference best, taken before and after",
    ),
  goals: z
    .array(Goal)
    .max(4)
    .optional()
    .describe(
      "Only if players get something new to reach: rows that join numbers.goals",
    ),
  round: Round.optional().describe(
    "Only if this changes how long a round takes or what it brings: the new estimate and how you got it",
  ),
});
export type Step = z.infer<typeof Step>;
const keep = z
  .array(Kept)
  .max(6)
  .default([])
  .describe(
    "What the customer praised in this message, nothing they did not say",
  );
export const Reply = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("look"),
    at: z
      .array(At)
      .max(12)
      .default([])
      .describe("Addresses you want to read completely"),
    search: z
      .array(line(2, 80))
      .max(8)
      .default([])
      .describe(
        "Words to find in the code, answered with the lines around them",
      ),
  }),
  z.strictObject({ kind: z.literal("change"), ...Step.shape, keep }),
  z.strictObject({
    kind: z.literal("why"),
    say: line(10, 300),
    reasons: z
      .array(
        z.strictObject({
          because: line(15, 300).describe(
            "What in this game may cause the feeling",
          ),
          seen: z
            .array(z.union([z.string(), At]))
            .min(1)
            .max(4)
            .describe(
              "Names from measures or addresses in the game that show it",
            ),
          step: Step,
        }),
      )
      .min(2)
      .max(3),
    keep,
  }),
  z.strictObject({
    kind: z.literal("praise"),
    say: line(5, 300),
    keep: keep.unwrap().min(1),
  }),
  z.strictObject({
    kind: z.literal("ask"),
    kept: z
      .array(z.int())
      .min(1)
      .describe("Numbers from kept the wish would change"),
    say: line(10, 300).describe("What would change about it, as a question"),
  }),
  z.strictObject({
    kind: z.literal("cannot"),
    say: line(15, 400).describe(
      "Why this is not a small change, and what it would take",
    ),
  }),
]);
export type Reply = z.infer<typeof Reply>;

export type Version = {
  n: number;
  from?: number;
  /** The words of the customer. */
  wish?: string;
  title: string;
  say?: string;
  /** A game built anew on top of an approved one. Otherwise edits make it. */
  base?: string;
  edits?: Edit[];
  picture?: string;
  shown?: Shown[];
  checks?: { gates: number; scenarios: number };
  /** The table of a build. Later versions follow from it. */
  numbers?: Numbers;
  round?: Step["round"];
  goals?: Step["goals"];
  /** Fingerprint of the finished plan, proves that it is built the same again. */
  digest: string;
  /** What a look at the pictures found and this version changed. */
  looked?: { picture: string; seen: string; change: string }[];
  /** Where ten minutes of a stranger brought nothing new before this version. */
  played?: string[];
};
export type Game = {
  title: string;
  said: string[];
  language: "de" | "en";
  current: number;
  versions: Version[];
  kept: (Kept & { n: number; since: number; core?: true })[];
  /** What waits for an answer of the customer. */
  open?:
    | {
        kind: "why";
        wish: string;
        say: string;
        reasons: {
          because: string;
          seen: string[];
          step: Step;
          shown: Shown[];
          checks: Version["checks"];
        }[];
      }
    | { kind: "ask"; wish: string; say: string; kept: number[] };
};
export const digestOf = (spec: GameSpec) =>
  createHash("sha256").update(JSON.stringify(spec)).digest("hex").slice(0, 16);
const fileOf = (folder: string) => join(folder, "game.json");
const readJson = (file: string): unknown =>
  existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined;

/** Opens the folder of a build. The first time its spec.json becomes version 1. */
export function openGame(folder: string): Game {
  const known = readJson(fileOf(folder)) as Game | undefined;
  if (known) return known;
  const raw = readJson(join(folder, "spec.json"));
  if (!raw)
    throw Error("In diesem Ordner liegt kein fertiges Spiel: " + folder);
  const spec = parseSpec(raw);
  const numbers = Numbers.safeParse(
    (
      readJson(join(folder, "blueprint.json")) as
        | { numbers?: unknown }
        | undefined
    )?.numbers,
  );
  const said =
    spec.meta.source.kind === "prompt" ? [spec.meta.source.prompt] : [];
  return {
    title: spec.meta.title,
    said,
    language: languageOf(said[0] ?? spec.meta.pitch),
    current: 1,
    versions: [
      {
        n: 1,
        title: spec.meta.title,
        base: "spec.json",
        ...(numbers.success ? { numbers: numbers.data } : {}),
        digest: digestOf(spec),
      },
    ],
    kept: [],
  };
}
export function saveGame(folder: string, game: Game) {
  writeFileSync(fileOf(folder), JSON.stringify(game, null, 1) + "\n");
  writeFileSync(join(folder, "versions.md"), describeGame(game));
}
const version = (game: Game, n: number) => {
  const found = game.versions.find((v) => v.n === n);
  if (!found)
    throw Error(
      game.language === "de"
        ? `Version ${n} gibt es nicht, nur 1 bis ${game.versions.length}`
        : `There is no version ${n}, only 1 to ${game.versions.length}`,
    );
  return found;
};
type State = { spec: GameSpec; numbers?: Numbers };
/** The table after a change: what moved, what a round brings now, new goals. */
function numbersAfter(
  { spec, numbers }: State,
  after: GameSpec,
  step: Pick<Step, "round" | "goals">,
): Numbers | undefined {
  const moved = numbers && follow(numbers, spec, after);
  return (
    moved && {
      ...moved,
      ...step.round,
      goals: [...moved.goals, ...(step.goals ?? [])],
    }
  );
}
/** Builds the plan of a version again from its edits. */
export function stateOf(folder: string, game: Game, n = game.current): State {
  const v = version(game, n);
  if (v.base)
    return {
      spec: parseSpec(readJson(join(folder, basename(v.base)))),
      numbers: v.numbers,
    };
  const before = stateOf(folder, game, v.from!);
  const { spec } = applyEdits(before.spec, v.edits!);
  return { spec, numbers: numbersAfter(before, spec, v) };
}
export const specOf = (folder: string, game: Game, n = game.current) =>
  stateOf(folder, game, n).spec;
/** Whether a version is built exactly as it was checked. Going back works either way. */
export const isAsChecked = (folder: string, game: Game, n = game.current) =>
  digestOf(specOf(folder, game, n)) === version(game, n).digest;
/** The way from version 1 to this one. */
export function historyOf(game: Game, n = game.current): Version[] {
  const v = version(game, n);
  return v.from ? [...historyOf(game, v.from), v] : [v];
}

/** Goes back or to any version. Always works, and says what praised things it moves. */
export function goTo(
  folder: string,
  game: Game,
  n: number,
): { game: Game; moved: Kept[] } {
  const [now, then] = [specOf(folder, game), specOf(folder, game, n)];
  const { open: _, ...rest } = game;
  return {
    game: { ...rest, current: n },
    moved: game.kept.filter((k) => broken(k, now, then).length),
  };
}
export type Word =
  | { kind: "go"; n: number }
  | { kind: "pick"; n: number }
  | { kind: "yes" }
  | { kind: "no" }
  | { kind: "wish"; text: string };
/** Short answers need no model. */
export function readWord(words: string, game: Game): Word {
  const t = words
    .trim()
    .toLowerCase()
    .replace(/[.!]+$/, "");
  const to = t.match(
    /^(?:zur[uü]ck |back |go |geh )?(?:zu |auf |to )?version (\d+)$/,
  );
  if (to) return { kind: "go", n: Number(to[1]) };
  if (
    /^(?:(?:mach |bitte )*(?:das |es )?(?:wieder )?(?:r[uü]ckg[aä]ngig|zur[uü]ck)(?: machen| bitte)?|undo(?: (?:that|it))?|go back|doch nicht)$/.test(
      t,
    )
  ) {
    const { from } = version(game, game.current);
    if (!from)
      throw Error(
        game.language === "de"
          ? "Das ist schon die erste Version, davor gibt es nichts."
          : "This is the first version, there is nothing before it.",
      );
    return { kind: "go", n: from };
  }
  if (game.open?.kind === "why") {
    const n = t.match(/^(?:nummer |vorschlag |number |nimm |take )*(\d)$/);
    if (n && Number(n[1]) >= 1 && Number(n[1]) <= game.open.reasons.length)
      return { kind: "pick", n: Number(n[1]) };
  }
  if (game.open) {
    if (
      /^(?:ja|yes|ok(?:ay)?|mach(?: das)?|do it)(?:,? bitte| please)?$/.test(
        t,
      ) &&
      game.open.kind === "ask"
    )
      return { kind: "yes" };
    if (/^(?:nein|no|lass(?: es)?|keins?|none)(?:,? danke| thanks)?$/.test(t))
      return { kind: "no" };
  }
  return { kind: "wish", text: words.trim() };
}

const cut = (v: unknown, n: number): unknown =>
  typeof v === "string"
    ? v.length > n
      ? v.slice(0, n) + "…"
      : v
    : JSON.stringify(v ?? null).length > n * 4
      ? Array.isArray(v)
        ? `list of ${v.length}: ${JSON.stringify(v).slice(0, n * 2)}…`
        : `${Object.keys(v as object).length} entries: ${Object.keys(
            v as object,
          )
            .slice(0, 40)
            .join(", ")}`
      : v;
const fields = (o: object, n = 120) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, cut(v, n)]));
/** The whole game on a few pages. What is cut can be read with look. */
export function outline(spec: GameSpec) {
  const library = loadLibrary();
  const { rooms = [], site, ...rest } = spec.world ?? {};
  const seen = new Map<string, string>();
  return {
    meta: { ...spec.meta, source: undefined },
    design: spec.design,
    multiplayer: spec.multiplayer,
    systems: spec.systems.map((s) => ({
      id: s.id,
      does: library.get(s.id)?.summary.split(/(?<=\.) /)[0],
      config: fields(s.config),
      // Settings nobody made yet can be made as well.
      more: Object.keys(
        (library.get(s.id)?.config as object | undefined) ?? {},
      ).filter((k) => !(k in s.config)),
    })),
    monetization: spec.monetization,
    custom: spec.custom.map((m) => {
      const config = JSON.stringify(m.config ?? {});
      const twin = seen.get(config);
      seen.set(config, twin ?? m.name);
      return {
        name: m.name,
        side: m.side,
        purpose: m.purpose,
        lines: m.source.split("\n").length,
        functions: [
          ...m.source.matchAll(/^\s*(?:local )?function ([\w.:]+)/gm),
        ].map((f) => f[1]),
        config: twin
          ? `the same values as ${twin}, they change together`
          : fields(m.config ?? {}),
      };
    }),
    scenarios: (spec.scenarios ?? []).map((s) => s.name),
    world: spec.world && {
      ...fields(rest),
      rooms: rooms.map(({ area, ...r }) => ({
        ...fields(r),
        ...(area
          ? {
              area: {
                ...fields({ ...area, set: undefined }),
                set: (area.set ?? []).map((x) => x.model).join(", "),
              },
            }
          : {}),
      })),
      site: site && {
        ...fields({ ...site, models: undefined, zones: undefined }),
        zones: site.zones?.map((v) => fields(v, 60)),
        models: Object.fromEntries(
          Object.entries(site.models ?? {}).map(([k, m]) => {
            const { parts, wide, high, deep } = sizeOfModel(m);
            return [k, `${parts} parts, ${wide} x ${high} high x ${deep}`];
          }),
        ),
      },
    },
  };
}
/** What a look brings back. Long programs come as the lines that were searched. */
export function look(spec: GameSpec, ask: Extract<Reply, { kind: "look" }>) {
  const read: Record<string, unknown> = {};
  for (const at of ask.at) {
    const v = valueAt(spec, at);
    const s = typeof v === "string" ? v : JSON.stringify(v);
    read[spell(at)] =
      v === undefined
        ? "nothing stands there"
        : s.length > 30_000
          ? s.slice(0, 30_000) + " … too long, search for words in it"
          : v;
  }
  const found: Record<string, string[]> = {};
  for (const word of ask.search) {
    const hits: string[] = [];
    for (const m of spec.custom) {
      const lines = m.source.split("\n");
      let last = -1;
      lines.forEach((l, i) => {
        if (
          !l.toLowerCase().includes(word.toLowerCase()) ||
          i <= last ||
          hits.length >= 14
        )
          return;
        last = i + 9;
        hits.push(
          `${m.name} from line ${Math.max(1, i - 5)}:\n` +
            lines.slice(Math.max(0, i - 6), i + 10).join("\n"),
        );
      });
    }
    found[word] = hits.length ? hits : ["nowhere"];
  }
  return {
    ...(ask.at.length ? { read } : {}),
    ...(ask.search.length ? { found } : {}),
  };
}

const rules = [
  "The customer plays a finished game and says in their own words what bothers them. Name the one place that causes it and change only that. Everything else stays exactly as it is, the engine compares it.",
  "Change as little as possible and as much as one really notices. A wish for higher, faster or brighter that nobody sees is not fulfilled: go for about a third or more, not for five percent.",
  "Prefer values, then things and texts, and lines of code only when nothing else decides it. If one value is used in several places, change the place that belongs to this wish.",
  "How somebody looks and moves is in world.site.figures, the big moments are in the scenes of fx/scenes. If one is missing, a new figure or scene for this game is a change, a stock one never is.",
  "Look first when you are not sure what a value does. Never guess an address.",
  "Do exactly what was asked. Do not add ideas of your own, no animals, figures, sales or texts nobody wanted.",
  "kept is what the customer praised or approved. Never touch it on the side. If the wish itself is about it, answer with ask.",
  "If the wish does not say what to change, only how it feels (boring, strange, too much), do not guess. Answer with why: two or three different reasons, each shown by a measure or a place in the game, each with one change that would solve it.",
  "If the message also praises something, put exactly that into keep. Mere politeness is no praise.",
  "A whole new activity, mode or map is not a small change. Answer with cannot and say what it takes.",
  "If a check expects the old behaviour because of the wish itself, correct value, seconds or at of that step in the same answer. Never make a check weaker so that something passes.",
  "Write say, what and title for somebody who has never seen code.",
];
export type Round_ = {
  wish: string;
  findings?: string[];
  answer?: unknown;
  seen: unknown[];
  free: number[];
};
export function changeRequest(game: Game, { spec, numbers }: State, r: Round_) {
  return {
    task: r.findings
      ? "Correct your answer. The findings say what is wrong with it."
      : "Answer the wish of the customer about their game.",
    rules,
    ...craftForChange(game.said),
    learned: verdictsFor(
      "critic",
      [...game.said, ...spec.systems.map((s) => s.id)].join(" "),
    ),
    game: outline(spec),
    measures: measures(spec, numbers),
    pictures: shotsOf(spec).map((s) => `${s.name}: ${s.shows}`),
    ...(numbers ? { numbers } : {}),
    kept: game.kept.map((k) => ({
      n: k.n,
      what: k.what,
      at:
        k.at.length > 30
          ? `${k.at.length} places, all of the approved core`
          : k.at,
      ...(r.free.includes(k.n)
        ? { free: "The customer said this may change now" }
        : {}),
    })),
    before: historyOf(game)
      .slice(-12)
      .flatMap((v) =>
        v.wish
          ? [{ version: v.n, wish: v.wish, title: v.title, changed: v.shown }]
          : [],
      ),
    customer: { language: game.language, idea: game.said, wish: r.wish },
    ...(r.seen.length ? { looked: r.seen } : {}),
    ...(r.findings ? { answer: r.answer, findings: r.findings } : {}),
    schema: z.toJSONSchema(Reply, { io: "input" }),
  };
}

export type Tools = {
  ask: (role: string, data: unknown) => Promise<unknown>;
  /** Builds the game and plays it through every local check. */
  build: (spec: GameSpec, name: string) => Trial | Promise<Trial>;
};
type Tried = {
  spec: GameSpec;
  shown: Shown[];
  checks: { gates: number; scenarios: number };
};
/** A change counts only if it holds, touches nothing praised and leaves the rest as it was. */
export async function tryStep(
  game: Game,
  state: State,
  step: Step,
  free: number[],
  build: Tools["build"],
  name: string,
): Promise<{ findings: string[]; tried?: Tried }> {
  const { spec: before, numbers: old } = state;
  let spec: GameSpec;
  try {
    spec = applyEdits(before, step.edits).spec;
  } catch (error) {
    return { findings: (error as Error).message.split("\n").slice(0, 16) };
  }
  const findings: string[] = [];
  for (const k of game.kept) {
    if (free.includes(k.n)) continue;
    const hurt = broken(k, before, spec);
    if (hurt.length)
      findings.push(
        `This changes what the customer wants to keep (${k.n}, ${k.what}): ${hurt.slice(0, 4).map(spell).join("; ")}. Find another way or answer with ask`,
      );
  }
  if (spec.world && before.world) {
    const known = plainThings(
      World.parse(before.world),
      undefined,
      isLittle(spec),
    );
    findings.push(
      ...plainThings(World.parse(spec.world), undefined, isLittle(spec)).filter(
        (p) => !known.includes(p),
      ),
    );
    const drafts = roughThings(before);
    findings.push(...roughThings(spec).filter((p) => !drafts.includes(p)));
  }
  const numbers = numbersAfter(state, spec, step);
  for (const g of step.goals ?? []) {
    const there = standsAt(spec, g.in) ?? [];
    const lost = g.values.filter((v) => !there.includes(v));
    if (lost.length)
      findings.push(
        `goals ${g.what}: ${lost.join(", ")} stand nowhere at ${g.in}`,
      );
  }
  if (old && numbers) {
    const known = reviewNumbers(old, old.repeat).findings;
    findings.push(
      ...reviewNumbers(numbers, numbers.repeat).findings.filter(
        (f) => !known.includes(f),
      ),
    );
  }
  if (findings.length) return { findings };
  const trial = await build(spec, name);
  if (trial.findings.length) return { findings: trial.findings.slice(0, 12) };
  return {
    findings: [],
    tried: {
      spec,
      shown: show(before, spec, step.edits, game.language === "de"),
      checks: { gates: trial.gates.length, scenarios: trial.scenarios },
    },
  };
}
function next(game: Game, wish: string, step: Step, tried: Tried): Game {
  const { open: _, ...rest } = game;
  const n = game.versions.length + 1;
  return {
    ...rest,
    current: n,
    versions: [
      ...game.versions,
      {
        n,
        from: game.current,
        wish,
        title: step.title,
        say: step.say,
        edits: step.edits,
        ...(step.picture ? { picture: step.picture } : {}),
        shown: tried.shown,
        checks: tried.checks,
        ...(step.round ? { round: step.round } : {}),
        ...(step.goals ? { goals: step.goals } : {}),
        digest: digestOf(tried.spec),
      },
    ],
  };
}
/** Remembers what was praised, with addresses that survive new rows. */
export function remember(
  game: Game,
  spec: GameSpec,
  praised: Kept[],
  core?: true,
): Game {
  const kept = [...game.kept];
  for (const k of praised)
    if (!kept.some((o) => o.what === k.what))
      kept.push({
        ...k,
        at: k.at.map((at) => normal(spec, at)),
        n: Math.max(0, ...kept.map((o) => o.n)) + 1,
        since: game.current,
        ...(core ? { core } : {}),
      });
  return { ...game, kept };
}
/** Praise has to point at something, or nothing would be protected. */
const empty = (spec: GameSpec, praised: Kept[]) =>
  praised.flatMap((k) => {
    const say = (why: string) => `keep "${k.what}": ${why}`;
    const texts = k.at.map((at) => valueAt(spec, at));
    return [
      ...k.at.flatMap((at, i) =>
        texts[i] === undefined
          ? [say(`nothing stands at ${spell(at)}`)]
          : at.length < 2
            ? [say(`${spell(at)} is half of the game, name the parts`)]
            : [],
      ),
      ...(k.has &&
      !texts.some((v) => typeof v === "string" && v.includes(k.has!))
        ? [say("the lines of has stand at none of these addresses")]
        : []),
    ];
  });

export const limitsOf = { drafts: 5, looks: 5 };
/** One message of the customer from the words to a checked version. */
export async function answerWish(
  folder: string,
  game: Game,
  words: string,
  tools: Tools,
): Promise<{ game: Game; say: string; spec?: GameSpec; kind?: Reply["kind"] }> {
  const de = game.language === "de";
  const word = readWord(words, game);
  if (word.kind === "go") {
    const { game: moved, moved: praised } = goTo(folder, game, word.n);
    const v = version(moved, moved.current);
    return {
      game: moved,
      say: [
        de
          ? `Du bist jetzt bei Version ${v.n}: ${v.title}.`
          : `You are at version ${v.n} now: ${v.title}.`,
        ...praised.map((k) =>
          de
            ? `Achtung, das mochtest du und es sieht hier anders aus: ${k.what}`
            : `Careful, you liked this and it is different here: ${k.what}`,
        ),
      ].join("\n"),
    };
  }
  const { open, ...closed } = game;
  if (word.kind === "no")
    return {
      game: closed,
      say: de
        ? "Gut, dann bleibt alles, wie es ist."
        : "Fine, everything stays as it is.",
    };
  const state = stateOf(folder, game);
  const before = state.spec;
  if (word.kind === "pick" && open?.kind === "why") {
    const { step } = open.reasons[word.n - 1];
    const { findings, tried } = await tryStep(
      game,
      state,
      step,
      [],
      tools.build,
      `${game.versions.length + 1}`,
    );
    if (!tried)
      throw Error(
        "The proposal does not hold any more: " + findings.join("; "),
      );
    const made = next(game, open.wish, step, tried);
    return { game: made, spec: tried.spec, say: tell(made) };
  }
  const free = word.kind === "yes" && open?.kind === "ask" ? open.kept : [];
  const wish =
    word.kind === "yes" && open?.kind === "ask" ? open.wish : words.trim();
  const round: Round_ = { wish, seen: [], free };
  let looks = 0;
  for (let draft = 0; draft < limitsOf.drafts; ) {
    const answer = await tools.ask(
      "changer",
      changeRequest(closed, state, round),
    );
    const parsed = Reply.safeParse(answer);
    const again = (findings: string[]) => {
      draft++;
      round.findings = findings.slice(0, 16);
      round.answer = answer;
    };
    if (!parsed.success) {
      again(
        parsed.error.issues
          .slice(0, 12)
          .map((i) => i.path.join(".") + ": " + i.message),
      );
      continue;
    }
    const r = parsed.data;
    if (r.kind === "look") {
      if (++looks > limitsOf.looks)
        again(["You have looked often enough, answer now"]);
      else round.seen.push(look(before, r));
      continue;
    }
    if (r.kind === "cannot") return { game: closed, say: r.say, kind: r.kind };
    if (r.kind === "ask") {
      const strange = r.kept.filter(
        (n) => !game.kept.some((k) => k.n === n) || free.includes(n),
      );
      if (strange.length) {
        again([`kept: ${strange.join(", ")} is not something to ask about`]);
        continue;
      }
      const names = game.kept
        .filter((k) => r.kept.includes(k.n))
        .map((k) => k.what);
      return {
        kind: r.kind,
        game: {
          ...closed,
          open: { kind: "ask", wish, say: r.say, kept: r.kept },
        },
        say: `${r.say}\n${de ? `Du hast gesagt, das soll so bleiben: ${names.join("; ")}. Antworte mit ja oder nein.` : `You said this should stay: ${names.join("; ")}. Answer yes or no.`}`,
      };
    }
    const wrong = empty(before, r.keep);
    if (wrong.length) {
      again(wrong);
      continue;
    }
    const praised = remember(closed, before, r.keep);
    if (r.kind === "praise") return { game: praised, say: r.say, kind: r.kind };
    if (r.kind === "change") {
      const { findings, tried } = await tryStep(
        praised,
        state,
        r,
        free,
        tools.build,
        `${game.versions.length + 1}`,
      );
      if (!tried) {
        again(findings);
        continue;
      }
      let made = next(praised, wish, r, tried);
      // What was allowed to change stays protected as it is now.
      made = {
        ...made,
        kept: made.kept.filter((k) => !empty(tried.spec, [k]).length),
      };
      return { game: made, spec: tried.spec, say: tell(made), kind: r.kind };
    }
    const known = measures(before, state.numbers).map((m) => m.name);
    const findings = r.reasons.flatMap((x, i) =>
      x.seen.flatMap((s) =>
        typeof s === "string"
          ? known.includes(s)
            ? []
            : [
                `reasons.${i}.seen: there is no measure ${s}, only ${known.join(", ")}`,
              ]
          : valueAt(before, s) === undefined
            ? [`reasons.${i}.seen: nothing stands at ${spell(s)}`]
            : [],
      ),
    );
    const reasons = [];
    // Nothing is offered that would fail once it is chosen.
    for (const [i, x] of findings.length ? [] : r.reasons.entries()) {
      const result = await tryStep(
        praised,
        state,
        x.step,
        [],
        tools.build,
        `${game.versions.length + 1}-${i + 1}`,
      );
      findings.push(...result.findings.map((f) => `reasons.${i}: ${f}`));
      if (result.tried)
        reasons.push({
          because: x.because,
          seen: x.seen.map((s) => (typeof s === "string" ? s : spell(s))),
          step: x.step,
          shown: result.tried.shown,
          checks: result.tried.checks,
        });
    }
    if (findings.length) {
      again(findings);
      continue;
    }
    return {
      kind: r.kind,
      game: { ...praised, open: { kind: "why", wish, say: r.say, reasons } },
      say: [
        r.say,
        ...reasons.map(
          (x, i) => `${i + 1}. ${x.because}\n   ${x.step.title}: ${x.step.say}`,
        ),
        de
          ? "Antworte mit der Nummer, oder nein."
          : "Answer with the number, or no.",
      ].join("\n"),
    };
  }
  throw Error(
    (de
      ? "Diese Änderung ist nicht gelungen, das Spiel ist wie vorher: "
      : "This change did not work out, the game is as before: ") +
      round.findings!.slice(0, 3).join("; "),
  );
}

const rows = (shown: Shown[], de: boolean) =>
  shown.map((s) =>
    s.code
      ? `- ${s.what}: ${de ? "im Programm geändert" : "changed in the code"}`
      : `- ${s.what}: ${s.from} → ${s.to}`,
  );
/** What the customer reads about the newest change. */
export function tell(game: Game): string {
  const v = version(game, game.current);
  const de = game.language === "de";
  return [
    `Version ${v.n}: ${v.title}`,
    v.say,
    ...rows(v.shown ?? [], de),
    de
      ? "Alles andere ist gleich geblieben. Zurück geht immer mit „zurück“."
      : "Everything else is as it was. “back” always takes you back.",
  ].join("\n");
}
export function describeGame(game: Game): string {
  const de = game.language === "de";
  const out = [`# ${game.title}`, ""];
  for (const v of game.versions)
    out.push(
      `## ${v.n}. ${v.title}${v.n === game.current ? (de ? " (aktuell)" : " (current)") : ""}`,
      "",
      ...(v.wish
        ? [
            `${de ? "Wunsch" : "Wish"}: „${v.wish}“${v.from !== v.n - 1 ? (de ? ` (auf Version ${v.from})` : ` (on version ${v.from})`) : ""}`,
            "",
          ]
        : []),
      ...(v.say ? [v.say, ""] : []),
      ...(v.shown ? [...rows(v.shown, de), ""] : []),
    );
  if (game.kept.length)
    out.push(
      de
        ? "## Bleibt so, weil es dir gefällt"
        : "## Stays, because you like it",
      "",
      ...game.kept.map(
        (k) =>
          `- ${k.what} (${de ? "seit Version" : "since version"} ${k.since})`,
      ),
      "",
    );
  return out.join("\n");
}
