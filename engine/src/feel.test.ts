import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { writeProject } from "./build.ts";
import { clientGate, rojoGate, type GateResult } from "./gates.ts";
import { parseSpec, type GameSpec } from "./spec.ts";
import { compileWorld } from "./world-plan.ts";

const world = () =>
  parseSpec(compileWorld("Collect mushrooms in a forest and sell them"));
function check(spec: GameSpec): GateResult {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-feel-"));
  try {
    const result = writeProject(spec, join(dir, "project"));
    assert.deepEqual(rojoGate(result).findings, []);
    return clientGate(result);
  } finally {
    rmSync(dir, { recursive: true });
  }
}
const custom = (name: string, side: "server" | "client", source: string) => {
  const spec = world();
  spec.custom.push({ name, side, source, dependsOn: [] } as never);
  return check(spec);
};

describe("game feel and client code", { concurrency: true }, () => {
  test("every composed world gets music and reactions that suit it", () => {
    const mood = (prompt: string) =>
      (
        compileWorld(prompt).systems.find((s) => s.id === "fx/feel")
          ?.config as {
          mood?: string;
        }
      ).mood;
    assert.equal(mood("Race cars through a neon city"), "drive");
    assert.equal(mood("Collect mushrooms in a forest and sell them"), "calm");
    assert.equal(mood("Collect apples on a farm and sell them"), "bright");
    assert.equal(mood("Collect crystals on a space station"), "wonder");
  });

  test("what the player uses answers, and every cue arrives", () => {
    const gate = check(world());
    assert.deepEqual(gate.findings, []);
    const e = gate.evidence as Record<string, number>;
    assert.ok(e.clientPrompts > 0);
    assert.equal(e.clientAnswers, e.clientPrompts);
    assert.ok(e.clientSounds > 20 && e.clientParticles > 50);
  });

  test("a panel over the goal card is found on a phone", () => {
    const gate = custom(
      "Panel",
      "client",
      `--!strict
local S = {}
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Panel"
	local text = Instance.new("TextLabel")
	text.Size = UDim2.fromOffset(300, 60)
	text.Position = UDim2.fromScale(0.3, 0.02)
	text.TextSize = 18
	text.Text = "Daily bonus"
	text.Parent = gui
	gui.Parent = game:GetService("Players").LocalPlayer:WaitForChild("PlayerGui")
end
return S
`,
    );
    assert.equal(gate.ok, false);
    assert.match(gate.findings.join(), /Panel.*overlap|overlap.*Panel/);
  });

  test("client code that fails while playing is reported", () => {
    const gate = custom(
      "Broken",
      "client",
      `--!strict
local S = {}
function S:Start()
	task.wait(1.5)
	local camera = workspace.CurrentCamera :: any
	camera.Zoomies = 4
end
return S
`,
    );
    assert.equal(gate.ok, false);
    assert.match(gate.findings.join(), /Zoomies/);
  });

  test("a prompt that stays silent is reported", () => {
    const gate = custom(
      "Silent",
      "server",
      `--!strict
local S = {}
function S:Start()
	local part = Instance.new("Part")
	part.Anchored = true
	part.Position = Vector3.new(0, 3, 0)
	part.Parent = workspace
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Ring"
	prompt.Parent = part
end
return S
`,
    );
    assert.equal(gate.ok, false);
    assert.match(gate.findings.join(), /no feedback/);
  });
});
