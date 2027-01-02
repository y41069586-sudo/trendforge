/**
 * GameSpec: the one document every agent works on. The designer fills
 * `meta` and `design`, the architect picks `systems` and their config,
 * the programmer adds `custom` modules, and the build turns the result
 * into a Roblox place. Genre-agnostic on purpose: a horror game with
 * cutscenes and a tycoon differ only in which systems they use.
 */
import { assetsFor, validateWorld, World } from "./world.ts";
import { ruleProblems, type Rule } from "./rules.ts";
import { thingIds } from "./things.ts";
import { Recipe, recipeProblems } from "./figures.ts";
import { Lines } from "./site.ts";
import { z } from "zod";

/** Library systems are addressed as `<category>/<name>`, e.g. `horror/jumpscare`. */
export const SystemId = z
  .string()
  .regex(
    /^[a-z]+\/[a-z0-9-]+$/,
    "Format: kategorie/name (klein, Bindestriche)",
  );

/** Luau identifier for generated modules. */
const Identifier = z
  .string()
  .regex(/^[A-Za-z_][A-Za-z0-9_]*$/, "Luau-Bezeichner");

export const SystemUse = z.object({
  id: SystemId,
  config: z.record(z.string(), z.unknown()).default({}),
});

const Robux = z.number().int().min(1).max(100_000);

export const GamePass = z.object({
  key: Identifier,
  name: z.string().min(1).max(50),
  description: z.string().max(1000),
  priceRobux: Robux,
  /** What owning the pass does, in words a system understands (e.g. `cash_multiplier:2`). */
  grants: z.string().min(1),
});

export const DevProduct = z.object({
  key: Identifier,
  name: z.string().min(1).max(50),
  description: z.string().max(1000),
  priceRobux: Robux,
  /** What one purchase does (e.g. `cash:5000`, `revive`). */
  grants: z.string().min(1),
});

const scalar = z.union([z.number(), z.string().max(512), z.boolean()]);
const Call = z.object({
  kind: z.literal("call"),
  method: Identifier,
  args: z.array(scalar).max(16),
  expected: scalar,
});
const CustomCheck = z.discriminatedUnion("kind", [
  Call,
  z.object({
    kind: z.literal("count"),
    system: SystemId,
    method: Identifier,
    expected: z.int().positive(),
  }),
]);
export const Contract = z
  .object({
    name: Identifier.max(64),
    strategy: z.enum(["ownership", "formula", "ledger"]).optional(),
    purpose: z.string().trim().min(1).max(400),
    checks: z.array(Call).min(2).max(32),
  })
  .strict();
export type Contract = z.infer<typeof Contract>;
export const Contracts = z.array(Contract).max(8);
export const Tuned = z.union([
  z.number(),
  z.string().max(80),
  z.array(z.union([z.number(), z.string().max(80)])).max(40),
]);
export type Tuned = z.infer<typeof Tuned>;
export const CustomModule = z.object({
  name: Identifier,
  side: z.enum(["server", "client", "shared"]),
  /** One sentence: why the library could not do this. Reviewed before promotion. */
  purpose: z.string().min(1),
  source: z.string().min(1).max(96000),
  isolated: z.boolean().optional(),
  checks: z.array(CustomCheck).max(32).optional(),
  /** Numbers and names the module reads as cfg in Init, so they change without touching code. */
  config: z.record(Identifier, Tuned).optional(),
});

/** One action or expectation of a played scenario. */
const Step = z.strictObject({
  do: z.enum([
    "join",
    "leave",
    "go",
    "use",
    "touch",
    "hurt",
    "wait",
    "give",
    "send",
    "expect",
  ]),
  /** Player name. For expect without `at`: whose value. */
  who: Identifier.max(20).optional(),
  /** Room, or part as Room/Part. Parts made at runtime as Workspace/Name. */
  at: z.string().min(1).max(120).optional(),
  seconds: z.number().min(0).max(600).optional(),
  /** Attribute of the player, part or server. Also Health, WalkSpeed, Transparency, CanCollide, Height. */
  attribute: z.string().min(1).max(60).optional(),
  op: z.enum(["is", "not", "min", "max", "remember", "changed"]).optional(),
  value: scalar.optional(),
  /** send: what a button or lever on the screen of the player tells the server, at names the topic of core/net. */
  data: z.record(Identifier, scalar).optional(),
});
export const Scenario = z
  .strictObject({
    name: z.string().trim().min(1).max(80),
    /** Server module this scenario proves. It must fail without that module. */
    covers: Identifier.optional(),
    steps: z.array(Step).min(2).max(40),
    from: z
      .record(z.string(), z.record(z.string(), z.unknown()))
      .optional()
      .describe(
        "Values of systems of the game this scenario begins with instead of its own, by system id (own modules as custom/Module) and field. Only for a scenario whose moment lies late in a long way, such as a vehicle that stands at a place it only reaches after minutes. The engine writes it too when a whole game begins elsewhere than its core.",
      ),
  })
  .superRefine(({ steps }, ctx) => {
    const joined = new Set<string>();
    steps.forEach((s, i) => {
      const say = (message: string) =>
        ctx.addIssue({ code: "custom", path: ["steps", i], message });
      if (s.do !== "wait" && s.do !== "expect" && !s.who) say("needs who");
      if (["go", "use", "touch", "send"].includes(s.do) && !s.at)
        say("needs at");
      if (s.do === "send" && !s.data) say("needs data");
      if (["expect", "give"].includes(s.do) && !s.attribute)
        say("needs attribute");
      if (s.do === "give" && typeof s.value !== "number")
        say("needs a number as value");
      if (
        s.do === "expect" &&
        !["remember", "changed"].includes(s.op ?? "is") &&
        s.value === undefined
      )
        say("needs value");
      if (s.do === "join") joined.add(s.who!);
      else if (s.who && !joined.has(s.who)) say(s.who + " has not joined");
    });
    if (!steps.some((s) => s.do === "expect" && s.op !== "remember"))
      ctx.addIssue({ code: "custom", message: "A scenario needs an expect" });
  });
export type Scenario = z.infer<typeof Scenario>;

export const GameSpec = z.object({
  entry: z.enum(["party", "lobby"]).optional(),
  version: z.literal(3),
  world: World.optional(),
  assets: z.array(Identifier).default([]),
  multiplayer: z
    .object({
      min: z.int().min(1).max(50),
      max: z.int().min(1).max(50),
      cutscenes: z.enum(["team", "individual"]),
      progress: z.enum(["team", "individual"]),
      death: z.enum(["revive", "checkpoint", "spectate"]),
    })
    .optional(),
  /**
   * Models and sculpted figures of a game that builds its place in its own code
   * instead of describing it in world. With an open world they belong into site.
   */
  drawn: z
    .strictObject({
      models: z.record(Identifier, Lines).default({}),
      figures: z.record(Identifier, Recipe).default({}),
    })
    .optional(),
  story: z
    .array(
      z.object({
        chapter: z.string().min(1),
        key: Identifier,
        text: z.string().min(1),
        hint: z.string(),
        room: Identifier,
        trigger: z.enum(["pickup", "enter", "door"]),
        scene: Identifier.optional(),
        dialogue: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  tests: z
    .array(
      z.object({
        metric: Identifier,
        op: z.enum(["eq", "lte", "gte"]),
        value: z.number(),
      }),
    )
    .default([]),
  meta: z.object({
    title: z.string().min(1).max(50),
    pitch: z.string().min(1).max(300),
    genres: z.array(z.string().min(1)).min(1),
    theme: z.string().min(1),
    source: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("prompt"), prompt: z.string().min(1) }),
      z.object({
        kind: z.literal("trend"),
        universeId: z.number().int().positive(),
        mechanic: z.string().min(1),
      }),
    ]),
  }),
  design: z.object({
    coreLoop: z.string().min(1),
    progression: z.array(z.string().min(1)).default([]),
    storyBeats: z.array(z.string().min(1)).default([]),
    sessionMinutes: z.number().positive().max(240),
  }),
  systems: z.array(SystemUse).min(1),
  monetization: z
    .object({
      gamePasses: z.array(GamePass).default([]),
      products: z.array(DevProduct).default([]),
    })
    .default({ gamePasses: [], products: [] }),
  custom: z.array(CustomModule).default([]),
  /** Played against the running server before a build passes. */
  scenarios: z.array(Scenario).max(40).optional(),
});

export type GameSpec = z.infer<typeof GameSpec>;
export type SystemUse = z.infer<typeof SystemUse>;

/** Everything drawn for a game, wherever it is written down. */
export const modelsOf = (spec: GameSpec) =>
  spec.world?.site?.models ?? spec.drawn?.models ?? {};
export function parseSpec(input: unknown): GameSpec {
  if (
    input &&
    typeof input === "object" &&
    "version" in input &&
    (input.version === 1 || input.version === 2)
  )
    input = { ...input, version: 3 };
  const result = GameSpec.safeParse(input);
  if (!result.success) {
    throw new SpecError(z.prettifyError(result.error));
  }
  const keys = [
    ...result.data.monetization.gamePasses.map((p) => p.key),
    ...result.data.monetization.products.map((p) => p.key),
  ];
  const dupe = keys.find((k, i) => keys.indexOf(k) !== i);
  if (dupe) throw new SpecError(`Monetarisierungs-Key doppelt: ${dupe}`);
  const names = result.data.custom.map((c) => c.name);
  const dupeName = names.find((n, i) => names.indexOf(n) !== i);
  if (dupeName) throw new SpecError(`Custom-Modul doppelt: ${dupeName}`);
  const { world, assets, multiplayer, story, systems, custom } = result.data;
  if (new Set(systems.map((s) => s.id)).size !== systems.length)
    throw new SpecError("Duplicate system");
  if (multiplayer && multiplayer.min > multiplayer.max)
    throw new SpecError("Invalid party size");
  const { drawn } = result.data;
  if (drawn) {
    const wrong = [
      ...(world?.site ? ["Models of an open world belong into world.site"] : []),
      ...Object.entries(drawn.figures).flatMap(([name, figure]) => [
        ...(drawn.models[name] ? [] : [`${name}: a figure needs a model`]),
        ...recipeProblems(name, figure),
      ]),
    ];
    if (wrong.length) throw new SpecError(wrong.slice(0, 12).join("\n"));
  }
  if (world) validateWorld(world, assets);
  else assetsFor(assets);
  if (new Set(story.map((s) => s.key)).size !== story.length)
    throw new SpecError("Duplicate objective");
  for (const step of story) {
    const room = world?.rooms.find((r) => r.id === step.room);
    if (
      !room ||
      (step.trigger === "pickup" && !room.pickup) ||
      (step.trigger === "door" &&
        !world?.links.some((l) => l.from === step.room && l.lock))
    )
      throw new SpecError("Missing story trigger " + step.key);
  }
  for (const mod of custom) {
    if (
      mod.isolated &&
      (mod.side !== "server" ||
        !Contract.safeParse({
          name: mod.name,
          purpose: mod.purpose,
          checks: mod.checks,
        }).success)
    )
      throw new SpecError(
        "Custom isolated mechanics require server-side call checks",
      );
    if (
      /DataStoreService|GetDataStore|GetOrderedDataStore|HttpService|rbxassetid:|https?:|require\s*\(\s*\d/i.test(
        mod.source,
      )
    )
      throw new SpecError(
        "Custom code must use approved library systems and assets",
      );
  }
  for (const s of result.data.scenarios ?? [])
    if (
      s.covers &&
      !custom.some((m) => m.name === s.covers && m.side === "server")
    )
      throw new SpecError(
        `Scenario "${s.name}" covers unknown server module ${s.covers}`,
      );
  const declared = systems.find((s) => s.id === "core/rules");
  if (declared) {
    const wrong = ruleProblems({
      rules: (declared.config.rules ?? []) as Rule[],
      ids: new Set(world ? thingIds(world) : []),
    });
    if (wrong.length) throw new SpecError(wrong.slice(0, 6).join("\n"));
  }
  return result.data;
}

export class SpecError extends Error {
  override name = "SpecError";
}
