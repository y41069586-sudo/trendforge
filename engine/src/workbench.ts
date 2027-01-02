/**
 * The hands and eyes of the model that develops a game. With these it reads and
 * changes every file, writes any mechanic as code, tries things in the running
 * game, looks at what a player would see, lets test players in, compares and
 * brings back versions, and keeps a notebook of what it wanted, decided and saw.
 * None of them decides what is built or in which order.
 *
 * What it writes runs only in the closed emulator of the checks. No tool takes a
 * path of the machine, opens the network or shows a key.
 */
import { execFile } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { diff, promisify } from "node:util";
import { z } from "zod";
import { install, loadAbilities } from "./abilities.ts";
import { lifeOf, tellLife } from "./alive.ts";
import { writeProject } from "./build.ts";
import { canSee, twice } from "./eyes.ts";
import { figureExample, figureHow } from "./figures.ts";
import { judged, playFun, reportOf, storyOf } from "./fun.ts";
import {
  ENGINE_DIR,
  rojoGate,
  engineMark,
  runGates,
  seleneGate,
  typeGate,
  type GateResult,
} from "./gates.ts";
import { technically, type Advocate, type Dimension } from "./acceptance.ts";
import {
  considerations,
  Direction,
  partKinds,
  type Look,
  type Part,
  type PartView,
} from "./imagine.ts";
import { compileWith } from "./invent.ts";
import { RoutePlan, routeFiles } from "./route-builder.ts";
import {
  Beat,
  holesIn,
  Journey,
  openMoments,
  tellJourney,
  type Walked,
} from "./journey.ts";
import { knowhow, shelves } from "./knowhow.ts";
import { find, shelfOf } from "./capabilities.ts";
import { exampleIn, loadLibrary, runtimeApi, withoutLibrary } from "./library.ts";
import type { Message, Seen } from "./llm.ts";
import type { Overlooked } from "./overlooked.ts";
import { paint, strip } from "./paint.ts";
import { countsIn, heavy, weigh, type Shot as Shot3D } from "./phone.ts";
import {
  Criterion,
  digestOf,
  filesOf,
  isFile,
  kinds,
  Problem,
  specOf,
  Task,
  type Project,
} from "./project.ts";
import { isFilm, type Review } from "./judging.ts";
import { helps, meet } from "./learned.ts";
import { askManual, readPage, saysAbout, usedIn } from "./manual.ts";
import { lookupApi } from "./reference.ts";
import { CustomModule, GameSpec, modelsOf, Scenario } from "./spec.ts";
import { reviewVisits } from "./stranger.ts";
import { cases, troubled, type Case } from "./trouble.ts";
import { tellVision } from "./vision.ts";
import { wiring } from "./wiring.ts";

const run = promisify(execFile);
export type Shot = { name: string; shows: string; file: string };
export type Result = {
  text: string;
  pictures?: Shot[];
  /** It worked and the answer is no: the check does not pass. */
  failed?: boolean;
  /** Tools whose description the service puts here. */
  opens?: string[];
};
export const limits = {
  shots: 8,
  /** A film is one picture and takes as long to draw as all of its moments. */
  films: 3,
  steps: 80,
  reviews: 4,
  /** After so many looks a part may be let go of, with a reason and in the open. */
  looks: 3,
};

const name = z.string().max(80);
const path = z
  .string()
  .max(140)
  .refine(
    isFile,
    "This is no file of a game. list_files says what there may be",
  );
const point = z.tuple([z.number(), z.number(), z.number()]);
const spot = z.union([z.string().max(160), point]);
const acts = [
  "join",
  "leave",
  "wait",
  "walk",
  "go",
  "use",
  "touch",
  "hurt",
  "give",
  "send",
  "press",
  "click",
] as const;
const Act = z.strictObject({
  do: z.enum(acts),
  who: name.optional(),
  at: spot
    .optional()
    .describe(
      "A part (Room/Part, Workspace/Name/Name, Ann/HumanoidRootPart, role@1/Part), a point [x,y,z] for walk and look, a key for press, a text for click, a topic for send",
    ),
  from: spot
    .optional()
    .describe(
      "look and film: where the camera stands. Without it one sees what the first player sees",
    ),
  phone: z.boolean().optional().describe("look: on the screen of a phone"),
  seconds: z.number().min(0).max(600).optional(),
  speed: z.number().min(1).max(200).optional(),
  attribute: z.string().max(60).optional(),
  value: z.union([z.number(), z.string().max(200), z.boolean()]).optional(),
  data: z.record(z.string(), z.unknown()).optional(),
});
const Try = Act.extend({
  do: z.enum([...acts, "look", "film"]),
  frames: z
    .int()
    .min(3)
    .max(9)
    .optional()
    .describe("film: how many pictures, 6 without it"),
  during: Act.optional().describe(
    "film: what happens while it is filmed, one step like the others (use a door, walk past the creature). The film begins right before it",
  ),
});
type Try = z.infer<typeof Try>;
const only = <T extends z.ZodRawShape>(shape: T) => z.strictObject(shape);
const definitions = {
  read_rest: [
    "Goes on reading an answer that was cut because it was long. Its end says the id and where it goes on. find: only the places with this text.",
    only({
      id: z.string().regex(/^[\da-f]{10}$/),
      from: z.int().nonnegative().optional(),
      find: z.string().min(2).max(120).optional(),
    }),
  ],
  status: [
    "The notebook: request, vision, criteria with their proof, tasks that can be done now, open problems, last versions, last entries.",
    only({}),
  ],
  plan: [
    "Writes down what this game is and what has to be done, in any order and as often as things change. A task with a known id is changed, a new id is added. needs names tasks that have to be done before.",
    only({
      vision: z.string().max(3000).optional(),
      tasks: z.array(Task).max(40).optional(),
    }),
  ],
  direction: [
    "What makes this game extraordinary and what it promises: idea, joy, rule, voice, moments, beings, places, size, amount, ties, choices, what is left out, what would make it ordinary, what has to be proven first. Without set: reads it. With set: changes whole fields, because says why (the first time all fields are needed and no reason). What it promises becomes parts that have to arrive in the finished game.",
    only({
      set: Direction.partial().optional(),
      because: z.string().min(15).max(600).optional(),
    }),
  ],
  part: [
    "Think about one part before it is made, and keep it: a place, being, encounter, mechanic, handling, movement, sequence, screen or sound. serves: what it does for the idea and for whoever plays, usual: how every other game does it, ours: what ours does instead and why that fits only here, touches: other parts it changes or is changed by, files: what it is made in. Gives back what matters for it: the direction, its neighbours, others of its kind it must not resemble, and what is known about making such a thing. drop takes one out that you added, accept lets a weak one through after several looks, both with because.",
    only({
      id: z.string().regex(/^[a-z][a-z0-9-]{1,39}$/),
      kind: z.enum(partKinds).optional(),
      what: z.string().min(10).max(600).optional(),
      serves: z.string().min(15).max(500).optional(),
      usual: z.string().min(8).max(300).optional(),
      ours: z.string().min(15).max(600).optional(),
      touches: z.array(z.string().max(40)).max(12).optional(),
      files: z.array(path).max(30).optional(),
      drop: z.literal(true).optional(),
      accept: z.literal(true).optional(),
      because: z.string().min(15).max(400).optional(),
    }),
  ],
  journey: [
    "The whole way of a player, moment by moment: what one sees, understands, wants and does, what answers, where it leads, also when it goes wrong, and what happens when somebody dies, falls, leaves or comes late. Without anything: the whole of it. id: one moment. set: beats with a known id are changed, new ids are added, remove takes some out, other fields are replaced, because says why (the first time everything is needed and no reason). It is only kept if no moment is a dead end, unreachable or leads to nothing. walked: you went through this moment in the running game and it follows from the one before, by scenario, picture or play as in criteria. Where the round is won, lost or begins again only a scenario counts that plays up to it.",
    only({
      id: z.string().max(40).optional(),
      set: Journey.partial()
        .extend({ beats: z.array(Beat).optional() })
        .optional(),
      remove: z.array(z.string().max(40)).max(20).optional(),
      because: z.string().min(15).max(600).optional(),
      walked: z
        .array(
          only({
            id: z.string().max(40),
            by: z.enum(["scenario", "picture", "play"]),
            what: z.string().min(3).max(400),
          }),
        )
        .max(40)
        .optional(),
    }),
  ],
  overlooked: [
    "What nobody thought of. Without anything: what was found and is still open. about: people who each look after one thing look at this one question of the game now (a moment, a place, the whole) and say what is missing there. answer: for each one found, done with where one sees it now, or left with why the game is better without it.",
    only({
      about: z.string().min(10).max(600).optional(),
      answer: z
        .array(
          only({
            id: z.string().max(40),
            state: z.enum(["done", "left"]),
            because: z.string().min(12).max(400),
          }),
        )
        .max(20)
        .optional(),
    }),
  ],
  trouble: [
    "Lets the things happen that no plan foresees, each in a fresh server: somebody dies or resets, falls out of the world, everybody dies at once, somebody leaves in the middle, joins late, lets go of everything too early, dies in the middle of a scene, is alone, the server is full, somebody cheats with a changed client, the server runs for long. Tells what broke, stayed silent or was forgotten. meant: what is on purpose, by its id, and what the player understands from it. What is broken cannot be meant.",
    only({
      which: z
        .array(z.enum(Object.keys(cases) as [Case, ...Case[]]))
        .optional(),
      meant: z
        .array(
          only({
            id: z.string().max(60),
            because: z.string().min(15).max(400),
          }),
        )
        .max(20)
        .optional(),
    }),
  ],
  criteria: [
    "What has to be true before the customer gets the game. add: every wish of the customer (from = their words) and your own demands. prove: by scenario (what = file name of the scenario without folder), picture (what = name of a picture you looked at) or play (what = what you saw happen). drop: only your own demands.",
    only({
      add: z.array(Criterion).max(40).optional(),
      prove: z
        .array(
          only({
            id: z.string(),
            by: z.enum(["scenario", "picture", "play"]),
            what: z.string().min(3).max(400),
          }),
        )
        .max(40)
        .optional(),
      drop: z
        .array(only({ id: z.string(), why: z.string().min(5).max(300) }))
        .max(20)
        .optional(),
    }),
  ],
  note: [
    "Keeps something for later: a decision and its reason, something you observed, an open question. The conversation ends some time, the notebook stays.",
    only({
      kind: z.enum(["decision", "observation", "question"]),
      text: z.string().min(5).max(1200),
    }),
  ],
  problem: [
    "Opens, changes or closes problems by id. tried says what did not help. A blocking one has to be solved before the game is finished.",
    only({
      problems: z
        .array(Problem.omit({ review: true }))
        .min(1)
        .max(20),
    }),
  ],
  recall: [
    "Searches everything that was ever noted, also what no longer stands in the notebook.",
    only({ text: z.string().min(2).max(120) }),
  ],
  list_files: [
    "All files of the game with their size, and what kinds of files a game may have.",
    only({}),
  ],
  read_file: [
    "Reads a file, or the lines from to to.",
    only({
      path,
      from: z.int().min(1).optional(),
      to: z.int().min(1).optional(),
    }),
  ],
  search_files: [
    "Finds a text in all files of the game. inside narrows it to paths that begin so.",
    only({ text: z.string().min(1).max(200), inside: name.optional() }),
  ],
  write_file: [
    "Writes a whole file. For a new file or one that becomes another one.",
    only({ path, content: z.string().max(200_000) }),
  ],
  edit_file: [
    "Changes a place in a file: old has to stand there exactly once, otherwise give more of its surroundings or say all.",
    only({
      path,
      old: z.string().min(1).max(60_000),
      new: z.string().max(60_000),
      all: z.boolean().optional(),
    }),
  ],
  delete_file: ["Removes a file of the game.", only({ path })],
  connections: [
    "What is connected to what, read out of the code: values written and read, messages, who uses whom, and what is loose. about: one module, system, value or message.",
    only({ about: name.optional() }),
  ],
  check: [
    "quick: does it build, is the code sound. full: starts the real server and client, plays every scenario and all checks of the systems. A full check keeps a version.",
    only({
      stage: z.enum(["quick", "full"]),
      why: z
        .string()
        .max(300)
        .optional()
        .describe("What is new in this version"),
    }),
  ],
  play: [
    "Tries something in the running game and tells what every step changed, what appeared, moved, sounded and went wrong. Nothing is expected, nothing is kept. Also takes pictures: do look. What moves, blends, strikes, falls or is cut into a sequence is not to be judged from one picture: do film takes several within seconds (1.5 without it) into one picture, and tells in numbers how far each thing had moved or turned at every one of them, so that one sees whether it gathers speed, carries weight and settles. watch follows values over time, such as Ann.Health, Ann.Position, Server.Phase, Workspace/Door.Transparency.",
    only({
      steps: z.array(Try).min(1).max(limits.steps),
      watch: z.array(name).max(12).optional(),
      seed: z.int().min(1).max(9999).optional(),
    }),
  ],
  build_route: [
    "Builds a playable team journey from a compact plan on a blank map: lobby, furnished places, gated tasks, ending and return. Use before writing world.json. Keeps your models and modules. Edit the resulting files for unique mechanics.",
    RoutePlan,
  ],
  engine_draft: [
    "Lets the planner of the engine build a whole running game with an open map from a sentence, for kinds of play it knows (collecting, throwing, racing, climbing, building, farming, tycoons and others). Fast and plain. A start to change everything about, or a source to learn from. Replaces all files, what was there stays as a version.",
    only({ sentence: z.string().min(10).max(1500) }),
  ],
  add_ability: [
    "Installs a learned ability into the game: its modules, models, areas and scenarios become files. Its id is ability/<id> in search_library.",
    only({ id: name }),
  ],
  view_models: [
    "Pictures of models on an empty stage, the way the game shows them, from in front and from behind.",
    only({ names: z.array(name).min(1).max(4) }),
  ],
  test_players: [
    "Lets players in who know nothing: one careful, one hasty, one in between. Tells what they met and when, how often they got stuck, waited or were hit without a warning, and how alive the place is while one stands still. They follow the goal on the screen (attributes Objective, Focus, GoalAt), a game that shows none leaves them standing.",
    only({ minutes: z.int().min(1).max(10) }),
  ],
  judge_part: [
    "Shows one part, as it really plays, to somebody who did not make it: steps like in play, with look at what matters, and film for whatever moves, acts or answers. They say what they see, whether it does for the game what it was made for or is only present, and what would change most. Only they can say that a part is there.",
    only({
      id: z.string().max(40),
      also: z
        .array(z.string().max(40))
        .max(3)
        .optional()
        .describe(
          "Other part ids demonstrable in the very same shots. Share one review call, separate verdicts.",
        ),
      steps: z.array(Try).min(1).max(limits.steps),
      question: z.string().min(8).max(300).optional(),
    }),
  ],
  fresh_eyes: [
    "The whole game as it is now: players who know nothing go in, a stranger who does not know the direction says what they see and would tell a friend, then the creative director compares it with what was meant: what arrived, what became ordinary, what turned out better than planned, what to do next. Early it answers whether the heart is any good, later whether the idea survived.",
    only({ minutes: z.int().min(1).max(10).default(3) }),
  ],
  versions: [
    "All versions with what was new and whether they passed.",
    only({}),
  ],
  compare: [
    "What is different between two versions, 0 is the state right now.",
    only({ from: z.int().min(0), to: z.int().min(0) }),
  ],
  restore: [
    "Brings all files back to a version. The state before it is kept as a version too.",
    only({ version: z.int().min(1) }),
  ],
  format: [
    "How a kind of file is written.",
    only({
      of: z.enum(["game", "scenario", "module", "model", "figure", "world"]),
    }),
  ],
  lookup_api: [
    "Check a Roblox class or member, inherited ones too, with what the documentation says about it. Null means it does not exist or is not known.",
    only({
      class: z.string().regex(/^\w{1,80}$/),
      member: z
        .string()
        .regex(/^\w{1,80}$/)
        .optional(),
    }),
  ],
  search_docs: [
    "Asks the whole official documentation of Roblox for creators, by words and by meaning: guides, every class and member, limits, security, performance, news of the last months. It knows what is newer than you. also: the same question in other words, best in those Roblox uses (a crate that jitters is network ownership). Every answer says where it stands, how old it is and what kind of text it is, and unknown says what Roblox writes nothing about.",
    only({
      query: z.string().min(2).max(240),
      also: z.array(z.string().min(2).max(240)).max(4).optional(),
    }),
  ],
  read_docs: [
    "Reads a page of the documentation that search_docs named, or the page of a class by its name. where: only the parts whose heading has this in it. Read before you build with something you have not used here yet.",
    only({
      page: z.string().min(2).max(160),
      where: z.string().min(2).max(120).optional(),
    }),
  ],
  search_library: [
    "Finds ready systems, learned abilities and your own modules by what you need, in German or English. Several small needs in one call, divided by ; find more than one long sentence. sure none: nothing is made for it, write it. Names only: an exact id gives settings, methods, signals and dependencies, and dependencies named in brings come along by themselves. What the customer excluded is left out.",
    only({ query: z.string().min(2).max(240) }),
  ],
  read_library: [
    "Source of a system (id and side) or of a learned ability (ability/<id>), to use, to copy from or to do better.",
    only({
      id: name,
      side: z.enum(["shared", "server", "client"]).optional(),
    }),
  ],
  knowledge: [
    "What is known about why games are fun, scary, understood and played again. Ask with a question, or with an id to get it whole. Without a question: all ids.",
    only({ question: z.string().max(300).optional() }),
  ],
  ideas: [
    "People with very different lives, who do not hear each other, look for answers to one question of this game (about), and a skeptic takes them apart. For whatever deserves better than the first thing that comes to mind: a being, a room, a twist, a way to lose, an ending. Returns ideas and no decision.",
    only({ about: z.string().min(10).max(2000) }),
  ],
  study_games: [
    "Reads what real games of a kind do, what their players praise and complain about, with sources. Only the words of about go outside. For what one can play, never to copy a name, a map, a figure or a text.",
    only({ about: z.string().min(5).max(300) }),
  ],
  together: [
    "Does several things one after the other in one go and answers once. For everything where you know already what comes next and need not think in between: write three files, check quick, then check full, then play and look. when: ok (without it) runs only if everything before went well and a check passed, failed only if something did not, always in any case. each: does the step once for each of these texts, put in wherever input has {}. show: all, short (the beginning, read_rest has the rest) or nothing. find: only the lines with this text. What went wrong is always told in full. Works with every tool but finish and open_tools.",
    only({
      steps: z
        .array(
          only({
            tool: name,
            input: z.record(z.string(), z.unknown()).optional(),
            each: z.array(z.string().min(1).max(300)).min(1).max(20).optional(),
            when: z.enum(["ok", "failed", "always"]).optional(),
            show: z.enum(["all", "short", "nothing"]).optional(),
            find: z.string().min(1).max(120).optional(),
          }),
        )
        .min(2)
        .max(24),
    }),
  ],
  open_tools: [
    "Brings tools that are needed now and then, by name. They stay for this conversation.",
    only({ names: z.array(name).min(1).max(12) }),
  ],
  finish: [
    "Says that the game is done. The engine then looks for itself: everything passes on exactly these files, every criterion has its proof, players were in, and somebody who did not build it judges it. What is missing comes back.",
    only({ summary: z.string().min(20).max(2000) }),
  ],
} as const;
export type ToolName = keyof typeof definitions;
type Offer = {
  name: string;
  description: string;
  input_schema: { type?: unknown; properties?: Record<string, unknown> };
  /** Sent along and only read by the model once it was opened. */
  defer_loading?: true;
};
const offer = (
  name: string,
  description: string,
  schema: z.ZodType,
  later = false,
): Offer => ({
  name,
  description,
  input_schema: z.toJSONSchema(schema, {
    target: "draft-7",
    io: "input",
  }) as Offer["input_schema"],
  ...(later ? { defer_loading: true as const } : {}),
});
/** Every tool in full. */
export const workTools = Object.entries(definitions)
  .filter(([name]) => name !== "open_tools")
  .map(([name, [description, schema]]) => offer(name, description, schema));
/**
 * Changing the direction or the way takes long forms, reading them none. So the
 * two are read with one tool and changed with another, which has the form.
 */
const forms = {
  change_direction: "direction",
  change_journey: "journey",
} as const;
/** Needed once in a while. The rest is used in nearly every conversation. */
const seldom = new Set<string>([
  "engine_draft",
  "build_route",
  "add_ability",
  "view_models",
  "versions",
  "compare",
  "restore",
  "recall",
  "delete_file",
]);
const beginning = (s: string) => s.split(/(?<=\.) /)[0];
/**
 * What a conversation begins with. All definitions weigh more than the rules, and
 * they are read again with every single turn. Nothing is hidden: open_tools names
 * all the others and says what they do. What judges and invents stays in sight,
 * because what one does not see one does not think of.
 */
export function offeredTools(has: (name: string) => boolean = () => true) {
  if (process.env.RISEBRICK_TOOLS === "all")
    return workTools.filter((t) => has(t.name));
  const [about, whole] = definitions.direction;
  const [, way] = definitions.journey;
  const steps = z
    .array(z.record(z.string(), z.unknown()))
    .min(1)
    .max(limits.steps)
    .describe("Written exactly like the steps of play, look and film too");
  const all: Offer[] = workTools
    .filter((t) => has(t.name))
    .map((t) => {
      if (t.name === "direction")
        return offer(
          t.name,
          beginning(about).replace(/:.*/, ".") +
            " Reads it. change_direction changes it, with a reason.",
          only({}),
        );
      if (t.name === "journey")
        return offer(
          t.name,
          "The whole way of a player, moment by moment, also when it goes wrong. Without anything: the whole of it. id: one moment. walked: you went through this moment in the running game and it follows from the one before, by scenario, picture or play as in criteria. Where the round is won, lost or begins again only a scenario counts that plays up to it. change_journey changes it.",
          way.omit({ set: true, remove: true, because: true }),
        );
      if (t.name === "judge_part")
        return offer(
          t.name,
          t.description,
          definitions.judge_part[1].extend({ steps }),
        );
      return seldom.has(t.name) ? { ...t, defer_loading: true as const } : t;
    });
  all.push(
    offer("change_direction", about, whole, true),
    offer("change_journey", definitions.journey[0], way, true),
  );
  const kept = all.filter((t) => t.defer_loading);
  return [
    ...all.filter((t) => !t.defer_loading),
    offer(
      "open_tools",
      `${definitions.open_tools[0]} There are: ${kept
        .map((t) => `${t.name} (${beginning(t.description).slice(0, 110)})`)
        .join(", ")}.`,
      definitions.open_tools[1],
    ),
    ...kept,
  ];
}
/** They change nothing, so several of them may run at the same time. */
export const reading = new Set<string>([
  "read_rest",
  "list_files",
  "read_file",
  "search_files",
  "connections",
  "format",
  "lookup_api",
  "search_docs",
  "read_docs",
  "search_library",
  "read_library",
  "knowledge",
  "recall",
  "versions",
  "compare",
  "status",
]);

/** The checks never need to know a key. */
export const quiet = (env: NodeJS.ProcessEnv = process.env) =>
  Object.fromEntries(
    Object.entries(env).filter(
      ([k]) => !/KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL/i.test(k),
    ),
  ) as NodeJS.ProcessEnv;
const passed = (gates: GateResult[]) => gates.every((g) => g.ok);

type Row = {
  n: number;
  step: string;
  look?: { file: string; from: string; screen: string[] };
  film?: {
    shots: { file: string; at: number; from: string }[];
    moved: string[];
    camera: string;
  };
};
/** What lives by how it moves is judged by how it moves. */
const moving = new Set<Part["kind"]>(["animation", "sequence", "being"]);
const few = (steps: Try[]) => {
  if (steps.filter((s) => s.do === "look").length > limits.shots)
    throw Error(`At most ${limits.shots} pictures at once`);
  if (steps.filter((s) => s.do === "film").length > limits.films)
    throw Error(`At most ${limits.films} films at once`);
};
/** An empty list of Luau arrives as an object. */
const list = <T>(v: T[] | undefined): T[] => (Array.isArray(v) ? v : []);
const nameless = ({ files }: Project) =>
  (JSON.parse(files.get("game.json")!) as { meta?: { title?: string } }).meta
    ?.title === "Untitled";
export type Bench = ReturnType<typeof workbench>;
/** Parts of Roblox the library already works with. */
let provenSet: Set<string> | undefined;
const provenParts = () =>
  (provenSet ??= new Set(
    [...loadLibrary().values()].flatMap((s) =>
      (["shared", "server", "client"] as const)
        .filter((side) => s.sides[side])
        .flatMap((side) =>
          usedIn(readFileSync(join(s.dir, side + ".luau"), "utf8")),
        ),
    ),
  ));

export function workbench(
  project: Project,
  o: {
    /** Somebody else judges the game. Without it nobody can call it finished. */
    review?: (shots: Shot[]) => Promise<Review>;
    /** Somebody sees one part and says whether it arrived. */
    part?: (o: {
      part: Part;
      around: Pick<Part, "id" | "what" | "state">[];
      played: unknown;
      pictures: Shot[];
      question?: string;
    }) => Promise<PartView>;
    parts?: (o: {
      parts: Part[];
      around: Pick<Part, "id" | "what" | "state">[];
      played: unknown;
      pictures: Shot[];
      question?: string;
    }) => Promise<PartView[]>;
    /** A stranger and the creative director look at the whole game. */
    look?: (o: {
      pictures: Shot[];
      played: string;
      last: boolean;
    }) => Promise<Pick<Look, "stranger" | "match">>;
    /** Fresh minds that find ideas for one question, and one that doubts them. */
    ideas?: (about: string) => Promise<unknown>;
    /** People who look after one thing each say what is missing. */
    gaps?: (o: {
      about?: string;
      built?: { visit: string; stranger?: unknown; pictures: Shot[] };
    }) => Promise<Omit<Overlooked, "id" | "state" | "digest">[]>;
    /** Somebody who knows only the customer says whether it is theirs. */
    advocate?: (o: {
      visit: string;
      stranger?: unknown;
      pictures: Shot[];
    }) => Promise<Advocate>;
    /** What real games of a kind do. */
    games?: (about: string) => Promise<unknown>;
    /** How many pictures are drawn at the same time. */
    painters?: number;
  } = {},
) {
  const { book } = project;
  const build = join(project.dir, "build");
  const album = join(project.dir, "pictures");
  const taken = new Map<string, Shot>();
  const studied = new Map<string, unknown>();
  let built: { digest: string; place: string; spec: GameSpec } | undefined;
  // Behind the highest number there is. A picture that failed leaves a gap, and
  // one that is drawn over changes a conversation that was already sent.
  let shot = Math.max(
    0,
    ...(existsSync(album) ? readdirSync(album) : []).map((f) =>
      Number(/^(\d+)\.jpg$/.exec(f)?.[1] ?? 0),
    ),
  );
  /** Nothing is lost by being too long for one answer: read_rest has the rest. */
  const rest = join(project.dir, "rest");
  const cut = (text: string, most: number) => {
    if (text.length <= most) return text;
    const id = digestOf(new Map([["", text]])).slice(0, 10);
    mkdirSync(rest, { recursive: true, mode: 0o700 });
    writeFileSync(join(rest, id), text, { mode: 0o600 });
    return `${text.slice(0, most)}\n[cut, ${text.length - most} more letters. read_rest ${id} from ${most} goes on]`;
  };
  const told = (v: unknown, most = 16_000) => cut(JSON.stringify(v), most);

  /** The game as it is right now, ready to run. */
  function made() {
    const { digest } = project;
    if (built?.digest === digest && existsSync(built.place)) return built;
    const spec = specOf(project.files);
    const result = writeProject(spec, build);
    const rojo = rojoGate(result);
    if (!rojo.ok) throw Error(rojo.findings.join("\n"));
    built = { digest, place: result.placeFile, spec };
    return built;
  }
  /** Messages of the tools, with the names the files have in this project. */
  function plain(text: string): string {
    const named = text
      .replaceAll(build + "/", "")
      .replaceAll(ENGINE_DIR.replace(/\/?$/, "/"), "")
      // The trace of the harness itself helps nobody.
      .replace(
        /^ *(?:\[Stack (?:Begin|End)\]|Script '(?:\[C\]|stack traceback|scripts\/)[^\n]*|\[string "DataModel\.ReplicatedStorage\.Trendforge\.Boot"\][^\n]*)\n/gm,
        "",
      )
      .replace(
        /(?:src\/(server|client|shared)\/|\bDataModel\.([\w.]+?)\.)Systems[/.]custom[/.](\w+)(?:\.luau)?(\\?"\]|')?(?:(?::|, Line |\()(\d+)(?:,\d+\))?)?/g,
        (_, side, root: string | undefined, module, _end, line) =>
          `modules/${side ?? (root!.startsWith("Server") ? "server" : root!.startsWith("Replicated") ? "shared" : "client")}/${module}.luau${line ? ":" + line : ""}`,
      )
      .replaceAll('[string "modules/', "modules/")
      .replaceAll('[string \\"modules/', "modules/")
      .replaceAll("Script 'modules/", "modules/");
    const places = new Set(named.match(/modules\/\w+\/\w+\.luau:\d+/g));
    const lines = [...places].slice(0, 6).flatMap((p) => {
      const at = p.lastIndexOf(":");
      const line = project.files.get(p.slice(0, at))?.split("\n")[
        Number(p.slice(at + 1)) - 1
      ];
      return line?.trim() && !named.includes(line.trim())
        ? [`${p}: ${line.trim().slice(0, 200)}`]
        : [];
    });
    return (
      named + (lines.length ? "\nThere it says:\n" + lines.join("\n") : "")
    );
  }
  const keep = <T>(value: T): T => (project.store(), value);
  const looked = (page: string) => {
    const read = (book.read ??= []);
    if (!read.includes(page)) read.push(page);
  };
  /**
   * Whoever writes code from memory does not notice what they do not know. So the
   * first use of a part of Roblox that neither the library nor this project has
   * used or looked up is said out loud, once.
   */
  const strange = (path: string, source: string) => {
    if (!path.endsWith(".luau")) return "";
    const news = usedIn(source).filter(
      (c) =>
        !provenParts().has(c) &&
        !book.read?.includes(`reference/engine/classes/${c}`),
    );
    if (!news.length) return "";
    for (const c of news) looked(`reference/engine/classes/${c}`);
    return `\nNever used here before and not looked up: ${news
      .map((c) => {
        const about = saysAbout(c);
        return about ? `${c} (${about})` : `${c} (NOT in the documentation)`;
      })
      .join(
        ", ",
      )}. read_docs says how it behaves, what it costs and what is no longer used.`;
  };

  async function probe(
    place: string,
    plan: Record<string, unknown>,
    label: string,
  ): Promise<{ out: Record<string, unknown>; shots: Shot[] }> {
    mkdirSync(album, { recursive: true });
    const folder = join(project.dir, "probe");
    mkdirSync(folder, { recursive: true });
    const file = join(folder, "plan.json");
    writeFileSync(file, JSON.stringify(plan));
    await run("lune", ["run", "scripts/probe.luau", place, file, folder], {
      cwd: ENGINE_DIR,
      timeout: 300_000,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 24,
      env: quiet(),
    }).catch((e: Error & { stderr?: string; killed?: boolean }) => {
      throw Error(
        e.killed
          ? "This took longer than five minutes. Try fewer steps or look for a loop without a wait"
          : cut((e.stderr || e.message).trim(), 1500),
      );
    });
    const out = JSON.parse(
      readFileSync(join(folder, "probe-result.json"), "utf8"),
    ) as Record<string, unknown> & { steps: Row[] };
    const shots: Shot[] = [];
    const jobs = out.steps.flatMap((s) => {
      const of = s.look ?? s.film;
      if (!of) return [];
      const moments = s.film
        ? list(s.film.shots)
        : [{ file: s.look!.file, at: 0, from: s.look!.from }];
      const one = {
        name: `${label}-${++shot}`,
        shows: s.film
          ? `step ${s.n}, a film from left to right and down, at ${moments.map((m) => m.at).join(", ")} seconds`
          : `step ${s.n}, camera at ${s.look!.from}`,
        file: join(album, `${shot}.jpg`),
      };
      if (s.film) {
        s.film.moved = list(s.film.moved);
        Object.assign(s.film, { shots: moments.map((m) => m.at) });
      } else delete (s.look as Partial<Row["look"]>)!.file;
      const much = burden(moments[0].file);
      if (much.length) Object.assign(s.look ?? s.film!, { tooMuch: much });
      return [
        { ...one, row: s, film: Boolean(s.film), scenes: moments, drawn: 0 },
      ];
    });
    if (canSee()) {
      const small = (j: (typeof jobs)[number], i: number) =>
        j.film ? join(folder, `${j.name}-${i}.jpg`) : j.file;
      const queue = jobs.flatMap((j) => j.scenes.map((m, i) => ({ j, m, i })));
      const work = async () => {
        for (let q = queue.shift(); q; q = queue.shift()) {
          const { j, m, i } = q;
          try {
            // Small ones are for the movement, not for the material.
            await twice(() =>
              paint(m.file, small(j, i), j.film ? 400 : 900, j.film ? 4 : 8),
            );
            j.drawn++;
          } catch (error) {
            Object.assign(j.row, {
              picture: "failed: " + cut((error as Error).message, 200),
            });
          }
        }
      };
      await Promise.all(Array.from({ length: o.painters ?? 3 }, work));
      for (const j of jobs) {
        // A film with a hole would be read as a jump of the game.
        if (j.drawn < j.scenes.length) continue;
        if (j.film)
          await strip(
            j.scenes.map((m, i) => ({ file: small(j, i), at: m.at })),
            j.file,
          );
        const one = { name: j.name, shows: j.shows, file: j.file };
        shots.push(one);
        taken.set(one.name, one);
      }
    }
    return { out, shots };
  }
  /** What of one look is more than a phone gets, by our own estimate. */
  function burden(file: string): string[] {
    try {
      const scene = JSON.parse(readFileSync(file, "utf8")) as Shot3D & {
        drawings?: Record<string, string | { faces: number[] }>;
      };
      for (const [id, d] of Object.entries(scene.drawings ?? {}))
        if (typeof d === "string")
          scene.drawings![id] = JSON.parse(
            readFileSync(join(dirname(file), d), "utf8"),
          );
      return heavy(weigh(scene as Shot3D, countsIn(build)));
    } catch {
      return [];
    }
  }

  /** The same files give the same answer. Playing all of it again takes minutes. */
  let checked: { digest: string; gates: GateResult[] } | undefined;
  function check(full: boolean, why = ""): GateResult[] {
    if (full && checked?.digest === project.digest) return checked.gates;
    // Also after a restart, on another machine or back at an earlier version. Only
    // what passed counts, and only while the engine is still the same.
    const mark = full ? engineMark() : "";
    const known = full
      ? book.versions.find(
          (v) =>
            v.digest === project.digest && v.green && v.proof?.mark === mark,
        )?.proof?.gates
      : undefined;
    const spec = specOf(project.files);
    const result = writeProject(spec, build);
    let gates: GateResult[];
    if (known) {
      // The game itself still has to be there.
      const rojo = rojoGate(result);
      gates = rojo.ok ? known : [rojo];
    } else if (full) gates = runGates(result);
    else {
      gates = [seleneGate(result.projectDir)];
      if (process.env.RISEBRICK_TYPES)
        gates.push(typeGate(result.projectDir, "src"));
      gates.push(rojoGate(result));
    }
    if (gates.find((g) => g.gate === "rojo")?.ok)
      built = { digest: project.digest, place: result.placeFile, spec };
    if (full) {
      checked = { digest: project.digest, gates };
      const failed = gates.filter((g) => !g.ok).map((g) => g.gate);
      const scenarios = Number(
        gates.find((g) => g.gate === "scenario")?.evidence?.scenariosPassed ??
          0,
      );
      const v = project.version(
        why || "checked",
        passed(gates),
        scenarios,
        failed,
        passed(gates) ? { mark, gates } : undefined,
      );
      project.note(
        "check",
        `version ${v.n}${known ? ", the same files as checked before" : ""}: ${v.green ? "everything passes" : "fails " + failed.join(", ")}`,
      );
    }
    return gates;
  }
  /** What a player sees first, for whoever judges the game without having built it. */
  async function firstLook(): Promise<Shot[]> {
    const { place } = made();
    const me = { who: "Ann" };
    const { shots } = await probe(
      place,
      {
        steps: [
          { do: "join", ...me },
          { do: "wait", seconds: 3 },
          { do: "look" },
          { do: "look", phone: true },
          { do: "wait", seconds: 60 },
          { do: "look" },
        ],
      },
      "first",
    );
    return shots;
  }
  /** What the last visitor met, in words. */
  let visited = "";
  /** What the parts of this game are made in, to know whether something changed. */
  const madeOf = (p: Part) =>
    p.files?.some((f) => project.files.has(f))
      ? digestOf(
          new Map([...project.files].filter(([f]) => p.files!.includes(f))),
        )
      : project.digest;
  /** Files that change what one sees or does, and that nobody gave a purpose. */
  const aimless = () =>
    [...project.files.keys()].filter(
      (f) =>
        /^(?:modules\/(?:server|client)\/.*\.luau|figures\/|models\/|world\.json)/.test(
          f,
        ) && !book.parts.some((p) => p.files?.includes(f)),
    );
  /** The whole game, seen by somebody who does not know what was meant. */
  async function look(minutes: number, last: boolean): Promise<Look> {
    if (!o.look) throw Error("There is nobody here who could look");
    if (!book.direction) throw Error("There is no direction yet");
    const { digest } = project;
    if (book.look?.digest === digest && !last) return book.look;
    if (book.seen.played !== digest || !visited) await players(minutes);
    const shots = canSee() ? await firstLook() : [];
    for (const s of shots) project.note("picture", `${s.name}: ${s.shows}`);
    const more = [...taken.values()]
      .filter((s) => !shots.some((x) => x.name === s.name))
      .slice(-6);
    const seen = await o.look({
      pictures: [...shots, ...more],
      played: cut(visited, 9000),
      last,
    });
    book.look = {
      digest,
      version: book.versions.at(-1)?.n ?? 0,
      turn: book.turns,
      ...seen,
    };
    // What was there once can get lost on the way.
    if (seen.match.say !== "go on")
      for (const { what, state, because } of seen.match.parts) {
        const part = book.parts.find((p) => p.id === what);
        if (part && part.state === "there" && /weak|missing/.test(state)) {
          part.state = "weak";
          part.next = [because];
          delete part.seen;
        }
      }
    project.note(
      "look",
      `${seen.match.say}. A stranger would tell: ${seen.stranger.tell} Ordinary: ${seen.match.ordinary.join(" | ") || "nothing"}. Next: ${seen.match.next.map((n) => n.do).join(" | ")}`,
    );
    return book.look;
  }
  /** Three who know nothing play the game as it is right now. */
  async function players(minutes: number) {
    const { place, spec } = made();
    const party = await playFun(place, spec, { minutes, seeds: [1] });
    const life = await lifeOf(place).catch(() => undefined);
    const found = reviewVisits(Object.values(party).flat());
    book.seen.played = project.digest;
    visited = [
      ...storyOf(party.follow[0]),
      ...found.map((f) => "Noticed: " + f),
    ].join("\n");
    project.note(
      "players",
      `${minutes} minutes: ${found.slice(0, 4).join(" ") || "no findings"}`,
    );
    return {
      ...reportOf(judged(party)),
      findings: found,
      ...(life ? { standingStill: tellLife(life) } : {}),
      note: "Bots in a rebuilt server. They find what cannot be fun, never that something is",
    };
  }
  /** What happens to players without anybody planning it. */
  async function disturb(which?: Case[]) {
    const { digest } = project;
    if (book.trouble?.digest === digest && !which) return book.trouble;
    const { place } = made();
    const { found } = await troubled(place, which);
    const seen = new Set<string>();
    const named = found.map((f) => {
      // The same finding keeps its name over versions, whatever numbers are in it.
      const id = `${f.case}-${digestOf(new Map([["", f.what.replace(/[-\d.]+/g, "#")]])).slice(0, 6)}`;
      return { id, weight: f.weight, what: plain(f.what) };
    });
    const unique = named.filter((f) => !seen.has(f.id) && seen.add(f.id));
    for (const f of unique)
      if (f.weight === "broken") meet(book, "break", f.what);
    // A part of the cases says nothing about the rest.
    if (!which) book.trouble = { digest, found: unique };
    project.note(
      "trouble",
      unique.map((f) => `${f.id} ${f.weight}`).join(", ") || "nothing broke",
    );
    return { digest, found: unique };
  }
  const troubles = () =>
    (book.trouble?.found ?? []).filter(
      (f) =>
        f.weight === "broken" ||
        // A small wish later does not open what was decided long ago.
        (!book.meant?.[f.id] && !book.wishes.length),
    );
  const shows = (p: { by: Walked[string]["by"]; what: string }) => {
    if (p.by === "scenario" && !project.files.has(`scenarios/${p.what}.json`))
      throw Error(`There is no scenarios/${p.what}.json`);
    if (p.by === "picture" && !pictureOf(p.what))
      throw Error(`There is no picture ${p.what}. Take it with play`);
    if (p.by === "play" && !book.seen.played && !book.seen.pictures)
      throw Error("Nobody played this game yet");
  };
  const unwalked = () =>
    book.journey
      ? openMoments(book.journey, book.walked, (what) =>
          project.files.has(`scenarios/${what}.json`),
        )
      : [];
  const lost = (o: Overlooked) => `${o.id} (${o.why}): ${o.do} ${o.moment}`;
  /** Whatever is found gets a number and waits for an answer. */
  function finds(all: Omit<Overlooked, "id" | "state" | "digest">[]) {
    const list = (book.overlooked ??= []);
    const next = all.map(
      (f, i): Overlooked => ({
        ...f,
        id: `gap-${list.length + i + 1}`,
        state: "open",
        ...(f.when === "game" ? { digest: project.digest } : {}),
      }),
    );
    list.push(...next);
    for (const n of next) project.note("overlooked", lost(n));
    return next;
  }
  const proven = (id: string) => {
    const { proof } = book.criteria.find((c) => c.id === id)!;
    if (!proof) return false;
    return (
      proof.by !== "scenario" ||
      project.files.has(`scenarios/${proof.what}.json`)
    );
  };
  /** A picture by its name, also one from before a restart. */
  function pictureOf(name: string): Shot | undefined {
    const known = taken.get(name);
    if (known) return known;
    const n = /^[a-z]+-(\d+)$/.exec(name)?.[1];
    const file = join(album, `${n}.jpg`);
    const said = book.log.findLast(
      (l) => l.kind === "picture" && l.text.startsWith(name + ":"),
    );
    return n && said && existsSync(file)
      ? { name, shows: said.text.slice(name.length + 2), file }
      : undefined;
  }
  /** What still stands between this game and the customer. */
  function missing(): string[] {
    const { digest } = project;
    const now = book.versions.findLast((v) => v.digest === digest);
    const open = book.problems.filter(
      (p) => p.state === "open" && p.weight === "blocking",
    );
    return [
      ...(nameless(project)
        ? ["The game has no name yet, see title in game.json"]
        : []),
      ...(now?.green
        ? []
        : [
            now
              ? `Version ${now.n} does not pass: ${now.failed?.join(", ")}`
              : "These files were never fully checked",
          ]),
      ...(process.env.RISEBRICK_TYPES
        ? []
        : [
            "The types of Roblox are not installed, nobody can vouch for the code",
          ]),
      ...(book.criteria.length
        ? []
        : [
            "There are no criteria, so nobody knows when the wish is fulfilled",
          ]),
      ...(book.criteria.length && !book.criteria.some((c) => c.from)
        ? ["No criterion says what the customer asked for (from)"]
        : []),
      ...vanished(project).map(
        (x) =>
          `The customer has a game with ${x} in it, now it is gone. Bring it back, or note the decision with its name in it`,
      ),
      ...(book.seen.refused === digest
        ? ["Nothing was changed since the reviewer said not yet"]
        : []),
      ...(book.direction || book.wishes.length
        ? []
        : ["Nobody decided what is extraordinary about this game (direction)"]),
      ...book.parts
        .filter((p) => p.state === "open" || p.state === "weak")
        .map((p) =>
          p.state === "open"
            ? `Nobody saw ${p.id} arrive in the game (judge_part): ${cut(p.what, 200)}`
            : `${p.id} is there and weak: ${p.next?.join(" | ")}`,
        ),
      ...(book.direction && !book.direction.amount && !book.wishes.length
        ? [
            "Nobody decided how large this game is and how much there is in it (change_direction: size, amount)",
          ]
        : []),
      ...(book.journey || book.wishes.length
        ? []
        : ["Nobody thought the way of a player through to its end (journey)"]),
      ...(book.wishes.length
        ? []
        : unwalked().map(
            (b) =>
              `Nobody walked ${b.id} in the running game (journey, walked${book.walked?.[b.id] ? ", here only by a scenario, because the round is decided or begins again" : ""}): ${cut(b.name, 120)}`,
          )),
      ...(book.overlooked ?? [])
        .filter((g) => g.state === "open")
        .map((g) => `Overlooked and not answered: ${lost(g)}`),
      ...troubles().map(
        (f) =>
          `${f.weight === "broken" ? "Breaks" : "Look at this, or say why it is meant so"} (trouble, ${f.id}): ${f.what}`,
      ),
      ...(aimless().length && !book.wishes.length
        ? [
            `Made without saying what it does for the idea (part, files): ${aimless().join(", ")}`,
          ]
        : []),
      ...book.criteria
        .filter((c) => !proven(c.id))
        .map((c) => `No proof for ${c.id}: ${c.what}`),
      ...book.tasks
        .filter((t) => t.state === "open" || t.state === "doing")
        .map((t) => `Not done: ${t.id}: ${t.what}`),
      ...open.map((p) => `Open problem ${p.id}: ${p.what}`),
      ...(book.seen.played
        ? []
        : ["No test player was ever in this game (test_players)"]),
    ];
  }

  const hands: {
    [K in ToolName]: (
      a: z.infer<(typeof definitions)[K][1]>,
    ) => string | Result | Promise<string | Result>;
  } = {
    status: () => told(brief(project)),
    together: ({ steps }) => together(steps),
    open_tools: ({ names }) => {
      const there = offeredTools().flatMap((t) =>
        t.defer_loading ? [t.name] : [],
      );
      const strange = names.filter((n) => !there.includes(n));
      if (strange.length)
        throw Error(
          `${strange.join(", ")}: not to be opened. There are: ${there.join(", ")}`,
        );
      return { text: names.join(", "), opens: [...new Set(names)] };
    },
    plan: ({ vision, tasks = [] }) => {
      if (vision) book.vision = vision;
      for (const t of tasks) {
        const old = book.tasks.findIndex((x) => x.id === t.id);
        if (old < 0) book.tasks.push(t);
        else book.tasks[old] = { ...book.tasks[old], ...t };
      }
      const ids = new Set(book.tasks.map((t) => t.id));
      const lost = book.tasks.flatMap((t) =>
        t.needs.filter((n) => !ids.has(n)).map((n) => `${t.id} needs ${n}`),
      );
      const circle = book.tasks.filter((t) => t.state === "open").length
        ? project.ready().length === 0
        : false;
      return keep(
        told({
          ready: project.ready().map((t) => t.id),
          left: book.tasks.filter((t) => /open|doing/.test(t.state)).length,
          ...(lost.length ? { unknown: lost } : {}),
          ...(circle ? { warning: "The tasks wait for each other" } : {}),
        }),
      );
    },
    direction: ({ set, because }) => {
      const now = book.direction;
      if (!set) return now ? told(now, 30_000) : "Nothing is decided yet";
      if (now && !because)
        throw Error("Say why the direction changes (because)");
      const next = Direction.safeParse({ ...now, ...set });
      if (!next.success) throw Error(z.prettifyError(next.error));
      project.direct(next.data, because);
      return keep(
        told({
          parts: book.parts.map((p) => `${p.id}: ${p.state}`),
          first: next.data.prove,
        }),
      );
    },
    part: ({ id, drop, accept, because, ...say }) => {
      const at = book.parts.findIndex((p) => p.id === id);
      const old = book.parts[at] as Part | undefined;
      if (drop || accept) {
        if (!old) throw Error("There is no part " + id);
        if (!because) throw Error("Say why (because)");
        if (drop && old.promised)
          throw Error(
            `${id} is promised by the direction. Change the direction if it is wrong`,
          );
        if (accept && old.looks < limits.looks)
          throw Error(
            `${id} was looked at ${old.looks} times. Improve it, let others think about it (ideas), or change what it is`,
          );
        if (drop) book.parts.splice(at, 1);
        else old.state = "accepted";
        project.note(
          "decision",
          `${drop ? "dropped" : "let through although it is weak:"} ${id}. ${because}`,
        );
        return keep("kept");
      }
      const { kind = old?.kind, what = old?.what, ...rest } = say;
      if (!kind || !what) throw Error("A new part needs kind and what");
      if (old?.promised && (kind !== old.kind || what !== old.what))
        throw Error(`${id} is what the direction says. Change it there`);
      const part: Part = {
        ...(old ?? { state: "open" as const, looks: 0 }),
        ...rest,
        id,
        kind,
        what,
      };
      if (!old && !(part.serves && part.ours))
        throw Error(
          "Say what it does for the game (serves) and what ours does instead of the usual (ours)",
        );
      if (old) book.parts[at] = part;
      else book.parts.push(part);
      const near = book.parts.filter(
        (p) =>
          p.id !== id &&
          (part.touches?.includes(p.id) || p.touches?.includes(id)),
      );
      const d = book.direction;
      const say_ = (p: Part) => `${p.id}: ${cut(p.ours ?? p.what, 260)}`;
      return keep(
        told(
          {
            part: { id, what, state: part.state },
            ...(d
              ? {
                  game: { idea: d.idea, rule: d.rule, voice: d.voice },
                  ties: d.ties,
                  wouldBeOrdinary: d.ordinary,
                }
              : {}),
            neighbours: near.map(say_),
            mustNotResemble: book.parts
              .filter((p) => p.kind === kind && p.id !== id)
              .map(say_),
            thinkOf: considerations[kind],
            ...(book.journey
              ? {
                  onTheWay: book.journey.beats
                    .filter((b) => b.parts.includes(id))
                    .map(
                      (b) => `${b.id}: ${cut(b.sees, 200)} ${cut(b.does, 160)}`,
                    ),
                }
              : {}),
            known: knowhow(`${kind} ${what} ${part.ours ?? ""}`, 5).map(
              ({ from, text }) => `${cut(text, 700)} (${from})`,
            ),
            ...(near.length || kind === "sound" || kind === "heart"
              ? {}
              : {
                  alone:
                    "Nothing is said to touch it. What does it change elsewhere, and what changes it?",
                }),
          },
          16_000,
        ),
      );
    },
    journey: ({ id, set, remove = [], because, walked = [] }) => {
      if (set || remove.length) {
        const old = book.journey;
        if (old && !because) throw Error("Say why the way changes (because)");
        const beats = [
          ...(old?.beats ?? [])
            .filter((b) => !remove.includes(b.id))
            .map((b) => set?.beats?.find((n) => n.id === b.id) ?? b),
          ...(set?.beats ?? []).filter(
            (n) => !old?.beats.some((b) => b.id === n.id),
          ),
        ];
        const next = Journey.safeParse({ ...old, ...set, beats });
        if (!next.success) throw Error(z.prettifyError(next.error));
        const holes = holesIn(next.data, book.parts);
        if (holes.length)
          throw Error("This way has holes:\n- " + holes.join("\n- "));
        // What became another moment has to be walked again.
        for (const b of next.data.beats)
          if (
            JSON.stringify(b) !==
            JSON.stringify(old?.beats.find((x) => x.id === b.id))
          )
            delete book.walked?.[b.id];
        book.journey = next.data;
        if (old) project.note("decision", "The way changed: " + because);
      }
      const { journey } = book;
      if (!journey) return "Nobody wrote the way yet";
      for (const w of walked) {
        if (!journey.beats.some((b) => b.id === w.id))
          throw Error("There is no moment " + w.id);
        shows(w);
        (book.walked ??= {})[w.id] = {
          by: w.by,
          what: w.what,
          digest: project.digest,
        };
      }
      if (id) {
        const one = journey.beats.find((b) => b.id === id);
        if (!one) throw Error("There is no moment " + id);
        return keep(told(one));
      }
      if (set || remove.length || walked.length)
        return keep(told({ notWalkedYet: unwalked().map((b) => b.id) }));
      return told(journey, 60_000);
    },
    overlooked: async ({ about, answer = [] }) => {
      const list = (book.overlooked ??= []);
      for (const a of answer) {
        const one = list.find((g) => g.id === a.id);
        if (!one) throw Error("Nothing was found under " + a.id);
        if (a.state === "done" && one.digest === project.digest)
          throw Error(
            `${a.id}: the files are exactly those in which it was missing`,
          );
        one.state = a.state;
        one.answer = a.because;
        project.note("decision", `${a.id} ${a.state}: ${a.because}`);
      }
      if (about) {
        if (!o.gaps) throw Error("There is nobody here who could look");
        finds(await o.gaps({ about }));
      }
      return keep(
        told(
          list
            .filter((g) => g.state === "open")
            .map(({ id, what, moment, without, do: d, why }) => ({
              id,
              what,
              moment,
              without,
              do: d,
              why,
            })),
        ),
      );
    },
    trouble: async ({ which, meant = [] }) => {
      const { found } = await disturb(which?.length ? which : undefined);
      for (const m of meant) {
        const one = found.find((f) => f.id === m.id);
        if (!one) throw Error("Nothing was found under " + m.id);
        if (one.weight === "broken")
          throw Error(`${m.id} is broken, nobody could want it`);
        (book.meant ??= {})[m.id] = m.because;
        project.note("decision", `${m.id} is meant so: ${m.because}`);
      }
      return keep(
        told({
          found: found.map((f) => ({
            ...f,
            ...(book.meant?.[f.id] ? { meantSo: book.meant[f.id] } : {}),
          })),
          note: "A rebuilt server. It finds what breaks or stays silent, not how it feels",
        }),
      );
    },
    criteria: ({ add = [], prove = [], drop = [] }) => {
      for (const c of add) {
        const old = book.criteria.find((x) => x.id === c.id);
        if (old?.from && (c.from !== old.from || c.what !== old.what))
          throw Error(`${c.id} is a wish of the customer and stays as it is`);
        if (old) Object.assign(old, c);
        else book.criteria.push(c);
      }
      for (const d of drop) {
        const at = book.criteria.findIndex((c) => c.id === d.id);
        if (at < 0) throw Error("There is no criterion " + d.id);
        if (book.criteria[at].from)
          throw Error(
            `${d.id} is what the customer asked for. If it cannot be done, open a problem that says why`,
          );
        book.criteria.splice(at, 1);
        project.note("decision", `dropped criterion ${d.id}: ${d.why}`);
      }
      for (const p of prove) {
        const c = book.criteria.find((x) => x.id === p.id);
        if (!c) throw Error("There is no criterion " + p.id);
        shows(p);
        c.proof = {
          by: p.by,
          what: p.what,
          digest: project.digest,
          version: book.versions.at(-1)?.n ?? 0,
        };
      }
      return keep(
        told({
          open: book.criteria.filter((c) => !proven(c.id)).map((c) => c.id),
          proven: book.criteria.filter((c) => proven(c.id)).map((c) => c.id),
        }),
      );
    },
    note: ({ kind, text }) => {
      project.note(kind, text);
      return keep("kept");
    },
    problem: ({ problems }) => {
      for (const p of problems) {
        const old = book.problems.find((x) => x.id === p.id);
        if (old?.review && p.state === "accepted")
          throw Error(
            `${p.id} was found by the reviewer. It is solved or it stays open`,
          );
        if (
          old?.review &&
          p.state === "solved" &&
          book.seen.refused === project.digest
        )
          throw Error(
            `${p.id}: the files are exactly those in which it was found`,
          );
        if (old?.review && old.weight === "blocking" && p.weight === "minor")
          throw Error(`${p.id}: how much it weighs is for the reviewer to say`);
        if (old)
          Object.assign(old, p, {
            tried: [...new Set([...old.tried, ...p.tried])].slice(-20),
          });
        else book.problems.push(p);
      }
      return keep(
        told({
          open: book.problems
            .filter((p) => p.state === "open")
            .map((p) => `${p.id} (${p.weight})`),
        }),
      );
    },
    recall: ({ text }) => {
      const file = join(project.dir, "log.jsonl");
      const find = text.toLowerCase();
      const rows = existsSync(file)
        ? readFileSync(file, "utf8")
            .split("\n")
            .filter((l) => l.toLowerCase().includes(find))
        : [];
      return rows.length ? cut(rows.slice(-25).join("\n"), 12_000) : "nothing";
    },
    list_files: () =>
      told({
        files: [...project.files].map(
          ([p, t]) => `${p} (${t.split("\n").length} lines)`,
        ),
        kinds: kinds.map(({ path, about }) => ({ path, about })),
      }),
    read_rest: ({ id, from = 0, find }) => {
      const file = join(rest, id);
      if (!existsSync(file)) throw Error("There is no such answer any more");
      const text = readFileSync(file, "utf8");
      if (!find) {
        const part = text.slice(from, from + 16_000);
        const left = text.length - from - part.length;
        return part + (left > 0 ? `\n[${left} more letters after this]` : "");
      }
      const places: string[] = [];
      for (
        let at = text.indexOf(find, from);
        at >= 0 && places.length < 20;
        at = text.indexOf(find, at + 400)
      )
        places.push(`${at}: …${text.slice(Math.max(0, at - 200), at + 400)}…`);
      return places.join("\n") || "nothing";
    },
    read_file: ({ path, from = 1, to }) => {
      const text = project.files.get(path);
      if (text === undefined) throw Error("There is no file " + path);
      const lines = text.split("\n");
      return cut(
        lines
          .slice(from - 1, to)
          .map((l, i) => `${from + i}\t${l}`)
          .join("\n"),
        60_000,
      );
    },
    search_files: ({ text, inside = "" }) => {
      const rows = [...project.files]
        .filter(([p]) => p.startsWith(inside))
        .flatMap(([p, t]) =>
          t
            .split("\n")
            .flatMap((l, i) =>
              l.includes(text)
                ? [`${p}:${i + 1}: ${l.trim().slice(0, 200)}`]
                : [],
            ),
        );
      return rows.length
        ? rows.slice(0, 80).join("\n") +
            (rows.length > 80 ? `\nand ${rows.length - 80} more` : "")
        : "nothing";
    },
    write_file: ({ path, content }) => {
      if (path.endsWith(".json")) JSON.parse(content);
      const old = project.files.get(path);
      project.files.set(path, content);
      return keep(
        `${old === undefined ? "new" : "replaced"}: ${path}, ${content.split("\n").length} lines` +
          (old === undefined && aimless().includes(path)
            ? "\nNo part says yet what this does for the idea of the game (part, files)."
            : "") +
          strange(path, content),
      );
    },
    edit_file: ({ path, old, new: next, all }) => {
      const text = project.files.get(path);
      if (text === undefined) throw Error("There is no file " + path);
      const often = text.split(old).length - 1;
      if (!often) throw Error("old does not stand in " + path);
      if (often > 1 && !all)
        throw Error(`old stands in ${path} ${often} times, say which one`);
      const now = text.split(old).join(next);
      if (path.endsWith(".json"))
        try {
          JSON.parse(now);
        } catch (error) {
          throw Error(
            `${path} would no longer be JSON: ${(error as Error).message}`,
          );
        }
      project.files.set(path, now);
      return keep(
        `changed ${often} place${often > 1 ? "s" : ""} in ${path}` +
          strange(path, next),
      );
    },
    delete_file: ({ path }) => {
      if (path === "game.json") throw Error("A game needs its game.json");
      if (!project.files.delete(path)) throw Error("There is no file " + path);
      return keep("removed " + path);
    },
    connections: ({ about }) => told(wiring(project.files, about)),
    check: ({ stage, why }) => {
      const gates = check(stage === "full", why);
      const ok = gates.filter((g) => g.ok).map((g) => g.gate);
      const bad = gates.filter((g) => !g.ok);
      const v = book.versions.at(-1);
      const before = new Set(
        bad.flatMap((g) =>
          g.findings.slice(0, 3).map((f) => {
            const { sign } = meet(book, "check", `${g.gate}: ${f}`);
            return helps(book, sign);
          }),
        ),
      );
      const text = keep(
        cut(
          [
            ...(stage === "full" && v
              ? [
                  `Version ${v.n}: ${v.green ? "everything passes" : "does not pass"}, ${v.scenarios} scenarios played`,
                ]
              : []),
            ...bad.map(
              (g) =>
                `${g.gate} FAILED\n` +
                g.findings
                  .slice(0, 12)
                  .map((f) => "- " + f.slice(0, 900))
                  .join("\n"),
            ),
            "passed: " + (ok.join(", ") || "nothing"),
            ...(process.env.RISEBRICK_TYPES
              ? []
              : ["types were NOT checked, they are not installed"]),
            ...[...before].filter(Boolean),
          ].join("\n"),
          24_000,
        ),
      );
      return { text, failed: bad.length > 0 };
    },
    play: async ({ steps, watch, seed }) => {
      few(steps);
      const { place } = made();
      const { out, shots } = await probe(place, { steps, watch, seed }, "play");
      for (const s of shots) project.note("picture", `${s.name}: ${s.shows}`);
      if (shots.length) book.seen.pictures = project.digest;
      return keep({
        text:
          told(out, 24_000) +
          (steps.some((s) => /look|film/.test(s.do)) && !canSee()
            ? "\nNo pictures: this machine cannot draw."
            : ""),
        pictures: shots,
      });
    },
    build_route: (plan) => {
      const owner = book.parts.find((p) => p.id === plan.part);
      if (plan.part && !owner) throw Error("Unknown part " + plan.part);
      const next = routeFiles(project.files, plan);
      if (owner) {
        owner.files = [
          ...new Set([
            ...(owner.files ?? []),
            ...[...next.keys()].filter((k) => !project.files.has(k)),
          ]),
        ];
        owner.state = "open";
        owner.seen = undefined;
      }
      project.files = next;
      return keep(
        "Lobby → " +
          plan.places.map((p) => p.name).join(" → ") +
          " → " +
          plan.ending +
          ". " +
          plan.goals.length +
          " tasks. Edit world.json and systems/story/chapters.json. Add the signature mechanic and scenarios, check full and play before judging.",
      );
    },
    engine_draft: ({ sentence }) => {
      const spec = compileWith(sentence, []);
      project.version("before the draft of the engine", false, 0, [
        "not checked",
      ]);
      project.files = filesOf({
        ...spec,
        meta: {
          ...spec.meta,
          source: { kind: "prompt", prompt: book.request.slice(0, 4000) },
        },
      });
      project.note("decision", "began from a draft of the engine: " + sentence);
      return keep(
        `The planner built ${spec.meta.title}: ${spec.design.coreLoop}\n${project.files.size} files, list_files shows them. It decided everything itself, check whether it is what was asked for.`,
      );
    },
    add_ability: ({ id }) => {
      const one = loadAbilities().find(
        (a) => a.id === id.replace("ability/", ""),
      );
      if (!one) throw Error("There is no ability " + id);
      const spec = specOf(project.files);
      install(spec, one);
      const next = filesOf(spec);
      const more = [...next.keys()].filter((p) => !project.files.has(p));
      project.files = next;
      project.note("decision", "installed " + one.id);
      return keep("New files: " + more.join(", "));
    },
    view_models: async ({ names }) => {
      if (!canSee()) throw Error("This machine cannot draw pictures");
      const spec = specOf(project.files);
      const models = modelsOf(spec);
      const figures = (spec.world?.site?.figures ??
        spec.drawn?.figures ??
        {}) as NonNullable<GameSpec["drawn"]>["figures"];
      const unknown = names.filter((n) => !models[n]);
      if (unknown.length)
        throw Error("There is no model " + unknown.join(", "));
      // Far enough apart that none stands in front of another.
      const reach = names.map((n) =>
        Math.max(
          4,
          ...models[n].map((l) => {
            const [, at, size] = l
              .split("|")
              .map((x) => x.split(",").map(Number));
            return Math.max(
              ...[0, 1, 2].map(
                (k) =>
                  Math.abs(at?.[k] || 0) + (size?.[k] || 0) / (k === 1 ? 1 : 2),
              ),
            );
          }),
        ),
      );
      let x = 0;
      const places = reach.map((r, i) => {
        x += i ? reach[i - 1] + r + 4 : 0;
        return x;
      });
      const stage: GameSpec = {
        ...spec,
        world: undefined,
        story: [],
        assets: [],
        entry: undefined,
        scenarios: undefined,
        systems: ["world/models", "world/figures"].map((id) => ({
          id,
          config: {},
        })),
        drawn: {
          models: Object.fromEntries(names.map((n) => [n, models[n]])),
          figures: Object.fromEntries(
            names.filter((n) => figures[n]).map((n) => [n, figures[n]]),
          ),
        },
        custom: [
          {
            name: "Stage",
            side: "server",
            purpose: "Shows models",
            source: `--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	local all = { ${names.map((n, i) => `{ "${n}", ${places[i]} }`).join(", ")} } :: { { any } }
	for _, one in all do
		local model = ctx.systems["world/models"]:Make(one[1])
		model:PivotTo(CFrame.new(one[2], 0, 0))
		model.Parent = workspace
	end
end
return S
`,
          },
        ],
      };
      const result = writeProject(stage, join(project.dir, "stage"));
      const rojo = rojoGate(result);
      if (!rojo.ok) throw Error(rojo.findings.join("\n"));
      const looks = names.flatMap((_, i) =>
        [
          [0.9, -2],
          [-1.4, 1.7],
        ].map(([a, b]) => ({
          do: "look",
          from: [places[i] + reach[i] * a, reach[i] * 0.9, reach[i] * b],
          at: [places[i], reach[i] * 0.4, 0],
        })),
      );
      const { shots } = await probe(
        result.placeFile,
        {
          steps: [
            { do: "join", who: "Ann" },
            // Whoever watches does not stand in the picture.
            { do: "walk", who: "Ann", at: [0, 0, 40], speed: 200 },
            ...looks,
          ],
        },
        "model",
      );
      const named = shots.map((s, i) => ({
        ...s,
        shows: `${names[Math.floor(i / 2)]}, ${i % 2 ? "from behind" : "from in front"}`,
      }));
      for (const s of named) {
        taken.set(s.name, s);
        project.note("picture", `${s.name}: ${s.shows}`);
      }
      return keep({
        text: named.map((s) => `${s.name}: ${s.shows}`).join("\n"),
        pictures: named,
      });
    },
    test_players: async ({ minutes }) => {
      return keep(told(await players(minutes), 24_000));
    },

    judge_part: async ({ id, also = [], steps, question }) => {
      const ids = [id, ...also];
      if (new Set(ids).size !== ids.length) throw Error("Each part only once");
      const parts = ids.map((key) => {
        const part = book.parts.find((p) => p.id === key);
        if (!part)
          throw Error(`There is no part ${key}. Write it down with part`);
        return part;
      });
      if (!book.direction)
        throw Error("Without a direction nobody knows what it is for");
      few(steps);
      if (!steps.some((s) => /look|film/.test(s.do)))
        throw Error("Without a look nobody sees it");
      const motion = parts.find((p) => moving.has(p.kind));
      if (motion && !steps.some((s) => s.do === "film"))
        throw Error(
          `Nobody can judge ${motion.kind === "sequence" ? "a sequence" : "movement"} from single pictures. Film it (do film, during: what sets it off)`,
        );
      const pending = parts
        .map((part) => ({ part, seen: `${madeOf(part)} ${question ?? ""}` }))
        .filter(({ part, seen }) => {
          if (part.seen === seen && part.state === "weak")
            throw Error(
              `Nothing it is made in changed since the last look. It asked for: ${part.next?.join(" | ")}`,
            );
          return question || part.seen !== seen || part.state !== "there";
        });
      if (!pending.length)
        return `${ids.join(", ")} already judged, nothing changed. With a question somebody looks again.`;
      if (pending.length > 1 ? !o.parts : !o.part)
        throw Error("There is nobody here who could judge it");
      const { place } = made();
      const { out, shots } = await probe(place, { steps }, "part");
      for (const s of shots) project.note("picture", `${s.name}: ${s.shows}`);
      if (shots.length) book.seen.pictures = project.digest;
      const shared = {
        around: book.parts
          .filter((p) =>
            parts.some(
              (other) =>
                other.touches?.includes(p.id) || p.touches?.includes(other.id),
            ),
          )
          .map(({ id, what, state }) => ({ id, what, state })),
        played: cut(told(out, 14_000), 14_000),
        pictures: shots,
        question,
      };
      const views =
        pending.length === 1
          ? [await o.part!({ ...shared, part: pending[0].part })]
          : await o.parts!({ ...shared, parts: pending.map((p) => p.part) });
      if (views.length !== pending.length) throw Error("Incomplete review");
      const text = pending.map(({ part, seen }, i) => {
        const view = views[i];
        part.looks++;
        part.seen = seen;
        part.state = view.state === "there" ? "there" : "weak";
        part.next = view.next.map((n) => n.do);
        project.note(
          "part",
          `${part.id} ${view.state}: ${view.because}${part.next.length ? " Next: " + part.next.join(" | ") : ""}`,
        );
        return (
          (also.length ? part.id + " " : "") +
          told(view) +
          (part.state === "weak" && part.looks >= limits.looks
            ? `\nThis was look ${part.looks}. More of the same will not help: let others think about it (ideas), change what it is, or take it away.`
            : "")
        );
      });
      return keep({ text: text.join("\n"), pictures: shots });
    },
    fresh_eyes: async ({ minutes }) => {
      const { stranger, match } = await look(minutes, false);
      return keep(told({ stranger, direction: match }, 20_000));
    },

    versions: () =>
      told(
        book.versions.map(
          (v) =>
            `${v.n}: ${v.green ? "passes" : "fails " + (v.failed?.join(", ") ?? "")}, ${v.why}`,
        ),
      ),
    compare: ({ from, to }) => {
      const [a, b] = [from, to].map((n) =>
        n ? project.filesAt(n) : project.files,
      );
      const names = [...new Set([...a.keys(), ...b.keys()])].filter(
        (p) => a.get(p) !== b.get(p),
      );
      if (!names.length) return "no difference";
      return cut(
        names
          .map((p) => {
            const [x, y] = [a.get(p), b.get(p)];
            if (x === undefined) return `+++ ${p} is new`;
            if (y === undefined) return `--- ${p} was removed`;
            const rows = diff(x.split("\n"), y.split("\n")) as [
              number,
              string,
            ][];
            return (
              `*** ${p}\n` +
              rows
                .filter(([op]) => op)
                .map(([op, line]) => (op > 0 ? "- " : "+ ") + line)
                .join("\n")
            );
          })
          .join("\n"),
        30_000,
      );
    },
    restore: ({ version }) => {
      const next = project.filesAt(version);
      const now = book.versions.findLast((v) => v.digest === project.digest);
      if (!now)
        project.version(`before going back to version ${version}`, false, 0, [
          "not checked",
        ]);
      project.files = next;
      project.note("decision", `went back to version ${version}`);
      return keep(`The files are those of version ${version} again`);
    },
    format: ({ of }) => {
      const schema = (s: z.ZodType) =>
        z.toJSONSchema(s, { io: "input", target: "draft-7" });
      if (of === "game")
        return told(
          schema(
            GameSpec.omit({
              systems: true,
              custom: true,
              scenarios: true,
              world: true,
              drawn: true,
            }),
          ),
          40_000,
        );
      if (of === "scenario") return told(schema(Scenario), 40_000);
      if (of === "module")
        return told(
          schema(CustomModule.omit({ name: true, side: true, source: true })),
          40_000,
        );
      if (of === "world")
        return told(schema(GameSpec.shape.world.unwrap()), 90_000);
      if (of === "figure")
        return told({ how: figureHow, example: figureExample.figure }, 60_000);
      return [
        "One form a line: form|x,y,z|w,h,d|rrggbb|Material, optional |tiltx,tilty,tiltz.",
        "Forms: box, round (upright cylinder), roundX, roundZ, ball, egg, slope0 to slope3. Ground is y 0, front is -z, at most 90 lines.",
        "Code builds it with world/models :Make(name). A figure with the same name is shown instead of the forms, so for that a few lines with the right outline are enough.",
      ].join("\n");
    },
    lookup_api: (a) => {
      const hit = lookupApi(a.class, a.member);
      if (!hit) return "null";
      // An inherited member is described where it comes from.
      const owner = /^(\w+): /.exec(hit)?.[1] ?? a.class;
      const says = saysAbout(a.member ? owner : a.class, a.member);
      looked(`reference/engine/classes/${owner}`);
      return cut(says ? `${hit}\n\n${says}` : told(hit), 12_000);
    },
    search_docs: ({ query, also }) => {
      const answer = askManual(query, also);
      for (const f of answer.found ?? []) looked(f.page);
      return told(answer, 24_000);
    },
    read_docs: ({ page, where }) => {
      looked(page.includes("/") ? page : `reference/engine/classes/${page}`);
      return cut(readPage(page, where), 40_000);
    },
    search_library: ({ query }) => {
      if (withoutLibrary()) throw Error("There is no library in this build");
      const item = loadLibrary().get(query);
      if (item) {
        const { id, summary, config, dependsOn } = item;
        return told(
          { id, summary, config, dependsOn, runtime: runtimeApi(item), example: exampleIn(item) },
          24_000,
        );
      }
      // Each need on its own: a word that is everywhere hides the rare one else.
      const v = book.customer;
      const without = (v?.items ?? [])
        .filter((i) => i.force === "never")
        .map((i) => i.what);
      const shelf = shelfOf({ files: project.files });
      const there = [...project.files.keys()].flatMap((p) => {
        const m = /^systems\/(.+)\.json$/.exec(p);
        return m ? [m[1]] : [];
      });
      const needs = query.split(/\s*;\s*/).filter((n) => n.length > 1);
      return told(
        needs.slice(0, 8).map((need) => {
          const { hits, sure } = find(shelf, need, {
            without,
            there,
            most: needs.length > 1 ? 3 : 5,
          });
          return {
            ...(needs.length > 1 ? { need } : {}),
            sure,
            found: hits.map(({ score: _, ...h }) => h),
          };
        }),
      );
    },
    read_library: ({ id, side }) => {
      if (withoutLibrary()) throw Error("There is no library in this build");
      if (id.startsWith("ability/")) {
        const one = loadAbilities().find((a) => "ability/" + a.id === id);
        if (!one) throw Error("There is no " + id);
        return told(one, 60_000);
      }
      const item = loadLibrary().get(id);
      if (!item) throw Error("The library has no " + id);
      const sides = (["shared", "server", "client"] as const).filter(
        (s) => item.sides[s],
      );
      if (!side || !item.sides[side])
        throw Error(`${id} has the sides ${sides.join(", ")}`);
      return cut(readFileSync(join(item.dir, side + ".luau"), "utf8"), 60_000);
    },
    knowledge: ({ question }) =>
      told(question ? knowhow(question) : shelves(), 20_000),
    ideas: async ({ about }) => {
      if (!o.ideas) throw Error("There are no other designers here");
      return told(await o.ideas(about), 40_000);
    },
    study_games: async ({ about }) => {
      if (!o.games) throw Error("This machine may not look outside");
      // Real games do not change within one order, so nobody reads them twice.
      const key = [...new Set(about.toLowerCase().match(/[\p{L}\d]+/gu))]
        .sort()
        .join(" ");
      if (!studied.has(key)) studied.set(key, await o.games(about));
      return told(studied.get(key), 30_000);
    },
    finish: async ({ summary }) => {
      // What breaks when somebody dies or leaves is found before anybody judges.
      if (book.versions.findLast((v) => v.digest === project.digest)?.green)
        await disturb();
      const first = missing();
      if (first.length)
        return keep("Not finished:\n" + first.map((m) => "- " + m).join("\n"));
      // Everything measurable holds. Now somebody looks who did not build it.
      if (!o.review)
        return keep("Not finished:\n- There is nobody here who could judge it");
      if (book.seen.reviewed !== project.digest) {
        // They played another version than the one that goes out.
        if (book.seen.played !== project.digest) await players(3);
        const shots = canSee() ? await firstLook() : [];
        for (const s of shots) project.note("picture", `${s.name}: ${s.shows}`);
        // What the first minute does not show: the pictures it counts as proof.
        const own = [
          ...book.criteria.flatMap(({ proof }) =>
            proof?.by === "picture" ? (pictureOf(proof.what) ?? []) : [],
          ),
          ...[...taken.values()].slice(-6),
          // Without a film nobody may say how anything moves.
          ...[...taken.values()].filter(isFilm).slice(-3),
        ]
          .filter((s, i, all) => all.findIndex((x) => x.name === s.name) === i)
          .slice(0, 15);
        // Whether the idea survived is asked before whether the rest is in order.
        const lift =
          o.look && book.direction && !book.wishes.length
            ? (await look(3, true)).match
            : undefined;
        const pictures = [
          ...shots,
          ...own.filter((s) => !shots.some((x) => x.name === s.name)),
        ];
        const view = {
          visit: cut(visited, 9000),
          stranger: book.look?.stranger,
          pictures,
        };
        // Once, when all of it stands: what did everybody overlook?
        if (
          o.gaps &&
          book.direction &&
          !book.wishes.length &&
          !book.overlooked?.some((g) => g.when === "game")
        ) {
          const gaps = finds(await o.gaps({ built: view }));
          if (gaps.length)
            return keep(
              "Not finished. People who each look after one thing went through the game and nobody had thought of this:\n" +
                gaps.map((g) => "- " + lost(g)).join("\n") +
                "\nAnswer each one with overlooked: done, or left with a reason.",
            );
          (book.overlooked ??= []).push({
            id: "gap-none",
            when: "game",
            what: "Nothing was missing",
            moment: "",
            without: "",
            do: "",
            why: "expected",
            state: "left",
          });
        }
        const seen = await o.review(pictures);
        // Good and theirs are two questions, so two answer them.
        const theirs = await o.advocate?.(view);
        book.reviews++;
        book.seen.reviewed = project.digest;
        // What the last review found is judged again with the new eyes.
        for (const p of book.problems)
          if (p.review && p.state === "open") p.state = "solved";
        const unmet = seen.criteria.filter(
          (c) => !c.met && book.criteria.some((x) => x.id === c.id),
        );
        for (const c of unmet)
          delete book.criteria.find((x) => x.id === c.id)!.proof;
        const firm = (id: string) =>
          book.customer?.items.some(
            (i) => `c-${i.id}`.slice(0, 40) === id && i.force !== "wish",
          ) ?? true;
        const foreign = [
          ...(theirs?.items ?? [])
            .filter((i) => /different|missing/.test(i.state))
            .map((i) => ({
              what: `For the customer ${i.id} is ${i.state}: ${i.because}`,
              weight: firm(i.id) ? ("blocking" as const) : ("minor" as const),
            })),
          ...(theirs?.against ?? []).map((a) => ({
            what: `The customer did not want this: ${a}`,
            weight: "blocking" as const,
          })),
          ...(theirs?.next ?? []).map((n) => ({
            what: `${n.do} Because: ${n.because}`,
            weight: theirs!.theirs ? ("minor" as const) : ("blocking" as const),
          })),
        ];
        const dull = [
          ...seen.problems.map((p) => ({
            what: p.field ? `${p.field}: ${p.what}` : p.what,
            weight: p.weight,
          })),
          ...(lift?.next ?? []).map((n) => ({
            what: `${n.do} Because: ${n.because}`,
            weight: lift!.say === "go on" ? ("minor" as const) : n.weight,
          })),
        ];
        const stops = (all: { what: string; weight: string }[]) =>
          all.filter((x) => x.weight === "blocking").map((x) => x.what);
        const part = (bad: string[], good: string[]): Dimension => ({
          ok: !bad.length,
          why: (bad.length ? bad : good).map((w) => cut(w, 500)),
        });
        book.acceptance = {
          digest: project.digest,
          customer: theirs
            ? {
                ...part(
                  [
                    ...stops(foreign),
                    ...(theirs.theirs || stops(foreign).length
                      ? []
                      : [theirs.because]),
                  ],
                  [theirs.because],
                ),
                unseen: theirs.items
                  .filter((i) => i.state === "unseen")
                  .map((i) => i.because),
              }
            : { ok: false, why: ["Nobody asked for the customer"] },
          quality: {
            ...part(
              [
                ...unmet.map((c) => c.because),
                ...stops(dull),
                ...(seen.ship ? [] : ["The reviewer would not give it out"]),
              ],
              [
                ...seen.good,
                "A reviewer who did not build it would give it out",
              ],
            ),
            unseen: seen.fields
              .filter((f) => f.is === "unseen")
              .map((f) => `${f.id}: ${f.sees}`),
          },
          technical: technically(book, project.digest),
        };
        const found = [
          ...foreign,
          ...unmet.map((c) => ({
            what: `${c.id} is not met: ${c.because}`,
            weight: "blocking" as const,
          })),
          ...dull,
        ];
        for (const f of found) meet(book, "review", f.what);
        found.forEach((f, i) =>
          book.problems.push({
            id: `review-${book.reviews}-${i + 1}`,
            what: f.what.slice(0, 600),
            weight: f.weight,
            state: "open",
            tried: [],
            review: true,
          }),
        );
        if (seen.ship && !found.some((f) => f.weight === "blocking"))
          delete book.seen.refused;
        else book.seen.refused = project.digest;
        project.note(
          "review",
          `${seen.ship ? "ready" : "not yet"}. ${found.map((f) => f.what).join(" | ")}`,
        );
        if (!seen.ship && !found.some((f) => f.weight === "blocking"))
          book.problems.push({
            id: `review-${book.reviews}-0`,
            what: "The reviewer would not give it to the customer yet",
            weight: "blocking",
            state: "open",
            tried: [],
            review: true,
          });
      }
      const left = missing();
      if (left.length)
        return keep(
          `Somebody looked at it who did not build it (review ${book.reviews}). Not finished:\n` +
            left.map((m) => "- " + m).join("\n"),
        );
      book.state = "finished";
      project.note("finished", summary);
      return keep("finished");
    },
  };

  /** A row of steps the model wrote down in one go. Only tools it has anyway. */
  async function together(
    steps: z.infer<(typeof definitions)["together"][1]>["steps"],
  ): Promise<Result> {
    const said: string[] = [];
    const pictures: Shot[] = [];
    let ok = true;
    const fill = (v: unknown, by: string): unknown =>
      typeof v === "string"
        ? v.replaceAll("{}", () => by)
        : Array.isArray(v)
          ? v.map((x) => fill(x, by))
          : v && typeof v === "object"
            ? Object.fromEntries(
                Object.entries(v).map(([k, x]) => [k, fill(x, by)]),
              )
            : v;
    for (const [i, s] of steps.entries()) {
      const label = `${i + 1} ${s.tool}`;
      const when = s.when ?? "ok";
      if (when !== "always" && (when === "ok") !== ok) {
        said.push(
          `${label}: not done, ${ok ? "nothing went wrong" : "something before went wrong"}`,
        );
        continue;
      }
      if (/^(?:together|open_tools|finish)$/.test(s.tool))
        throw Error(`${s.tool} cannot be a step`);
      // Whether the next steps run is decided once, not in the middle of these.
      let fine = true;
      for (const by of s.each ?? [undefined]) {
        const head = by === undefined ? label : `${label} ${by}`;
        try {
          const input = by === undefined ? s.input : fill(s.input ?? {}, by);
          const got = await use(s.tool, input);
          pictures.push(...(got.pictures ?? []));
          if (got.failed) fine = false;
          const lines = s.find
            ? got.text.split("\n").filter((l) => l.includes(s.find!))
            : undefined;
          const text = got.failed
            ? got.text
            : lines
              ? lines.join("\n") || `nothing with ${s.find}`
              : s.show === "nothing"
                ? "done"
                : s.show === "short"
                  ? cut(got.text, 400)
                  : got.text;
          said.push(`${head}: ${cut(text, 24_000)}`);
        } catch (error) {
          fine = false;
          said.push(`${head} FAILED: ${(error as Error).message}`);
        }
      }
      if (!fine) ok = false;
    }
    return { text: cut(said.join("\n\n"), 60_000), pictures, failed: !ok };
  }
  async function use(called: string, input: unknown): Promise<Result> {
    const tool = Object.hasOwn(forms, called)
      ? forms[called as keyof typeof forms]
      : called;
    const one = Object.hasOwn(definitions, tool)
      ? definitions[tool as ToolName]
      : undefined;
    if (!one) throw Error("There is no tool " + tool);
    const args = one[1].safeParse(input ?? {});
    if (!args.success) throw Error(z.prettifyError(args.error).slice(0, 2000));
    const answer = await Promise.resolve()
      .then(() =>
        (hands[tool as ToolName] as (a: unknown) => Result | string)(args.data),
      )
      .catch((error: Error) => {
        throw Error(plain(error.message));
      });
    const { text, pictures, ...more }: Result =
      typeof answer === "string" ? { text: answer, pictures: [] } : answer;
    return { ...more, text: plain(text), pictures };
  }
  return { use, missing, made, check, taken };
}
/** Pictures behind the words that name them, the way a model gets them. */
type Shown = Extract<
  Message["content"],
  { type: "tool_result" }[]
>[number]["content"];
export const shown = ({ text, pictures = [], opens }: Result): Shown =>
  opens
    ? opens.map((tool_name) => ({ type: "tool_reference" as const, tool_name }))
    : pictures.length
      ? [
          { type: "text" as const, text },
          ...pictures.flatMap((p) => [
            { type: "text" as const, text: `Picture ${p.name}: ${p.shows}` },
            { type: "picture", name: p.name, file: p.file } as Seen,
          ]),
        ]
      : text;

/** What the customer already had and nobody decided to take away. */
export function vanished({ files, book }: Project): string[] {
  const had = book.delivered?.at(-1);
  if (!had) return [];
  const said = book.log
    .filter((l) => l.kind === "decision")
    .map((l) => l.text)
    .join("\n");
  return [
    ...had.systems.map((s) => ["systems/", s]),
    ...had.scenarios.map((s) => ["scenarios/", s]),
  ]
    .filter(([at, s]) => !files.has(`${at}${s}.json`) && !said.includes(s))
    .map(([at, s]) => at + s);
}
/** Everything somebody needs who opens this project for the first time. */
export function brief(project: Project) {
  const { book } = project;
  const by = (state: string) =>
    book.tasks
      .filter((t) => t.state === state)
      .map((t) => `${t.id}: ${t.what}`);
  return {
    ...(book.customer
      ? { customer: tellVision(book.customer) }
      : { request: book.request }),
    ...(book.wishes.length ? { laterWishes: book.wishes } : {}),
    ...(book.direction ? { direction: book.direction } : {}),
    ...(book.worries?.length ? { saidAgainstIt: book.worries } : {}),
    ...(book.turnsTaken?.length ? { directionChanged: book.turnsTaken } : {}),
    ...(book.vision ? { vision: book.vision } : {}),
    ...(book.journey
      ? { journey: tellJourney(book.journey, book.walked) }
      : {}),
    ...(book.overlooked?.some((g) => g.state === "open")
      ? {
          overlooked: book.overlooked
            .filter((g) => g.state === "open")
            .map(({ id, do: d, moment, why }) => ({ id, do: d, moment, why })),
        }
      : {}),
    parts: book.parts.map((p) => ({
      id: p.id,
      kind: p.kind,
      // What the direction says already is not said twice.
      ...(p.promised && book.direction ? {} : { what: p.what }),
      ...(p.ours ? { ours: p.ours } : {}),
      ...(p.files?.length ? { files: p.files } : {}),
      state: p.state,
      ...(p.state === "weak" ? { looks: p.looks, next: p.next } : {}),
    })),
    ...(book.look
      ? {
          lastLook: {
            version: book.look.version,
            stranger: book.look.stranger.tell,
            say: book.look.match.say,
            ordinary: book.look.match.ordinary,
            next: book.look.match.next.map((n) => n.do),
          },
        }
      : {}),
    criteria: book.criteria.map((c) => ({
      id: c.id,
      what: c.what,
      ...(c.from ? { from: c.from } : {}),
      proof: c.proof
        ? `${c.proof.by}: ${c.proof.what}${c.proof.digest === project.digest ? "" : " (the files changed since)"}`
        : "open",
    })),
    tasks: {
      now: project
        .ready()
        .map(
          (t) => `${t.id}${t.state === "doing" ? " (begun)" : ""}: ${t.what}`,
        ),
      waiting: book.tasks
        .filter((t) => t.state === "open" && !project.ready().includes(t))
        .map((t) => `${t.id} needs ${t.needs.join(", ")}`),
      done: by("done"),
    },
    problems: book.problems
      .filter((p) => p.state === "open")
      .map(({ id, what, weight, tried }) => ({ id, what, weight, tried })),
    versions: book.versions
      .slice(-8)
      .map((v) => `${v.n}: ${v.green ? "passes" : "fails"}, ${v.why}`),
    best: project.best?.n ?? "none passes yet",
    ...(book.delivered?.length
      ? {
          customerHas: {
            first: book.delivered[0].version,
            last: book.delivered.at(-1)!.version,
            note: "They played this one and went on from it. Change only what their new wish touches. Its systems and scenarios stay, unless you decide against one and note why.",
          },
        }
      : {}),
    decisions: book.log
      .filter((l) => l.kind === "decision" || l.kind === "question")
      .slice(-40)
      .map((l) => l.text),
    lately: book.log.slice(-12).map((l) => `${l.kind}: ${l.text}`),
    files: [...project.files.keys()],
    turns: book.turns,
  };
}
