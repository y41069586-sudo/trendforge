import { roughNames } from "./detail.ts";
import { mend, polished, unmet } from "./mend.ts";
import { forecast, rates } from "./forecast.ts";
import { learn, recall, guidance } from "./memory.ts";
import { factsOf, prepare, type Looking, type Prepared } from "./prepare.ts";
import {
  direct,
  storyboard,
  brief,
  Treatment,
  reviewDirection,
  type Direction,
} from "./director.ts";
import { references } from "./flow.ts";
import { productionRules } from "./workshop.ts";
import { synthesizeLedger } from "./ledger.ts";
import { synthesizeFormula, cargoRule } from "./formula.ts";
import { compileDelivery, isDelivery } from "./delivery.ts";
import { synthesize } from "./ownership.ts";
import { intent, compareIntent, type Intent } from "./intent.ts";
import { compileRoute } from "./route.ts";
import { complete } from "./complete.ts";
import { shorten, tellSteps } from "./steps.ts";
import {
  compareGame,
  until,
  designGame,
  rememberLook,
  lookAt,
  moodOf,
  wishes,
  type Design,
  type Studio,
  type Verdict,
} from "./blueprint.ts";
import { gatherBar } from "./bar.ts";
import type { Concept } from "./concept.ts";
import { graft, type Core } from "./core.ts";
import { dress, feeling } from "./style.ts";
import type { StyleSheet } from "./stylesheet.ts";
import { compileWorld, readBrief } from "./world-plan.ts";
import { composeDraft, unknownPlaces } from "./room-plan.ts";
import { loadPlaces } from "./places.ts";
import {
  designRequest,
  keepPlace,
  maxAttempts,
  maxDesigns,
  reviewDesign,
} from "./place-design.ts";
import { breakdown } from "./economics.ts";
import { trendBrief, repeatedLoop } from "./trends.ts";
import { knowledge } from "./knowledge.ts";
import { platform } from "./principles.ts";
import { direction, specialty } from "./direction.ts";
import { reviewExperience } from "./experience-review.ts";
import { adopt, measureWorld, readScene } from "./measure.ts";
import { pictures } from "./world-pictures.ts";
import { type Sense, walkThrough } from "./mind.ts";
import type { Findings } from "./research.ts";
import { canSee, afterLook, photograph, shotsOf, type Looked } from "./eyes.ts";
import { held } from "./bets.ts";
import { judged, playFun, reportOf } from "./fun.ts";
import { rowsFrom } from "./record.ts";
import { afterPlay, cure, playTen, reviewVisits } from "./stranger.ts";
import { reviewWorld, type Finding as WorldFinding } from "./world-review.ts";
import { repairWorld, type Attempt } from "./world-repair.ts";
import { decision, audit, rubric } from "./quality.ts";
import { World, manifest as available } from "./world.ts";
import { clusters } from "./furnish.ts";
import {
  appendFileSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  converse,
  owner,
  roles,
  roleSchema,
  withoutPlaces,
  type Role,
} from "./agents.ts";
import { workspace } from "./tools.ts";
import { deadline as clock } from "./deadline.ts";
import { Rejected, type Model } from "./llm.ts";
import {
  Contracts,
  CustomModule,
  GameSpec,
  parseSpec,
  type Scenario,
} from "./spec.ts";
import { writeProject, slugify } from "./build.ts";
import { libraryGates, runGates, typeGate, type GateResult } from "./gates.ts";
import { remember, searchSkills, reuse, reusableMechanic } from "./skills.ts";
import { compileWith, inventGame, recallGame, type Lesson } from "./invent.ts";
import { playerView, type PlayerView } from "./player-view.ts";
import { direct as directAtBench, type Directed } from "./direct.ts";
import {
  goThrough,
  grownRounds,
  maxRounds,
  tellGate,
  worst,
  type Passed,
} from "./gate.ts";
import { tellNumbers } from "./takes.ts";
import { simulate } from "./simulation.ts";
import { loadLibrary } from "./library.ts";
import { searchLibrary } from "./capabilities.ts";
import { searchDocs } from "./reference.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
export const Request = z
  .object({
    prompt: z.string().trim().min(1).max(20_000),
    trend: z.int().positive().optional(),
    twist: z.string().trim().min(5).max(500).optional(),
    budgetUsd: z.number().min(0).max(1000).default(0),
    maxHours: z.number().positive().max(24).default(4),
    maxTokens: z.int().min(0).max(100_000_000).default(200000),
    repairs: z.int().min(0).max(5).default(2),
  })
  .strict()
  .refine(
    (req) => !req.trend || req.twist,
    "A trend requires an original twist",
  );
export function mechanic(id: number): string {
  return trendBrief(id).loop;
}
const normalize = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\d]/gu, "");
export function example(prompt: string): GameSpec | undefined {
  for (const file of readdirSync(join(root, "examples")).filter((f) =>
    f.endsWith(".json"),
  )) {
    const spec = parseSpec(
      JSON.parse(readFileSync(join(root, "examples", file), "utf8")),
    );
    const source = spec.meta.source;
    if (
      source.kind === "prompt" &&
      normalize(source.prompt) === normalize(prompt)
    )
      return spec;
  }
}
export type Finding = {
  file: string;
  line: number | null;
  rule: string;
  text: string;
  suggestion: string;
};
function finding(rule: string, line: string): Finding {
  const loc = line.match(/([\w/.-]+\.luau)[:(](\d+)/);
  return {
    file: loc?.[1] ?? "spec.json",
    line: loc ? Number(loc[2]) : null,
    rule,
    text: line.slice(0, 800),
    suggestion:
      (
        {
          selene: "Correct the reported Luau diagnostic",
          "luau-lsp": "Check Roblox types and narrow optionals",
          custom: "Fix the failing module without modifying its checks",
          scenario:
            "Fix the module or correct the route of the players. Keep every expectation",
          mechanics:
            "Correct the rule, its conditions or the thing it names so it can fire",
          boot: "Fix the server code named in the trace",
          simulation: line.startsWith("simulatedAnimatedRooms")
            ? "Check server cue triggers, cooldown, client animation and cleanup"
            : "Correct objective order or progression",
          place: "Fix geometry or references",
        } as Record<string, string>
      )[rule] ?? "Correct the failing spec field and revalidate",
  };
}
type Event = {
  agent: string;
  model: string;
  input: number;
  output: number;
  usd: number;
  ms: number;
  round: number;
  result: string;
  attempt?: number;
  cacheWrite?: number;
  requestBytes?: number;
  cacheRead?: number;
};
export type Options = {
  loop?: boolean;
  route?: boolean;
  /** Builds an open world from the activities in the prompt, without a model. */
  world?: boolean;
  model?: Model;
  signal?: AbortSignal;
  replayOnly?: boolean;
  specialists?: boolean;
  /** Lets a model write missing abilities into a planned game instead of designing everything. On for real models. */
  learn?: boolean;
  /** Checks the exported world from planned viewpoints and tries local repairs. "full" also draws them. */
  visual?: "quick" | "full";
  base?: string;
  onCost?: (cost: {
    usd: number;
    inputTokens: number;
    outputTokens: number;
    unconfirmedUsd: number;
  }) => void;
  /** Study real games first and build from the completed idea. */
  look?: Looking;
  /** The chosen concept. The model then leads the build and the prompt only says where it came from. */
  concept?: Concept;
  /** Build only its core, or the rest around a core that was approved. */
  stage?: "core";
  core?: Core;
  /** A style sheet that is written already, otherwise the stylist writes one. */
  sheet?: StyleSheet;
  /** What the customer said about looks alone, whatever the game is. */
  looks?: string;
  /** What reading real games of this kind found out. */
  found?: Findings;
  /** What the wish means, thought through before the concept. */
  sense?: Sense;
  onStage?: (stage: string) => void;
};
type BuildRequest = z.output<typeof Request>;
const stripEntry = (prompt: string) =>
  prompt.replace(/^(?:lobby|ohne lobby|no lobby|without lobby)\s*:\s*/i, "");
function classify(
  req: BuildRequest,
  options: Pick<Options, "loop" | "route" | "world" | "replayOnly">,
  model: boolean,
) {
  if (
    options.loop &&
    (options.route || req.trend || req.twist || model || options.replayOnly)
  )
    throw Error(
      "Delivery composition is offline only and cannot be combined with route or replay",
    );
  if (options.route && (req.trend || req.twist || model || options.replayOnly))
    throw Error("Route composition is offline only");
  if (
    options.world &&
    (options.loop ||
      options.route ||
      req.trend ||
      req.twist ||
      model ||
      options.replayOnly)
  )
    throw Error("World composition is offline only");
  const brief = stripEntry(req.prompt);
  const delivery =
    options.loop ??
    (!req.trend &&
      !req.twist &&
      !model &&
      !options.route &&
      !options.world &&
      !options.replayOnly &&
      isDelivery(brief));
  return { brief, delivery };
}
/** Repairs may correct where players go, never what a scenario demands. */
function keepsExpectations(
  before: Scenario,
  after: Scenario[] | undefined,
): boolean {
  const demands = (s: Scenario) =>
    JSON.stringify([
      s.covers,
      s.steps
        .filter((t) => t.do === "expect")
        .map(({ attribute, op, value }) => [attribute, op, value]),
    ]);
  const match = after?.find((s) => s.name === before.name);
  return !!match && demands(match) === demands(before);
}
/** What a study found out about the game a prompt names. */
const referenceOf = (prepared?: Prepared) =>
  prepared?.reference?.parts.length
    ? {
        title: prepared.reference.title,
        parts: prepared.reference.parts,
        asked: prepared.reference.asked,
      }
    : undefined;
/** A valid open layout for the actions of a brief, as a start for the model. */
function outline(prompt: string) {
  try {
    const world = structuredClone(compileWorld(prompt).world) as World;
    // The layout is the help. Hundreds of model parts would fill the whole context.
    if (world.site) delete world.site.models;
    for (const room of world.rooms) if (room.area) delete room.area.set;
    return world;
  } catch {
    return undefined;
  }
}
/** Whether the offline planner can answer everything a brief asks for. */
export function buildable(
  req: Pick<BuildRequest, "trend" | "twist">,
  brief: string,
) {
  if (req.trend || req.twist) return false;
  const { activities, open } = readBrief(brief);
  return activities.length > 0 && !open.length;
}
function analyze(req: BuildRequest, analysis?: ReturnType<typeof trendBrief>) {
  return intent(
    [req.prompt, req.twist, analysis?.loop]
      .filter(Boolean)
      .join(". ")
      .slice(0, 6000),
  );
}
function roster(
  req: BuildRequest,
  plan: Intent,
  analysis?: ReturnType<typeof trendBrief>,
) {
  return direction(
    [req.prompt, req.twist, analysis?.tag, analysis?.loop]
      .filter(Boolean)
      .join(" "),
    plan,
  );
}

export function estimate(
  input: z.input<typeof Request>,
  options: {
    base?: string;
    route?: boolean;
    world?: boolean;
    loop?: boolean;
    paid?: boolean;
    fixture?: boolean;
  } = {},
) {
  const req = Request.parse(input);
  if (options.fixture && (options.paid || req.trend || !example(req.prompt)))
    throw Error("Unknown or incompatible fixture");
  const { brief, delivery } = classify(
    req,
    options,
    !!(options.fixture || options.paid),
  );
  const analysis = req.trend ? trendBrief(req.trend) : undefined;
  const plan = analyze(req, analysis);
  const skills = join(options.base ?? root, "skills");
  const query = [req.prompt, req.twist].filter(Boolean).join(". ");
  const memory = recall(
    join(skills, "memory"),
    plan,
    direct(query, plan),
    query,
  );
  function route() {
    if (options.fixture) return "test-model";
    if (options.paid || req.trend) return "model";
    if (delivery) {
      compileDelivery(brief);
      return "local-delivery";
    }
    if (options.route) {
      compileRoute(brief);
      return "local-route";
    }
    if (options.world) {
      compileWorld(brief);
      return "local-world";
    }
    if (example(req.prompt)) return "example";
    if (reuse(skills, req.prompt)) return "skill-replay";
    if (buildable(req, brief)) return "local-world";
    return "model";
  }
  const selected = route();
  let prices;
  if (selected === "model") {
    try {
      prices = rates();
    } catch {
      /* no rate card, never substitute free model use */
    }
  }
  return forecast(
    req,
    selected,
    plan,
    roster(req, plan, analysis),
    process.env.RISEBRICK_MODEL,
    prices,
    memory.hits.length,
    Buffer.byteLength(query),
  );
}

export async function generate(
  input: z.input<typeof Request>,
  options: Options = {},
) {
  const asked = Request.parse(input);
  const { model, concept } = options;
  if (
    concept &&
    (!model?.protocol ||
      asked.trend ||
      asked.twist ||
      options.loop ||
      options.route ||
      options.world ||
      options.replayOnly)
  )
    throw Error("A concept is built by a model and brings its own twist");
  const prepared =
    options.look && !asked.trend && !concept
      ? await prepare(asked.prompt, {
          ...options.look,
          dir: join(options.base ?? root, "skills", "studies"),
        })
      : undefined;
  const req = {
    ...asked,
    prompt: prepared?.brief.slice(0, 4000) ?? asked.prompt,
  };
  const start = Date.now(),
    deadline = start + req.maxHours * 3600000;
  const id = slugify(asked.prompt).slice(0, 42) + "-" + randomUUID();
  const skills = join(options.base ?? root, "skills");
  const dir = join(options.base ?? join(root, "out"), id);
  mkdirSync(dir, { recursive: true });
  const save = (file: string, obj: unknown) =>
    writeFileSync(
      join(dir, file),
      typeof obj === "string" ? obj : JSON.stringify(obj, null, 2),
    );
  const calls: Event[] = [];
  let round = 0,
    inputTokens = 0,
    outputTokens = 0,
    usd = 0,
    unconfirmedTokens = 0,
    unconfirmedUsd = 0;
  let denied:
    | {
        agent: string;
        attempt: number;
        round: number;
        tokens: number;
        usd: number;
      }
    | undefined;
  let estimateBeforeBuild: ReturnType<typeof forecast> | undefined;
  const costs = () => ({
    forecast: estimateBeforeBuild ?? null,
    denied: denied ?? null,
    remainingUsd: Math.max(0, req.budgetUsd - usd - unconfirmedUsd),
    unconfirmedTokens,
    remainingTokens: Math.max(
      0,
      req.maxTokens - inputTokens - outputTokens - unconfirmedTokens,
    ),
    id,
    calls,
    breakdown: breakdown(calls),
    inputTokens,
    outputTokens,
    usd,
    unconfirmedUsd,
    durationMs: Date.now() - start,
    repairs: round,
    budgetUsd: req.budgetUsd,
    maxTokens: req.maxTokens,
    maxHours: req.maxHours,
    maxRepairs: req.repairs,
  });
  const record = (event: Event) => {
    calls.push(event);
    inputTokens += event.input;
    outputTokens += event.output;
    usd += event.usd;
    appendFileSync(join(dir, "calls.jsonl"), JSON.stringify(event) + "\n");
    save("cost.json", costs());
    options.onCost?.(costs());
  };
  const remaining = () => {
    options.signal?.throwIfAborted();
    const left = deadline - Date.now();
    if (left < 1) throw Error("Time budget exhausted");
    return Math.floor(left);
  };
  async function local<T>(agent: string, fn: () => T): Promise<T> {
    options.onStage?.(agent);
    const then = Date.now();
    let result = "failed";
    try {
      remaining();
      const value = clock.run(remaining, fn);
      remaining();
      result = "ok";
      return value;
    } finally {
      record({
        agent,
        model: "local",
        ms: Date.now() - then,
        round,
        result,
        input: 0,
        output: 0,
        usd: 0,
      });
    }
  }
  const execute = workspace(dir, skills);
  const signal = () =>
    AbortSignal.any([
      AbortSignal.timeout(remaining()),
      ...(options.signal ? [options.signal] : []),
    ]);
  const implementation = CustomModule.pick({ source: true }).strict();
  const mechanics: { name: string; origin: string; digest?: string }[] = [];
  const ledgerSources = new Map<string, string>();
  // Designs this build may use. The world attaches the ones it names, agents
  // only ever read their ids.
  const placeDir = join(skills, "places");
  let places = loadPlaces(placeDir);
  const designs: {
    label: string;
    id?: string;
    attempts: number;
    findings: string[];
  }[] = [];
  const memoryDir = join(skills, "memory");
  const drafts = new Map<number, GameSpec>();
  let memory: ReturnType<typeof recall> = { hits: [], ignored: 0 };
  const informed = new Set<string>();
  let stored: string | undefined;
  let plan: Intent | undefined;
  let directionPlan: Direction | undefined;
  let coverage: ReturnType<typeof compareIntent> | undefined;
  let analysis: ReturnType<typeof trendBrief> | undefined;
  const experts: ReturnType<typeof direction> = [];
  const localGuidance = new Set<string>();
  const attempts = new Map<string, number>();
  const notes: Record<string, z.infer<typeof specialty>> = {};
  let profile: ReturnType<typeof rubric> | undefined;
  let inspection: ReturnType<typeof audit> | undefined;
  /** Lets the model design kinds of places the library does not know. */
  async function designPlaces(level: unknown, theme: string) {
    const world = World.safeParse((level as { world?: unknown }).world);
    if (!model?.protocol || !world.success) return;
    const open = unknownPlaces(world.data, places);
    for (const task of open.slice(maxDesigns))
      designs.push({ label: task.label, attempts: 0, findings: ["Limit"] });
    for (const task of open.slice(0, maxDesigns)) {
      const entry: (typeof designs)[number] = {
        label: task.label,
        attempts: 0,
        findings: [],
      };
      designs.push(entry);
      let last: { design: unknown; findings: string[] } | undefined;
      while (entry.attempts < maxAttempts) {
        entry.attempts++;
        const answer = await ask(
          "place-designer",
          designRequest(task, theme, places, last),
        );
        const { findings, place, measured } = await local("place-check", () =>
          reviewDesign(task, answer, places),
        );
        entry.findings = findings;
        if (place) {
          entry.id = place.id;
          keepPlace(placeDir, place, {
            build: id,
            attempts: entry.attempts,
            measured,
          });
          places = [...places, place];
          break;
        }
        last = { design: answer, findings: findings.slice(0, 12) };
      }
      save("places.json", designs);
    }
  }
  async function ask(
    agent: string,
    data: unknown,
    copyOnly = false,
  ): Promise<unknown> {
    if (!model)
      throw Error(
        "New prompt requires owner-approved model access. No paid call made.",
      );
    // The concept is the direction. Older hints and suggestions would dilute it.
    if (
      !concept &&
      directionPlan &&
      ![
        "mechanic",
        "asset-curator",
        "place-designer",
        "reader",
        "inventor",
      ].includes(agent)
    ) {
      data = {
        ...(data as object),
        direction: brief(
          directionPlan,
          experts.find((e) => e.agent === agent)?.owner ?? agent,
        ),
      };
    }
    const hints = concept ? [] : guidance(memory, agent);
    if (hints.length) {
      informed.add(agent);
      data = {
        ...(data as object),
        priorLocalBuilds: {
          status:
            "Local observations only. Respect current exclusions and run every test again.",
          hints,
        },
      };
    }
    const specialist = experts.find((e) => e.agent === agent);
    if (
      model.protocol &&
      (!model.fixture || options.specialists) &&
      !specialist
    ) {
      const owned = experts.filter((e) => e.owner === agent);
      const localTasks = owned.filter((e) => e.mode === "local");
      const exclusions = experts
        .filter((e) => e.mode === "omitted" && e.reason.endsWith(" excluded"))
        .map((e) => e.reason);
      const delegates = owned.filter((e) => e.mode === "specialist");
      for (const editor of delegates) {
        if (notes[editor.agent]) continue;
        await ask(editor.agent, {
          task: editor.task,
          exclusions: plan?.excluded,
          ...(editor.owner === "level-builder"
            ? { staging: plan?.experience.play.staging }
            : {}),
          constraints:
            editor.owner === "level-builder" ? plan?.spaces : undefined,
          analysis,
          guidance: knowledge(req.prompt + " " + editor.task),
          prompt: req.prompt,
          twist: req.twist,
          vision: notes["creative-director"],
          schema: z.toJSONSchema(specialty),
        });
      }
      for (const editor of localTasks) localGuidance.add(editor.agent);
      data = {
        ...(data as object),
        ...(localTasks.length
          ? { localChecklist: localTasks.map((e) => e.task) }
          : {}),
        ...(exclusions.length ? { excludedFeatures: exclusions } : {}),
        briefs: delegates.map((e) => notes[e.agent]),
      };
    }
    options.onStage?.(agent);
    const answer = await converse(
      agent,
      data,
      model,
      (name, args) => {
        remaining();
        const then = Date.now();
        let result = "failed";
        try {
          const value = clock.run(remaining, () => execute(name, args));
          remaining();
          result = "ok";
          return value;
        } finally {
          record({
            agent,
            model: "tool",
            ms: Date.now() - then,
            round,
            result: name + " " + result,
            input: 0,
            output: 0,
            usd: 0,
          });
        }
      },
      async (text, attempt) => {
        remaining();
        const reserve = model.reserve(text);
        if (
          !Number.isFinite(reserve.usd) ||
          reserve.usd < 0 ||
          usd + unconfirmedUsd + reserve.usd > req.budgetUsd ||
          !Number.isSafeInteger(reserve.tokens) ||
          reserve.tokens < 0 ||
          inputTokens + outputTokens + unconfirmedTokens + reserve.tokens >
            req.maxTokens
        ) {
          denied = {
            agent,
            attempt,
            round,
            tokens: reserve.tokens,
            usd: reserve.usd,
          };
          throw Error("Cost or token budget exhausted");
        }
        const then = Date.now();
        const abort = signal();
        let response;
        try {
          if (specialist) attempts.set(agent, (attempts.get(agent) ?? 0) + 1);
          response = await model.complete(text, abort);
        } catch (error) {
          if (error instanceof Rejected) {
            record({
              agent,
              model: model.name,
              ms: Date.now() - then,
              round,
              attempt,
              result: error.message,
              input: 0,
              output: 0,
              usd: 0,
            });
            throw error;
          }
          unconfirmedTokens += reserve.tokens;
          unconfirmedUsd += reserve.usd;
          record({
            agent,
            model: model.name,
            ms: Date.now() - then,
            round,
            result: "usage unknown",
            input: 0,
            output: 0,
            usd: 0,
          });
          throw Error("No confirmed model usage. Stopped to protect budget.");
        }
        const { input, output, usd: cost } = response;
        const event = {
          agent,
          model: model.name,
          ms: Date.now() - then,
          round,
          input,
          output,
          usd: cost,
          requestBytes: Buffer.byteLength(text),
        };
        if (
          ![input, output].every((n) => Number.isSafeInteger(n) && n >= 0) ||
          !Number.isFinite(cost) ||
          cost < 0
        ) {
          unconfirmedTokens += reserve.tokens;
          unconfirmedUsd += reserve.usd;
          record({
            ...event,
            input: 0,
            output: 0,
            usd: 0,
            result: "usage unknown",
          });
          throw Error("Invalid usage");
        }
        let result = response.stop ?? "received";
        if (result === "end_turn" || result === "received") {
          try {
            JSON.parse(response.text);
          } catch {
            result = "invalid JSON";
          }
        }
        record({
          ...event,
          attempt,
          cacheRead: response.cacheRead ?? 0,
          cacheWrite: response.cacheWrite ?? 0,
          result,
        });
        remaining();
        if (input + output > reserve.tokens || cost > reserve.usd)
          throw Error("Usage exceeded reservation");
        return response;
      },
      signal,
    );
    if (model.protocol) {
      if (copyOnly) return answer;
      if (specialist) {
        notes[agent] = specialty.parse(answer);
        save("briefs.json", notes);
        return notes[agent];
      }
      if (agent === "mechanic") return implementation.parse(answer);
      if (
        [
          "place-designer",
          "reader",
          "art-director",
          "stylist",
          "inventor",
          "lead",
          "keeper",
          "critic",
          "changer",
          "sculptor",
          "animator",
          "sounder",
          "welcomer",
          "resident",
          "listener",
          "guest",
          "tinker",
          "viewer",
          "judge",
          "director",
        ].includes(agent)
      )
        return answer;
      // The blueprint flow draws in parts and checks every part itself.
      if (
        agent === "level-builder" &&
        typeof data === "object" &&
        data &&
        "draw" in data
      )
        return answer;
      const shape = roles[agent as Role].shape;
      const fields = z.record(z.string(), z.unknown()).parse(answer);
      if (
        agent === "designer" &&
        directionPlan &&
        "treatment" in fields &&
        typeof data === "object" &&
        data &&
        "source" in data
      ) {
        const treatment = Treatment.parse(fields.treatment);
        directionPlan = { ...directionPlan, origin: "designer", treatment };
        save("director.json", {
          ...directionPlan,
          beats: storyboard(directionPlan),
        });
        delete fields.treatment;
      }
      if (Object.keys(fields).some((k) => !Object.hasOwn(shape, k)))
        throw Error("Agent changed another role's fields");
      return fields;
    }
    return answer;
  }
  let design: Design | undefined;
  let looked: Looked<Design> = { rounds: 0, done: false, open: [] };
  /** What a look asked for and nobody could do. */
  let unmended: string[] = [];
  let sculpted = false;
  /** Ten minutes of a stranger, repeated once after a repair. */
  let directed: Directed | undefined;
  // Steps the game does not have yet, if nothing else is wrong with it.
  let holes: string[] = [];
  let shorter = false;
  // How often the core went through the gate, and what held.
  const gated: Passed[] = [];
  let played: { dull: string[] } | undefined;
  let verdict: Verdict | undefined;
  const studio: Studio | undefined = concept && {
    concept,
    stage: options.stage,
    core: options.core,
    sheet: options.core?.sheet ?? options.sheet,
    ...(options.looks ? { looks: options.looks } : {}),
    found: options.found,
    sense: options.sense,
    said: [asked.prompt],
    folder: join(skills, "abilities"),
    dir,
    build: id,
    ask,
    local,
    save,
    eyes: canSee(),
  };
  let blind: string | undefined;
  let pending: string[] = [];
  let status = "failed",
    place: string | undefined,
    mode = "offline";
  let gates: GateResult[] = [],
    issues: Finding[] = [],
    simulation: ReturnType<typeof simulate> | undefined;
  let world:
    | {
        mode: string;
        status: "repaired" | "rejected" | "kept";
        source: string;
        studio: string;
        views: number;
        attempts: Attempt[];
        failures: string[];
        open: WorldFinding[];
      }
    | undefined;
  const learned: { used: string[]; lessons: Lesson[] } = {
    used: [],
    lessons: [],
  };
  const history: Finding[][] = [];
  const reviews: Array<
    ReturnType<typeof reviewExperience> & { round: number }
  > = [];
  try {
    const { prompt, trend, twist } = req;
    const { brief: localBrief, delivery } = classify(req, options, !!model);
    if (trend) {
      analysis = trendBrief(trend);
      save("trend.json", analysis);
    }
    const source = trend
      ? { kind: "trend", universeId: trend, mechanic: mechanic(trend) }
      : { kind: "prompt", prompt };
    save("request.json", asked);
    if (prepared) save("study.json", prepared);
    save("guidance.json", knowledge(prompt));
    plan = await local("mechanic-planning", () => analyze(req, analysis));
    if (concept) save("concept.json", concept);
    else experts.push(...roster(req, plan, analysis));
    save("intent.json", plan);
    const understood = readBrief(localBrief);
    if (understood.homage || understood.notes.length)
      save("reference.json", {
        ...understood.homage,
        choices: understood.notes,
      });
    directionPlan = direct([prompt, twist].filter(Boolean).join(". "), plan);
    save("director.json", {
      ...directionPlan,
      beats: storyboard(directionPlan),
    });
    const current = plan,
      treatment = directionPlan;
    memory = await local("memory-search", () =>
      recall(memoryDir, current, treatment, [prompt, twist].join(" ")),
    );
    const play = plan.experience.play;
    const roblox = platform(
      [prompt, twist].filter(Boolean).join(". "),
      plan.mechanics.map((m) => m.id),
    );
    save("platform.json", roblox);
    if (plan.flow) {
      const { checked, evidence, games } = references();
      const topics = new Set(plan.flow.options.map((option) => option.genre));
      save("flow-sources.json", {
        checked,
        evidence,
        games: games.filter(
          (g) =>
            topics.has(g.genre) ||
            (plan?.flow?.story && g.stages.includes("story")) ||
            (plan?.flow?.mode !== "direct" && g.stages.includes("lobby")),
        ),
      });
    }
    if (options.route) mode = "local-route";
    if (options.world) mode = "local-world";
    if (delivery) mode = "local-delivery";
    let draft: unknown = delivery
      ? await local("delivery", () => compileDelivery(localBrief))
      : options.route
        ? await local("route", () => compileRoute(localBrief))
        : options.world
          ? await local("world", () => compileWorld(localBrief))
          : await local("reference", () =>
              trend || model?.protocol || options.replayOnly
                ? undefined
                : example(prompt),
            );
    if (!draft && !trend && !model?.protocol) {
      draft = reuse(skills, prompt);
      if (draft) mode = "skill-replay";
    }
    if (!draft && options.replayOnly)
      throw Error("No matching verified skill digest");
    // What the engine learned before counts like a building block.
    const abilityDir = join(skills, "abilities");
    const recalled =
      !draft && !options.replayOnly && !trend && !concept
        ? await local("ability-search", () =>
            recallGame(
              abilityDir,
              localBrief,
              [asked.prompt, twist].filter(Boolean).join(". "),
              referenceOf(prepared),
            ),
          )
        : undefined;
    if (recalled && !recalled.open.length && !twist) {
      draft = await local("world", () =>
        compileWith(recalled.base, recalled.use),
      );
      mode = "local-world";
      learned.used = recalled.use.map((a) => a.id);
    }
    if (!draft && !model && !prepared?.blocked && buildable(req, localBrief)) {
      draft = await local("world", () => compileWorld(localBrief));
      mode = "local-world";
    }
    const route = delivery
      ? "local-delivery"
      : mode === "local-route" ||
          mode === "local-world" ||
          mode === "skill-replay"
        ? mode
        : draft
          ? "example"
          : model?.fixture
            ? "test-model"
            : "model";
    estimateBeforeBuild = forecast(
      req,
      route,
      plan,
      model?.protocol && (!model.fixture || options.specialists) ? experts : [],
      model?.name,
      model?.prices,
      memory.hits.length,
      Buffer.byteLength([prompt, twist].filter(Boolean).join(". ")),
    );
    save("estimate.json", estimateBeforeBuild);
    if (studio) {
      // Somebody who did not invent it plays it in their mind. A core is one
      // action, what is around it is thought of when it carries.
      if (studio.stage !== "core" && studio.sense && !studio.concept.ours) {
        const { concept: whole, walk } = await walkThrough({
          concept: studio.concept,
          said: studio.said,
          sense: studio.sense,
          ask: (data) => ask("guest", data),
          until,
        });
        studio.concept = whole;
        studio.needs = walk.needs;
        save("walk.json", walk);
        save("concept.json", whole);
      }
      // Good games of this kind are looked at before anything is drawn.
      if (canSee())
        studio.bar = await local("bar", () =>
          gatherBar(
            // The sentence, not the whole talk: many small words fit any game.
            [asked.prompt.split("\n")[0], studio.concept.pitch].join(". "),
            join(dir, "bar"),
            { ...options.look, frames: options.found?.frames },
          ),
        ).catch((error: unknown) => {
          const why = error instanceof Error ? error.message : "no reason";
          blind = "Not measured against real games: " + why.slice(0, 160);
          return undefined;
        });
      design = await designGame(studio);
      draft = design.spec;
      mode = "concept";
      learned.used = design.use;
      learned.lessons = design.lessons;
    }
    if (
      !draft &&
      model?.protocol &&
      (options.learn ?? !model.fixture) &&
      !trend
    ) {
      const game = await inventGame({
        prompt: [asked.prompt, twist].filter(Boolean).join(". "),
        reference: referenceOf(prepared)?.title,
        facts: prepared && factsOf(prepared),
        folder: abilityDir,
        dir,
        build: id,
        ask,
        local,
        save,
      });
      if (game) {
        draft = game.spec;
        mode = "local-world";
        learned.used = game.use.map((a) => a.id);
        learned.lessons = game.lessons;
      }
    }
    if (!draft) {
      mode = model?.fixture ? "test-model" : "model";
      const design = await ask("designer", {
        play,
        flow: plan.flow,
        guidance: knowledge(prompt),
        platform: roblox,
        reference: prepared && factsOf(prepared),
        constraints: {
          excluded: plan.excluded,
          conflicts: plan.conflicts,
          actions: plan.mechanics.map((m) => m.id),
        },
        task: "Return an original treatment tied to the exact player actions, visual motif and consequence of failure. Keep the requested constraints. Override generic suggestions when needed. Design meta and design with a distinctive twist. Adapt relevant flow suggestions to the prompt, respecting exclusions. Describe the first action, progression and how the session ends or restarts.",
        prompt,
        source,
        twist,
        schema: z.toJSONSchema(roles.designer.extend({ treatment: Treatment })),
      });
      const library = loadLibrary();
      const architecture = await ask("architect", {
        controls: play.controls,
        feedback: play.feedback,
        exclusions: plan.excluded,
        platform: roblox,
        reference: prepared && factsOf(prepared),
        flow: plan.flow,
        prompt,
        twist,
        task: "Choose systems, monetization, multiplayer, story and measurable tests. Install fx/feel in every game with the mood that fits the setting, it answers events of the other systems with sound, music, particles and camera on its own. Install ui/style in every game with an interface. look is a suggestion read from the prompt. Change it until every font, color and the presence fit this one idea, no two games should look alike and a horror game never gets a loud display. Install ui/guide when players follow goals, with first false for games about searching. Plan playable spaces around the mechanics. Hints are tentative. Preserve the full prompt, including unrecognized requests and exclusions. For each missing deterministic gameplay rule, define a reusable mechanics contract with stable name and purpose, and ordered scalar call checks including success, denial and boundary cases. Cover novel mechanics outside the hints. These modules own server state and accept validated inputs. For exclusive ownership, set strategy to ownership with methods (resource string, actor number) returning boolean. Include contention, invalid release, valid release and reacquisition. For a pure integer formula set strategy to formula. Provide a single method with 1 or 2 integer inputs and integer outputs. Cover every tuple in a contiguous range with each axis varying and at most 32 checks. For a per-account session balance starting at zero with one permanent session unlock, use strategy ledger. Give 2-4 commands (server-selected account string, positive integer amount) returning the new balance or -1 on denial. Include earning before and after unlock (optionally doubled), insufficient funds, a successful and a duplicate unlock, and any ordinary or unlock-only spending or earning. Demonstrate success for each command and account isolation. Omit strategy for all other behaviors. Use an empty list only when no standalone logic is needed.",
        hints: plan.mechanics.map(({ id, systems, check }) => ({
          id,
          systems,
          check,
        })),
        look: feeling([prompt, twist].filter(Boolean).join(". ")),
        economyHypothesis: plan.production?.assumptions,
        design,
        systems: [...library.values()].map((s) => s.id),
        analysis,
        matches: searchLibrary(prompt),
        skills: searchSkills(skills, prompt)
          .slice(0, 3)
          .map(({ description, limits, evidence }) => ({
            description,
            limits,
            evidence,
          })),
        schema: z.toJSONSchema(roles.architect),
      });
      const contracts = model?.protocol
        ? Contracts.parse(
            (architecture as { mechanics?: unknown }).mechanics ??
              (model.fixture ? [] : undefined),
          )
        : [];
      if (new Set(contracts.map((t) => t.name)).size !== contracts.length)
        throw Error("Duplicate mechanic contract");
      const modules: GameSpec["custom"] = [];
      if (contracts.length) save("contracts.json", contracts);
      for (const contract of contracts) {
        const cached = await local("mechanic-lookup", () =>
          reusableMechanic(skills, contract),
        );
        // An older skill with identical examples can still implement a different
        // state machine. Only reuse it if the full generated program matches.
        const ledger =
          contract.strategy === "ledger"
            ? await local("mechanic-synthesis", () =>
                synthesizeLedger(contract),
              )
            : undefined;
        if (ledger) ledgerSources.set(contract.name, ledger.source);
        const reusable =
          ledger && cached?.source !== ledger.source ? undefined : cached;
        const synthesized =
          ledger ??
          (!reusable && contract.strategy
            ? await local("mechanic-synthesis", () =>
                contract.strategy === "formula"
                  ? synthesizeFormula(contract)
                  : synthesize(contract),
              )
            : undefined);
        if (synthesized && "proof" in synthesized)
          save("synthesis-" + contract.name + ".json", synthesized.proof);
        const code =
          reusable ??
          synthesized ??
          implementation.parse(
            await ask("mechanic", {
              task: "Write a self-contained --!strict Luau module returning a table of dot functions. Implement the contract for arbitrary valid inputs, never hardcode test cases. Keep mutable state private. No services, I/O, Init, Start or dependencies. Ordered checks run on one instance.",
              contract,
              schema: z.toJSONSchema(implementation),
            }),
          );
        modules.push({
          name: contract.name,
          purpose: contract.purpose,
          checks: contract.checks,
          isolated: true,
          side: "server",
          source: code.source,
        });
        mechanics.push({
          name: contract.name,
          origin:
            reusable?.build ?? (synthesized ? "synthesized" : "generated"),
          digest: reusable?.digest,
        });
      }
      const uses =
        GameSpec.shape.systems.safeParse(
          (architecture as { systems: unknown }).systems,
        ).data ?? [];
      const manifest = available
        .filter((a) => a.verified)
        .map(({ key, type, mount }) => ({ key, type, mount }));
      const level = withoutPlaces(
        await ask("level-builder", {
          outline: outline(prompt),
          entry: plan.flow?.start,
          spawn: play.spawn,
          staging: play.staging,
          exclusions: plan.excluded,
          spaces: plan.spaces,
          task: "Design the playable footprint around the requested actions. When play happens in the open (racing, flying, jump courses, collecting, plots), use world.site: rooms are plain yards with an area (role, size, turn towards the arriving player) and routes carry the play with ordered gates. world/checkpoints runs gated routes, world/areas runs the roles collect, sell, shop, unlock, plot and finish, vehicle/garage parks cars on tracks and planes on runways. Keep areas 8 studs apart and off the routes, end trails and courses at an area's edge and height. outline is a checked layout for these actions. Start from it and change what the prompt asks for, or omit site for interiors. For outdoor networks set world.outdoor, use bare adjacent yard cells with no openAir, lift, lock, furniture, props or pickups. Use pad 64–96 for terminal plots with optional building (studio, workshop, pavilion). Choose layout hall, left, right or court for zero, one or two furnished side rooms accessed from the forecourt, and architecture timber, moderne or foundry independently. For functional interiors add activity (care, repair, research, travel, rest) to a building. For a shared station restoration objective include world/triggers with stations true and ui/hud, without story/objectives. For natural relief use natural true and spacing 192. Only level links at that spacing can use bend from -12 to 12. Other cells form road junctions. Keep slopes at most 25 percent and one floor per step with spacing 160. For a single airport use openAir instead. Do not invent rooms for outdoor traversal. For interiors, describe the purpose of each room and set dressing.scheme to composed with dressing.groups naming its main use first and an optional second use (waiting, study, care, rest, sterile, supplies, power, industrial, storage, lounge, transit, dispatch, approach for yards). This places complete working areas. When a room is another kind of place, set groups to the id of a fitting entry in places. If none fits, omit groups and state the purpose, a designer then creates that place. Add individual items only for story clues. Reserve a 6 stud cross through the middle. Use emptyReason for intentional negative space. Return world using only approved manifest keys. If no map is needed, omit world.",
          manifest,
          places: places.map(({ id, purpose, open }) => ({
            id,
            purpose,
            open,
          })),
          clusters,
          architecture,
          design,
          schema: roleSchema("level-builder"),
        }),
      );
      await designPlaces(level, (design as GameSpec).meta?.theme ?? "");
      const glue = await ask("programmer", {
        camera: play.camera,
        narrative: play.narrative,
        exclusions: plan.excluded,
        supplied: contracts.length
          ? {
              contracts,
              instructions:
                'These server modules are already installed. Do not output them. Bind each via ctx.systems["custom/Name"] in server Init. Call its methods using dot notation from a server handler with validated inputs. Test the handler via ordered call checks so each supplied module runs through the server glue.',
            }
          : undefined,
        implementationHints: plan.mechanics
          .filter((m) => m.custom)
          .map(({ id, custom, check }) => ({ id, custom, check })),
        task: "Return custom modules and configured systems. Use ctx.systems and ctx.shared inside Init(self,cfg,ctx). Use search_library with each exact system id to check method signatures and signals on the correct side before calling them. Provide playable original glue. For ordered story goals, use story/objectives with world/triggers, Card pickup prompts, world/doors and room zones. Fire the named scenes for the declared audience. Include checks for every module. Use call for pure exported functions (dot notation), count for library method calls by Init or Start. Prefer core/rules over new code when its events and effects express the behavior, and place things for it in world.site areas. For every server module add a scenario that covers it: players join, act on real parts of the level and expect the resulting attributes. Publish important state as attributes so it can be observed. Include a refused action. A scenario must fail when its module is switched off.",
        architecture,
        level,
        pitch: (design as GameSpec).meta?.pitch,
        docs: searchDocs(prompt),

        systems: uses.map((u) => {
          const s = library.get(u.id);
          return [u.id, s?.summary, s?.config];
        }),
        schema: roleSchema("programmer"),
      });
      const curated = model?.protocol
        ? await ask("asset-curator", {
            task: "Select all referenced and only verified asset keys.",
            manifest,
            references: manifest
              .filter((a) =>
                JSON.stringify([glue, level]).includes('"' + a.key + '"'),
              )
              .map((a) => a.key),
            level,
            schema: z.toJSONSchema(roles["asset-curator"]),
          })
        : {};
      const combined = Object.assign(
        {},
        design,
        architecture,
        level,
        glue,
        curated,
        {
          version: 3,
        },
      ) as GameSpec;
      // A forgotten look follows the idea instead of a house style.
      if (Array.isArray(combined.systems))
        dress(combined, [prompt, twist].filter(Boolean).join(". "));
      draft = modules.length
        ? { ...combined, custom: [...modules, ...(combined.custom ?? [])] }
        : combined;
    }
    for (;;) {
      issues = [];
      coverage = undefined;
      simulation = undefined;
      pending = [];
      gates = [];
      let spec: GameSpec | undefined;
      try {
        if (
          options.route ||
          mode === "local-world" ||
          mode === "concept" ||
          mode === "model" ||
          mode === "test-model"
        ) {
          const plan = await local("room-planning", () =>
            composeDraft(draft, places),
          );
          if (plan?.changes.length || plan?.attached) {
            save("room-plan-" + round + ".json", plan.changes);
            draft = plan.draft;
          }
        }
        spec = await local("validation", () => parseSpec(draft));
        let incomplete = "";
        // Roles plan the mechanic. What a whole game also needs is added here,
        // and the opening flight follows every change of the world.
        if (
          options.route ||
          mode === "local-world" ||
          mode === "concept" ||
          mode === "model" ||
          mode === "test-model"
        ) {
          const valid = spec;
          const whole = await local("completion", () => {
            try {
              const next = complete(
                structuredClone(valid),
                [prompt, twist].filter(Boolean).join(". "),
                concept && moodOf(concept),
                concept && design && wishes(concept, design.blueprint),
              );
              const checked = parseSpec(next);
              return options.core ? graft(checked, options.core) : checked;
            } catch (error) {
              // The game as designed still counts, the report names what it lacks.
              incomplete = (error as Error).message;
              return valid;
            }
          });
          draft = spec = whole;
        }
        if (model?.protocol && !spec.tests.length)
          throw Error("Architect must provide acceptance tests");
        if (
          model?.protocol &&
          mode !== "local-world" &&
          mode !== "concept" &&
          spec.custom.some((m) => !m.checks?.length)
        )
          throw Error("Custom module missing checks");
        const unplayed = spec.custom.find(
          (m) =>
            m.side === "server" &&
            !m.isolated &&
            !spec!.scenarios?.some((s) => s.covers === m.name),
        );
        if (model?.protocol && !model.fixture && unplayed)
          throw Error(
            "Server module " +
              unplayed.name +
              " needs a scenario that covers it",
          );
        if (delivery) {
          const config = spec.systems.find(
            (s) => s.id === "economy/logistics",
          )!.config;
          const { rewards, materials } = config;
          if (Array.isArray(rewards) && rewards.length) {
            const rules =
              Array.isArray(materials) && materials.length
                ? productionRules(
                    materials,
                    rewards,
                    Number(config.upgradeCost),
                    Number(config.goal),
                    !!spec.systems.find((s) => s.id === "core/state")?.config
                      .seriesSeconds,
                  )
                : [cargoRule(rewards)];
            save(
              "contracts.json",
              rules.map((r) => r.task),
            );
            for (const { task, proof } of rules) {
              save("synthesis-" + task.name + ".json", proof);
              mechanics.push({ name: task.name, origin: "synthesized" });
            }
          }
        }
        // The planner owns the entry contract, including after repair or skill replay.
        // "Lobby" can name a route room. In local delivery grammar "rounds"
        // means repeated cooperative play and never requests matchmaking.
        const entry =
          concept ||
          (options.route && localBrief === prompt) ||
          (delivery && plan.flow?.mode === "match")
            ? "direct"
            : (plan.flow?.mode ?? "direct");
        if (entry === "party" || entry === "lobby") spec.entry = entry;
        else delete spec.entry;
        const unsupportedEntry = !spec.entry && entry !== "direct";
        spec.meta.source = source as GameSpec["meta"]["source"];
        if (
          trend &&
          (!twist ||
            normalize(spec.design.coreLoop) === normalize(mechanic(trend)) ||
            repeatedLoop(mechanic(trend), spec.design.coreLoop))
        )
          throw Error("Original design required");
        const directionReview = reviewDirection(directionPlan, spec);
        save("director-review-" + round + ".json", directionReview);
        coverage = compareIntent(plan, spec);
        save("intent-review-" + round + ".json", coverage);
        profile ??= rubric(spec);
        save("rubric.json", profile);
        save("spec.json", spec);
        save("revision-" + round + ".json", spec);
        drafts.set(round, spec);
        const build = await local("build", () =>
          writeProject(spec!, join(dir, "project")),
        );
        const library = libraryGates();
        gates = await local("place-gates", () => runGates(build));
        const seconds = spec.systems.find((s) => s.id === "core/state")?.config
          .seriesSeconds;
        if (seconds) {
          const proof = gates.find((g) => g.gate === "delivery")?.evidence;
          save("rounds.json", {
            seconds,
            entry,
            goal: spec.meta.pitch,
            proof,
            status: proof?.winsVerified ? "local-pass" : "unverified",
            travelTiming: "unmeasured",
          });
        }
        const entryCheck = gates.find((g) => g.gate === "entry");
        save("entry.json", {
          requested: entry,
          implementation: spec.entry ? "spawn-ready" : "direct",
          limits: build.ready,
          status: unsupportedEntry
            ? "unsupported"
            : entryCheck?.ok
              ? "local-pass"
              : "unverified",
          evidence: entryCheck?.evidence,
        });
        if (!process.env.RISEBRICK_TYPES) gates.push(typeGate(root, "runtime"));
        gates.push(...(await local("library-gates", () => library)));
        simulation = await local("simulation", () =>
          simulate(spec!, {
            ...gates.find((g) => g.gate === "rules")?.evidence,
            ...gates.find((g) => g.gate === "custom")?.evidence,
            ...gates.find((g) => g.gate === "boot")?.evidence,
            ...gates.find((g) => g.gate === "site")?.evidence,
            ...gates.find((g) => g.gate === "mechanics")?.evidence,
            ...gates.find((g) => g.gate === "client")?.evidence,
            ...gates.find((g) => g.gate === "start")?.evidence,
            ...gates.find((g) => g.gate === "scenario")?.evidence,
          }),
        );
        gates.push(simulation.gate);
        inspection = await local("quality-director", () => audit(spec!));
        save("layout-" + round + ".json", inspection);
        for (const issue of inspection.findings)
          issues.push(finding("world", issue));
        const review = {
          round,
          ...reviewExperience(
            spec,
            inspection,
            gates.find((g) => g.gate === "start")?.evidence,
          ),
        };
        reviews.push(review);
        save("experience-review-" + round + ".json", review);
        const concerns = review.notes.filter((n) => n.severity === "review");
        pending = [
          ...concerns.map(
            (n) => n.path + ": " + n.evidence + ". " + n.suggestion,
          ),
          ...simulation.pending,
          ...directionReview.flags,
          "Director playtest: " + directionReview.playtest,
          ...(seconds ? ["Round timing and team rewards in Studio"] : []),
          ...(unsupportedEntry ? ["Entry not compiled: " + entry] : []),
          ...(spec.entry ? ["Ready prompt and countdown in Studio"] : []),
          "Roblox server",
          "Studio playthrough and screenshots",
          "originality review",
        ];
        if (design)
          pending.push(
            "Pace is assumed, not played: " + design.blueprint.numbers.why,
          );
        for (const l of learned.lessons.filter((l) => !l.kept))
          pending.push("Not learned yet: " + l.title);
        if (incomplete)
          pending.push("Not completed as a whole game: " + incomplete);
        if (mode === "model" || mode === "test-model") {
          pending.push(
            "First interaction playtest: " + plan.experience.play.check,
          );
          if (plan.review) pending.push("Unresolved prompt interpretation");
          for (const d of designs.filter((d) => !d.id))
            pending.push("Place without a design: " + d.label);
          for (const row of coverage)
            pending.push("Mechanic playtest: " + row.id);
        }
        const configured = (id: string) =>
          spec!.systems.find((s) => s.id === id)?.config.entries;
        for (const [kind, offers] of [
          ["passes", spec.monetization.gamePasses],
          ["products", spec.monetization.products],
        ] as const) {
          const entries = configured("monetization/" + kind);
          for (const row of offers)
            if (
              !Array.isArray(entries) ||
              !entries.some((e) => e.key === row.key)
            )
              pending.push("Unmapped " + kind + " key " + row.key);
        }
        if (spec.systems.some((s) => s.id === "fx/jumpscare"))
          pending.push("Scare audio and visual verification");
        for (const g of gates.filter((g) => !g.ok))
          for (const line of g.findings.length ? g.findings : ["No result"])
            issues.push(finding(g.gate, line));
        // Every check above can pass and the third minute still be like the second.
        if (
          studio &&
          design &&
          !issues.length &&
          studio.stage !== "core" &&
          (!played || played.dull.length)
        ) {
          const checked = spec;
          const visits = await local("stranger", () =>
            playTen(build.placeFile!, checked),
          );
          const next = afterPlay(
            !!played || round - looked.rounds >= req.repairs,
            reviewVisits(visits),
          );
          played = next;
          save("stranger-" + round + ".json", { findings: next.dull, visits });
          pending.push(...next.pending);
          for (const d of next.issues)
            issues.push({ ...finding("stranger", d), suggestion: cure });
        }
        // Whoever designed it looks at the running game before anybody else does.
        if (studio && design && !issues.length && !canSee())
          pending.push(
            "Nobody has looked at pictures of it (RISEBRICK_EYES is off)",
          );
        // First the director works on it with hands and eyes, then a critic judges.
        if (studio && design && !issues.length && canSee() && !directed) {
          // It hears what it was like to play, not only how it looks.
          const checked = spec;
          const felt = await local("tempers", async () =>
            held(
              judged(await playFun(build.placeFile!, checked, { minutes: 3 })),
              design!.blueprint?.bets,
            ),
          ).catch((e: unknown) => {
            pending.push(
              "Nobody of different temper could play it: " +
                (e instanceof Error ? e.message : String(e)).slice(0, 160),
            );
            return undefined;
          });
          if (felt)
            save("felt-" + round + ".json", { ...reportOf(felt), ...felt });
          directed = await directAtBench(studio, design, {
            ...(felt
              ? { played: felt, wanted: felt.weak.map((w) => w.text) }
              : {}),
          });
          pending.push(
            ...directed.open.map((t) => "Director: " + t),
            ...(directed.felt?.weak ?? []).map((w) => "Play: " + w.text),
          );
          design = directed.design;
          if (design.spec !== draft) {
            draft = design.spec;
            looked.rounds++;
            round++;
            continue;
          }
        }
        if (studio && design && !issues.length && canSee() && !looked.done) {
          const seen = await local("pictures", () =>
            photograph(
              build.placeFile!,
              spec!,
              join(dir, "looks", String(round)),
            ),
          ).catch((error: unknown) => {
            // Broken tools say nothing about the game.
            const why = error instanceof Error ? error.message : "no reason";
            pending.push("No pictures could be taken: " + why.slice(0, 200));
            return [];
          });
          looked.done ||= !seen.length;
          const missing = shotsOf(spec).filter(
            (s) => seen.length && !seen.some((p) => p.name === s.name),
          );
          if (missing.length)
            pending.push(
              "Not in any picture: " + missing.map((s) => s.shows).join("; "),
            );
          if (seen.length) {
            const critique = await lookAt(
              studio,
              design,
              spec,
              seen,
              looked.last,
            );
            save("critique-" + round + ".json", critique);
            const next = afterLook(looked, design, seen, critique);
            looked = next.looked;
            if (next.change.length) {
              const mended = await mend(studio, design, next.change);
              design = mended.design;
              unmended = mended.open;
            } else design = next.design;
            if (design!.spec !== draft) {
              draft = design!.spec;
              looked.rounds++;
              round++;
              continue;
            }
          }
        }
        // Whoever wrote the plan cannot sculpt. What still looks like a first try
        // goes to the one who can, once, before the whole is compared.
        if (studio && design && !issues.length && canSee() && !sculpted) {
          sculpted = true;
          const rough = roughNames(spec, design.fine);
          if (rough.length) {
            const mended = await mend(
              studio,
              design,
              rough.map(({ name, why }) => ({
                picture: "the thing alone",
                seen: "It still looks like a first try",
                why,
                change: "Look at it alone and work it out",
                weight: "must" as const,
                part: "thing" as const,
                thing: name,
              })),
            );
            design = mended.design;
            unmended.push(...mended.open);
            if (JSON.stringify(design.spec) !== JSON.stringify(draft)) {
              draft = design.spec;
              looked.rounds++;
              round++;
              continue;
            }
          }
        }
        if (blind) pending.push(blind);
        if (studio?.noPhotos)
          pending.push(
            "Drawn without photos of the real things: " + studio.noPhotos,
          );
        for (const f of looked.open)
          pending.push(`Seen in ${f.picture}, still open: ${f.seen}`);
        for (const what of unmended)
          pending.push("Could not be mended: " + what);
        for (const what of design?.rough ?? [])
          pending.push("Still rough from close: " + what);
        // A game that runs is not done as long as its idea is not in it.
        if (studio && design && !issues.length) {
          const result = await compareGame(studio, design, spec);
          verdict = result.verdict;
          holes = result.holes;
          pending.push(...result.open);
          for (const text of result.issues)
            issues.push({
              ...finding("concept", text),
              suggestion: "Change the blueprint so that this is in the game",
            });
        }
        // Complete is not good. A core is done once somebody who knows nothing gets it.
        // What was built around an approved core stands before the same gate, for
        // fewer rounds: new places must not make the first ten seconds worse. So does
        // a game that was built in one go, it used to be handed over unseen.
        if (studio && design && !issues.length && canSee()) {
          const most = studio.stage === "core" ? maxRounds : grownRounds;
          const passed = await goThrough(
            studio,
            {
              place: build.placeFile!,
              spec,
              scenario:
                design.blueprint.missing.find((m) => m.serves.includes("core"))
                  ?.scenarios[0] ??
                design.blueprint.proof.find((p) => p.point === "core")
                  ?.scenario,
              ...(studio.take?.numbers
                ? { tried: tellNumbers(studio.take.numbers) }
                : {}),
              ...(design.fine ? { fine: design.fine } : {}),
              bets: design.blueprint?.bets,
              early: studio.stage === "core",
            },
            gated.length + 1,
          );
          gated.push(passed);
          save("gate.json", { open: passed.open, rounds: gated });
          writeFileSync(join(dir, "gate.md"), tellGate(gated, true) + "\n");
          // How the ideas it was built from went. A person takes it over.
          save(
            "record.json",
            rowsFrom(
              gated,
              studio.needs ?? studio.sense?.needs ?? [],
              studio.concept.pitch,
              new Date().toISOString().slice(0, 10),
            ),
          );
          if (!passed.open && gated.length < most) {
            const next = await directAtBench(studio, design, {
              wanted: worst(passed),
              ...(passed.life ? { life: passed.life } : {}),
              rounds: 3,
            });
            design = next.design;
            if (design.spec !== draft) {
              draft = design.spec;
              looked.rounds++;
              round++;
              continue;
            }
            pending.push(...next.open.map((t) => "Director: " + t));
          }
          if (!passed.open)
            pending.push(
              ...passed.rows
                .filter((r) => !r.holds)
                .map((r) => `Gate shut: ${r.what}. ${r.because}`),
              "The bar stays. Change the core idea or what the rows of gate.md name",
            );
        }
        for (const note of review.notes) {
          if (note.severity !== "block") continue;
          issues.push({
            ...finding(note.rule, note.path + ": " + note.evidence),
            suggestion: note.suggestion,
          });
        }
        if (!issues.length && options.visual && spec.world) {
          const checked = spec;
          const repair = await local("world-review", () =>
            repairWorld(checked, measureWorld),
          );
          const folder = join(dir, "project");
          // Measured geometry is not enough. The changed world has to pass the
          // same gates and simulation before it replaces the working build.
          const next = repair.changed
            ? await local("world-gates", () => adopt(dir, repair.spec))
            : undefined;
          const accepted = !!next?.accepted;
          if (next?.accepted) {
            const names = new Set(next.gates.map((g) => g.gate));
            gates = [...next.gates, ...gates.filter((g) => !names.has(g.gate))];
            simulation = next.simulation;
            inspection = next.layout;
            reviews[reviews.length - 1] = { round, ...next.review };
            spec = repair.spec;
            drafts.set(round, spec);
            save("spec.json", spec);
            save("layout-" + round + ".json", inspection);
            save("experience-review-" + round + ".json", reviews.at(-1));
          }
          const open = accepted ? repair.open : repair.before.findings;
          world = {
            mode: options.visual,
            status: accepted
              ? "repaired"
              : repair.changed
                ? "rejected"
                : "kept",
            source: "exported geometry",
            studio: "ungesehen",
            views: repair.before.stats.length,
            attempts: repair.attempts,
            failures: next?.failures.slice(0, 10) ?? [],
            open,
          };
          save("world-review.json", world);
          pending.push(
            ...open.map(
              (f) =>
                "World " +
                f.rule +
                " " +
                (f.room || f.subject) +
                ": " +
                f.evidence,
            ),
          );
          if (options.visual === "full") {
            const versions = accepted
              ? [
                  { dir: join(dir, "project-before"), spec: checked },
                  { dir: folder, spec },
                ]
              : [{ dir: folder, spec: checked }];
            const drawn = await local("world-pictures", () =>
              versions.map((v) => {
                const scene = readScene(
                  join(v.dir, "game.rbxlx"),
                  join(v.dir, "geometry.json"),
                );
                const review = reviewWorld(v.spec, scene, audit(v.spec));
                return { dir: v.dir, scene, review };
              }),
            );
            await pictures(
              drawn,
              accepted
                ? repair.attempts
                    .filter((a) => a.accepted)
                    .map((a) => a.finding)
                : open,
              6,
              join(dir, "world.png"),
            );
          }
        }
        if (!issues.length) {
          if (!trend && !options.route && !delivery)
            remember(skills, id, prompt, spec, history, {
              systems: spec.systems.map((s) => s.id),
              models: [...new Set(inspection.rooms.flatMap((r) => r.models))],
              passed: gates.filter((g) => g.ok).map((g) => g.gate),
              pending,
              repaired: [...new Set(history.flat().map((i) => i.rule))],
            });
          if (mode !== "skill-replay" && !directionReview.flags.length) {
            const accepted = spec;
            stored = await local("memory-save", () =>
              learn(
                memoryDir,
                id,
                current,
                treatment,
                accepted,
                gates,
                history,
                drafts,
              ),
            );
          }
          status = "local-pass";
          if (studio) rememberLook(studio, spec);
          place = build.placeFile;
          break;
        }
      } catch (error) {
        issues.push(
          finding(
            "validation",
            error instanceof Error ? error.message : "Validation failed",
          ),
        );
      }
      history.push(issues);
      // Out of tries: rather a smaller game with whole steps than one with holes.
      if (
        model &&
        studio?.steps &&
        design &&
        holes.length &&
        // Three whole steps are the least a game has.
        studio.steps.steps.length - holes.length >= 3 &&
        !shorter &&
        issues.every((i) => i.rule === "concept") &&
        round - looked.rounds >= req.repairs
      ) {
        shorter = true;
        const before = studio.steps;
        studio.steps = await shorten({
          concept: studio.concept,
          steps: before,
          lost: holes,
          ask: studio.ask,
          until,
        });
        save("steps.json", studio.steps);
        writeFileSync(join(dir, "steps.md"), tellSteps(studio.steps));
        options.onStage?.("shorter: " + holes.join(", "));
        looked.rounds++;
      }
      if (
        !model ||
        round - looked.rounds >= req.repairs ||
        issues.some((i) =>
          ["luau-tests", "selene (Bibliothek)"].includes(i.rule),
        )
      )
        break;
      round++;
      if (model.protocol) {
        const review = reviews.at(-1);
        if (
          spec &&
          review?.round === round - 1 &&
          issues.every((i) => i.rule === "unfinished-copy")
        ) {
          const marked = review.notes.filter((n) => n.severity === "block");
          const role = marked[0].owner;
          const fields = marked.filter((n) => n.owner === role).slice(0, 10);
          const schema = z.strictObject(
            Object.fromEntries(
              fields.map((n) => [n.path, z.string().trim().min(1)]),
            ),
          );
          const replacements = schema.parse(
            await ask(
              role,
              {
                task: "Return only replacements for the marked text paths. Use the existing language and match the actual action.",
                prompt,
                fields,
                title: spec.meta.title,
                loop: spec.design.coreLoop,
                objectives: spec.story.map(({ key, room, trigger, text }) => ({
                  key,
                  room,
                  trigger,
                  text,
                })),
                rooms: spec.world?.rooms.map((r) => ({
                  id: r.id,
                  sign: r.sign,
                  purpose: r.dressing?.purpose,
                })),
                schema: z.toJSONSchema(schema),
              },
              true,
            ),
          );
          // Traverse only locally generated paths. Model keys never select a target.
          const next = structuredClone(spec);
          for (const { path } of fields) {
            const keys = path
              .replaceAll("[", ".")
              .replaceAll("]", "")
              .split(".");
            const last = keys.pop()!;
            let target: unknown = next;
            for (const key of keys)
              target = (target as Record<string, unknown>)[key];
            (target as Record<string, unknown>)[last] = replacements[path];
          }
          draft = next;
          continue;
        }
        // A whole designed game is too long to be sent back in one piece. Its plan
        // and map go back the way they were written, with what is wrong.
        const large = !!design && JSON.stringify(draft).length > 60000;
        const missed = issues.filter(
          (i) => i.rule === "concept" || (large && owner(i) !== "architect"),
        );
        if (studio && design && missed.length) {
          const kept = design.polish ?? [];
          design = await designGame(studio, {
            design,
            findings: missed.map((i) => i.text),
          });
          // The hand of the director is not lost because something was mended later.
          if (kept.length) {
            const { spec, lost } = polished(design.spec, kept);
            design = { ...design, spec, polish: kept };
            unmended = lost.map((l) => "it no longer fits: " + l);
          }
          draft = design.spec;
          learned.used = design.use;
          learned.lessons = [...learned.lessons, ...design.lessons];
          continue;
        }
        const role = owner(issues[0]);
        const fields = roles[role];
        const previous = draft as GameSpec;
        const patch = await ask(role, {
          lockedMechanics: previous.custom
            ?.filter((m) => m.isolated)
            .map(({ name, purpose, checks }) => ({ name, purpose, checks })),
          fixedSources: [...ledgerSources.keys()],
          task: "Keep isolated modules server-only and self-contained. Preserve source exactly for names in fixedSources. For every isolated module preserve isolated=true, purpose and checks. Repair only your fields. Return their full replacement. Preserve features and every test.",
          fields: Object.fromEntries(
            Object.keys(fields.shape).map((k) => [
              k,
              (withoutPlaces(previous) as GameSpec)[k as keyof GameSpec],
            ]),
          ),
          schema: roleSchema(role),
          issues: issues
            .filter((i) => i.rule !== "unfinished-copy" && owner(i) === role)
            .slice(0, 10),
          constraints: {
            story: previous.story,
            rooms: previous.world?.rooms?.map((r) => r.id),
            systems: previous.systems?.map((s) => s.id),
          },
        });
        const next = Object.assign({}, previous, withoutPlaces(patch));
        if (
          previous.tests?.length &&
          JSON.stringify(next.tests) !== JSON.stringify(previous.tests)
        )
          throw Error("Changed acceptance tests");
        for (const s of previous.scenarios ?? [])
          if (!keepsExpectations(s, next.scenarios))
            throw Error("Changed scenario expectations");
        for (const m of previous.custom ?? []) {
          if (!m.checks?.length) continue;
          const match = next.custom?.find(
            (c) => c.name === m.name && c.side === m.side,
          );
          if (
            ledgerSources.has(m.name) &&
            match?.source !== ledgerSources.get(m.name)
          )
            throw Error("Changed synthesized ledger");
          if (m.isolated && (!match?.isolated || match.purpose !== m.purpose))
            throw Error("Changed mechanic contract");
          if (JSON.stringify(match?.checks) !== JSON.stringify(m.checks))
            throw Error("Changed custom checks");
        }
        draft = next;
        continue;
      }
      const repair = await ask("repair", {
        task: "Return a corrected complete GameSpec. Keep the requested features and all tests.",
        draft,
        issues: issues.slice(0, 10),
      });
      if (
        spec &&
        JSON.stringify((repair as GameSpec)?.tests ?? []) !==
          JSON.stringify(spec.tests)
      )
        throw Error("Changed acceptance tests");
      draft = repair;
    }
  } catch (error) {
    issues.push(
      finding("pipeline", error instanceof Error ? error.message : "Stopped"),
    );
  }
  const routing = (estimateBeforeBuild?.routing ?? []).map((row) => ({
    ...row,
    briefReceived: !!notes[row.agent],
    checklistPrepared: localGuidance.has(row.agent),
    requests: attempts.get(row.agent) ?? 0,
  }));
  save("agents.json", routing);
  const memoryReport = {
    ...memory,
    informed: [...informed],
    stored,
    training: false,
  };
  save("memory.json", memoryReport);
  // What a player sees who has no special setting belongs into every report.
  let view: PlayerView | undefined;
  if (status === "local-pass" && place && canSee())
    try {
      const made = JSON.parse(
        readFileSync(join(dir, "spec.json"), "utf8"),
      ) as GameSpec;
      if (made.world) view = await playerView(dirname(place), made, dir);
      pending.push(...(view?.tooMuch ?? []).map((t) => "Phone: " + t));
    } catch (error) {
      pending.push(
        "Nobody knows what a player without special settings sees: " +
          (error instanceof Error ? error.message : "no reason").slice(0, 200),
      );
    }
  // Checks say that it runs. Whether it is good enough to show somebody is
  // only known after a look, and only if nothing important was left open.
  const flaws = [
    ...looked.open.filter((f) => f.weight === "must").map((f) => f.seen),
    ...(design?.rough ?? []),
    ...unmet(verdict?.points, options.stage === "core"),
    ...(gated.at(-1)?.rows ?? [])
      .filter((r) => !r.holds)
      .map((r) => `${r.what}: ${r.because}`),
  ];
  const look = !concept
    ? undefined
    : !looked.last
      ? ("unseen" as const)
      : flaws.length
        ? ("flawed" as const)
        : ("good" as const);
  const report = {
    id,
    memory: memoryReport,
    routing,
    status,
    /** Whether a customer may get it as finished. Otherwise it is a draft. */
    ready: status === "local-pass" && (!look || look === "good"),
    ...(look ? { look, flaws } : {}),
    ...(gated.length
      ? { gate: { open: gated.at(-1)!.open, rounds: gated.length } }
      : {}),
    mode,
    place,
    coverage,
    mechanics,
    learned,
    ...(concept
      ? {
          concept: {
            title: concept.title,
            comparison: verdict,
            weeks: design?.weeks,
            assumed: design?.blueprint.numbers.why,
          },
        }
      : {}),
    quality: profile
      ? decision(
          id,
          profile,
          status === "local-pass",
          [...pending, ...issues.map((i) => i.text)],
          { build: id },
        )
      : undefined,
    ...(view ? { player: view } : {}),
    studio: "ungesehen",
    server: "pending",
    publishable: false,
    pending,
    history,
    reviews,
    world,
    gates,
    issues,
    simulation,
    cost: costs(),
  };
  save("generation.json", {
    id: id.slice(-36),
    mechanic_id: req.trend ?? null,
    theme:
      status === "local-pass"
        ? JSON.parse(readFileSync(join(dir, "spec.json"), "utf8")).meta.theme
        : null,
    status,
    spec_json:
      status === "local-pass"
        ? JSON.parse(readFileSync(join(dir, "spec.json"), "utf8"))
        : null,
    rbxlx_path: place ?? null,
    error: issues[0]?.text ?? null,
    created_at: new Date(start).toISOString(),
  });
  save("cost.json", report.cost);
  save("report.json", report);
  return { dir, report };
}
