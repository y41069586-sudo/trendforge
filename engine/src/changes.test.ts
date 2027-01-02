import assert from "node:assert/strict";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { writeProject } from "./build.ts";
import {
  answerWish,
  changeRequest,
  historyOf,
  isAsChecked,
  openGame,
  readWord,
  remember,
  specOf,
  stateOf,
  type Game,
  type Tools,
} from "./changes.ts";
import {
  applyEdits,
  broken,
  differences,
  normal,
  show,
  valueAt,
  type Edit,
} from "./edits.ts";
import { tryGame, type Trial } from "./invent.ts";
import { measures } from "./measures.ts";
import type { GameSpec } from "./spec.ts";
import { judge, Wish } from "./wishes.ts";

const castle = fileURLToPath(
  new URL("../concepts/tastatur/spiele/keyboard-castle", import.meta.url),
);
const game = openGame(castle);
const first = specOf(castle, game, 1);
const last = game.versions.length;
const wishes = (
  JSON.parse(readFileSync(join(castle, "wishes.json"), "utf8")) as {
    wishes: unknown[];
  }
).wishes.map((w) => Wish.parse(w));
const code = ["custom", "CastleRules", "source"];
const quiet: Edit = {
  at: ["systems", "fx/feel", "config", "music"],
  what: "Musik",
  set: 0.05,
};
const fine = (spec: GameSpec): Trial => ({
  findings: [],
  gates: ["all"],
  scenarios: 9,
  spec,
});
/** Answers one after the other, like somebody at the desk. */
const tools = (answers: unknown[], build: Tools["build"] = fine) => {
  const asked: Record<string, unknown>[] = [];
  return {
    asked,
    ask: async (_: string, data: unknown) => {
      asked.push(data as Record<string, unknown>);
      if (!answers.length) throw Error("nobody expected this question");
      return answers.shift();
    },
    build,
  };
};
const fresh = (): Game => ({ ...openGame(castle), current: 1, kept: [] });
const change = (edits: Edit[], more = {}) => ({
  kind: "change",
  title: "Eine Änderung",
  say: "Das ist jetzt anders als vorher.",
  edits,
  ...more,
});

test("ten wishes in a row change what was asked for and nothing else", () => {
  // The answers were given once, every other line of the game is compared.
  const said = historyOf(game, last).slice(1);
  assert.equal(said.length, 10);
  for (const v of said) {
    const wish = wishes.find((w) => w.said === v.wish)!;
    assert.ok(wish, v.wish);
    assert.ok(isAsChecked(castle, game, v.n), `version ${v.n}`);
    const [before, after] = [
      specOf(castle, game, v.from),
      specOf(castle, game, v.n),
    ];
    if (wish.kind === "change")
      assert.deepEqual(
        judge(wish, { kind: "change", kept: 1 }, before, after),
        [],
      );
    for (const k of game.kept) assert.deepEqual(broken(k, before, after), []);
    assert.equal(v.checks!.scenarios, 9);
  }
  assert.deepEqual(new Set(said.map((v) => v.wish)).size, 10);
});

test("the game after ten wishes passes every check of a new game", () => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-ten-"));
  const { findings, scenarios } = tryGame(
    () => specOf(castle, game, last),
    dir,
  );
  assert.deepEqual(findings, []);
  assert.equal(scenarios, 9);
});

test("one changed value changes one file of the built game", () => {
  const files = (spec: GameSpec) => {
    const dir = mkdtempSync(join(tmpdir(), "risebrick-same-"));
    writeProject(spec, dir);
    const all = readdirSync(dir, { recursive: true, encoding: "utf8" });
    return new Map(
      all
        .map((f) => join(dir, f))
        .filter((f) => statSync(f).isFile())
        .map((f) => [relative(dir, f), readFileSync(f, "utf8")]),
    );
  };
  const [a, b] = [files(first), files(applyEdits(first, [quiet]).spec)];
  assert.deepEqual([...a.keys()], [...b.keys()]);
  const other = [...a].filter(([f, text]) => b.get(f) !== text).map(([f]) => f);
  assert.equal(other.length, 1, other.join());
  assert.match(other[0], /config/i);
});

test("an address finds rows by name and an edit fits exactly or not at all", () => {
  assert.deepEqual(normal(first, ["world", "rooms", 0, "area", "color"]), [
    "world",
    "rooms",
    "Start",
    "area",
    "color",
  ]);
  const no = (e: Partial<Edit>, why: RegExp) =>
    assert.throws(
      () => applyEdits(first, [{ at: code, what: "Test", ...e } as Edit]),
      why,
    );
  no({ find: "local", put: "x" }, /stands there \d+ times/);
  no({ find: "nobody wrote this", put: "x" }, /0 times/);
  no({ set: "return {}" }, /whole program/);
  no({ at: ["tests", 0, "value"], set: 1 }, /not a part of the game/);
  no({ at: ["scenarios", 0], remove: true }, /is a check/);
  // The way may get shorter, what is expected at the end stays.
  const steps = first.scenarios![0].steps;
  const expects = steps.findIndex((s) => s.do === "expect");
  const walks = steps.findLastIndex((s) => !["expect", "join"].includes(s.do));
  no({ at: ["scenarios", 0, "steps", expects], remove: true }, /is a check/);
  const shorter = applyEdits(first, [
    { at: ["scenarios", 0, "steps", walks], what: "Test", remove: true },
  ]).spec;
  assert.equal(shorter.scenarios![0].steps.length, steps.length - 1);
  no(
    { at: ["scenarios", 0, "steps", 11, "op"], set: "min" },
    /Only value, seconds and at/,
  );
  no({ at: ["world", "rooms", "Moon", "area"], set: {} }, /nothing at this/);
  no({ at: quiet.at, set: 0.12 }, /already stands there/);
  // A broken game never becomes a version.
  no({ at: ["world", "rooms", "Start", "area", "role"], set: "party" }, /role/);
});

test("values several modules share change together", () => {
  const { spec, touched } = applyEdits(first, [
    {
      at: ["custom", "CastleView", "config", "roofs", 0],
      what: "Dach",
      set: "ffc83d",
    },
  ]);
  assert.equal(touched.length, 3);
  for (const m of spec.custom)
    assert.deepEqual((m.config!.roofs as string[])[0], "ffc83d");
  // Said once for each of them it is the same change, not one that changes nothing.
  const each = applyEdits(
    first,
    ["CastleView", ...touched.map((at) => String(at[1]))].map((name) => ({
      at: ["custom", name, "config", "roofs", 0],
      what: "Dach",
      set: "ffc83d",
    })),
  );
  assert.deepEqual(each.spec, spec);
});

test("before and after are told without a line of code", () => {
  const edits: Edit[] = [
    { at: code, what: "Tempo", find: "M.speed = 110", put: "M.speed = 190" },
    {
      at: code,
      what: "Text im Programm",
      find: 'Throne room", stage',
      put: 'Thron", stage',
    },
    {
      at: ["world", "rooms", "Garden", "area", "set", 5],
      what: "Kaktus",
      remove: true,
    },
  ];
  const rows = show(first, applyEdits(first, edits).spec, edits, true);
  assert.deepEqual(rows[0], { what: "Tempo", from: "110", to: "190" });
  assert.equal(rows[1].code, true);
  assert.deepEqual(rows[2], { what: "Kaktus", from: "da", to: "weg" });
});

test("short answers are understood without a model", () => {
  const at3 = { ...game, current: 3, open: undefined };
  for (const t of [
    "zurück",
    "Zurück!",
    "mach das rückgängig",
    "undo",
    "doch nicht",
  ])
    assert.deepEqual(readWord(t, at3), { kind: "go", n: 2 }, t);
  assert.deepEqual(readWord("zurück zu Version 1", at3), { kind: "go", n: 1 });
  assert.deepEqual(readWord("2", at3), { kind: "wish", text: "2" });
  const why = { kind: "why", wish: "w", say: "s", reasons: [{}, {}] };
  const asked = { ...at3, open: why } as unknown as Game;
  assert.deepEqual(readWord("Nummer 2", asked), { kind: "pick", n: 2 });
  assert.deepEqual(readWord("3", asked), { kind: "wish", text: "3" });
  assert.deepEqual(readWord("nein danke", asked), { kind: "no" });
  // A sentence that only starts like one is a wish.
  assert.equal(readWord("Das Zurück im Menü ist doof", at3).kind, "wish");
  assert.throws(
    () => readWord("zurück", { ...at3, current: 1 }),
    /erste Version/,
  );
});

test("going back always works and numbers stay what they were", async () => {
  const none = tools([]);
  let g: Game = { ...game, current: last };
  for (let n = last - 1; n >= 1; n--) {
    g = (await answerWish(castle, g, "zurück", none)).game;
    assert.equal(g.current, n);
  }
  assert.deepEqual(specOf(castle, g), first);
  // Whoever goes on from here starts a new branch, nothing is overwritten.
  const { game: on } = await answerWish(
    castle,
    g,
    "leiser",
    tools([change([quiet])]),
  );
  assert.equal(on.current, last + 1);
  assert.equal(on.versions.at(-1)!.from, 1);
  assert.deepEqual(on.versions.slice(0, last), game.versions);
  // The first message says when something praised looks different there.
  const praised = remember(on, specOf(castle, on), [
    { what: "Die leise Musik", at: [quiet.at] },
  ]);
  const back = await answerWish(castle, praised, "zurück", none);
  assert.match(back.say, /mochtest du.*Die leise Musik/);
});

test("what was praised is not changed on the side", async () => {
  const kept = remember(fresh(), first, [
    { what: "Die Musik", at: [quiet.at] },
  ]);
  const other: Edit = {
    at: ["systems", "fx/feel", "config", "camera"],
    what: "Kamera",
    set: 0.2,
  };
  let built = 0;
  const t = tools([change([quiet, other]), change([other])], (spec) => {
    built++;
    return fine(spec);
  });
  const { game: after } = await answerWish(castle, kept, "ruhiger bitte", t);
  assert.match(String(t.asked[1].findings), /wants to keep \(1, Die Musik\)/);
  assert.equal(built, 1);
  assert.equal(valueAt(specOf(castle, after), quiet.at), 0.12);
  // The wish itself is about it: the customer decides, and it stays protected.
  const ask = { kind: "ask", kept: [1], say: "Soll die Musik leiser werden?" };
  const asking = await answerWish(castle, kept, "Musik leiser", tools([ask]));
  assert.match(asking.say, /ja oder nein/);
  assert.equal(asking.game.current, 1);
  const left = await answerWish(castle, asking.game, "nein", tools([]));
  assert.equal(left.game.open, undefined);
  const free = tools([change([quiet])]);
  const yes = await answerWish(castle, asking.game, "ja", free);
  assert.match(JSON.stringify(free.asked[0].kept), /may change now/);
  assert.equal(valueAt(yes.spec, quiet.at), 0.05);
  assert.equal(yes.game.kept.length, 1);
});

test("praise inside of code protects those lines, the rest may change", () => {
  const line = 'tone = "enter" })';
  const k = { what: "ENTER", at: [code], has: line };
  const faster = applyEdits(first, [
    { at: code, what: "Tempo", find: "M.speed = 110", put: "M.speed = 190" },
  ]).spec;
  assert.deepEqual(broken(k, first, faster), []);
  const hurt = structuredClone(first);
  const m = hurt.custom.find((c) => c.name === "CastleRules")!;
  m.source = m.source.replaceAll(line, 'tone = "white" })');
  assert.deepEqual(broken(k, first, hurt), [code]);
});

test("a change that breaks the game goes back to whoever made it", async () => {
  const broke = tools([change([quiet]), change([quiet])], (spec) => ({
    ...fine(spec),
    findings: ++n === 1 ? ["scenario: nobody can throw any more"] : [],
  }));
  let n = 0;
  const { game: after } = await answerWish(castle, fresh(), "leiser", broke);
  assert.deepEqual(broke.asked[1].findings, [
    "scenario: nobody can throw any more",
  ]);
  assert.equal(after.current, last + 1);
  const never = tools(
    Array.from({ length: 5 }, () => change([quiet])),
    (spec) => ({ ...fine(spec), findings: ["boot: does not start"] }),
  );
  await assert.rejects(
    answerWish(castle, fresh(), "leiser", never),
    /das Spiel ist wie vorher/,
  );
});

test("a vague wish gets reasons that are measured and proposals that hold", async () => {
  const step = (e: Edit) => {
    const { kind: _, ...rest } = change([e]);
    return rest;
  };
  const camera = {
    ...quiet,
    at: ["systems", "fx/feel", "config", "camera"],
    set: 0.9,
  };
  const why = (seen: unknown[]) => ({
    kind: "why",
    say: "Zwei Dinge können der Grund sein.",
    reasons: [
      { because: "Die Musik ist immer gleich laut.", seen, step: step(quiet) },
      {
        because: "Bei Treffern bewegt sich kaum etwas.",
        seen: ["camera-shake"],
        step: step(camera),
      },
    ],
  });
  const t = tools([why(["fun"]), why(["music"])]);
  const { game: open, say } = await answerWish(
    castle,
    fresh(),
    "ist langweilig",
    t,
  );
  assert.match(String(t.asked[1].findings), /no measure fun/);
  assert.match(say, /1\. Die Musik.*\n.*\n2\. Bei Treffern/);
  assert.equal(open.current, 1);
  const { game: chosen, spec } = await answerWish(castle, open, "2", tools([]));
  assert.equal(chosen.versions.at(-1)!.wish, "ist langweilig");
  assert.deepEqual(differences(first, spec), [camera.at]);
});

test("the whole game fits into one question and can be read closer", async () => {
  const text = JSON.stringify(
    changeRequest(fresh(), stateOf(castle, fresh()), {
      wish: "x",
      seen: [],
      free: [],
    }),
  );
  assert.ok(text.length < 60_000, String(text.length));
  const t = tools([
    {
      kind: "look",
      at: [quiet.at, ["systems", "nothing"]],
      search: ["M.speed"],
    },
    change([quiet]),
  ]);
  await answerWish(castle, fresh(), "leiser", t);
  const seen = JSON.stringify(t.asked[1].looked);
  assert.match(seen, /M\.speed = 110/);
  assert.match(seen, /nothing stands there/);
});

test("the table of numbers follows the game", () => {
  const before = stateOf(castle, game, 3).numbers!;
  const after = stateOf(castle, game, 4).numbers!;
  assert.deepEqual(before.goals[1].values.slice(0, 4), [39, 200, 350, 560]);
  assert.deepEqual(after.goals[1].values.slice(0, 4), [25, 120, 220, 380]);
  const days = (n: number) => {
    const { spec, numbers } = stateOf(castle, game, n);
    return measures(spec, numbers).find((m) => m.name === "new-per-day")!.value;
  };
  // The answer to "boring after some days" can be measured.
  assert.match(days(10), /0, 0, 0, 0$/);
  assert.doesNotMatch(days(last), /0, 0, 0, 0$/);
});

test("the list notices wrong answers", () => {
  const loud = wishes.find((w) => w.id === "too-loud")!;
  const got = { kind: "change" as const, kept: 0 };
  const to = (edits: Edit[]) => applyEdits(first, edits).spec;
  assert.deepEqual(judge(loud, got, first, to([quiet])), []);
  assert.match(
    judge(loud, got, first, to([{ ...quiet, set: 0.5 }])).join(),
    /did not go down/,
  );
  const more: Edit = {
    at: ["design", "sessionMinutes"],
    what: "Länge",
    set: 12,
  };
  assert.match(
    judge(loud, got, first, to([quiet, more])).join(),
    /nothing to do with it/,
  );
  assert.match(
    judge(loud, { ...got, kind: "why" }, first, first).join(),
    /answered with why/,
  );
});

test("a folder of a build is opened as version 1", () => {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-open-"));
  cpSync(join(castle, "spec.json"), join(dir, "spec.json"));
  const g = openGame(dir);
  assert.equal(g.current, 1);
  assert.equal(g.language, "de");
  assert.deepEqual(specOf(dir, g), first);
  assert.throws(() => openGame(tmpdir()), /kein fertiges Spiel/);
});
