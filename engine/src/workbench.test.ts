import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { knowhow, shelves } from "./knowhow.ts";
import { engineMark } from "./gates.ts";
import type { Model } from "./llm.ts";
import { meter } from "./meter.ts";
import { Project } from "./project.ts";
import { loose, wiring } from "./wiring.ts";
import { quiet, reading, workbench, workTools } from "./workbench.ts";

const fresh = () =>
  Project.create(
    join(mkdtempSync(join(tmpdir(), "workbench-")), "game"),
    "a lighthouse in a storm",
  );
const module = (body: string) =>
  `--!strict\nlocal S = {} :: any\nfunction S:Start()\n${body}\nend\nreturn S\n`;

test("files are written, searched, changed in one place and compared", async () => {
  const project = fresh();
  const { use } = workbench(project);
  const path = "modules/server/Lamp.luau";
  await use("write_file", {
    path,
    content: module(
      '\tworkspace:SetAttribute("Light", 1)\n\tworkspace:SetAttribute("Fog", 1)',
    ),
  });
  assert.match(
    (await use("search_files", { text: "Fog" })).text,
    /^modules\/server\/Lamp\.luau:5: /,
  );
  await assert.rejects(
    use("edit_file", { path, old: "SetAttribute", new: "x" }),
    /2 times/,
  );
  project.version("one", true, 0);
  await use("edit_file", { path, old: '"Fog", 1', new: '"Fog", 2' });
  const change = (await use("compare", { from: 1, to: 0 })).text;
  assert.match(change, /- .*"Fog", 1\)\n\+ .*"Fog", 2\)/);
  await use("restore", { version: 1 });
  assert.match(project.files.get(path)!, /"Fog", 1/);
  // What was there before going back is not lost.
  assert.match(
    (await use("compare", { from: 1, to: 2 })).text,
    /\+ .*"Fog", 2/,
  );
  // Broken JSON is refused when it is written, not when the game is built.
  await assert.rejects(
    use("write_file", { path: "game.json", content: "{" }),
    /JSON/,
  );
});

test("what passed is not played again after a restart, unless anything has changed", async () => {
  const full = (p: Project) => workbench(p).use("check", { stage: "full" });
  const first = fresh();
  // A made-up check, so it is plain whether the answer was looked up or worked out.
  const gates = [{ gate: "made-up", ok: true, findings: [] }];
  first.version("one", true, 0, [], { mark: engineMark(), gates });
  // Another day, another machine: only what `pack` carries is there.
  const dir = mkdtempSync(join(tmpdir(), "workbench-"));
  const next = Project.unpack(join(dir, "a"), first.pack(), "go on");
  assert.match((await full(next)).text, /made-up/);

  // Another engine may judge differently.
  const old = fresh();
  old.version("one", true, 0, [], { mark: "an older engine", gates });
  assert.doesNotMatch((await full(old)).text, /made-up/);
  // One letter more is another game.
  next.files.set("notes.md", "x");
  assert.doesNotMatch((await full(next)).text, /made-up/);
  // What failed is looked at again, it may have been the machine.
  const bad = fresh();
  bad.version("one", false, 0, ["made-up"], { mark: engineMark(), gates });
  assert.doesNotMatch((await full(bad)).text, /made-up/);
});

test("what no other system knows of is found", () => {
  const files = new Map([
    ["game.json", "{}"],
    [
      "modules/server/Storm.luau",
      module('\tworkspace:SetAttribute("Wind", 3)'),
    ],
    [
      "modules/client/Sails.luau",
      module('\tprint(workspace:GetAttribute("Wnd"))'),
    ],
  ]);
  const found = loose(files).join("\n");
  assert.match(found, /Wnd/);
  assert.match(found, /Wind/);
  files.set(
    "modules/client/Sails.luau",
    module('\tprint(workspace:GetAttribute("Wind"))'),
  );
  assert.doesNotMatch(loose(files).join("\n"), /Wind/);
  assert.match(
    JSON.stringify(wiring(files, "Wind")),
    /Storm.*Sails|Sails.*Storm/s,
  );
});

test("knowledge answers a question and gives a card whole by its id", () => {
  const found = JSON.stringify(knowhow("why do players come back tomorrow"));
  assert.match(found, /return|come back|tomorrow/i);
  const [id] = Object.values(shelves())[0];
  assert.ok(JSON.stringify(knowhow(id)).includes(id));
});

test("every tool is told to the model, none gives away a key", async () => {
  for (const t of workTools) {
    assert.ok(t.description.length > 15, t.name);
    assert.equal(t.input_schema.type, "object", t.name);
  }
  for (const name of reading)
    assert.ok(
      workTools.some((t) => t.name === name),
      name,
    );
  assert.deepEqual(
    quiet({
      PATH: "/bin",
      ANTHROPIC_API_KEY: "a",
      X_TOKEN: "b",
      A_SECRET: "c",
    }),
    { PATH: "/bin" },
  );
  const { use } = workbench(fresh());
  await assert.rejects(use("constructor", {}), /no tool/);
  await assert.rejects(use("finish", { summary: 1 }), /summary/);
});

test("a reviewer's finding is neither waved away nor made small", async () => {
  const project = fresh();
  const { use } = workbench(project);
  project.book.problems.push({
    id: "review-1-1",
    what: "One sees nothing in the dark",
    weight: "blocking",
    state: "open",
    tried: [],
    review: true,
  });
  const say = (more: object) =>
    use("problem", {
      problems: [{ id: "review-1-1", what: "One sees nothing", ...more }],
    });
  await assert.rejects(say({ state: "accepted" }), /solved or it stays/);
  await assert.rejects(say({ weight: "minor" }), /for the reviewer/);
});

test("an interrupted order goes on paying where it was, old reading is no new work", async () => {
  const dir = mkdtempSync(join(tmpdir(), "purse-"));
  const model: Model = {
    name: "m",
    protocol: "messages",
    fixture: true,
    reserve: () => ({ tokens: 1000, usd: 0.4 }),
    complete: async () => ({
      text: "{}",
      stop: "end_turn",
      input: 900,
      output: 50,
      cacheRead: 800,
      usd: 0.3,
    }),
  };
  const purse = () =>
    meter(model, {
      dir,
      skills: dir,
      budgetUsd: 1,
      maxTokens: 1300,
      minutes: 1,
      resume: true,
    });
  await purse().send("developer", "{}");
  const again = purse();
  assert.equal(again.cost.usd, 0.3);
  assert.ok(Math.abs(again.left() - 0.7) < 0.01);
  await again.send("developer", "{}");
  // 0.6 spent, another 0.4 could be needed, that is exactly all there is.
  await again.send("developer", "{}").catch(() => {});
  await assert.rejects(again.send("developer", "{}"), /exhausted/);
});
