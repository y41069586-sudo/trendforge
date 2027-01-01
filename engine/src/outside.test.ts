import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { find, shelfOf } from "./capabilities.ts";
import { loadLibrary } from "./library.ts";
import { licencesFor, looked, outside, unvetted } from "./outside.ts";

test("everything that was looked at is pinned, judged and not installed", () => {
  const { projects } = looked();
  assert.ok(projects.length >= 30);
  assert.equal(new Set(projects.map((p) => p.repo)).size, projects.length);
  const library = loadLibrary();
  for (const p of projects) {
    for (const id of p.here ?? [])
      assert.ok(library.has(id), `${p.repo}: ${id}`);
    if (/none/.test(p.licence)) assert.equal(p.state, "blocked", p.repo);
    // Nobody who looks for a part may get one of these as an answer.
    for (const h of find(shelfOf(), `${p.repo} ${p.what}`).hits)
      assert.ok(library.has(h.id) || h.id.startsWith("ability/"), h.id);
  }
  assert.ok(outside("inventory").length);
  assert.ok(outside("inventory").every((p) => p.installed === false));
});
test("the library holds no foreign work without papers", () => {
  assert.deepEqual(unvetted(), []);
  assert.equal(licencesFor([...loadLibrary().keys()]), undefined);
});
test("foreign work comes in with papers only, and its licence goes out with the game", () => {
  const root = mkdtempSync(join(tmpdir(), "outside-"));
  const dir = join(root, "world", "noise");
  mkdirSync(dir, { recursive: true });
  const write = (name: string, text: string) =>
    writeFileSync(join(dir, name), text);
  write(
    "system.json",
    JSON.stringify({
      id: "world/noise",
      title: "Noise",
      summary: "Noise.",
      genres: ["any"],
    }),
  );
  const source = "--!strict\n-- Copyright (c) 2026 Somebody\nreturn {}\n";
  write("shared.luau", source);
  const now = () => unvetted(loadLibrary(root)).join("\n");
  assert.match(now(), /no origin\.json/);
  const text =
    "MIT License\n\nCopyright (c) 2026 Somebody\n\n" +
    "Permission is hereby granted, free of charge, to any person obtaining a copy. ".repeat(
      4,
    );
  const papers = (of: string, more = {}) =>
    write(
      "origin.json",
      JSON.stringify({
        repo: "https://github.com/somebody/noise",
        revision: "a".repeat(40),
        licence: "MIT",
        holder: "Somebody",
        text,
        files: { "shared.luau": createHash("sha256").update(of).digest("hex") },
        changed: "nothing",
        reviewed: { by: "test", on: "2027-01-01" },
        ...more,
      }),
    );
  papers(source);
  assert.equal(now(), "");
  assert.match(
    licencesFor(["world/noise"], loadLibrary(root))!,
    /Copyright \(c\) 2026 Somebody/,
  );
  papers(source, { licence: "GPL-3.0" });
  assert.match(now(), /not complete/);
  // A later change nobody read, and code that loads something from outside.
  papers(source);
  write("shared.luau", source + "-- more\n");
  assert.match(now(), /not the file that was reviewed/);
  for (const bad of [
    "require(123456)",
    "loadstring('')",
    'game:GetService("DataStoreService"):GetDataStore("x")',
  ]) {
    const evil = source + bad;
    write("shared.luau", evil);
    papers(evil);
    assert.notEqual(now(), "", bad);
  }
});
