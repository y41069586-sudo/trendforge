import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { writeProject } from "./build.ts";
import { fixture } from "./fixture.ts";
import { mechanicsGate, rojoGate, runGates, scenarioGate } from "./gates.ts";
import { generate } from "./pipeline.ts";
import { readRules, ruleProblems } from "./rules.ts";
import { parseSpec, Scenario, type GameSpec } from "./spec.ts";
import { compileWorld, readBrief } from "./world-plan.ts";

function project<T>(spec: GameSpec, run: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-rules-"));
  try {
    return run(join(dir, "project"));
  } finally {
    rmSync(dir, { recursive: true });
  }
}
const one = (sentence: string) => {
  const { rules, unread } = readRules(sentence);
  assert.deepEqual(unread, [], sentence);
  return rules.at(-1)!;
};

/** Two plates and a gate. The side with more people sinks, a tie opens it. */
const scale = `--!strict
local Players = game:GetService("Players")
local S = {} :: any
local function count(plate: BasePart): number
	local n = 0
	for _, p in Players:GetPlayers() do
		local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
		if root and root:IsA("BasePart") then
			local d = root.Position - plate.Position
			if math.abs(d.X) < 4.5 and math.abs(d.Z) < 4.5 and math.abs(d.Y) < 8 then
				n += 1
			end
		end
	end
	return n
end
function S.tilt(left: number, right: number): number
	return math.clamp(left - right, -3, 3)
end
function S:Start()
	local map = workspace:WaitForChild("Map"):WaitForChild("Mechanism") :: any
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	local tie = 0
	while true do
		task.wait(0.25)
		local left, right = count(map.T_LeftPan), count(map.T_RightPan)
		root:SetAttribute("Tilt", S.tilt(left, right))
		tie = if left > 0 and left == right then tie + 0.25 else 0
		if tie >= 2 then
			root:SetAttribute("Balanced", true)
			map.T_Archive.CanCollide = false
			map.T_Archive.Transparency = 0.85
		end
	end
end
return S`;
function scaleGame(): GameSpec {
  const spec = compileWorld(
    "Wenn man auf der Platte steht, öffnet sich das Tor",
  ) as unknown as GameSpec;
  const room = spec.world!.rooms.find((r) => r.things)!;
  room.things = [
    { id: "LeftPan", shape: "plate", x: -14, z: -6, label: "Left pan" },
    { id: "RightPan", shape: "plate", x: 14, z: -6, label: "Right pan" },
    { id: "Archive", shape: "gate", x: 0, z: 12, label: "Archive" },
  ];
  spec.systems = spec.systems.filter((s) => s.id !== "core/rules");
  spec.tests = [{ metric: "scenariosProven", op: "eq", value: 1 }];
  spec.custom = [
    {
      name: "BalanceScale",
      side: "server",
      purpose: "The pan with more people sinks, a held tie opens the archive",
      source: scale,
      checks: [
        { kind: "call", method: "tilt", args: [2, 1], expected: 1 },
        { kind: "call", method: "tilt", args: [0, 9], expected: -3 },
      ],
    },
  ];
  const at = (part: string) => "Mechanism/T_" + part;
  spec.scenarios = [
    {
      name: "Only a held tie opens the archive",
      covers: "BalanceScale",
      steps: [
        { do: "join", who: "Ana" },
        { do: "join", who: "Ben" },
        { do: "go", who: "Ana", at: at("LeftPan") },
        { do: "wait", seconds: 3 },
        { do: "expect", attribute: "Tilt", value: 1 },
        {
          do: "expect",
          at: at("Archive"),
          attribute: "CanCollide",
          value: true,
        },
        { do: "go", who: "Ben", at: at("RightPan") },
        { do: "wait", seconds: 3 },
        { do: "expect", attribute: "Tilt", value: 0 },
        {
          do: "expect",
          at: at("Archive"),
          attribute: "CanCollide",
          value: false,
        },
      ],
    },
  ];
  return parseSpec(spec);
}

describe("new mechanics", { concurrency: true }, () => {
  test("sentences in both languages become the same kind of rule", () => {
    for (const s of [
      "Wenn drei Spieler auf der Waage stehen, öffnet sich der Tresor.",
      "The vault opens when 3 players stand on the scale.",
    ]) {
      const r = one(s);
      assert.deepEqual(
        [r.on, r.count, r.effects.map((e) => e.act)],
        ["stand", 3, ["open"]],
      );
    }
    assert.equal(
      one("Wenn alle Spieler auf dem Stein stehen, steigt die Brücke").count,
      0,
    );
    assert.equal(one("Every 30 seconds the lava rises").seconds, 30);
    assert.deepEqual(one("Wer den Hebel zieht, bekommt 10 Münzen").effects, [
      { act: "add", of: "player", what: "Coins", value: 10 },
    ]);
    assert.equal(
      one("Wenn man die Glocke schlägt, wird man zum Turm teleportiert")
        .effects[0].thing,
      "Turm",
    );
    assert.equal(
      one("Whoever leaves the stage, loses a life").effects[0].act,
      "hurt",
    );
    assert.deepEqual(
      one("When you hit the drum, everyone gets 2 points").effects,
      [{ act: "add", all: true, of: "player", what: "Points", value: 2 }],
    );
    const held = readRules(
      "Solange zwei Spieler auf der Waage stehen, bleibt das Tor offen",
    );
    assert.deepEqual(
      held.rules.map((r) => [r.on, r.count, r.effects[0].act]),
      [
        ["leave", 2, "close"],
        ["stand", 2, "open"],
      ],
    );
    const collected = readRules(
      "Das Tor öffnet sich, sobald das Team 5 Energiekugeln eingesammelt hat.",
    );
    assert.equal(collected.things.length, 6);
    assert.deepEqual(collected.rules.at(-1)!.when, [
      { of: "world", what: "Energiekugeln", op: "min", value: 5 },
    ]);
  });

  test("what cannot be read is reported instead of guessed", () => {
    const strange = "Wenn es regnet, singen die Fische";
    assert.deepEqual(readRules(strange).unread, [strange]);
    assert.ok(readBrief("Obby. " + strange).open[0].includes(strange));
    // Two people at one lever is not the same as one person at it.
    for (const s of [
      "Wenn zwei Spieler gleichzeitig den Hebel ziehen, geht der Tresor auf",
      "When the boss dies, the treasure room opens",
    ])
      assert.deepEqual(readRules(s).unread, [s]);
    // Words inside a rule do not add another activity.
    assert.deepEqual(
      readBrief("Wenn das Team 5 Kugeln gesammelt hat, öffnet sich das Tor")
        .activities,
      ["react"],
    );
  });

  test("dead rules are found before anything is built", () => {
    const ids = new Set(["Door", "Lever"]);
    const open = { act: "open" as const, thing: "Door" };
    const need = (value: number) => [
      { of: "world" as const, what: "Power", op: "min" as const, value },
    ];
    const set = (value: number) => ({
      act: "add" as const,
      of: "world" as const,
      what: "Power",
      value,
    });
    const chain = (value: number) =>
      ruleProblems({
        ids,
        rules: [
          { id: "A", on: "use", thing: "Lever", effects: [set(value)] },
          { id: "B", on: "change", when: need(3), effects: [open] },
        ],
      });
    assert.deepEqual(chain(1), []);
    assert.match(chain(-1).join(), /B can never fire/);
    assert.match(
      ruleProblems({
        ids,
        rules: [{ id: "A", on: "use", thing: "Rope", effects: [open] }],
      }).join(),
      /unknown thing Rope/,
    );
    const spec = compileWorld("Wer den Hebel zieht, bekommt 5 Münzen");
    const rules = spec.systems.find((s) => s.id === "core/rules")!;
    (rules.config as { rules: { thing: string }[] }).rules[0].thing = "Gone";
    assert.throws(() => parseSpec(spec), /unknown thing Gone/);
  });

  test("four sentences are built and every rule fires in the running game", () => {
    const spec = parseSpec(
      compileWorld(
        "Wenn 3 Spieler auf der Waage stehen, öffnet sich der Tresor. Wer den Hebel zieht, bekommt 10 Münzen. Alle 20 Sekunden steigt die Lava. Wenn ein Spieler die Lava berührt, bekommt er 30 Schaden. In einer Wüste.",
      ),
    );
    project(spec, (dir) => {
      const gates = runGates(writeProject(spec, dir));
      assert.deepEqual(
        gates.filter((g) => !g.ok),
        [],
      );
      const e = gates.find((g) => g.gate === "mechanics")!.evidence!;
      assert.deepEqual(
        [e.rulesFired, e.rulePlayers, e.rulesTooFewChecked],
        [4, 3, 1],
      );
    });
  });

  test("a rule engine that ignores counts or effects does not pass", () => {
    const spec = parseSpec(
      compileWorld(
        "Wenn 3 Spieler auf der Waage stehen, öffnet sich der Tresor",
      ),
    );
    project(spec, (dir) => {
      const build = writeProject(spec, dir);
      const file = join(dir, "src/server/Systems/core/rules.luau");
      const source = readFileSync(file, "utf8");
      const broken = (from: string, to: string) => {
        assert.ok(source.includes(from));
        writeFileSync(file, source.replace(from, to));
        rojoGate(build);
        return mechanicsGate(build).findings.join();
      };
      assert.match(
        broken("rule.count, #Players", "1, #Players"),
        /instead of 3 players/,
      );
      assert.match(broken("part.CanCollide = not open", ""), /does not happen/);
    });
  });

  test("scenarios need players, targets and an expectation", () => {
    const steps = (list: unknown[]) =>
      Scenario.safeParse({ name: "Try", steps: list }).success;
    const join = { do: "join", who: "Ana" };
    const see = { do: "expect", attribute: "Power", value: 1 };
    assert.ok(steps([join, see]));
    assert.ok(!steps([join, { do: "go", who: "Ana" }, see]));
    assert.ok(!steps([join, { do: "go", who: "Ben", at: "Hub" }, see]));
    assert.ok(!steps([join, { do: "wait", seconds: 1 }]));
  });

  test("a scenario that proves nothing about its module is rejected", () => {
    const spec = scaleGame();
    spec.scenarios![0].steps = [
      { do: "join", who: "Ana" },
      {
        do: "expect",
        at: "Mechanism/T_Archive",
        attribute: "CanCollide",
        value: true,
      },
    ];
    project(spec, (dir) => {
      const build = writeProject(spec, dir);
      assert.ok(rojoGate(build).ok);
      assert.match(
        scenarioGate(build).findings.join(),
        /also passes without BalanceScale/,
      );
    });
  });

  test(
    "generated code that is wrong in play is repaired without touching the demands",
    { skip: !process.env.RISEBRICK_TYPES },
    async () => {
      const game = scaleGame();
      const good = "left > 0 and left == right";
      const run = async (weaken: boolean) => {
        const base = mkdtempSync(join(tmpdir(), "risebrick-scale-"));
        const model = fixture(game);
        const send = model.complete;
        let turns = 0;
        model.complete = async (...args) => {
          const response = await send(...args);
          if (response.text.includes(good)) {
            // Passes every pure check, but one person alone opens the archive.
            if (turns++ === 0)
              response.text = response.text.replace(good, "left > 0");
            else if (weaken)
              response.text = response.text.replace(
                '"attribute":"CanCollide","value":true',
                '"attribute":"CanCollide","value":false',
              );
            response.content = [{ type: "text", text: response.text }];
          }
          return response;
        };
        try {
          return (
            await generate(
              { prompt: "A scale puzzle about balance", repairs: 1 },
              { model, base, specialists: false },
            )
          ).report;
        } finally {
          rmSync(base, { recursive: true });
        }
      };
      const [fixed, cheated] = await Promise.all([run(false), run(true)]);
      assert.equal(fixed.status, "local-pass", JSON.stringify(fixed.issues));
      assert.equal(fixed.cost.repairs, 1);
      assert.equal(cheated.status, "failed");
      assert.match(
        JSON.stringify(cheated.issues),
        /Changed scenario expectations/,
      );
    },
  );
});

test("a rule behind another clause is still read", () => {
  const { rules, unread, rest } = readRules(
    "Vulkan Tycoon, wenn 2 Spieler auf der Waage stehen, öffnet sich der Tresor",
  );
  assert.equal(unread.length, 0);
  assert.equal(rules[0].count, 2);
  assert.match(rest, /Vulkan Tycoon/);
  assert.equal(
    readRules("Der Tresor öffnet sich, wenn 3 Spieler auf der Waage stehen")
      .rules[0].count,
    3,
  );
});
