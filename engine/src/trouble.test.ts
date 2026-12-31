import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Project } from "./project.ts";
import { readTrouble, troubled, type Case, type Trouble } from "./trouble.ts";
import { workbench } from "./workbench.ts";

/** A small game with one lever, and whatever the test puts into it. */
function game(more: string, pulled = "") {
  const project = Project.create(
    join(mkdtempSync(join(tmpdir(), "trouble-")), "game"),
    "a lever in a field",
  );
  project.files.set(
    "modules/server/Lever.luau",
    `--!strict
local Players = game:GetService("Players")
local S = {} :: any
function S:Start()
	local lever = Instance.new("Part")
	lever.Name = "Lever"
	lever.Anchored = true
	lever.Position = Vector3.new(20, 3, 0)
	lever.Parent = workspace
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Pull"
	prompt.HoldDuration = 1
	prompt.Parent = lever
	prompt.Triggered:Connect(function(_player: Player)
		${pulled}
	end)
	${more}
end
return S
`,
  );
  project.files.set(
    "modules/server/Lever.json",
    JSON.stringify({ purpose: "A lever" }),
  );
  return workbench(project).made().place;
}
const words = (r: { found: { what: string }[] }) =>
  r.found.map((f) => f.what).join("\n");

test("whoever dies gets a new body, and a game that breaks then is found", async () => {
  const fine = await troubled(game("", "lever.Color = Color3.new(1, 0, 0)"));
  assert.deepEqual(
    fine.found.filter((f) => f.weight === "broken"),
    [],
    words(fine),
  );
  const dies = fine.raw.find((r) => r.case === "dies")!;
  assert.equal(dies.Ann!.back, 5);
  assert.equal(dies.again!.back, 5, "a second death is a death too");
  // Dying without a word or a sound is told, whether it is meant so is not ours to say.
  assert.match(words(fine), /Nobody learns what happened/);

  const bad = await troubled(
    game(`Players.CharacterAutoLoads = false
	Players.PlayerRemoving:Connect(function(p: Player)
		error("the book of " .. p.Name .. " is gone")
	end)`),
  );
  const broken = bad.found.filter((f) => f.weight === "broken");
  const of = (c: Case) => broken.filter((f) => f.case === c).map((f) => f.what);
  assert.match(of("dies").join(), /no body for a whole minute and nothing/);
  assert.match(of("leaves").join(), /the book of/);
  assert.match(of("uses").join(), /nothing moved.*Lever \("Pull"\)/);
});

test("staying dead is no fault when the screen says why", () => {
  const base: Trouble = {
    case: "dies",
    errors: [],
    warnings: [],
    notes: [],
    silent: [],
    used: 0,
  };
  const [one] = readTrouble({ ...base, Ann: { told: ["You watch Bob"] } });
  assert.equal(one.weight, "look");
  assert.match(one.what, /You watch Bob/);
  assert.equal(readTrouble({ ...base, Ann: {} })[0].weight, "broken");
  assert.deepEqual(
    readTrouble({ ...base, Ann: { back: 5, told: ["The water took you"] } }),
    [],
  );
  assert.equal(
    readTrouble({ ...base, Ann: { back: 5, at: [0, -480, 0], told: ["x"] } })[0]
      .weight,
    "broken",
  );
});
