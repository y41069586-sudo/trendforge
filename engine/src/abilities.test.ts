import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  Ability,
  install,
  loadAbilities,
  placeAreas,
  wanted,
} from "./abilities.ts";
import {
  compileWith,
  gameFacts,
  order,
  recallGame,
  reviewAbility,
  reviewReading,
  tryAbilities,
} from "./invent.ts";
import type { Model, Turn } from "./llm.ts";
import { writeProject } from "./build.ts";
import { runGates } from "./gates.ts";
import { generate } from "./pipeline.ts";
import { siteProblems } from "./site.ts";
import { parseSpec } from "./spec.ts";
import { compileWorld, grammar, readBrief } from "./world-plan.ts";

const source = `--!strict
local S = {} :: any
local PRICE = 20
function S:Init(_cfg: any, ctx: any)
	local zones = ctx.systems["world/triggers"]
	local money = ctx.systems["economy/currency"]
	local map = workspace:WaitForChild("Map")
	game:GetService("Players").PlayerAdded:Connect(function(p: Player)
		p:SetAttribute("Wishes", 0)
	end)
	for _, room in ctx.world.rooms do
		if room.id:match("^WishingWell") then
			local floor = map:WaitForChild(room.id):WaitForChild("Floor") :: BasePart
			zones:Prompt(floor, "Make a wish", function(p: Player)
				local wishes = p:GetAttribute("Wishes")
				if money:Buy(p, "Coins", PRICE, function(): boolean
					return true
				end) then
					p:SetAttribute("Wishes", (if type(wishes) == "number" then wishes else 0) + 1)
				end
			end, 40, 0.3)
		end
	end
end
return S
`;
const well = {
  id: "wishing-well",
  title: "Wishing well",
  say: "Players throw coins into a well and make a wish.",
  words: ["wishing well", "make a wish", "wunschbrunnen", "wünsch dir was"],
  needs: [] as string[],
  systems: [{ id: "economy/currency" }, { id: "world/triggers" }],
  models: {
    Well: [
      "round|0,1,0|7,2,7|9aa3ad|Slate",
      "round|0,2.05,0|5.6,0.3,5.6|3fa9f5|Glass",
      "round|-3,4,0|0.6,5,0.6|7a5230|Wood",
      "round|3,4,0|0.6,5,0.6|7a5230|Wood",
      "roundX|0,6.6,0|8,3.2,3.2|d9573f|WoodPlanks",
    ],
  },
  areas: [
    {
      id: "WishingWell",
      role: "scenery",
      width: 24,
      depth: 24,
      sign: "Make a wish",
      set: [{ model: "Well", at: [6, 6] }],
    },
  ],
  modules: [
    { name: "Wishes", side: "server", purpose: "Sells wishes.", source },
  ],
  scenarios: [
    {
      name: "A wish costs coins",
      covers: "Wishes",
      steps: [
        { do: "join", who: "Ann" },
        { do: "wait", seconds: 1 },
        { do: "give", who: "Ann", attribute: "Coins", value: 50 },
        { do: "use", who: "Ann", at: "WishingWell/Floor" },
        { do: "expect", who: "Ann", attribute: "Wishes", value: 1 },
        { do: "expect", who: "Ann", attribute: "Coins", op: "max", value: 49 },
      ],
    },
    {
      name: "No coins, no wish",
      covers: "Wishes",
      steps: [
        { do: "join", who: "Ben" },
        { do: "wait", seconds: 1 },
        { do: "use", who: "Ben", at: "WishingWell/Floor" },
        { do: "expect", who: "Ben", attribute: "Wishes", value: 0 },
      ],
    },
  ],
};

test("every example sentence of the planner reads as its activity", () => {
  for (const [activity, text] of Object.entries(grammar)) {
    const { activities, open } = readBrief(text);
    assert.deepEqual([activities, open], [[activity], []], text);
  }
});

test("areas of an ability find free ground on very different maps", () => {
  const pens = Ability.shape.areas.parse([
    { id: "Den", role: "pen", width: 56, depth: 56, copies: 6 },
  ]);
  for (const text of [
    grammar.stride,
    grammar.launch,
    `${grammar.drive}. ${grammar.gather}`,
    `${grammar.produce}. ${grammar.climb}`,
  ]) {
    const { world } = parseSpec(compileWorld(text));
    const next = placeAreas(world!, pens);
    assert.equal(next.rooms.length, world!.rooms.length + 6, text);
    assert.deepEqual(siteProblems(next), [], text);
  }
});

test("words ask for an ability unless they are denied", () => {
  const all = [Ability.parse(well)];
  const asks = (text: string, ids?: string[]) => wanted(all, text, ids).length;
  assert.equal(asks("An obby with a Wishing Well"), 1);
  assert.equal(asks("Ein Parcours mit Wunschbrunnen"), 1);
  assert.equal(asks("An obby without a wishing well"), 0);
  assert.equal(asks("Ein Parcours ohne Wunschbrunnen"), 0);
  assert.equal(asks("An obby"), 0);
});

test("an answer is only built when it can be judged", () => {
  const missing = {
    id: "wishing-well",
    title: "Wishing well",
    play: "x".repeat(50),
    why: "",
  };
  assert.deepEqual(reviewAbility(well, missing).findings, []);
  const bad = (change: (a: typeof well) => void) => {
    const next = structuredClone(well);
    change(next);
    return reviewAbility(next, missing, Ability.parse(well)).findings.join();
  };
  assert.match(
    bad((a) => a.scenarios.pop()),
    /two scenarios.*expects less/,
  );
  assert.match(
    bad((a) => a.needs.push("economy/moon")),
    /no system economy\/moon/,
  );
  assert.match(
    bad((a) => (a.modules[0].source += "game:GetService('HttpService')")),
    /may not use/,
  );
  // Slips one used to pay a whole build for.
  assert.match(
    bad((a) => {
      a.modules[0].source += `
S.feel:Cue("all", if a then "coins" else "start", {})`;
    }),
    /no cue start\. The cues are tick/,
  );
  assert.match(
    bad((a) => {
      a.modules[0].source += `
local Lighting = game:GetService("Lighting")`;
    }),
    /fetch Lighting inside/,
  );
  // What it needs has to be there, nothing is half installed.
  const climb = compileWorld(grammar.climb);
  assert.throws(
    () => install(climb, Ability.parse({ ...well, needs: ["vehicle/car"] })),
    /needs vehicle\/car/,
  );
  assert.deepEqual(
    order([Ability.parse({ ...well, needs: ["vehicle/car"] })], []),
    [],
  );
  const facts = gameFacts(parseSpec(compileWorld(grammar.gather)));
  assert.ok(facts.areas.some((a) => a.parts.includes("Sell")));
});

test("a reading has to be something the planner can build", () => {
  const read = (base: string) =>
    reviewReading({ base, reuse: [], missing: [] }, []).findings.join();
  assert.equal(read(grammar.climb), "");
  assert.match(read("People talk about the weather."), /no activity/);
  assert.match(read(grammar.climb + " and mini golf"), /golf/);
});

test(
  "a missing mechanic is written, repaired, proven in two games and reused without a model",
  { skip: !process.env.RISEBRICK_TYPES },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "risebrick-ability-"));
    const asked: { role: string; data: Record<string, unknown> }[] = [];
    const wrong = structuredClone(well);
    // Wishes for free: it builds and runs, only playing it shows the fault.
    wrong.modules[0].source = source.replace(
      /if money:Buy[\s\S]*?end\) then/,
      "if money and PRICE > 0 then",
    );
    const answers: Record<string, unknown[]> = {
      reader: [
        { base: "People throw coins.", reuse: [], missing: [] },
        {
          base: grammar.climb + " in the snow",
          reuse: [],
          missing: [
            {
              id: "wishing-well",
              title: "Wishing well",
              play: "Players walk to a well, throw coins into it and make a wish.",
              why: "A place to meet.",
            },
          ],
        },
      ],
      inventor: [wrong, well],
    };
    const model: Model = {
      name: "scripted",
      protocol: "messages",
      reserve: () => ({ tokens: 80, usd: 0 }),
      async complete(text) {
        const { messages } = JSON.parse(text) as Turn;
        const { agent, data } = JSON.parse(messages[0].content as string);
        asked.push({ role: agent, data });
        const answer = JSON.stringify(answers[agent].shift());
        return {
          text: answer,
          content: [{ type: "text", text: answer }],
          stop: "end_turn",
          input: 10,
          output: 5,
          usd: 0,
        };
      },
    };
    const { report } = await generate(
      { prompt: "Lots of wells where everybody throws coins" },
      { base, model },
    );
    assert.equal(report.status, "local-pass", JSON.stringify(report.issues));
    assert.deepEqual(report.learned.used, ["wishing-well"]);
    const [lesson] = report.learned.lessons;
    assert.equal(lesson.attempts, 2);
    assert.match(lesson.findings[0].join(), /scenario: /);
    assert.equal(lesson.games.length, 2);
    assert.notEqual(lesson.games[0].prompt, lesson.games[1].prompt);
    assert.deepEqual(
      asked.map((a) => a.role),
      ["reader", "reader", "inventor", "inventor"],
    );
    assert.match(String(asked[1].data.findings), /no activity/);
    assert.match(String(asked[3].data.findings), /Coins is 50|Wishes is 1/);
    const folder = join(base, "skills", "abilities");
    assert.ok(loadAbilities(folder).some((a) => a.id === "wishing-well"));
    assert.ok(readdirSync(folder).includes("wishing-well.json"));

    // Another idea names it. No model is there any more.
    const next = await generate(
      { prompt: "A parkour with checkpoints and a wishing well in space" },
      { base },
    );
    assert.equal(next.report.status, "local-pass");
    assert.equal(next.report.mode, "local-world");
    assert.deepEqual(next.report.learned.used, ["wishing-well"]);
    const spec = parseSpec(
      JSON.parse(readFileSync(join(next.dir, "spec.json"), "utf8")),
    );
    assert.ok(spec.world!.rooms.some((r) => r.id === "WishingWell"));
    assert.ok(spec.custom.some((m) => m.name === "Wishes"));
  },
);

test(
  "a creature that leaves a pen belongs to its owner until somebody decides",
  { skip: !process.env.RISEBRICK_TYPES },
  () => {
    const lending = Ability.parse({
      id: "lending",
      title: "Lending desk",
      say: "Players lend a creature, get it back or give it away.",
      words: ["lending desk", "lend a creature", "leihstation", "verleihen"],
      needs: ["economy/collection"],
      modules: [
        {
          name: "Lending",
          side: "server",
          purpose: "Lends creatures.",
          source: `--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	local pens = ctx.systems["economy/collection"]
	local zones = ctx.systems["world/triggers"]
	local steps: { [Player]: number } = {}
	local lent: { [Player]: any } = {}
	local desk = Instance.new("Part")
	desk.Name = "Desk"
	desk.Anchored = true
	desk.Position = Vector3.new(0, 4, 0)
	desk.Parent = workspace
	zones:Prompt(desk, "Lend", function(p: Player)
		local step = (steps[p] or 0) + 1
		steps[p] = step
		if step == 2 then
			p:SetAttribute("Back", pens:Return(p, lent[p]))
			p:SetAttribute("Twice", pens:Return(p, lent[p]))
		else
			lent[p] = pens:Take(p, 1)
			if step == 3 then
				p:SetAttribute("Gone", pens:Lose(p, lent[p]))
			end
		end
		p:SetAttribute("Standing", #pens:List(p))
	end, 12, 0)
	game:GetService("Players").PlayerRemoving:Connect(function(p: Player)
		steps[p] = nil
		lent[p] = nil
	end)
end
return S
`,
        },
      ],
      scenarios: [
        {
          name: "Take, return, lose",
          covers: "Lending",
          steps: [
            { do: "join", who: "Ann" },
            { do: "wait", seconds: 2 },
            { do: "give", who: "Ann", attribute: "Owned", value: 1 },
            { do: "give", who: "Ann", attribute: "Owned", value: 2 },
            { do: "expect", who: "Ann", attribute: "Rate", op: "remember" },
            { do: "use", who: "Ann", at: "Workspace/Desk" },
            { do: "expect", who: "Ann", attribute: "Standing", value: 1 },
            { do: "expect", who: "Ann", attribute: "Rate", op: "changed" },
            { do: "use", who: "Ann", at: "Workspace/Desk" },
            { do: "expect", who: "Ann", attribute: "Back", value: true },
            { do: "expect", who: "Ann", attribute: "Twice", value: false },
            { do: "expect", who: "Ann", attribute: "Standing", value: 2 },
            { do: "use", who: "Ann", at: "Workspace/Desk" },
            { do: "expect", who: "Ann", attribute: "Gone", value: true },
            { do: "expect", who: "Ann", attribute: "Standing", value: 1 },
            { do: "go", who: "Ann", at: "pen@Ann/Find" },
          ],
        },
      ],
    });
    const dir = mkdtempSync(join(tmpdir(), "risebrick-lending-"));
    const { findings, scenarios } = tryAbilities(
      grammar.launch,
      [lending],
      dir,
    );
    assert.deepEqual(findings, []);
    assert.equal(scenarios, 1);
  },
);

test("a learned mechanic is found by its words, not by chance", () => {
  const all = loadAbilities();
  const ids = (text: string) => wanted(all, text).map((a) => a.id);
  assert.deepEqual(ids("Collect ghosts and steal them from other players"), [
    "pen-raids",
  ]);
  assert.deepEqual(ids("Sammelt Fische und klaut sie euch gegenseitig"), [
    "pen-raids",
  ]);
  assert.deepEqual(ids("Sammle Drachen, aber ohne Klauen"), []);
  assert.deepEqual(ids("A quiet farm with other players"), []);
});

test(
  "every reviewed ability still plays in games it was not written for",
  { skip: !process.env.RISEBRICK_TYPES },
  () => {
    const none = mkdtempSync(join(tmpdir(), "risebrick-shelf-"));
    const played = new Set<string>();
    for (const [prompt, reference] of [
      ["Collect fish on a pirate island, turn the crank and push the cart"],
      ["Mach ein Spiel wie Steal an Egg in einer Neonstadt", "Steal An Egg"],
      [
        "Wirf die Angel so weit wie möglich aus, sammle Fische im Schnee und klaut sie euch gegenseitig",
      ],
      // A shared throw used to fetch everybody who sold far away from it.
      ["Sammle Fische im Schnee und alle werfen dasselbe Boot"],
      ["Collect fish on a pirate island and build obstacles for others"],
    ]) {
      const game = recallGame(
        none,
        prompt,
        prompt,
        reference ? { title: reference, parts: [] } : undefined,
      );
      assert(game, prompt);
      assert.deepEqual(game.open, []);
      const spec = compileWith(game.base, game.use);
      assert(!JSON.stringify(spec).includes("Nest Bandits"));
      const dir = mkdtempSync(join(none, "game-"));
      for (const g of runGates(writeProject(spec, dir)))
        assert(g.ok, `${prompt}: ${g.gate} ${g.findings.join("; ")}`);
      game.use.forEach((a) => played.add(a.id));
    }
    assert.deepEqual(
      [...played],
      loadAbilities().map((a) => a.id),
    );
  },
);
