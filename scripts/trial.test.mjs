// The trial with 450 credits, gone through with a script instead of the paid service. It proves that
// nothing starts without the owner, that the limits of the plan hold and that a verdict stays blind.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parse, say } from "../engine/src/blind.ts";
import { each, lacking, ordersOf, practise, result, tariff } from "./credit-trial.mjs";

const script = join(import.meta.dirname, "credit-trial.mjs");

test("nothing starts without a key and the word of the owner for this sum and this day", () => {
  const good = { RISEBRICK_API_KEY: "x", RISEBRICK_TRIAL_APPROVED: "trial-450-12-usd:2027-01-02", RISEBRICK_TYPES: import.meta.filename };
  const at = new Date("2027-01-02T12:00:00Z");
  const two = ordersOf("# a comment\nFarm the clouds above a town that is asleep || Make it rain frogs\n\nEin Spiel, in dem man Brücken aus Eis baut\n");
  assert.deepEqual(two, [{ idea: "Farm the clouds above a town that is asleep", change: "Make it rain frogs" }, { idea: "Ein Spiel, in dem man Brücken aus Eis baut" }]);
  assert.ok(each > 5.5 && each < 5.53, String(each));
  assert.deepEqual(lacking(good, two, at), []);
  assert.match(lacking(good, [...two, two[0]], at).join(), /3 orders may cost 16.\d+ USD, allowed are 12/);
  assert.equal(lacking(good, two, new Date("2027-01-05T12:00:00Z")).length, 1);
  assert.equal(lacking(good, [], at).length, 1);
  // The word for another run opens nothing here.
  for (const said of ["yes", "", "starter-10-usd:2027-01-02", "trial-450-usd:2027-01-02", "trial-4500-12-usd:2027-01-02"])
    assert.match(lacking({ ...good, RISEBRICK_TRIAL_APPROVED: said }, two, at).join(), /RISEBRICK_TRIAL_APPROVED/, said);
  const { RISEBRICK_API_KEY: _a, RISEBRICK_TRIAL_APPROVED: _b, ...env } = process.env;
  const ideas = join(mkdtempSync(join(tmpdir(), "ideas-")), "ideas.txt");
  writeFileSync(ideas, two[1].idea);
  const no = spawnSync("node", [script, "--paid", "--ideas", ideas, "--strong", "x"], { env, encoding: "utf8" });
  assert.equal(no.status, 1);
  assert.match(no.stderr, /Not started, nothing was spent/);
});

test("450 credits stay an experiment: no page, no plan and no price knows of them", () => {
  const found = spawnSync("git", ["grep", "-lE", "starter-450|450 [Cc]redits|credits = 450", "--", "app", "components", "lib", "supabase", "public"], { cwd: join(import.meta.dirname, ".."), encoding: "utf8" });
  assert.deepEqual([found.status, found.stdout], [1, ""], "git says 1 when there is nothing");
});

test("two customers, one blind verdict for each, and then what it cost", { timeout: 800_000 }, async () => {
  const base = mkdtempSync(join(tmpdir(), "trial-"));
  const kept = { ...process.env };
  try {
    const idea = "A blind creature hunts by feeling steps on metal";
    const all = await practise(join(base, "t"), [{ idea }, { idea }]);
    const at = join(base, "t");
    assert.deepEqual(all.map((t) => [t.delivered, t.rehearsal]), [[true, true], [true, true]]);
    for (const t of all) {
      const report = JSON.parse(readFileSync(join(t.dir, "report.json"), "utf8"));
      assert.equal(report.tariff, "starter-450");
      assert.equal(report.run.credits.authorized, tariff.firstBuild);
      assert.equal(t.credits.used + t.credits.left, tariff.credits, JSON.stringify(t.credits));
      assert.equal(report.run.limitUsd, each);
      assert.ok(t.usd > 0 && t.usd < each);
    }
    assert.deepEqual(readdirSync(join(at, "blind")).sort(), ["bogen.md", "erst-danach-bestellungen.md", "spiel-1", "spiel-2"]);
    assert.throws(() => result(at), /stays closed/);
    say(at, [parse("spiel-1 bilder 3 4 5 ja"), parse("spiel-2 studio 2 2 2 nein Zu dunkel.")]);
    const { r, text } = result(at);
    assert.deepEqual([r.bilder.games, r.studio.games, r.rehearsal], [1, 1, 2]);
    assert.match(text, /Achtung: 2 von 2/);
    assert.ok(existsSync(join(at, "ergebnis.md")));
  } finally {
    process.env = kept;
    rmSync(base, { recursive: true, force: true });
  }
});
