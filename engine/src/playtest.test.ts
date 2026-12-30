import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  argumentsFor,
  complaints,
  errorsIn,
  jobText,
  type Beat,
  type Look,
  playtest,
  simulated,
  wishFrom,
} from "./playtest.ts";
import { connect, type Tool } from "./studio.ts";

// No Studio runs here. What is proven is the driver: it asks for the right
// things, leaves the computer as it was and says plainly what it met. Whether a
// real Studio answers in just this shape nobody has seen yet.
const look = (change: Partial<Look> = {}): Look => ({
  at: [0, 3, 0],
  health: 100,
  state: "Running",
  speed: 0,
  seated: false,
  seesSelf: true,
  camera: [0, 10, 12],
  fps: 60,
  moving: 5,
  falling: 0,
  texts: ["Bones 0"],
  buttons: [],
  covered: 0,
  prompts: [
    {
      say: "Chew the bench",
      at: [20, 3, 0],
      far: 20,
      reach: 8,
      path: "Workspace.Map.Bench",
    },
  ],
  stats: [["Bones", "0"]],
  safe: 36,
  ...change,
});
const beat = (
  did: string,
  second: number,
  change: Partial<Look> = {},
): Beat => ({
  second,
  did,
  look: look(change),
});

test("what a player would complain about is found in what Studio shows", () => {
  const says = (...beats: Beat[]) =>
    complaints(beats, []).map((f) => f.weight + ": " + f.text);
  assert.deepEqual(says(beat("arrives", 1), beat("at the end", 40)), []);
  // The first game somebody saw in Studio: a sign that never left the screen.
  const card = { covered: 0.8 };
  assert.match(
    says(
      beat("arrives", 1, card),
      beat("stands still for some seconds", 7, card),
      beat("stands still for ten seconds", 12, card),
    ).join(),
    /covers 80 percent of the middle/,
  );
  // One that goes away by itself is a greeting.
  assert.doesNotMatch(
    says(
      beat("arrives", 1, card),
      beat("stands still for some seconds", 7),
    ).join(),
    /covers/,
  );
  // And a plane nobody could enter.
  assert.match(
    says(beat('goes to "Board"', 20), {
      ...beat('uses "Board"', 22),
      used: true,
    }).join(),
    /uses "Board": nothing happens/,
  );
  assert.deepEqual(
    says(beat('goes to "Board"', 20), {
      ...beat('uses "Board"', 22, { seated: true }),
      used: true,
    }),
    [],
  );
  assert.match(
    says(beat("stands still for ten seconds", 12, { moving: 0 })).join(),
    /nothing around them moves/,
  );
  assert.match(
    says(
      beat("arrives", 1, { falling: 12, state: "Freefall", speed: 140 }),
    ).join(),
    /out of the world.*12 parts fall down/,
  );
  // Dark is wrong for a farm and right for a cellar at night.
  const dark = [{ ...beat("arrives", 1), hard: true }];
  assert.equal(complaints(dark, []).length, 1);
  assert.equal(complaints(dark, [], true).length, 0);
});

test("errors of the game are kept, accounts and Studio's own talk are not", () => {
  const log = [
    "12:01 Baseplate.rbxlx auto-recovery file was created",
    "12:01 ServerScriptService.Game.Core:42: attempt to index nil with 'Seat'",
    "12:01 Players.SomebodyReal.PlayerScripts.Client:7: attempt to call a nil value",
    "12:02 SomebodyReal: hello",
  ].join("\n");
  const kept = errorsIn(log);
  assert.equal(kept.length, 2);
  assert.doesNotMatch(kept.join(), /SomebodyReal|recovery/);
});

test("arguments are read from what this Studio offers, never guessed", () => {
  const tool = (props: object, required: string[]): Tool =>
    ({ name: "t", inputSchema: { properties: props, required } }) as Tool;
  assert.deepEqual(
    argumentsFor(
      tool(
        {
          studio_id: {},
          datamodel_type: { enum: ["Edit", "Client", "Server"] },
          code: {},
        },
        ["studio_id", "datamodel_type", "code"],
      ),
      { studio: "s1", model: "client", value: "return 1" },
    ),
    { studio_id: "s1", datamodel_type: "Client", code: "return 1" },
  );
  assert.deepEqual(
    argumentsFor(
      tool({ studio_id: {}, is_start: { type: "boolean" } }, ["is_start"]),
      {
        studio: "s1",
        on: false,
      },
    ),
    { studio_id: "s1", is_start: false },
  );
  assert.deepEqual(
    argumentsFor(tool({ mode: { enum: ["start_play", "stop"] } }, ["mode"]), {
      on: true,
    }),
    { mode: "start_play" },
  );
  assert.throws(
    () => argumentsFor(tool({ reason: {} }, ["reason"]), { studio: "s1" }),
    /also needs reason/,
  );
});

test("the text for the client carries the job and no way out of it", () => {
  const text = jobText({ do: "go", at: [1, 2, 3], say: '"]] error("x")' });
  const [, line] = /^local JOB = (.*)$/m.exec(text)!;
  assert.deepEqual(JSON.parse(JSON.parse(line)).at, [1, 2, 3]);
  assert.equal(text.split("local JOB").length, 2);
});

/** Speaks like the server in Studio, over the same pipe. */
const fake = (state: string) => `
import { createInterface } from "node:readline";
import { appendFileSync } from "node:fs";
const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const S = { studio_id: { type: "string" } };
const tools = {
  list_roblox_studios: [{}, []],
  open_place: [{ ...S, path: {} }, ["studio_id", "path"]],
  close_place: [S, ["studio_id"]],
  start_stop_play: [{ ...S, is_start: { type: "boolean" } }, ["studio_id", "is_start"]],
  execute_luau: [{ ...S, datamodel_type: { enum: ["Edit", "Client", "Server"] }, code: {} }, ["studio_id", "datamodel_type", "code"]],
  screen_capture: [S, ["studio_id"]],
  get_console_output: [S, ["studio_id"]],
};
const log = ${JSON.stringify(state)};
const base = ${JSON.stringify(look())};
let at = [0, 3, 0], bones = 0;
createInterface({ input: process.stdin }).on("line", (l) => {
  const m = JSON.parse(l);
  if (!m.id) return;
  const say = (result) => console.log(JSON.stringify({ jsonrpc: "2.0", id: m.id, result }));
  if (m.method === "initialize") return say({});
  if (m.method === "tools/list")
    return say({ tools: Object.entries(tools).map(([name, [properties, required]]) => ({ name, inputSchema: { type: "object", properties, required } })) });
  const { name, arguments: a } = m.params;
  appendFileSync(log, JSON.stringify([name, a.path ?? a.is_start ?? a.datamodel_type ?? ""]) + "\\n");
  const text = (t) => say({ content: [{ type: "text", text: t }] });
  if (name === "list_roblox_studios") return text('[{"name":"Studio","studio_id":"abc-1"}]');
  if (name === "screen_capture") return say({ content: [{ type: "image", data: png, mimeType: "image/png" }] });
  if (name === "get_console_output") return text("ServerScriptService.Game.Bench:9: attempt to index nil with 'Color'");
  if (name !== "execute_luau") return text("ok");
  const job = JSON.parse(JSON.parse(/^local JOB = (.*)$/m.exec(a.code)[1]));
  const out = {};
  if (job.do === "go") { at = job.at; out.came = "there"; }
  if (job.do === "use") { out.used = true; if (process.env.WORKS) bones++; }
  text(JSON.stringify({ ...out, look: { ...base, at, texts: ["Bones " + bones], stats: [["Bones", String(bones)]] } }));
});`;

test("a game is played in Studio on a copy and the computer is left as it was", async () => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-play-"));
  writeFileSync(join(dir, "game.rbxlx"), "<roblox/>");
  writeFileSync(join(dir, "studio.mjs"), fake(join(dir, "log")));
  const studio = connect(["node", join(dir, "studio.mjs")]);
  try {
    const { report, dir: out } = await playtest(dir, {
      studio,
      pause: async () => {},
    });
    const log = readFileSync(join(dir, "log"), "utf8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l) as [string, unknown]);
    const opened = log.find(([n]) => n === "open_place")![1] as string;
    assert.notEqual(opened, join(dir, "game.rbxlx"));
    assert.ok(existsSync(opened));
    assert.deepEqual(log.slice(-2), [
      ["start_stop_play", false],
      ["close_place", ""],
    ]);
    assert.equal(report.kind, "studio");
    assert.notEqual(report.kind as string, simulated.kind);
    assert.deepEqual(
      report.beats.map((b) => b.did),
      [
        "arrives",
        "stands still for some seconds",
        "stands still for ten seconds",
        'goes to "Chew the bench"',
        'uses "Chew the bench"',
        "at the end",
      ],
    );
    assert.ok(readdirSync(out).some((f) => f.endsWith(".png")));
    const wish = wishFrom(report);
    assert.match(wish, /attempt to index nil/);
    assert.match(wish, /Chew the bench": nothing happens/);
    // What only eyes can judge is not sent off as a fact.
    assert.doesNotMatch(wish, /too dark/);
    assert.match(report.open.join(), /fun/);
  } finally {
    studio.close();
  }
});

test("Studio is stopped and closed when the game gives no answer", async () => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-play-"));
  writeFileSync(join(dir, "game.rbxlx"), "<roblox/>");
  const calls: string[] = [];
  const say = (text: string) => ({ content: [{ type: "text", text }] });
  const names = [
    "list_roblox_studios",
    "open_place",
    "close_place",
    "start_stop_play",
    "execute_luau",
    "screen_capture",
    "get_console_output",
  ];
  await assert.rejects(
    playtest(dir, {
      pause: async () => {},
      studio: {
        tools: async () =>
          names.map((name) => ({
            name,
            inputSchema: {
              properties: {
                studio_id: {},
                path: {},
                start: { type: "boolean" },
                code: {},
                datamodel_type: {},
              },
            },
          })) as Tool[],
        call: async (name) => {
          calls.push(name);
          return say(
            name === "list_roblox_studios" ? "studio_id: abc-1" : "nothing",
          );
        },
        close() {},
      },
    }),
    /gave no answer/,
  );
  assert.deepEqual(calls.slice(-2), ["start_stop_play", "close_place"]);
  assert.equal(existsSync(join(dir, "playtest", "playtest.json")), false);
});
