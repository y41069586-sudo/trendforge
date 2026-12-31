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

test("a scene gives back what it took, also when somebody dies in it", async () => {
  // Five seconds after joining the feet are held for sixteen seconds.
  const scene = (gives: string) =>
    game(
      `local function play(p: Player)
		task.wait(5)
		local human = (p.Character :: Model):FindFirstChildOfClass("Humanoid") :: Humanoid
		human.WalkSpeed = 0
		p:SetAttribute("InScene", true)
		task.wait(16)
		human.WalkSpeed = 16
		p:SetAttribute("InScene", nil)
	end
	Players.PlayerAdded:Connect(function(p)
		p.CharacterAdded:Connect(function(body)
			${gives}
		end)
		play(p)
	end)`,
      "lever.Color = Color3.new(1, 0, 0)",
    );
  const holds = `if p:GetAttribute("InScene") then
				(body:FindFirstChildOfClass("Humanoid") :: Humanoid).WalkSpeed = 0
			end`;
  const [fine, bad] = await Promise.all([
    troubled(scene(""), ["cut"]),
    troubled(scene(holds), ["cut"]),
  ]);
  assert.equal(fine.raw[0].held, "they cannot walk");
  assert.doesNotMatch(words(fine), /still held/);
  assert.match(words(bad), /still held after half a minute: they cannot walk/);
});

test("the server believes nobody, and a game that does is found", async () => {
  const remote = (handler: string) =>
    game(
      `local ask = Instance.new("RemoteEvent")
	ask.Name = "Earn"
	ask.Parent = game:GetService("ReplicatedStorage")
	ask.OnServerEvent:Connect(function(p: Player, much: any)
		${handler}
	end)`,
      "lever.Color = Color3.new(1, 0, 0)",
    );
  const add = `p:SetAttribute("Coins", ((p:GetAttribute("Coins") :: any) or 0) + much)`;
  const [believes, checks] = await Promise.all([
    troubled(remote(add), ["cheats"]),
    troubled(
      remote(`if typeof(much) == "number" and much == much and much >= 0 and much <= 5 then
			${add}
		end`),
      ["cheats"],
    ),
  ]);
  assert.match(words(believes), /Earn with .*Coins goes from \d+ to/);
  assert.match(words(believes), /Earn with .*the server has an error/);
  assert.equal(checks.raw[0].remotes, 1);
  assert.ok(checks.raw[0].said! >= 15);
  assert.deepEqual(checks.found, [], words(checks));
});

test("what is made and never taken away is found, as is an empty and a full server", async () => {
  const leaks = game(
    `task.spawn(function()
		while true do
			task.wait(1)
			local crumb = Instance.new("Part")
			crumb.Anchored = true
			crumb.Parent = workspace
		end
	end)
	Players.PlayerAdded:Connect(function(p)
		if #Players:GetPlayers() > 3 then
			p:LoadCharacter()
			error("no room for " .. p.Name)
		end
	end)`,
    "lever.Color = Color3.new(1, 0, 0)",
  );
  const r = await troubled(leaks, ["alone", "full", "long"]);
  assert.match(words(r), /number of objects only ever grows/);
  assert.match(words(r), /When the server is full.*no room for/s);
  assert.ok(!r.found.some((f) => f.case === "alone" && f.weight === "broken"));
  assert.equal(r.raw.find((x) => x.case === "full")!.players, 8);
});
