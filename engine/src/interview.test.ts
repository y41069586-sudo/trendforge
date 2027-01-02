import assert from "node:assert/strict";
import { test } from "node:test";
import {
  interview,
  languageOf,
  withAnswers,
  type Language,
} from "./interview.ts";
import { compileWorld, readBrief } from "./world-plan.ts";

type Brief = ReturnType<typeof readBrief>;
/** What each suggested answer has to change in the plan. */
const effect: Record<string, (b: Brief) => unknown> = {
  "play/gather": (b) => b.activities.includes("gather"),
  "play/build": (b) => b.activities.includes("produce"),
  "play/climb": (b) => b.activities.includes("climb"),
  "play/stride": (b) => b.activities.includes("stride"),
  "play/launch": (b) => b.launch?.way === "up",
  "play/drive": (b) => b.activities.includes("drive"),
  "play/survive": (b) => b.activities.includes("survive"),
  "play/battle": (b) =>
    b.activities.includes("battle") && !b.activities.includes("contest"),
  "play/explore": (b) => b.activities.includes("explore"),
  "play/fight": (b) => b.activities.includes("contest") && b.fight,
  "world/candy": (b) => b.look.name === "Candy",
  "world/island": (b) => b.look.name === "Island",
  "world/space": (b) => b.look.name === "Space",
  "world/snow": (b) => b.look.name === "Snow",
  "world/magic": (b) => b.look.name === "Magic",
  "world/lava": (b) => b.look.name === "Lava",
  "world/city": (b) => b.look.name === "City",
  "world/farm": (b) => b.look.name === "Farm",
  "mood/fun": (b) => b.tone.play > 0.6,
  "mood/calm": (b) => b.tone.pace < -0.2,
  "mood/fast": (b) => b.tone.pace > 0.6,
  "mood/dark": (b) => b.fear,
  "mood/future": (b) => b.tone.future > 0.6,
  "mood/old": (b) => b.tone.old > 0.6,
  "object/pumpkin": (b) => b.launch?.object === "pumpkin",
  "object/rocket": (b) => b.launch?.object === "rocket",
  "object/lantern": (b) => b.launch?.object === "lantern",
  "object/melon": (b) => b.launch?.object === "fruit",
  "object/snowball": (b) => b.launch?.noun === "snowball",
  "find/dragon": (b) => b.launch?.find === "dragon",
  "find/monster": (b) => b.launch?.find === "monster",
  "find/robot": (b) => b.launch?.find === "robot",
  "find/slime": (b) => b.launch?.find === "slime",
  "find/dino": (b) => b.launch?.find === "dino",
  "goods/crystal": (b) => b.goods.name === "crystals",
  "goods/honey": (b) => /honey/.test(b.goods.name),
  "goods/gold": (b) => /gold/.test(b.goods.name),
  "goods/fruit": (b) => b.goods.name === "fruits",
  "goods/scrap": (b) => b.goods.name === "scrap",
  "also/gather": (b) => b.activities.includes("gather"),
  "also/build": (b) => b.activities.includes("produce"),
  "also/climb": (b) => b.activities.includes("climb"),
  "also/drive": (b) => b.activities.includes("drive"),
  "also/battle": (b) => b.activities.includes("battle"),
  "also/explore": (b) => b.activities.includes("explore"),
  "also/fly": (b) => b.activities.includes("fly"),
  "also/survive": (b) => b.activities.includes("survive"),
  "rule/scale": (b) => b.mechanics.rules.length === 1,
  "rule/lava": (b) => b.mechanics.rules.length === 2,
  "rule/relic": (b) => b.mechanics.rules.length === 2,
  "level/easy": (b) => b.level === 1,
  "level/hard": (b) => b.level === 4,
  "time/short": (b) => b.seconds === 120,
  "time/middle": (b) => b.seconds === 180,
  "time/long": (b) => b.seconds === 360,
  "plots/two": (b) => b.plots === 2,
  "plots/four": (b) => b.plots === 4,
  "plots/six": (b) => b.plots === 6,
};
const has = (id: string) => (p: string) =>
  compileWorld(p).systems.some((s: { id: string }) => s.id === id);
/** Answers that show only in the finished plan. */
const built: Record<string, (prompt: string) => unknown> = {
  "extras/shop": (p) => !has("economy/shop")(p),
  "extras/events": (p) => !has("core/events")(p),
  "extras/codes": (p) => !/"codes":\[\{/.test(JSON.stringify(compileWorld(p))),
  "extras/secrets": (p) => !has("world/secrets")(p),
  "extras/board": (p) => !has("meta/leaderboard")(p),
  "extras/daily": (p) =>
    !/"daily":\[[^\]]/.test(JSON.stringify(compileWorld(p))),
  "start/flight": has("camera/sequence"),
  "start/direct": (p) => !has("camera/sequence")(p),
  "screen/less": (p) =>
    /"presence":"minimal"/.test(JSON.stringify(compileWorld(p))),
};
const ideas: Record<Language, string[]> = {
  de: [
    "Ein cooles Spiel",
    "Ein Sammelspiel",
    "Ein Obby",
    "Mit jedem Schritt wird man schneller",
    "Ein Tycoon",
    "Ein Rennspiel mit Autos",
    "Zwei Teams kämpfen in einer Arena",
    "Man wirft etwas ins Weltall und sammelt Tiere",
  ],
  en: [
    "A cool game",
    "A collecting game",
    "An obby",
    "Every step makes you faster",
    "A tycoon",
    "A racing game with cars",
    "Two teams fight in an arena",
    "Throw something into space and collect animals",
  ],
};
for (const language of ["de", "en"] as const)
  test(`every suggested answer changes the game (${language})`, () => {
    const seen = new Set<string>();
    const missed: string[] = [];
    const expect = (ok: unknown, what: string) => {
      if (!ok) missed.push(what);
    };
    for (const idea of ideas[language]) {
      assert.equal(languageOf(idea), language, idea);
      const before = new Set(readBrief(idea).open);
      const list = interview(idea);
      assert(list.length >= 6, idea + " is asked too little");
      for (const q of list)
        for (const o of q.options) {
          const key = q.id + "/" + o.id;
          if (!o.say) continue;
          const text = withAnswers(idea, { [q.id]: { picks: [o.id] } });
          const brief = readBrief(text);
          const fresh = brief.open.filter((x) => !before.has(x));
          expect(!fresh.length, `${idea} + ${key} leaves a part open` + fresh);
          if (q.id === "name")
            expect(brief.title === o.label, `${idea} + ${key}` + brief.title);
          else if (built[key]) {
            // The plan of an idea without an activity needs the first answer.
            if (idea !== ideas[language][0] && !seen.has(key))
              expect(built[key](text), `${idea} + ${key}`);
          } else {
            assert(effect[key], key + " has no expectation");
            expect(effect[key](brief), `${idea} + ${key}`);
          }
          seen.add(key);
        }
    }
    assert.deepEqual(missed, []);
    for (const key of [...Object.keys(effect), ...Object.keys(built)])
      assert(seen.has(key), key + " was never offered");
  });

test("answers are asked for once and own words reach the plan", () => {
  // What the idea already says is not a question.
  const rich = interview(
    'A funny obby on a volcano called "Hot Feet", hard, with minimal HUD',
  ).map((q) => q.id);
  for (const id of ["play", "world", "mood", "level", "screen", "name"])
    assert(!rich.includes(id), id);
  // An answer that opens a question gets its own answer as well.
  const text = withAnswers("A cool game", {
    play: { picks: ["build"] },
    plots: { picks: ["six"] },
    world: { own: "in a jungle" },
    name: { own: 'Leaf "Works"\nInc' },
    unknown: { picks: ["x"] },
  });
  const brief = readBrief(text);
  assert.equal(brief.plots, 6);
  assert.equal(brief.look.name, "Jungle");
  assert.equal(brief.title, "Leaf Works Inc");
  // Skipping everything changes nothing.
  assert.equal(withAnswers("An obby", {}), "An obby");
  assert.equal(
    withAnswers("An obby", { level: { picks: ["normal"] } }),
    "An obby",
  );
  // Horror is never asked about codes and party extras.
  const fear = interview("Horror in an abandoned toy factory").map((q) => q.id);
  assert(!fear.includes("extras") && !fear.includes("also"));
});

test("a story in the dark is asked about friends, voice, danger and its end", () => {
  const ids = (text: string) => interview(text).map((q) => q.id);
  const horror = "A horror game in an old hotel";
  assert(ids(horror).includes("tale"));
  assert(!ids(horror).includes("voice"));
  const answers = {
    tale: { picks: ["yes"] },
    team: { picks: ["friends"] },
    voice: { picks: ["spoken"] },
    danger: { own: "A very thin tailor" },
    length: { picks: ["long"] },
    ending: { picks: ["secret"] },
  };
  const whole = withAnswers(horror, answers);
  for (const word of [
    "chapters",
    "lobby",
    "subtitles",
    "tailor",
    "20 to 30",
    "secret ending",
  ])
    assert(whole.includes(word), word + " is lost");
  // What the idea says already is not asked again.
  const said = ids(
    "Horror mit Story: am Anfang eine Lobby für Freunde, eine Stimme mit Untertiteln, ein Monster, das man durchspielt, bis man gewinnt. 20 Minuten",
  );
  for (const id of ["tale", "team", "voice", "danger", "length", "ending"])
    assert(!said.includes(id), id + " is asked although it is said");
  // Nobody is asked about a story in a game without one.
  for (const id of ["team", "voice", "danger", "length", "ending"])
    assert(!ids("A tycoon").includes(id));
});
