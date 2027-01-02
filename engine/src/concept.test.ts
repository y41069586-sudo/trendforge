import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  Concept,
  limits,
  maxAnswers,
  readChoice,
  realNames,
  reviewConcept,
  reviewConcepts,
  reviewCritique,
  reviewMix,
  type Ask,
  type Critique,
  type Wish,
} from "./concept.ts";
import { toastSparks } from "./spark.fixture.ts";
import { load, needsModel, pick, round, store } from "./session.ts";

const engine = fileURLToPath(new URL("..", import.meta.url));
const at = (name: string) => load(join(engine, "concepts", name));
// A folder without a set of concepts holds answers of other roles, like waschsalon.
const ideas = readdirSync(join(engine, "concepts")).filter((name) =>
  existsSync(join(engine, "concepts", name, "concepts.json")),
);
const copy = <T>(x: T) => structuredClone(x);
const toast = at("toast");
const [climb, hand, ants] = toast.concepts.map((c) => c.concept);
const struck = toast.critiques[0].struck!;
/** A concept with one thing changed. */
const but = (c: Concept, change: (c: Concept) => void) => {
  const next = copy(c);
  change(next);
  return next;
};
const said = (c: Concept, wish: Wish) =>
  reviewConcept(c, wish).findings.join("\n");
const plus = (c: Concept, wish: string) =>
  but(c, (x) => void x.wishes.push({ wish, how: "Ist überall so umgesetzt." }));
/** The same concepts, grown from the first three sparks and the next one. */
const law = (spark: number, rule: string, c: Concept) =>
  but(c, (x) => {
    x.special = rule + ".";
    x.law = {
      spark,
      rule,
      follows: [
        {
          what: "danger",
          how: "Wer es falsch macht, fällt zurück auf den Boden.",
        },
        { what: "reward", how: "Wer es richtig macht, kommt ein Regal höher." },
        {
          what: "sound",
          how: "Es schmatzt beim Kleben und kratzt beim Rutschen.",
        },
        {
          what: "place",
          how: "Fliesen, Holz und Blech verhalten sich anders.",
        },
      ],
      without: "Ein Lauf durch eine Küche, den es schon oft gibt.",
    };
    x.round = {
      shape: (["tower", "brawl", "rounds"] as const)[spark - 1],
      minutes: 4,
      goes: "Die Küche wird neu gestapelt, alle klettern los, wer oben ist, dreht die Uhr schneller.",
      dealt: [
        "Welche Regale und Geräte übereinander stehen",
        "Wo die Butter ausläuft und wie lange sie rutscht",
      ],
      number: "Regale hoch",
      lost: "Ein Rutscher kostet drei Regale, man sieht vorher die glänzende Stelle.",
      again: 3,
      keeps: "Krümel für neue Brotsorten, die alle sehen.",
      shown: "Die Brotsorte und die höchste Regalnummer über dem Kopf.",
      others:
        "Ein anderer Toast ist ein Trittbrett oder schubst einen herunter.",
    };
  });
const laws = toastSparks.sparks.map((s) => s.law);
const lawClimb = law(1, laws[0], climb);
const lawHand = law(2, laws[1], hand);
const lawStruck = law(3, laws[4], struck);
// What was not chosen before, in its order: the ants come first.
const lawAnts = law(1, laws[2], ants);
const critique: Critique = {
  concepts: [1, 2, 3].map((n) => ({
    n,
    points: (
      [
        "first-minute",
        "core",
        "again",
        "return",
        "look",
        "sale",
        "share",
      ] as const
    ).map((point) => ({
      point,
      verdict: n === 3 ? ("weak" as const) : ("ok" as const),
      because: "Ein Grund, der lang genug für die Prüfung ist.",
    })),
  })),
  weakest: 3,
  because: "Gelöste Rätsel spielt niemand ein zweites Mal freiwillig.",
  better: "Es muss allein gehen und nur in diesem Spiel vorkommen.",
};
/** A model that gives prepared answers and remembers what it was asked. */
function script(...answers: unknown[]) {
  const asked: { agent: string; data: any }[] = [];
  const ask: Ask = async (agent, data) => {
    asked.push({ agent, data });
    assert(answers.length, "asked more often than expected");
    return copy(answers.shift());
  };
  return { ask, asked };
}
const empty = () => ({
  ...toast,
  concepts: [],
  critiques: [],
  refused: [],
  chosen: undefined,
});

test("every stored set still passes the checks it was made with", () => {
  assert.equal(ideas.length, 9);
  // A named hit is one order. Its single concept was not chosen out of three.
  const order = at("wurf-ei");
  assert.equal(order.concepts.length, 1);
  assert.deepEqual(
    reviewConcepts({ concepts: [order.concepts[0].concept] }, order.wish, 1)
      .findings,
    [],
  );
  for (const name of ideas.filter((i) => i !== "wurf-ei")) {
    const s = at(name);
    const three = s.concepts.slice(0, 3).map((c) => c.concept);
    assert.deepEqual(
      reviewConcepts({ concepts: three }, s.wish, 3).findings,
      [],
      name,
    );
    assert.equal(s.critiques[0].replaced, true, name);
  }
});

test("the format refuses missing, additional and empty parts", () => {
  assert(Concept.safeParse(climb).success);
  const { special: _, ...without } = climb;
  assert(!Concept.safeParse(without).success);
  assert(!Concept.safeParse({ ...climb, stars: 5 }).success);
  assert(!Concept.safeParse({ ...climb, act: "breathe" }).success);
  assert(
    !Concept.safeParse({ ...climb, start: climb.start.slice(0, 2) }).success,
  );
});

test("three variants of one idea are refused, three ideas are not", () => {
  const wish = toast.wish;
  const check = (...concepts: Concept[]) =>
    reviewConcepts({ concepts }, wish, 3).findings.join("\n");
  assert.equal(check(climb, hand, struck), "");
  // Another title and another camera do not make another idea.
  const painted = but(climb, (c) => {
    c.title = "Klebebrot";
    c.camera = "above";
  });
  assert.match(
    check(climb, painted, hand),
    /Concepts 1 and 2 are the same idea/,
  );
  const sameWay = but(hand, (c) => {
    c.act = climb.act;
    c.camera = climb.camera;
    c.together = climb.together;
  });
  assert.match(check(climb, sameWay, ants), /share act, camera and together/);
  assert.match(
    reviewConcepts({ concepts: [climb] }, wish, 1, [climb]).findings.join(),
    /again/,
  );
  assert.match(
    reviewConcepts({ concepts: [climb] }, wish, 3).findings.join(),
    /exactly 3/,
  );
});

test("what the customer rules out stays out", () => {
  const add = (wish: string): Wish => ({ said: [...toast.wish.said, wish] });
  assert.match(said(plus(climb, "ohne Shop"), add("ohne Shop")), /no shop/);
  const free = but(plus(climb, "ohne Shop"), (c) => void (c.sale = null));
  assert.equal(said(free, add("ohne Shop")), "");

  const scary = but(plus(climb, "Kein Horror"), (c) => void (c.mood = "scary"));
  assert.match(said(scary, add("Kein Horror")), /no horror/);
  assert.equal(said(plus(climb, "Kein Horror"), add("Kein Horror")), "");

  const fight = but(plus(climb, "ohne Kampf"), (c) => void (c.act = "fight"));
  assert.match(said(fight, add("ohne Kampf")), /no fighting/);
  // Any other word counts too, wherever it shows up in the game.
  assert.match(
    said(plus(climb, "ohne Lampe"), add("ohne Lampe")),
    /but the customer said no/,
  );
  assert.deepEqual(limits({ said: ["Tycoon ohne Shop und ohne Kampf"] }).no, [
    "shop",
    "kampf",
  ]);
  // The later word counts.
  assert.equal(
    limits({ said: ["Tycoon ohne Shop", "doch mit Shop"] }).noShop,
    false,
  );
});

test("no wish is dropped silently and none is invented", () => {
  const lost = but(climb, (c) => void c.wishes.pop());
  assert.match(said(lost, toast.wish), /nothing says what happens.*fliehen/);
  assert.match(
    said(plus(climb, "mit Drachen"), toast.wish),
    /not what the customer wrote/,
  );
  const scary = { said: [...toast.wish.said, "gruseliger"] };
  assert.match(said(plus(climb, "gruseliger"), scary), /something scary/);
  const english = {
    said: ["You are a slice of toast and flee from the kitchen"],
  };
  assert.match(said(climb, english), /language of the customer \(English\)/);
});

test("who wants to run a place decides something in it", () => {
  const run = (wish: string, how: string) =>
    said(
      but(plus(climb, wish), (c) => {
        c.wishes[c.wishes.length - 1].how = how;
      }),
      { said: [...toast.wish.said, wish] },
    );
  const wish = "Ein kleines Restaurant, das ich mit Freunden führe";
  assert.match(
    run(wish, "Eins bis vier Köche führen es zusammen."),
    /what players decide themselves/,
  );
  assert.doesNotMatch(
    run(wish, "Jeden Abend wählt ihr drei Gerichte und ihren Preis."),
    /what players decide themselves/,
  );
  // Running away is no running of a place.
  assert.doesNotMatch(
    run("Man rennt weg", "Der Toaster kommt näher."),
    /what players decide themselves/,
  );
});

test("the number of players is what the customer said", () => {
  const players = (wish: string, min: number, max: number) =>
    said(
      but(plus(climb, wish), (c) => void (c.players = { min, max })),
      { said: [...toast.wish.said, wish] },
    );
  assert.equal(players("für 4 Spieler", 1, 12), "");
  assert.match(players("für 4 Spieler", 1, 3), /players/);
  assert.equal(players("höchstens 8 Spieler", 1, 8), "");
  assert.equal(players("höchstens 8 Spieler", 1, 6), "");
  assert.match(players("höchstens 8 Spieler", 1, 12), /at most 8/);
  assert.match(players("2 bis 6 Spieler", 1, 6), /2 to 6/);
  assert.match(players("für 4 Spieler", 6, 5), /min is larger/);
});

test("names of real games, empty words and unfair sales are refused", () => {
  const games = [{ title: "Glass Bridge" }] as Parameters<typeof realNames>[1];
  const named = but(
    climb,
    (c) => void (c.audience = "Wer Glass Bridge kennt, ist hier richtig"),
  );
  assert.deepEqual(realNames(named, games), ["Glass Bridge"]);
  assert.deepEqual(realNames(climb, games), []);
  // The game the customer named does not come back either.
  assert.match(
    said(
      but(climb, (c) => void (c.audience = "Leute, die Brotflucht mögen")),
      {
        ...toast.wish,
        named: "Brotflucht",
      },
    ),
    /Names of real games: Brotflucht/,
  );
  assert.match(
    said(
      but(climb, (c) => void (c.special += " Ein einzigartiges Erlebnis.")),
      toast.wish,
    ),
    /Empty words: einzigartiges/,
  );
  const sells = (c: Concept, gives: "power" | "speed") =>
    said(
      but(c, (x) => void (x.sale!.items[0].gives = gives)),
      toast.wish,
    );
  assert.match(sells(climb, "power"), /pay to win/);
  assert.match(sells(hand, "speed"), /pay to win/);
  assert.equal(sells(climb, "speed"), "");
});

test("the start is quick and the work is named honestly", () => {
  const late = but(climb, (c) => void (c.start[1].at = 14));
  assert.match(said(late, toast.wish), /more than ten seconds/);
  assert.match(
    said(
      but(climb, (c) => void c.engine.has.push("magic/all")),
      toast.wish,
    ),
    /magic\/all/,
  );
  assert.match(
    said(
      but(hand, (c) => void (c.engine.write = [])),
      toast.wish,
    ),
    /cannot play "hide" yet/,
  );
});

test("the critic has to choose and to mean it", () => {
  assert.deepEqual(reviewCritique(critique).findings, []);
  assert.match(
    reviewCritique({ ...critique, weakest: 1 }).findings.join(),
    /worse verdicts/,
  );
  const kind = copy(critique);
  for (const p of kind.concepts[0].points) p.verdict = "strong";
  assert.match(reviewCritique(kind).findings.join(), /strong everywhere/);
  // The customer reads the reasons beside the concepts.
  const foreign = copy(critique);
  foreign.because = foreign.better = "Nobody plays a riddle twice for the fun.";
  for (const c of foreign.concepts)
    for (const p of c.points) p.because = "One waits and does nothing for long";
  assert.deepEqual(reviewCritique(critique, toast.wish).findings, []);
  assert.match(reviewCritique(foreign, toast.wish).findings.join(), /language/);
});

test("the weakest of three is struck and replaced once", async () => {
  const { ask, asked } = script(
    toastSparks,
    { concepts: [lawClimb, lawHand, lawStruck] },
    critique,
    { concepts: [lawAnts] },
  );
  const s = await round(empty(), ask);
  assert.deepEqual(
    s.concepts.map((c) => [c.n, c.concept.title]),
    [
      [1, climb.title],
      [2, hand.title],
      [3, ants.title],
    ],
  );
  assert.deepEqual(
    asked.map((a) => a.agent),
    [
      "concept-designer",
      "concept-designer",
      "concept-critic",
      "concept-designer",
    ],
  );
  assert.equal(asked[3].data.struck.concept.title, struck.title);
  // First thoughts and unused rules stay readable, the new one takes an unused.
  assert.deepEqual(s.sparks, [toastSparks]);
  assert.deepEqual(
    asked[3].data.sparks.map((x: { law: string }) => x.law),
    laws.filter((_, i) => ![0, 1, 4].includes(i)),
  );
  assert.equal(s.critiques[0].struck?.title, struck.title);
  // Nobody judged the new one, so it shows no verdict.
  assert.deepEqual(Object.keys(s.critiques[0].points), ["1", "2"]);
});

test("a refused answer goes back with its findings, and not for ever", async () => {
  const bad = { concepts: [lawClimb, lawClimb, lawHand] };
  const { ask, asked } = script(
    toastSparks,
    bad,
    { concepts: [lawClimb, lawHand, lawStruck] },
    critique,
    { concepts: [lawAnts] },
  );
  const s = await round(empty(), ask);
  assert.match(JSON.stringify(asked[2].data), /same idea/);
  assert.equal(s.refused.length, 1);
  const never = script(toastSparks, ...Array(maxAnswers).fill(bad));
  await assert.rejects(round(empty(), never.ask), /No usable concepts/);
  assert.equal(never.asked.length, maxAnswers + 1);
});

test("a replacement that repeats an idea leaves the struck one in place", async () => {
  const again = {
    concepts: [but(lawClimb, (c) => void (c.title = "Klebebrot"))],
  };
  const { ask } = script(
    toastSparks,
    { concepts: [lawClimb, lawHand, lawStruck] },
    critique,
    ...Array(maxAnswers).fill(again),
  );
  const s = await round(empty(), ask);
  assert.equal(s.concepts[2].concept.title, struck.title);
  assert.equal(s.critiques[0].replaced, false);
});

test("a concept without the rule it grew from is sent back", () => {
  const sparks = toastSparks.best.map((b) => toastSparks.sparks[b.n - 1]);
  const see = (...concepts: Concept[]) =>
    reviewConcepts({ concepts }, toast.wish, 3, [], sparks).findings.join();
  assert.equal(see(lawClimb, lawHand, lawStruck), "");
  assert.match(see(climb, lawHand, lawStruck), /Concept 1: law: say the one/);
  assert.match(
    see(
      lawClimb,
      lawHand,
      but(lawStruck, (c) => void (c.law!.spark = 2)),
    ),
    /another spark/,
  );
});

test("a concept without a round that comes back is refused", () => {
  const sparks = toastSparks.best.map((b) => toastSparks.sparks[b.n - 1]);
  const see = (...concepts: Concept[]) =>
    reviewConcepts({ concepts }, toast.wish, 3, [], sparks).findings.join();
  // And it is a game one starts again, not a film with walking in between.
  const round = (change: (r: NonNullable<Concept["round"]>) => void) =>
    see(
      but(lawClimb, (c) => change(c.round!)),
      lawHand,
      lawStruck,
    );
  assert.match(
    see(
      but(lawClimb, (c) => void delete c.round),
      lawHand,
      lawStruck,
    ),
    /Concept 1: round: say what comes back/,
  );
  assert.match(
    round((r) => void (r.shape = "story")),
    /nobody asked for a story/,
  );
  // Three towers are one game in three colours, however different they sound.
  const tower = (c: Concept) => but(c, (x) => void (x.round!.shape = "tower"));
  assert.match(
    see(tower(lawClimb), tower(lawHand), tower(lawStruck)),
    /all of them are "tower"/,
  );
  assert.match(
    round((r) => void r.dealt.pop()),
    /two things at least are dealt/,
  );
  assert.match(
    round((r) => void (r.again = 45)),
    /45 seconds until one may try/,
  );
});

test("the customer's answer is understood or questioned, never guessed", () => {
  const read = (text: string) => readChoice(text, [1, 2, 3]);
  assert.deepEqual(read("2"), { kind: "take", n: 2 });
  assert.deepEqual(read("Ich nehme Nummer 2"), { kind: "take", n: 2 });
  assert.deepEqual(read("mische 1 und 3"), {
    kind: "mix",
    of: [1, 3],
    wish: "",
  });
  assert.equal(read("2, aber im Weltraum").kind, "change");
  assert.deepEqual(read("drei neue, aber gruseliger"), {
    kind: "again",
    wish: "gruseliger",
  });
  assert.deepEqual(read("three new ones"), { kind: "again", wish: "" });
  for (const text of ["7", "keins", "nicht 2", "hm", ""])
    assert.equal(read(text).kind, "unclear", text);
});

test("choosing needs no model, numbers never change their meaning", async () => {
  const chosen = await pick(toast, "2");
  assert.equal(chosen.chosen, 2);
  await assert.rejects(pick(toast, "mische 1 und 2"), { message: needsModel });
  await assert.rejects(pick(toast, "vielleicht"), /nicht eindeutig/);

  const mixed = but(plus(climb, "höchstens 8 Spieler"), (c) => {
    c.title = "Klebrig vor der Hand";
    c.players = { min: 3, max: 8 };
    c.core.action = hand.core.action;
    c.surprise = hand.surprise;
  });
  const { ask, asked } = script({ concepts: [mixed] });
  const next = await pick(
    chosen,
    "mische 1 und 2, aber höchstens 8 Spieler",
    ask,
  );
  assert.deepEqual(
    next.concepts.map((c) => c.n),
    [1, 2, 3, 4],
  );
  assert.deepEqual(next.concepts[3].from, [1, 2]);
  assert.equal(next.chosen, undefined);
  assert.equal(next.wish.said.at(-1), "höchstens 8 Spieler");
  assert.equal(asked[0].data.from.length, 2);
  assert.match(
    reviewMix({ concepts: [climb] }, toast.wish, [climb, hand]).findings.join(),
    /Nothing of "Die Hand hat Hunger" is left/,
  );

  const folder = mkdtempSync(join(tmpdir(), "concepts-"));
  store(folder, next);
  assert.deepEqual(load(folder).concepts, next.concepts);
});

test("without a model the command says so and invents nothing", () => {
  const folder = join(mkdtempSync(join(tmpdir(), "concepts-")), "x");
  assert.throws(
    () =>
      execFileSync(
        "node",
        ["scripts/concepts.ts", "start", folder, "Ein Spiel mit Enten"],
        {
          cwd: engine,
          encoding: "utf8",
          stdio: "pipe",
        },
      ),
    (e: any) =>
      e.status === 1 &&
      /Konzepte brauchen ein Modell/.test(e.stdout + e.stderr),
  );
  assert.throws(() => load(folder), /keine Konzepte/);
});

test("a quiet moment inside a storm is no wish for a quiet game", () => {
  const calm = (said: string) => limits({ said: [said] }).calm;
  assert.equal(
    calm("Allein geht man in ruhigen Momenten nach hinten und repariert"),
    false,
  );
  assert.equal(calm("Repair the engine in calm moments of the storm"), false);
  assert.equal(calm("Ein ruhiges Spiel im Garten"), true);
  assert.equal(calm("Ein ruhiges Spiel mit ruhigen Momenten"), true);
});
