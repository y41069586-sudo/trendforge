import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { shelfOf } from "./capabilities.ts";
import { reviewConcept } from "./concept.ts";
import { load } from "./session.ts";
import { overlap } from "./research.ts";
import {
  changedBy,
  groundOf,
  heard,
  loadTalk,
  readAnswers,
  readyFor,
  reviewAsking,
  reviewOutline,
  roundOf,
  said,
  shown,
  type Talk,
} from "./talk.ts";

const concepts = fileURLToPath(new URL("../concepts", import.meta.url));
/** Ten real sentences, each read and asked about with real games as sources. */
const talks = readdirSync(join(concepts, "fragen")).map((name) => ({
  name,
  t: loadTalk(join(concepts, "fragen", name))!,
}));
const by = (name: string) => talks.find((x) => x.name === name)!.t;
const copy = <T>(x: T) => structuredClone(x);
const review = (t: Talk, asking: unknown = t.asking) =>
  reviewAsking(asking, t.idea, groundOf(t.findings!)).findings.join("\n");

test("ten different sentences get fitting and different questions", () => {
  assert.equal(talks.length, 10);
  for (const { name, t } of talks) assert.equal(review(t), "", name);
  const asked = talks.flatMap(({ name, t }) =>
    t.asking!.questions.map((q) => ({ name, ask: q.ask })),
  );
  assert.ok(asked.length >= 40);
  for (const [i, a] of asked.entries())
    for (const b of asked.slice(i + 1))
      assert.notEqual(a.ask, b.ask, `${a.name} and ${b.name} are asked alike`);
  // The offered answers are of this idea too, not the same list with new words.
  for (const [i, a] of talks.entries())
    for (const b of talks.slice(i + 1)) {
      const of = (t: Talk) =>
        t
          .asking!.questions.flatMap((q) => q.options.map((o) => o.say))
          .join(". ");
      assert.ok(overlap(of(a.t), of(b.t)) < 0.6, `${a.name} and ${b.name}`);
    }
});

test("three sentences of one shelf become three exact kinds", () => {
  const kinds = ["freizeitpark", "schule", "dorf"].map(
    (n) => by(n).findings!.kind,
  );
  for (const n of ["freizeitpark", "schule", "dorf"])
    assert.match(by(n).idea, /grus|horror/i);
  for (const [i, a] of kinds.entries())
    for (const b of kinds.slice(i + 1)) {
      assert.notEqual(a.name, b.name);
      assert.notEqual(a.feeling, b.feeling);
      assert.ok(overlap(a.what, b.what) < 0.5, `${a.name}: ${b.name}`);
    }
});

test("every single answer changes the plan", () => {
  // The designers get what the customer said as sentences, and a concept that
  // does not say what became of each of them is sent back.
  const { concept } = load(join(concepts, "toast")).concepts[0];
  let options = 0;
  for (const { name, t } of talks) {
    const open: Talk = { ...copy(t), answers: {}, turned: {} };
    const before = said(open);
    for (const [i, q] of open.asking!.questions.entries()) {
      const plans = new Set<string>();
      for (const [j, o] of q.options.entries()) {
        options++;
        const at = `${name}: ${o.label}`;
        const after = readAnswers(open, `${i + 1}${"abcd"[j]}`);
        const now = said(after);
        assert.equal(now.length, before.length + 1, at);
        plans.add(now.at(-1)!);
        assert.ok((changedBy(after, q.id, o.id) ?? "").length > 9, at);
        const deaf = copy(concept);
        deaf.wishes = [{ wish: t.idea, how: "Ist überall so umgesetzt." }];
        const lost = (wish: string[]) =>
          reviewConcept(deaf, { said: wish })
            .findings.filter((f) => f.startsWith("wishes: nothing says"))
            .join();
        assert.equal(lost(before), "", at);
        assert.match(lost(now), /nothing says what happens/, at);
        deaf.wishes.push({ wish: now.at(-1)!, how: "Ist so umgesetzt." });
        assert.equal(lost(now), "", at);
      }
      assert.equal(plans.size, q.options.length, `${name}: ${q.ask}`);
    }
  }
  assert.ok(options >= 90);
});

test("weak questions go back with a reason", () => {
  const t = by("ameise");
  const but = (change: (q: NonNullable<Talk["asking"]>) => void) => {
    const next = copy(t.asking!);
    change(next);
    return review(t, next);
  };
  assert.match(
    but((a) => void (a.questions[0].ask = shown(a)[1].ask)),
    /ask the same/,
  );
  assert.match(
    but((a) => void (a.questions[0].options[0].say = t.idea)),
    /says nothing new/,
  );
  assert.match(
    but(
      (a) =>
        void (a.questions[0].options[0].say = a.questions[0].options[1].say),
    ),
    /lead to the same game/,
  );
  assert.match(
    but((a) => void (a.questions[0].from.n = 14)),
    /there is no line/,
  );
  assert.match(
    but((a) => void a.questions.splice(2)),
    /questions/,
  );
  const english = copy(t.asking!);
  for (const q of english.questions) {
    q.ask = "What do you want to do in there?";
    q.why = "It decides what your hands do all the time";
    for (const o of q.options) {
      o.say = "The ant carries the big cookie home with its friends";
      o.changed = "You will see this in the first minute of the game";
    }
  }
  assert.match(review(t, english), /language of the customer/);
});

test("own words, leaving out, more and less", () => {
  const t = copy(by("gewitterpilot"));
  t.answers = {};
  t.turned = {};
  const own = readAnswers(t, "1b 2=Nur ein Steuerknüppel und ein Hebel 3=Eis");
  const now = said(own);
  assert.equal(now.length, 4);
  assert.equal(now[2], "Nur ein Steuerknüppel und ein Hebel");
  // Two words only mean something next to their question.
  assert.match(now[3], /Gewitter.*\? Eis\.$/);
  const turned = readAnswers(own, "sturm+ technik-");
  assert.deepEqual(turned.turned, { sturm: "more", technik: "less" });
  assert.equal(said(turned).length, 6);
  assert.ok(changedBy(turned, "sturm", "more"));
  assert.throws(() => readAnswers(t, "9z"), /verstehe ich nicht/);
  assert.throws(() => readAnswers(t, "1d"), /verstehe ich nicht/);
});

test("five sentences show what became of every answer", () => {
  for (const name of [
    "freizeitpark",
    "gewitterpilot",
    "restaurant",
    "ameise",
  ]) {
    const t = by(name);
    assert.deepEqual(reviewOutline(t.outline, t).findings, [], name);
    const other = copy(t);
    const q = other.asking!.questions[0];
    const had = other.answers[q.id].picks![0];
    other.answers[q.id] = { own: "Ein lila Zeppelin voller Trompeten landet" };
    assert.match(
      reviewOutline(t.outline, other).findings.join(),
      /No sentence shows/,
      name + had,
    );
  }
  const t = by("restaurant");
  const same = copy(t.outline!);
  same.dials[0].less = same.dials[0].more;
  assert.match(reviewOutline(same, t).findings.join(), /say the same/);
});

test("the website shows the questions in the shape it already knows", () => {
  for (const q of shown(by("burg").asking!)) {
    assert.deepEqual(Object.keys(q), ["id", "ask", "why", "own", "options"]);
    assert.ok(q.options.length >= 2);
    for (const o of q.options)
      assert.deepEqual(Object.keys(o), ["id", "label", "say"]);
  }
});

test("a round for the page says what changes and never where it comes from", () => {
  const t = by("restaurant");
  const first = roundOf({ ...copy(t), outline: undefined }, 1, 15);
  assert.equal(first.sentences, undefined);
  assert.ok(first.questions[0].changed[first.questions[0].options[0].id]);
  assert.doesNotMatch(JSON.stringify(first), /youtube|http|"from"|"games"/i);
  const second = roundOf(t, 2, 15);
  assert.equal(second.sentences!.length, 5);
  assert.ok(second.dials!.every((d) => d.more && d.less && d.more !== d.less));
});

test("what a page sends back is checked, anything else is left out", () => {
  const t = copy(by("restaurant"));
  t.answers = {};
  t.turned = {};
  const [a, b, c] = t.asking!.questions;
  const got = heard(t, {
    answers: {
      [a.id]: { picks: [a.options[1].id], own: "" },
      [b.id]: { picks: ["made-up"] },
      [c.id]: { picks: [c.options[0].id], own: "Eine Katze schläft am Herd" },
      nothing: { own: "x" },
    },
    turned: { [t.outline!.dials[0].id]: "more", nothing: "less" },
  });
  assert.deepEqual(got.answers, {
    [a.id]: { picks: [a.options[1].id] },
    [c.id]: { own: "Eine Katze schläft am Herd" },
  });
  assert.deepEqual(got.turned, { [t.outline!.dials[0].id]: "more" });
  for (const bad of [null, 5, "x", { answers: { [a.id]: 7 } }])
    assert.deepEqual(heard(t, bad), t);
});

test("whoever asks knows what was played before, as a hint and never as a name", () => {
  const ready = talks.map(({ t }) => readyFor(t.idea, groundOf(t.findings!)));
  for (const [i, list] of ready.entries()) {
    assert.ok(list.length <= 14, talks[i].name);
    for (const does of list) assert.doesNotMatch(does, /^\w+\/\w+$/);
  }
  // Each idea gets its own, not one list for everybody. Where nothing is near, nothing is said.
  const some = ready.filter((r) => r.length).map((r) => r.join());
  assert.ok(some.length >= 7, String(some.length));
  assert.equal(new Set(some).size, some.length);
  // Every wish of a sentence is found, not only the loudest one.
  const nothing = { must: [], chance: [] } as unknown as Parameters<
    typeof readyFor
  >[1];
  for (const [idea, ...titles] of [
    [
      "Ein Detektivspiel, in dem man Hinweise sammelt, und es gibt mehrere Enden",
      "story/clues",
      "story/endings",
    ],
    [
      "Ein Café, in dem Gäste bestellen und Helfer arbeiten",
      "npc/guests",
      "npc/workers",
    ],
    [
      "Ride horses across the land and take photos of animals",
      "vehicle/ride",
      "camera/photos",
    ],
    [
      "We ride a roller coaster and found a clan",
      "vehicle/rails",
      "core/clans",
    ],
  ])
    for (const id of titles)
      assert.ok(
        readyFor(idea, nothing).some((line) =>
          line.startsWith(shelfOf().library.get(id)!.title + ":"),
        ),
        `${idea}: ${id}`,
      );
  process.env.RISEBRICK_LIBRARY = "off";
  try {
    assert.deepEqual(
      readyFor(talks[0].t.idea, groundOf(talks[0].t.findings!)),
      [],
    );
  } finally {
    delete process.env.RISEBRICK_LIBRARY;
  }
});
