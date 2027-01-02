import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  Record_,
  habits,
  lessonsFor,
  named,
  planOf,
  recall,
  studied,
  terms,
  type GameRecord,
  type Studied,
} from "./brain.ts";
import { readHomage } from "./homage.ts";
import { generate } from "./pipeline.ts";
import { prepare } from "./prepare.ts";
import { feeling, isFear, readTone } from "./style.ts";
import { compileWorld, readBrief } from "./world-plan.ts";

const offline = async () => {
  throw Error("offline");
};

test("every studied game names its source and copies no name into its lessons", () => {
  const games = studied();
  assert(games.length >= 500);
  assert.equal(
    new Set(games.map((g) => g.record.universe)).size,
    games.length,
    "each game once",
  );
  for (const g of games) {
    assert.match(g.url, /^https:\/\/www\.roblox\.com\/games\/\d+$/);
    // Without pictures nobody can say what a shop window looks like.
    if (g.record.seen.frames === "none")
      assert(
        !["cards-grid", "cards-row", "tabs"].includes(g.record.shop.form),
        g.title,
      );
  }
  for (const kind of ["horror", "collect", "tycoon", "obby", "arena"])
    assert(
      games.some((g) => g.kind === kind),
      kind,
    );
});

test("ideas nobody prepared find games of their kind in both languages", () => {
  const kinds = (prompt: string) =>
    recall(prompt)
      .slice(0, 5)
      .map((r) => r.game.kind);
  for (const [prompt, kind] of [
    ["Klettere einen riesigen Turm hoch, ohne zu fallen", "obby"],
    ["A tall tower of jumps where one mistake drops you", "obby"],
    ["Autorennen durch die Stadt mit getunten Wagen", "vehicles"],
    ["Escape the scary pizza place before the cook finds you", "horror"],
    ["Schwertkämpfe gegen Bosse mit Teufelskräften", "rpg"],
  ] as const)
    assert(kinds(prompt).includes(kind), `${prompt}: ${kinds(prompt)}`);
  // People talk, they do not write search words.
  for (const [prompt, title] of [
    [
      "Bau mir ein Spiel was so ein Keyboard Empire ist man baut sich das langsam auf keine Ahnung wie erfind was und des do größer das Empire des do mehr Geld bekommt er so upgrades zu kaufen für etwas oder generell und da soll so asmr Keyboard sein und so",
      /keyboard/i,
    ],
    [
      "make me some kind of game where you like run a cafe and serve people i dont know be creative and upgrades and stuff",
      /restaurant|caf|cook|pizza|bakery|food/i,
    ],
  ] as const)
    assert(
      recall(prompt).some((r) => title.test(r.game.title)),
      `${prompt}: ${recall(prompt).map((r) => r.game.title)}`,
    );
  // Nothing alike is better than a wrong neighbour.
  assert.deepEqual(recall("Quarterly tax returns for dentists"), []);
  assert.deepEqual(recall(""), []);
});

test("what an idea refuses is not looked up", () => {
  const all = recall("Hide and seek in a haunted house");
  const without = recall("Hide and seek without a haunted house");
  assert(all.length);
  const haunted = (list: typeof all) =>
    list.filter((r) => r.because.some((w) => /haunted/.test(w))).length;
  assert.equal(haunted(without), 0);
  assert.deepEqual(terms("Horror, keine Ahnung wo, ohne Blut").not, ["blut"]);
});

const made = (over: Partial<GameRecord>, title = "Marmot Mountain", i = 1) =>
  ({
    kind: "roleplay",
    title,
    url: "https://www.roblox.com/games/" + i,
    playing: 1000,
    record: Record_.parse({
      ...structuredClone(studied()[0].record),
      ...over,
      universe: i,
    }),
  }) satisfies Studied;

test("a studied reference is planned without any network", async () => {
  const words = { ...studied()[0].record.words };
  const games = [
    made({ acts: ["climb", "hangout"], words, special: ["Hats shrink"] }),
  ];
  assert.equal(named("the Marmot Mountain", games)?.title, "Marmot Mountain");
  assert.equal(named("Marmot", games), undefined);
  const p = await prepare("Recreate Marmot Mountain", { get: offline, games });
  assert(readBrief(p.brief).activities.includes("climb"));
  assert(!/marmot/i.test(p.brief + JSON.stringify(compileWorld(p.brief))));
  assert(p.reference!.open.includes("hangout"));
  assert(p.reference!.open.includes("Hats shrink"));
  // What players mostly do decides. A drive now and then makes no race game.
  const town = [made({ acts: ["hangout", "decorate", "drive"], words })];
  const q = await prepare("Recreate Marmot Mountain", {
    get: offline,
    games: town,
  });
  assert.deepEqual(planOf(town[0].record).says, []);
  assert.match(q.blocked!, /needs a model/);
  assert.equal(p.blocked, undefined);
});

test("a named game counts where the sentence puts a name", () => {
  const wants = (prompt: string) => readHomage(prompt)?.title;
  for (const prompt of [
    "Mach ein Spiel wie Dress To Impress",
    "Make a game like Dress to Impress but in space",
    "Recreate Dress To Impress",
  ])
    assert.match(wants(prompt)!, /Dress To Impress/, prompt);
  assert.match(wants("Mach ein Spiel wie Evade aber im Weltraum")!, /Evade/);
  // Many titles are plain words, and a comparison names no game.
  for (const prompt of [
    "Baue einen Turm wie im Mittelalter",
    "Build a race where cars drift like crazy",
    "Ein Angelspiel, Fisch für Fisch",
    "A game like rush hour in a big city",
  ])
    assert.equal(wants(prompt), undefined, prompt);
});

test("a game whose play is missing is refused instead of replaced", async () => {
  const base = mkdtempSync(join(tmpdir(), "risebrick-brain-"));
  try {
    const { report } = await generate(
      { prompt: "Recreate Dress To Impress" },
      { base, look: { get: offline } },
    );
    assert.equal(report.status, "failed");
    assert(report.issues.some((i) => /model access/.test(i.text)));
  } finally {
    rmSync(base, { recursive: true });
  }
});

test("an idea without a known activity does what games like it do", async () => {
  const words = {
    en: [
      "cake",
      "bakery",
      "frosting",
      "oven",
      "sweets",
      "pastry",
      "dough",
      "icing",
    ],
    de: [
      "torte",
      "bäckerei",
      "zuckerguss",
      "ofen",
      "süßes",
      "gebäck",
      "teig",
      "sahne",
    ],
  };
  const games = [1, 2, 3].map((i) =>
    made({ acts: ["build", "serve"], parts: ["plot"], words }, "Bake " + i, i),
  );
  const p = await prepare("Eine eigene Torte mit Zuckerguss", {
    get: offline,
    games,
  });
  assert(p.brief.startsWith("Eine eigene Torte mit Zuckerguss. "));
  assert.deepEqual(readBrief(p.brief).activities, ["produce"]);
  assert(p.notes.some((n) => /3 studied games/.test(n)));
  // Two games are no habit, and a scary idea is a story of its own.
  const few = await prepare("Eine eigene Torte mit Zuckerguss", {
    get: offline,
    games: games.slice(1),
  });
  assert.equal(few.brief, "Eine eigene Torte mit Zuckerguss");
  const dark = await prepare("Gruselige Torte mit Zuckerguss, Horror", {
    get: offline,
    games,
  });
  assert.equal(dark.brief, "Gruselige Torte mit Zuckerguss, Horror");
});

test("the look of related games only fills what the words leave open", () => {
  const words = studied()[0].record.words;
  const near = (
    style: GameRecord["look"]["style"],
    light: GameRecord["look"]["light"],
  ) =>
    [1, 2, 3, 4].map((i) => ({
      game: made(
        { words, look: { ...studied()[0].record.look, style, light } },
        "A" + i,
        i,
      ),
      score: 2,
      because: [],
    }));
  const plain = "Drive around the island";
  const none = readTone(plain, { relatives: [] });
  assert(
    readTone(plain, { relatives: near("cute-pastel", "sunny") }).play >
      none.play + 0.2,
  );
  assert(
    readTone(plain, { relatives: near("neon", "night") }).future >
      none.future + 0.2,
  );
  // Dark pictures alone make nobody afraid.
  assert(!isFear(readTone(plain, { relatives: near("dark-real", "dark") })));
  const scary = "A terrifying horror hospital with jumpscares";
  assert(isFear(readTone(scary, { relatives: near("cute-pastel", "sunny") })));
  assert.equal(
    feeling("A cute pet game with minimal HUD").style.presence,
    "quiet",
  );
});

test("the model reads lessons with a share of evidence and no titles", () => {
  const near = recall("Klettere einen riesigen Turm hoch");
  const facts = JSON.stringify(lessonsFor(near));
  assert(facts.length > 400 && facts.length < 16000, String(facts.length));
  for (const { game } of near) {
    const title = game.title.replace(/\[[^\]]*\]/g, "").trim();
    if (title.length > 8) assert(!facts.includes(title), title);
  }
  const h = habits(near);
  assert(h.share((r) => r.acts.includes("climb")) > 0.5);
  assert(h.acts.every((a) => a.share <= 1));
});
