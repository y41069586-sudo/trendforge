import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { strip } from "./paint.ts";
import { Project } from "./project.ts";
import { workbench } from "./workbench.ts";

const tools = Boolean(process.env.RISEBRICK_TYPES);
const gate = (style: string) => `--!strict
local TweenService = game:GetService("TweenService")
local S = {} :: any
function S:Start()
	local gate = Instance.new("Part")
	gate.Name = "Gate"
	gate.Size = Vector3.new(10, 12, 1)
	gate.Anchored = true
	gate.Position = Vector3.new(0, 6, -14)
	gate.Parent = workspace
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Open"
	prompt.Parent = gate
	prompt.Triggered:Connect(function()
		TweenService:Create(gate, TweenInfo.new(1.2, ${style}), { Position = Vector3.new(0, 18, -14) }):Play()
	end)
end
return S
`;
test(
  "a film tells how a thing moves, not only where it ends",
  { skip: !tools && "RISEBRICK_TYPES is not set", timeout: 170_000 },
  async () => {
    const run = async (style: string) => {
      const p = Project.create(
        join(mkdtempSync(join(tmpdir(), "film-")), "game"),
        "a gate",
      );
      const { use } = workbench(p);
      await use("write_file", {
        path: "modules/server/Gate.luau",
        content: gate(style),
      });
      const { text } = await use("play", {
        steps: [
          { do: "join", who: "Ann" },
          {
            do: "film",
            seconds: 1.2,
            frames: 4,
            from: [12, 8, 8],
            at: [0, 8, -14],
            during: { do: "use", who: "Ann", at: "Workspace/Gate" },
          },
        ],
      });
      const row = /"Gate: ([\d., ]+) studs"/.exec(text);
      assert.ok(row, text.slice(0, 900));
      return row[1].split(", ").map(Number);
    };
    const [even, heavy] = await Promise.all([
      run("Enum.EasingStyle.Linear"),
      run("Enum.EasingStyle.Quad, Enum.EasingDirection.In"),
    ]);
    // One goes the same way in the same time, the other gathers speed.
    const steps = (way: number[]) => [way[2] - way[1], way[3] - way[2]];
    const [a, b] = steps(even);
    assert.ok(a > 1 && Math.abs(a - b) < 0.5, String(even));
    const [c, d] = steps(heavy);
    assert.ok(d > c * 1.4, String(heavy));
  },
);
test("movement is not judged from single pictures", async () => {
  const p = Project.create(
    join(mkdtempSync(join(tmpdir(), "film-")), "game"),
    "a gate",
  );
  p.book.direction = {} as never;
  const { use } = workbench(p, { part: async () => assert.fail() });
  await use("part", {
    id: "gate",
    kind: "animation",
    what: "The gate lifts like something heavy",
    serves: "One feels how old and heavy this place is",
    ours: "It shakes the ground before it moves at all",
  });
  await assert.rejects(
    use("judge_part", {
      id: "gate",
      steps: [{ do: "join", who: "Ann" }, { do: "look" }],
    }),
    /Film it/,
  );
  await assert.rejects(
    use("play", { steps: Array.from({ length: 4 }, () => ({ do: "film" })) }),
    /At most 3 films/,
  );
});
test("the moments of a film stand in one picture", async () => {
  const dir = mkdtempSync(join(tmpdir(), "strip-"));
  const file = join(dir, "one.jpg");
  await sharp({
    create: { width: 900, height: 506, channels: 3, background: "#336699" },
  })
    .jpeg()
    .toFile(file);
  const out = join(dir, "film.jpg");
  await strip(
    [0, 0.3, 0.6, 0.9].map((at) => ({ file, at })),
    out,
  );
  assert.ok(existsSync(out));
  const { width, height } = await sharp(out).metadata();
  assert.deepEqual([width, height], [1200, 450]);
});

test("sharing a scene cannot turn a still image into evidence of motion", async () => {
  const p = Project.create(
    join(mkdtempSync(join(tmpdir(), "film-")), "game"),
    "a station arrival",
  );
  p.book.direction = {} as never;
  const { use } = workbench(p, { parts: async () => assert.fail() });
  for (const [id, kind] of [["station", "place"], ["arrival", "animation"]]) {
    await use("part", {
      id,
      kind,
      what: "The station lights pulse as the train enters",
      serves: "The pulse tells players which platform to reach",
      ours: "A ripple of lights leads to the correct carriage",
    });
  }
  const input = {
    id: "station",
    steps: [{ do: "join", who: "Ann" }, { do: "look" }],
  };
  await assert.rejects(use("judge_part", { ...input, also: ["arrival"] }), /Film it/);
  await assert.rejects(use("judge_part", { ...input, also: ["station"] }), /only once/);
  assert.ok(p.book.parts.every((part) => part.state === "open" && part.looks === 0));
});
