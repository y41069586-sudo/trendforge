import { motionCode } from "./motion.ts";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import {
  Ability,
  install,
  keepAbility,
  loadAbilities,
  wanted,
  type Proof,
} from "./abilities.ts";
import { writeProject } from "./build.ts";
import { runGates } from "./gates.ts";
import { loadLibrary } from "./library.ts";
import { cues, cuesOf } from "./sounds.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { runtimeApi } from "./tools.ts";
import { workspaceFor } from "./world.ts";
import { compileWorld, grammar, readBrief } from "./world-plan.ts";

/**
 * How the engine learns a kind of game it has never seen.
 *
 * 1. The model reads the idea and says which known activities come closest, in
 *    sentences the planner understands, and which abilities are missing.
 * 2. The planner builds that game without a model.
 * 3. The model writes each missing ability into the running game. Every answer is
 *    built and played, the findings go back until everything passes.
 * 4. The ability has to pass in a second, different game. Then it is kept.
 */
export const maxInventions = 3;
export const maxTries = 5;
/** Found by reading the code, before anything of it was played. */
const slip = /^(selene|luau-lsp|custom):|there is no cue|fetch \w+ inside/;
/** The one action a whole game is made of is worth more tries than one more idea in it. */
export const coreTries = 9;

export const Reading = z.strictObject({
  /** Sentences in the words of the planner, null if no activity comes close. */
  base: z.string().min(10).max(900).nullable(),
  /** Known abilities the game uses, in the order they are installed. */
  reuse: z
    .array(z.string())
    .max(6)
    .default([])
    .describe(
      "Ids from known, never library systems. Empty if known is empty.",
    ),
  missing: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z][a-z0-9-]{2,39}$/),
        title: z.string().min(3).max(60),
        /** What players do, see and win or lose, step by step. */
        play: z.string().min(40).max(1500),
        why: z.string().max(300),
      }),
    )
    .max(maxInventions)
    .default([]),
});
export type Reading = z.infer<typeof Reading>;
export type Missing = Reading["missing"][number];

/** What each activity of the planner really puts into a game, from a real plan. */
let brought: Record<string, unknown> | undefined;
function bringing() {
  if (brought) return brought;
  const library = loadLibrary();
  const plans = Object.entries(grammar).map(([id, words]) => {
    const spec = compileWorld(words, 1);
    return {
      id,
      words,
      systems: spec.systems.map((s) => s.id),
      places: [...new Set(spec.world!.rooms.map((r) => r.area!.role))],
    };
  });
  const always = plans[0].systems.filter((id) =>
    plans.every((p) => p.systems.includes(id)),
  );
  brought = Object.fromEntries(
    plans.map(({ id, words, systems, places }) => [
      id,
      {
        words,
        places,
        brings: systems
          .filter((s) => !always.includes(s))
          .map((s) => library.get(s)!.summary.split(". ")[0]),
      },
    ]),
  );
  return brought;
}
export function readingRequest(
  prompt: string,
  abilities: Ability[],
  facts: unknown,
  last?: { reading: unknown; findings: string[] },
) {
  return {
    task: last
      ? "Correct the reading. Change only what the findings name."
      : "Read this idea like an experienced Roblox designer. Which game is it at heart: what does a player do every ten seconds, every minute, every session? Write the closest game the planner can build as short sentences in its own words, combining at most three activities and naming place and mood of the idea. Then list what is still missing to make it this game, most important first, as abilities that would also be useful in other games. Leave out what base or known abilities bring already.",
    prompt,
    facts,
    planner: {
      about:
        "A program that builds complete worlds from sentences. Each activity is recognized by words like these. It adds shop, goals, daily gifts, codes, events, passes, sounds, an opening flight, HUD and guidance on its own.",
      activities: bringing(),
      places:
        "Meadow, desert, snow, neon city, space, candy, volcano, magic forest, pirate island, farm, medieval, spooky and similar",
    },
    known: abilities.map(({ id, say, needs, systems }) => ({
      id,
      say,
      needs,
      adds: systems.map((s) => s.id),
    })),
    rules: [
      "Never copy names, texts, characters or maps of an existing game. Stay close to its mechanics, order and pacing.",
      "An ability is one mechanic with its own reason to exist, not a list of features. Prefer one strong ability over three weak ones.",
      "Set base to null only if the idea is a story inside rooms.",
    ],
    ...(last ?? {}),
    schema: z.toJSONSchema(Reading, { io: "input" }),
  };
}
/** What keeps a reading from being built, empty if it can be. */
export function reviewReading(answer: unknown, abilities: Ability[]) {
  const parsed = Reading.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues.map(
        (i) => i.path.join(".") + ": " + i.message,
      ),
    };
  const reading = parsed.data;
  const findings: string[] = [];
  if (reading.base) {
    const { activities, open } = readBrief(reading.base);
    if (!activities.length)
      findings.push(
        "The planner finds no activity in base. Use the words of its examples",
      );
    for (const o of open)
      findings.push(
        `The planner cannot build "${o}" from base. Say it differently or move it to missing`,
      );
    if (!findings.length)
      try {
        compileWorld(reading.base);
      } catch (error) {
        findings.push("base: " + (error as Error).message);
      }
  }
  for (const id of reading.reuse)
    if (!abilities.some((a) => a.id === id))
      findings.push(`No known ability ${id}`);
  for (const m of reading.missing)
    if (abilities.some((a) => a.id === m.id))
      findings.push(`${m.id} is known already, reuse it`);
  return { findings, reading };
}

const attributes = (id: string) => {
  const system = loadLibrary().get(id)!;
  const found = new Set<string>();
  if (system.sides.server)
    for (const m of readFileSync(
      join(system.dir, "server.luau"),
      "utf8",
    ).matchAll(/(\w+):SetAttribute\("(\w+)"/g))
      found.add(m[2]);
  return [...found];
};
/** The game an ability is written into, as far as code needs to know it. */
export function gameFacts(spec: GameSpec) {
  const world = spec.world!;
  const map = workspaceFor(world, spec.assets).Map as Record<string, object>;
  const useful =
    /^(Floor|Zone|Waypoint|SignBoard|Owner|Drop|More|MoreSign|Sell|Counter|Price|Vault|Gear|Finish|Heart|Shelter|Base\d|Hold\d|Gate\d*|Slot\d+|Launch\d|Station\d|Item\d+)$/;
  const parts = (id: string) =>
    Object.keys(map[id] ?? {}).filter((k) => useful.test(k));
  // Areas of the same role look the same to code.
  const groups = new Map<
    string,
    { ids: string[]; role?: string; size: unknown[]; parts: string[] }
  >();
  for (const r of world.rooms) {
    const row = {
      ids: [r.id],
      role: r.area?.role,
      size: [r.area?.width, r.area?.depth],
      parts: parts(r.id),
    };
    const key = JSON.stringify([row.role, row.parts]);
    const old = groups.get(key);
    if (old) old.ids.push(r.id);
    else groups.set(key, row);
  }
  return {
    title: spec.meta.title,
    loop: spec.design.coreLoop,
    systems: spec.systems.map(({ id }) => {
      const s = loadLibrary().get(id)!;
      return {
        id,
        does: s.summary,
        attributes: attributes(id),
        ...runtimeApi(s),
      };
    }),
    areas: [...groups.values()],
    routes: world.site!.routes.map(({ id, kind, gates, width }) => ({
      id,
      kind,
      gates,
      width,
      parts: parts(id),
    })),
    models: Object.keys(world.site!.models ?? {}).length,
  };
}
export const how = [
  "The server module is called like the id of the ability, long-grips is LongGrips, so the rest of the game finds it.",
  "A module returns a table with Init(self, cfg, ctx) and optionally Start(self). Start may loop with task.wait. Modules run as system custom/Name on their side after all library systems.",
  "ctx.systems[id] are the running systems of the same side, ctx.shared[id] their pure functions on both sides. ctx.world.rooms lists areas with id and area.role. Parts are workspace.Map[AreaId][PartName]. Find areas by role, never by a fixed id, so the code works on every map. A part Spot_Name marks the middle of somebody who stands there: a thing that lies at the place lies three studs lower. What stands on the map is found by its model: area.set of a room lists model, at, y and turn in order, the parts of entry i (from 1) are called Set{i - 1}_P1 and so on in the folder of the room.",
  "At the top of a module only Players and TweenService may be fetched. Every other service, Players.LocalPlayer and Random.new() are set in Init. Sound ids are not allowed in code of your own, fx/feel plays them: :Cue for events, :Press for keys, plates and tiles under the feet, :Note for a tone.",
  "Read a library system with read_library before you call it. Use its methods instead of writing the same again: core/save for everything that lasts, economy/currency for coins, world/triggers :Prompt for actions, core/net for messages, fx/feel :Cue for sound and effects, world/models :Make for anything you show, player/motion for body movement, player/hands for the own hands before the eyes (:Hit, :Begin, :Let, :Slip for a miss, :Grip for what they hold on to, :Carry). Never model hands or arms of a player yourself.",
  "The server decides everything. A client module only shows things and sends wishes through core/net, which the server checks. Never trust distance, price or owner from a client.",
  'Say what happens on screen: publish state as player attributes. While something of yours is urgent, set Focus (short goal), FocusHint and FocusAt (Vector3 the guide leads to) on the player and set them to nil afterwards. They win over Objective, Hint and GoalAt, which belong to the main loop of the game. Focus is one order in at most 30 letters that somebody understands who has never seen the game: when to do what, such as "Fold when the pot bubbles". Where the main action of the game keeps writing Focus and yours is a moment that runs for a while beside it, such as a ride, set Now, NowHint and NowAt in the same way: they win over Focus. The guide draws a line and a marker to FocusAt at once and follows it four times a second, so it may move with a player. Give every success, refusal and danger its own feedback with a short reason. Where work adds up to something (a new room, a piece for tomorrow, more guests), it stands on the screen from the first minute on: set Aim (what one gets, at most 24 letters), AimHave and AimNeed on the player or on S.root, move AimHave with every success and name the next thing as soon as one is reached.',
  'What can be finished, won or lost tells the rest of the game: S.Done = ctx.shared["core/signal"].new() in Init, S.Done:Fire(id) with the spot or name it belongs to. A story waits for such a signal. If ctx.systems["story/chapters"] exists, the story leads: set no Objective and no GoalAt, start nothing over by yourself and leave what was finished as it is.',
  'If your ability has a moment worth a scene (something opens, transforms, starts, arrives), call ctx.systems["fx/scenes"]:Play(player, "Name", { at = position, name = shown name }) on the server if that system exists. The scene is written later for each game, without one nothing happens. Name the moment, not the game.',
  "Give it a pull: a risk, a visible reward, something others can see, a reason to come back. State the numbers as constants at the top.",
  motionCode,
  "needs lists only systems the game must have been built around, such as pens or a race track. answers lists trait or planning ids only if the request names them, otherwise it stays empty. Everything that works on its own (core/save, economy/currency, world/triggers, core/net, fx/feel, ...) belongs into systems, usually with an empty config. A system the game has already is not added twice.",
  "Areas get a free spot from the engine. In an area x and z start at its middle, the front (entrance) is -z. Roles bring their parts: pen has Drop, More and Slot1 to Slot12, training has Station1 to count, launch has Launch1 to count, sell has Sell, shop has Counter, unlock has Price, finish has Finish.",
  "Model lines: form|x,y,z|w,h,d|rrggbb|Material, optional |tiltx,tilty,tiltz. Forms: box, round (upright cylinder), roundX, roundZ, ball, egg, slope0 to slope3. Ground is y 0. Build rounded, layered shapes from 8 to 40 parts, bright, with a clear outline. Never a plain box.",
  "Wide windows have bars every few studs. What you lay on the glass, mist, frost or writing, goes behind them: aim beside a bar, never at the middle of the window, or a grey wall stands where a window was.",
  "Parts you create in code must be anchored or welded, named and parented to workspace or an area. Clean up when a player leaves.",
  "Something that changes hands must never vanish or exist twice. core/save :Update returns false and changes nothing while a save is being written, so check that both sides can be written (an Update that returns true) in the same frame, without a yield in between, before you take from one and give to the other. economy/collection :Add returns false if the pen is full.",
  "WalkSpeed also belongs to player/perks and player/stride. Multiply it for a short time and give back exactly what you changed, also after death.",
  "Dependencies of listed systems (core/save, core/signal, core/net, ...) are installed with them and reachable through ctx.systems too.",
  "Scenarios play the real server without physics. Steps: join, leave, go (stands at a part at once, without walking there, so a check for impossible speed has to allow it once), use (its prompt), touch, hurt, wait seconds, give, expect. give hands a player something the game normally earns: attribute Coins or Power with a value (or any other count players collect as an attribute), or attribute Find with a number from 1 (its place in the kinds of economy/collection, 1 always exists) puts it into the hands, Owned with such a number stands it in the own pen (economy/collection). hurt takes value from the health of who and can kill at 100. use walks to the part, holds the prompt for its full time and fails if there is no enabled prompt on it or inside it, with seconds it lets go after that time instead. Paths: role@1/Part is the first area with that role (sell@1/Sell), pen@Ann/Drop the pen Ann owns, pen@Ann/Find a creature standing in it, Ann/HumanoidRootPart a body, Workspace/Name anything made in the workspace. Areas your ability adds are reached by their own id (with 1, 2, ... behind it if copies is above 1), all others only by role. Join takes about a second until pens and saves are ready, wait after it. expect reads an attribute of a player (who), a part (at) or the server. op: is, not, min, max, remember then changed.",
  "Write at least two scenarios for the server module: the ability works between two players or from start to reward, and a case that has to be refused. A refusal must be visible, for example an attribute that counts or names refusals, because nothing happening is also true without the module. Each scenario must fail when the module is switched off.",
  "Count hands that do something, not people who stand nearby. Whoever is with a friend who only watches still gets every help somebody alone gets. For anything that takes several players write a scenario in which the second one stands beside it and does nothing.",
  "Put the values a designer would want to turn into tune (times, distances, amounts, names of models) and read them in Init as cfg.key. The second game runs with the values in tune.",
  "Luau is strict: annotate parameters, check FindFirstChild results, no deprecated calls. Attributes only hold numbers, strings, booleans and vectors.",
];
const example = `--!strict
local S = {} :: any
local PRICE = 50
function S:Init(_cfg: any, ctx: any)
	local zones = ctx.systems["world/triggers"]
	local money = ctx.systems["economy/currency"]
	local feel = ctx.systems["fx/feel"]
	local map = workspace:WaitForChild("Map")
	for _, room in ctx.world.rooms do
		if room.area and room.area.role == "sell" then
			local pad = map:WaitForChild(room.id):WaitForChild("Sell") :: BasePart
			zones:Prompt(pad, "Hire a guard", function(p: Player)
				local ok = money:Buy(p, "Coins", PRICE, function(d: any): boolean
					d.guards = (d.guards or 0) + 1
					return true
				end)
				feel:Cue(p, if ok then "buy" else "deny", { at = pad.Position, text = if ok then "Hired" else "Not enough coins" })
				if ok then
					p:SetAttribute("Guards", (p:GetAttribute("Guards") :: number? or 0) + 1)
				end
			end, 9, 0.3)
		end
	end
end
return S`;
export function inventionRequest(
  missing: Missing,
  idea: string,
  game: GameSpec,
  facts: unknown,
  last?: { ability: unknown; findings: string[] },
  concept?: unknown,
) {
  return {
    ...(concept ? { concept } : {}),
    task: last
      ? "The ability was built and played. Fix the causes of the findings and return the complete ability again. Do not remove scenarios or expectations to get rid of a finding unless the finding says the expectation itself is wrong."
      : "Write this ability for the running game below. Afterwards it is installed in other games with the same systems, so nothing in it may depend on this map, its names or its theme.",
    ability: missing,
    idea,
    facts,
    game: gameFacts(game),
    more: "search_library lists systems the game does not have yet. Add them through systems.",
    how,
    ...(last ? { answer: last.ability, findings: last.findings } : { example }),
    schema: z.toJSONSchema(Ability, { io: "input" }),
  };
}

export type Trial = {
  findings: string[];
  gates: string[];
  scenarios: number;
  spec?: GameSpec;
};
/** Builds a game and plays it through every local check. */
export function tryGame(make: () => GameSpec, dir: string): Trial {
  try {
    const spec = make();
    const project = writeProject(spec, dir);
    writeFileSync(join(dir, "spec.json"), JSON.stringify(spec));
    const gates = runGates(project);
    return {
      spec,
      findings: gates
        .filter((g) => !g.ok)
        .flatMap((g) => g.findings.map((f) => `${g.gate}: ${f.slice(0, 900)}`)),
      gates: gates.filter((g) => g.ok).map((g) => g.gate),
      scenarios: Number(
        gates.find((g) => g.gate === "scenario")?.evidence?.scenariosPassed ??
          0,
      ),
    };
  } catch (error) {
    return {
      findings: [(error as Error).message.slice(0, 1500)],
      gates: [],
      scenarios: 0,
    };
  }
}
export const tryAbilities = (
  brief: string,
  abilities: Ability[],
  dir: string,
) => tryGame(() => compileWith(brief, abilities), dir);
/** What an answer has to bring before it is worth building. */
export function reviewAbility(
  answer: unknown,
  missing: Missing,
  before?: Ability,
) {
  const parsed = Ability.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 12)
        .map((i) => i.path.join(".") + ": " + i.message),
    };
  const ability = parsed.data;
  const findings: string[] = [];
  if (ability.id !== missing.id) findings.push(`id must be ${missing.id}`);
  const library = loadLibrary();
  for (const id of [...ability.needs, ...ability.systems.map((s) => s.id)])
    if (!library.has(id)) findings.push(`The library has no system ${id}`);
  for (const m of ability.modules.filter((m) => m.side === "server"))
    if (ability.scenarios.filter((s) => s.covers === m.name).length < 2)
      findings.push(
        `${m.name} needs two scenarios that cover it, one of them refused`,
      );
  if (!ability.modules.some((m) => m.side === "server"))
    findings.push("The server has to decide, add a server module");
  const demands = (a: Ability) =>
    a.scenarios.reduce(
      (n, s) =>
        n +
        s.steps.filter((t) => t.do === "expect" && t.op !== "remember").length,
      0,
    );
  if (before && demands(ability) < demands(before))
    findings.push(
      "The answer expects less than the one before. Keep every expectation",
    );
  for (const m of ability.modules)
    if (
      /HttpService|loadstring|getfenv|InsertService|require\(\s*\d|rbxassetid:\/\/\d/.test(
        m.source,
      )
    )
      findings.push(`${m.name} uses something a generated game may not use`);
  // Seen at once instead of one build later, each of them has cost an attempt.
  for (const m of ability.modules) {
    const strange = cuesOf(m.source).filter(
      (c) => !(cues as readonly string[]).includes(c),
    );
    if (strange.length)
      findings.push(
        `${m.name}: there is no cue ${[...new Set(strange)].join(", ")}. The cues are ${cues.join(", ")}`,
      );
    for (const [, name] of m.source.matchAll(
      /^local [^\n]*game:GetService\("(\w+)"\)/gm,
    ))
      if (!["Players", "TweenService"].includes(name) && m.side !== "shared")
        findings.push(
          `${m.name}: fetch ${name} inside the function that needs it. At the top only Players and TweenService are there when it is checked alone`,
        );
  }
  return { findings, ability };
}
/** Finished games with what no sentence of the planner brings: a plane to walk around in, a story. */
const stages = [
  "pilot/spiele/keep-it-flying-kern",
  "schneider/spiele/dont-get-measured",
].map((name) => new URL(`../concepts/${name}/spec.json`, import.meta.url));
/** How a game begins is part of the need: in the air or on the ground. */
const begins: Record<string, string[]> = { "vehicle/deck": ["aloft"] };
export type Other = { text: string; first: Ability[]; stage?: GameSpec };
/** One of them, without what was written for it alone, begun like the game that asks. */
function* stagesFor(ability: Ability, asking: GameSpec): Generator<Other> {
  for (const file of stages) {
    if (!existsSync(file)) continue;
    const stage = JSON.parse(readFileSync(file, "utf8")) as GameSpec;
    const has = new Map(stage.systems.map((s) => [s.id, s]));
    if (
      stage.meta.title === asking.meta.title ||
      !ability.needs.every((id) => has.has(id))
    )
      continue;
    for (const id of ability.needs)
      for (const key of begins[id] ?? []) {
        const value = asking.systems.find((s) => s.id === id)?.config[key];
        if (value !== undefined) has.get(id)!.config[key] = value;
      }
    yield {
      text: stage.meta.title,
      first: [],
      stage: { ...stage, custom: [], scenarios: [] },
    };
  }
}
/** Plays an ability in another game. */
export const tryOther = (other: Other, ability: Ability, dir: string) =>
  other.stage
    ? tryGame(() => {
        const spec = parseSpec(structuredClone(other.stage));
        install(spec, structuredClone(ability));
        return parseSpec(spec);
      }, dir)
    : tryAbilities(other.text, [...other.first, ability], dir);
/** Games of other kinds and places that already bring what an ability needs. */
export function* otherGames(
  ability: Ability,
  known: Ability[],
  brief: string,
  asking?: GameSpec,
): Generator<Other> {
  // A game on its own map has no sentence of the planner, nothing is used then.
  const used = brief.trim() && readBrief(brief).activities.join();
  for (const [i, place] of [
    "in a neon city",
    "in the snow",
    "on a pirate island",
    "in space",
  ].entries())
    for (const activity of [
      "launch",
      "stride",
      "gather",
      "produce",
      "climb",
      "drive",
      "contest",
      "battle",
      "chase",
    ] as const) {
      const text = `${grammar[activity]} ${place}.`;
      const base = readBrief(text);
      if (!base.activities.length || base.open.length) continue;
      if (i === 0 && used === base.activities.join()) continue;
      const systems = new Set(compileWorld(text).systems.map((s) => s.id));
      if (ability.needs.every((id) => systems.has(id)))
        yield { text, first: [] };
      else {
        // An ability may build on another one that brings what it needs.
        const first = known.filter(
          (k) =>
            k.needs.every((id) => systems.has(id)) &&
            k.systems.some((s) => ability.needs.includes(s.id)),
        );
        for (const s of first.flatMap((k) => k.systems)) systems.add(s.id);
        if (first.length && ability.needs.every((id) => systems.has(id)))
          yield { text, first };
      }
    }
  if (asking) yield* stagesFor(ability, asking);
}

/** Abilities in an order in which each finds what it needs, without the ones that do not. */
export function order(use: Ability[], systems: Iterable<string>) {
  const there = new Set(systems);
  const out: Ability[] = [];
  for (let n = -1; n < out.length; ) {
    n = out.length;
    for (const a of use)
      if (!out.includes(a) && a.needs.every((id) => there.has(id))) {
        out.push(a);
        for (const s of a.systems) there.add(s.id);
      }
  }
  return out;
}
const Kept = z.strictObject({
  title: z.string(),
  base: z.string(),
  abilities: z.array(z.string()),
});
const key = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
/** How a named game was understood before, so the next one needs no model. */
export function knownReading(folder: string, title: string) {
  for (const dir of [
    new URL("../abilities/readings/", import.meta.url),
    join(folder, "readings"),
  ]) {
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir)) {
      if (file !== key(title) + ".json") continue;
      const path = dir instanceof URL ? new URL(file, dir) : join(dir, file);
      return Kept.parse(JSON.parse(readFileSync(path, "utf8")));
    }
  }
}
/** The game that known activities and learned abilities make of a brief. */
export function recallGame(
  folder: string,
  brief: string,
  text: string,
  reference?: { title: string; parts: string[]; asked?: string },
) {
  const all = loadAbilities(folder);
  if (!all.length) return;
  // Only activities the person wrote stand against an understanding from before.
  const own = reference?.asked ?? brief;
  const kept =
    !reference || (own.trim() && readBrief(own).activities.length)
      ? undefined
      : knownReading(folder, reference.title);
  // Place and mood of the prompt stay, the kind of game comes from the reading.
  // The name in quotes belongs to the game it was written for.
  const base = kept
    ? `${own} ${kept.base.replace(/"[^"]{2,60}"\s*/g, "")}`
    : brief;
  const read = readBrief(base);
  if (!read.activities.length) return;
  const asked = [
    ...new Set([
      ...(kept?.abilities ?? []).flatMap((id) =>
        all.filter((a) => a.id === id),
      ),
      ...wanted(all, text, [...read.open, ...(reference?.parts ?? [])]),
    ]),
  ];
  if (!asked.length) return;
  const use = order(
    asked,
    compileWorld(base).systems.map((s) => s.id),
  );
  if (!use.length) return;
  const answered = new Set(use.flatMap((a) => a.answers));
  return { base, use, open: read.open.filter((o) => !answered.has(o)) };
}
export function compileWith(brief: string, use: Ability[]): GameSpec {
  return parseSpec(
    compileWorld(brief, undefined, (s) => {
      for (const a of use) install(s, a);
    }),
  );
}

export type Lesson = {
  id: string;
  title: string;
  attempts: number;
  findings: string[][];
  kept: boolean;
  games: Proof["games"];
};
type Asking = {
  prompt: string;
  /** Title of the game a prompt names, if it does. */
  reference?: string;
  facts?: unknown;
  folder: string;
  dir: string;
  build: string;
  ask: (role: "reader" | "inventor", data: unknown) => Promise<unknown>;
  local: <T>(stage: string, fn: () => T) => Promise<T>;
  save: (file: string, data: unknown) => void;
};
/** Writes missing abilities one after another into a game until every check passes. */
export async function learnAbilities(
  o: Omit<Asking, "reference"> & {
    missing: Missing[];
    use: Ability[];
    known: Ability[];
    /** Names the game in the proof. */
    title: string;
    /** Sentences of the planner the game was made of, if it was. */
    brief: string;
    compose: (use: Ability[]) => GameSpec;
    /** What this game asks of the ability beyond the general rules. */
    more?: (missing: Missing) => unknown;
    review?: (ability: Ability, missing: Missing) => string[];
    tries?: number;
  },
) {
  let { use, known } = o;
  const lessons: Lesson[] = [];
  for (const missing of o.missing) {
    const lesson: Lesson = {
      id: missing.id,
      title: missing.title,
      attempts: 0,
      findings: [],
      kept: false,
      games: [],
    };
    lessons.push(lesson);
    const game = o.compose(use);
    let before: Ability | undefined;
    let again: { ability: unknown; findings: string[] } | undefined;
    // A slip of the pen is no failed idea, only half of a real try.
    let spent = 0;
    while (spent < (o.tries ?? maxTries) && !lesson.kept) {
      lesson.attempts++;
      const answer = await o.ask(
        "inventor",
        inventionRequest(
          missing,
          o.prompt,
          game,
          o.facts,
          again,
          o.more?.(missing),
        ),
      );
      const checked = reviewAbility(answer, missing, before);
      const findings = [
        ...checked.findings,
        ...((checked.ability && o.review?.(checked.ability, missing)) ?? []),
      ];
      const ability = checked.ability;
      if (ability && !findings.length) {
        before = ability;
        const folder = join(
          o.dir,
          "lessons",
          `${missing.id}-${lesson.attempts}`,
        );
        const games: Proof["games"] = [];
        const first = await o.local("ability-game", () =>
          tryGame(() => o.compose([...use, ability]), folder),
        );
        findings.push(...first.findings);
        if (!first.findings.length) {
          games.push({
            prompt: o.title,
            gates: first.gates,
            scenarios: first.scenarios,
          });
          // One map proves one map. Another game decides if it is an ability.
          const other = await o.local(
            "ability-other",
            () => otherGames(ability, known, o.brief, first.spec).next().value,
          );
          if (!other)
            findings.push(
              "No other game of the planner has all of needs. Need less, or add the systems yourself",
            );
          else {
            const second = await o.local("ability-second-game", () =>
              tryOther(other, ability, folder + "-other"),
            );
            findings.push(
              ...second.findings.map(
                (f) => `In another game (${other.text}): ${f}`,
              ),
            );
            games.push({
              prompt: other.text,
              gates: second.gates,
              scenarios: second.scenarios,
            });
          }
        }
        if (!findings.length) {
          lesson.kept = true;
          lesson.games = games;
          use = [...use, ability];
          keepAbility(o.folder, ability, {
            build: o.build,
            asked: missing.play,
            attempts: lesson.attempts,
            date: new Date().toISOString(),
            games,
            status:
              "Passed every local check in two games. Not seen in Roblox Studio.",
          });
          known = [...known, ability];
        }
      }
      if (findings.length) {
        lesson.findings.push(findings);
        spent += findings.every((f) => slip.test(f)) ? 0.5 : 1;
        again = { ability: answer, findings: findings.slice(0, 12) };
      }
      o.save("lessons.json", lessons);
    }
  }
  return { lessons, use };
}
/** Reads an idea with the model, learns what is missing and returns the whole game. */
export async function inventGame(o: Asking) {
  const known = loadAbilities(o.folder);
  let reading: Reading | undefined;
  let last: { reading: unknown; findings: string[] } | undefined;
  for (let i = 0; i < 3 && !reading; i++) {
    const answer = await o.ask(
      "reader",
      readingRequest(o.prompt, known, o.facts, last),
    );
    const result = await o.local("reading-check", () =>
      reviewReading(answer, known),
    );
    if (result.findings.length)
      last = { reading: answer, findings: result.findings };
    else reading = result.reading;
  }
  if (!reading)
    throw Error("The idea could not be read: " + last?.findings.join("; "));
  o.save("reading.json", reading);
  if (!reading.base) return;
  const base = reading.base;
  let use = order(
    reading.reuse.map((id) => known.find((a) => a.id === id)!),
    compileWorld(base).systems.map((s) => s.id),
  );
  const { lessons, use: learnt } = await learnAbilities({
    ...o,
    missing: reading.missing,
    use,
    known,
    title: base,
    brief: base,
    compose: (abilities) => compileWith(base, abilities),
  });
  use = learnt;
  if (o.reference && lessons.every((l) => l.kept)) {
    const folder = join(o.folder, "readings");
    mkdirSync(folder, { recursive: true });
    writeFileSync(
      join(folder, key(o.reference) + ".json"),
      JSON.stringify(
        { title: o.reference, base, abilities: use.map((a) => a.id) },
        null,
        1,
      ) + "\n",
    );
  }
  return { base, use, lessons, spec: compileWith(base, use) };
}
