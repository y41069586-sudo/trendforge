import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { askManual, find, manual, readManual, readPage } from "./manual.ts";
import { Project } from "./project.ts";
import { workbench } from "./workbench.ts";

const raw = `# Roblox

<document url="/docs/en-us/physics/ownership.md" title="Ownership">
---
title: "Ownership"
url: /docs/en-us/physics/ownership
last_updated: 2026-12-01T00:00:00Z
description: "Who simulates a part."
---
# Ownership
A part near a player is simulated by that player, so it can be moved by cheats and looks different for others.
## Setting it
\`\`\`lua
# not a heading
part:SetNetworkOwner(nil)
\`\`\`
The server takes over with SetNetworkOwner and the part answers a little later for everybody.
</document>
<document url="/docs/en-us/reference/engine/classes/Thing.md" title="Thing">
---
name: Thing
last_updated: 2026-11-01T00:00:00Z
summary: "Does a thing."
---
# Class: Thing
## Properties
### Property: Thing.Old
\`\`\`json
{
  "type": "float",
  "access": "ReadOnly",
  "deprecated": true
}
\`\`\`
Was used by the old pathfinding and is not used any more.
</document>
`;
test("the documentation is taken apart by its headings and keeps what matters", () => {
  const m = readManual(raw);
  assert.deepEqual(
    [...m.pages.keys()],
    ["physics/ownership", "reference/engine/classes/Thing"],
  );
  const own = m.passages.filter((p) => p.page === "physics/ownership");
  // A line of code that begins with # opens no chapter.
  assert.deepEqual(
    own.map((p) => p.under),
    ["", "Setting it"],
  );
  assert.equal(m.pages.get("physics/ownership")!.updated, "2026-12-01");
  assert.match(m.passages.at(-1)!.text, /Type: float, read only, DEPRECATED/);
  assert.equal(find(m, "SetNetworkOwner")[0].under, "Setting it");
  assert.equal(find(m, "network owner server")[0].page, "physics/ownership");
});

const here = manual();
type Question = { q: string; pages: string[]; holdout?: true };
test(
  "questions in the words of a player find the right page",
  { skip: !here && "manual.txt is not installed" },
  () => {
    const all = JSON.parse(
      readFileSync(
        new URL("../fixtures/manual-questions.json", import.meta.url),
        "utf8",
      ),
    ) as Question[];
    const share = (list: Question[]) =>
      list.filter(({ q, pages }) =>
        [...new Set(find(here!, q, 16).map((p) => p.page))]
          .slice(0, 8)
          .some((g) => pages.some((p) => g === p || g.startsWith(p + "/"))),
      ).length / list.length;
    // Measured 31.12.2026: 0.83 and, of questions nobody tuned it on, 0.79.
    assert.ok(share(all.filter((q) => !q.holdout)) >= 0.75);
    assert.ok(share(all.filter((q) => q.holdout)) >= 0.65);
    // Words Roblox itself uses always lead there.
    for (const [q, page] of [
      ["network ownership", "physics/network-ownership"],
      [
        "PathfindingService CreatePath",
        "reference/engine/classes/PathfindingService",
      ],
      ["instance streaming", "workspace/streaming"],
    ])
      assert.ok(
        find(here!, q, 3).some((p) => p.page === page),
        q,
      );
  },
);
test(
  "an answer says where it stands, how old it is and what nobody wrote about",
  { skip: !here && "manual.txt is not installed" },
  () => {
    const a = askManual("nanite geometry", ["mesh level of detail"]);
    assert.ok(a.found);
    assert.match(a.source!, /CC BY 4\.0.*Fetched \d{4}-\d\d-\d\d/);
    assert.ok(a.found.every((f) => f.page && f.updated && f.kind));
    assert.match(a.unknown!, /nanite/);
    assert.throws(() => readPage("no/such-page"), /no page.*Close to it/s);
    assert.match(readPage("Humanoid"), /This page is long.*WalkSpeed/s);
    assert.match(readPage("Humanoid", "WalkSpeed"), /studs per second/);
  },
);
test("without the documentation nobody pretends to know", () => {
  const { RISEBRICK_TYPES: types } = process.env;
  try {
    delete process.env.RISEBRICK_TYPES;
    const a = askManual("network ownership");
    assert.ok(!a.found);
    assert.match(a.unknown!, /not installed/);
  } finally {
    if (types) process.env.RISEBRICK_TYPES = types;
  }
});
test(
  "whoever writes with something new to them hears it once, with what it is",
  { skip: !here && "manual.txt is not installed" },
  async () => {
    const p = Project.create(mkdtempSync(join(tmpdir(), "manual-")), "x");
    const bench = workbench(p);
    const code = (more: string) =>
      `--!strict\nlocal a = game:GetService("Players")\n${more}\nreturn {}\n`;
    const write = async (file: string, more: string) =>
      (
        await bench.use("write_file", {
          path: `modules/server/${file}.luau`,
          content: code(more),
        })
      ).text;
    const ask = `local s = game:GetService("MemoryStoreService")`;
    // The library uses Players everywhere, so nothing is said about it.
    assert.doesNotMatch(await write("One", ""), /Never used here/);
    assert.match(
      await write("Two", ask),
      /Never used here.*MemoryStoreService \(/s,
    );
    assert.doesNotMatch(await write("Three", ask), /Never used here/);
    assert.match(
      await write("Four", `local x = Instance.new("MagicDoor")`),
      /MagicDoor \(NOT in the documentation\)/,
    );
    await bench.use("read_docs", {
      page: "TeleportService",
      where: "TeleportAsync",
    });
    assert.doesNotMatch(
      await write("Five", `local t = game:GetService("TeleportService")`),
      /Never used here/,
    );
    const api = await bench.use("lookup_api", {
      class: "Part",
      member: "SetNetworkOwner",
    });
    assert.match(api.text, /SetNetworkOwner[\s\S]*network owner for this/);
  },
);
