import assert from "node:assert/strict";
import test from "node:test";
import { studied } from "./brain.ts";
import {
  moves,
  reachOf,
  reviewLaw,
  reviewSparks,
  sparkRequest,
  type Sparks,
} from "./spark.ts";
import { toastSparks } from "./spark.fixture.ts";

const wish = {
  said: [
    "Etwas völlig Verrücktes: Man ist ein Toastbrot und will aus der Küche fliehen",
  ],
};
const but = (change: (a: Sparks) => void) => {
  const next = structuredClone(toastSparks);
  change(next);
  return reviewSparks(next, wish).findings.join("\n");
};

test("the moves come from studied games and name none of them", () => {
  assert(moves.length >= 12);
  assert.equal(new Set(moves.map((m) => m.id)).size, moves.length);
  const kinds = new Set<string>(studied().map((g) => g.kind));
  for (const m of moves)
    for (const kind of m.seen) assert(kinds.has(kind), `${m.id}: ${kind}`);
  const text = moves.map((m) => `${m.move} ${m.why}`).join(" ");
  for (const { title } of studied())
    if (title.split(" ").length > 1) assert(!text.includes(title), title);
});

test("how far an idea goes is up to the customer", () => {
  const at = (...said: string[]) => reachOf(said);
  assert.equal(at("Ein Spiel wie das mit den Eiern").reach, "near");
  assert.equal(at("Mach ein Horrorspiel im Krankenhaus").reach, "own");
  assert.equal(at("Irgendwas mit Enten, komplett anders").reach, "bold");
  assert.equal(at("I want something nobody has seen").reach, "bold");
  assert.equal(reachOf(["Angeln"], "Fisch It").reach, "near");
  // What was said last counts.
  assert.equal(at("Ein Spiel mit Enten", "verrückter bitte").reach, "bold");
  assert.equal(
    at("Etwas Verrücktes mit Enten", "nicht so verrückt").reach,
    "own",
  );
  assert.equal(at("Ein Hobby-Spiel über Modellbahnen").personal, true);
  assert.equal(at("A game for my friends about our cat").personal, true);
  assert.equal(at("Mach ein Horrorspiel im Krankenhaus").personal, false);
  const asked = (said: string) =>
    JSON.stringify(sparkRequest({ said: [said] }));
  assert.match(
    asked("Ein Hobby-Spiel über Modellbahnen"),
    /not for the charts/,
  );
  assert.doesNotMatch(asked("Horror im Krankenhaus"), /not for the charts/);
});

test("three rules of their own come through", () => {
  const { findings, sparks } = reviewSparks(toastSparks, wish);
  assert.deepEqual(findings, []);
  assert.deepEqual(
    sparks!.map((s) => s.law),
    toastSparks.best.map((b) => toastSparks.sparks[b.n - 1].law),
  );
});

test("what everybody says first, twins and other wishes are sent back", () => {
  assert.match(
    but((a) => {
      a.sparks[3].law = a.obvious[0] + " und weicht dabei aus";
      a.sparks[3].hands = "Springen von Tisch zu Schrank";
    }),
    /first thoughts/,
  );
  assert.match(
    but((a) => (a.sparks[4] = { ...a.sparks[0], move: "one-look" })),
    /same idea/,
  );
  assert.match(
    but((a) => (a.sparks[1].move = "magic")),
    /there is no magic/,
  );
  assert.match(
    but((a) => a.sparks.forEach((s) => (s.move = "own-rule"))),
    /six different moves/,
  );
  assert.match(
    but((a) => (a.best[1].n = a.best[0].n)),
    /three different sparks/,
  );
  const n = toastSparks.best[0].n - 1;
  assert.match(
    but((a) => {
      Object.assign(a.sparks[n], {
        law: "Wer im Weltraum niest, schwebt rückwärts an der Station vorbei",
        hands: "Mit der Nase zielen und im richtigen Moment niesen",
        picture: "Ein Astronaut saust rückwärts an der Sonne vorbei",
      });
      a.best[0].keeps = "Der Astronaut niest und saust durch den Weltraum";
    }),
    /names nothing the customer asked for/,
  );
});

test("a school may be chalk and a register without the word school", () => {
  const answer = structuredClone(toastSparks);
  Object.assign(answer.sparks[answer.best[0].n - 1], {
    law: "Solange die Kreide kratzt, darfst du dich bewegen, bei Stille nicht",
    hands: "Zum nächsten Pult schleichen und erstarren",
    picture: "Dreißig leere Stühle und ein viel zu langer Arm an der Tafel",
  });
  answer.best.forEach((b) => {
    b.keeps = "Die Schule: Kreide, Pulte und die Lehrerin an der Tafel";
  });
  const school = { said: ["Ein Horrorspiel in einer Schule"] };
  assert.deepEqual(reviewSparks(answer, school).findings, []);
});

test("a law has to be felt in the concept", () => {
  const [spark] = reviewSparks(toastSparks, wish).sparks!;
  const law = {
    spark: 1,
    rule: spark.law,
    follows: [
      {
        what: "danger" as const,
        how: "Eine nasse Stelle nimmt die Butter weg",
      },
      { what: "reward" as const, how: "Mehr Butter hält an steileren Wänden" },
      { what: "sound" as const, how: "Kleben schmatzt, Rutschen quietscht" },
      { what: "place" as const, how: "Fliesen, Kühlschrank und Dunstabzug" },
    ],
    without: "Ein Sprungspiel mit einem Brot, das es schon gibt",
  };
  const shown = `Ein Toast klettert. ${spark.law}`;
  assert.deepEqual(reviewLaw(law, [spark], shown), []);
  assert.match(reviewLaw(undefined, [spark], shown).join(), /one rule/);
  assert.match(
    reviewLaw(law, [spark], "Ein Toast fährt Rennen").join(),
    /does not tell of it/,
  );
  assert.match(
    reviewLaw({ ...law, follows: law.follows.slice(2) }, [spark], shown).join(),
    /what one wins/,
  );
  assert.match(
    reviewLaw(
      { ...law, rule: "Wer zuerst am Fenster ankommt, gewinnt einen Pokal" },
      [spark],
      shown,
    ).join(),
    /nothing of spark 1/,
  );
});
