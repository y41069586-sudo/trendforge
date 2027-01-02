// What the engine does with a conversation: whose words are kept as whose, when it
// asks, when it stops, and what a customer may refuse. The answers of the model are
// written by hand, so nothing here says how good its questions would be.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  agree,
  beginVision,
  criteriaOf,
  linesOf,
  reviewListening,
  shownOf,
  talking,
  tellVision,
  understandCustomer,
  wished,
  type Listening,
  type Vision,
} from "./vision.ts";

const ask = (id: string, text: string, more: object = {}) => ({
  id,
  ask: text,
  why: "It decides what one does all the time",
  own: "Something with a boat",
  options: [
    {
      id: "steal",
      label: "One steals it from the others",
      say: "One steals the light from the other players",
      changed: "Everybody looks behind them all the time",
    },
    {
      id: "share",
      label: "One carries it together",
      say: "All of them carry one light together",
      changed: "Whoever runs ahead stands in the dark",
    },
  ],
  ...more,
});
const heard = (
  words: string,
  force: "must" | "never" | "wish" = "must",
  id = "x" + words.length,
) => ({ id, what: words, force, words });
const listening = (o: Partial<Listening> = {}): Listening => ({
  heard: [],
  asides: [],
  against: [],
  imagines: "They see a small light in a large dark place and others near it",
  clear: true,
  because: "They said what one does and where",
  ask: [],
  ...o,
});
/** Says one entry of the script for every question to the model. */
const says = (script: unknown[]) => {
  const got: { agent: string; data: Record<string, unknown> }[] = [];
  return {
    got,
    ask: async (agent: string, data: unknown) => {
      got.push({ agent, data: data as Record<string, unknown> });
      const next = script.shift();
      if (!next) throw Error("The script is over");
      return structuredClone(next);
    },
  };
};
const keep = () => {};

test("a page of wishes is understood without a single question", async () => {
  const page =
    "You are a lighthouse keeper on a small island. At night ships come and you turn the lamp by hand. No shop and no pets. Up to four friends keep it together.";
  const v = beginVision(page);
  const { ask, got } = says([
    listening({
      heard: [
        heard("You are a lighthouse keeper on a small island"),
        heard("At night ships come and you turn the lamp by hand"),
        heard("No shop and no pets", "never"),
        heard("Up to four friends keep it together"),
      ],
    }),
  ]);
  const shown: unknown[] = [];
  const out = await understandCustomer(v, {
    ask,
    keep,
    show: async (r) => void shown.push(r),
  });
  assert.equal(shown.length, 0);
  assert.equal(got.length, 1);
  assert.deepEqual(out.words, [page]);
  assert.ok(out.items.every((i) => i.from === "said"));
  assert.deepEqual(
    criteriaOf(out).map((c) => c.what)[2],
    "Not in this game: No shop and no pets",
  );
});

test("a sentence leads to questions that follow from the last answer", async () => {
  const { ask: model, got } = says([
    listening({
      heard: [heard("A game about light")],
      clear: false,
      ask: [ask("whose", "Does the light belong to one or to all?")],
    }),
    listening({
      heard: [heard("It goes out when somebody lies", "must", "lies")],
      clear: false,
      ask: [ask("lie", "What happens to somebody who lied three times?")],
    }),
    listening({ clear: true }),
  ]);
  const rounds: ReturnType<typeof shownOf>[] = [];
  const v = await understandCustomer(beginVision("A game about light"), {
    ask: model,
    keep,
    show: async (r) => {
      rounds.push(r);
      return rounds.length === 1
        ? { answers: { whose: { own: "It goes out when somebody lies" } } }
        : { answers: { lie: { picks: ["surprise"] } } };
    },
  });
  // Every question comes with two ways out that no model has to think of.
  assert.deepEqual(
    rounds[0].questions[0].options.map((o) => o.id),
    ["steal", "share", "surprise", "other"],
  );
  assert.deepEqual(
    rounds.map((r) => r.questions.map((q) => q.id)),
    [["whose"], ["lie"]],
  );
  assert.match(
    JSON.stringify(got[1].data.talked),
    /It goes out when somebody lies/,
  );
  assert.deepEqual(v.ours, [
    { ask: "What happens to somebody who lied three times?", surprise: true },
  ]);
  assert.match(JSON.stringify(tellVision(v)), /\(surprise them\)/);
});

test("whoever leaves the questions to us is asked nothing more", async () => {
  const { ask: model } = says([
    listening({
      heard: [heard("A game about light")],
      clear: false,
      ask: [ask("whose", "Does the light belong to one or to all?")],
    }),
  ]);
  const v = await understandCustomer(beginVision("A game about light"), {
    ask: model,
    keep,
    show: async () => ({ answers: {} }),
  });
  assert.deepEqual(v.ours.length, 1);
  assert.equal(v.open.length, 0);
  assert.equal(v.items.length, 1);
});

test("nobody at the page: we go on and say what stayed open", async () => {
  const { ask: model } = says([
    listening({
      heard: [heard("A game about light")],
      clear: false,
      ask: [ask("whose", "Does the light belong to one or to all?")],
    }),
  ]);
  const v = await understandCustomer(beginVision("A game about light"), {
    ask: model,
    keep,
    show: async () => undefined,
  });
  assert.deepEqual([v.ours.length, v.open.length], [0, 1]);
  const { vision } = await agree(v, "plan", {
    ask: model,
    keep,
    revise: async (d) => d,
  });
  assert.equal(vision.approved, "away");
});

test("the answers of a model are not believed", () => {
  const v: Vision = {
    ...beginVision(
      "A calm game about bees. It must be very loud. No honey please.",
    ),
    asked: [ask("whose", "Does the light belong to one or to all?")],
    answers: { whose: { picks: ["steal"] } },
  };
  const all = [
    heard("A calm game about bees"),
    heard("It must be very loud"),
    heard("No honey please", "never"),
  ];
  const of = (l: Partial<Listening>, last = false) =>
    reviewListening(listening({ heard: all, ...l }), v, last);
  assert.deepEqual(of({}).findings, []);
  // Words they never wrote.
  assert.match(
    of({ heard: [...all, heard("They want flowers")] }).findings[0],
    /never wrote "They want flowers"/,
  );
  // After several tries the invention is left out and the work goes on.
  const late = of({ heard: [...all, heard("They want flowers")] }, true);
  assert.deepEqual(late.findings, []);
  assert.equal(late.value!.heard.length, 3);
  // A sentence nobody kept anything of.
  assert.match(
    of({ heard: all.slice(0, 2) }).findings[0],
    /nothing is kept of "No honey please\."/,
  );
  // Two wishes that fight and nobody says so to them.
  const against = [{ id: "loud", what: "Calm and very loud do not fit" }];
  assert.match(of({ against }).findings.join(), /against loud: ask about it/);
  assert.deepEqual(
    of({
      against: [{ ...against[0], settled: "Calm by day, loud in the hive" }],
    }).findings,
    [],
  );
  // The same question again, and one about what they do not want.
  const asks = (q: object) => of({ clear: false, ask: [q as never] }).findings;
  assert.match(
    asks(ask("again", "Does the light belong to one or to all?")).join(),
    /was asked already/,
  );
  const honey = ask("sweet", "What do the bees bring home at night?");
  honey.options[0].say = "The bees bring honey home for everybody";
  assert.match(asks(honey).join(), /said no to "honey" already/);
  assert.match(
    asks(ask("wann", "Was machen die Bienen in der Nacht?")).join(),
    /language of the customer \(English\)/,
  );
});

test("a single decision of ours can be refused, and it never becomes their wish", async () => {
  const concept = (id: string, what: string) => ({
    sentences: [
      "You carry a small light through a town that is asleep.",
      "Your friends stand in the dark when you run ahead.",
      "In the morning everybody sees what you did.",
    ],
    decided: [{ id, what, because: "So that one stays together" }],
    dials: [],
  });
  const { ask: model, got } = says([
    concept("clock", "A clock counts down until morning"),
    listening({ heard: [heard("no hurry at all", "never", "calm")] }),
    concept("rooster", "A rooster says when it is morning"),
  ]);
  const start: Vision = {
    ...beginVision("A game about light"),
    items: [
      {
        id: "light",
        what: "It is about light",
        force: "must",
        from: "said",
        words: "A game about light",
      },
    ],
  };
  let seen = 0;
  const { vision, direction } = await agree(start, "first", {
    ask: model,
    keep,
    show: async (r) => {
      seen++;
      assert.equal(r.points!.length, 1);
      return seen === 1
        ? { points: { clock: "no" }, say: "no hurry at all" }
        : {};
    },
    revise: async (d, v) => {
      assert.deepEqual(v.refused, ["A clock counts down until morning"]);
      return d + ", then calmer";
    },
  });
  assert.equal(direction, "first, then calmer");
  assert.match(JSON.stringify(got.at(-1)!.data), /first, then calmer/);
  assert.equal(vision.approved, "seen");
  // Shown and not objected to is still ours. Only a yes makes it theirs.
  const rooster = vision.items.find((i) => i.id === "rooster")!;
  assert.equal(rooster.from, "assumed");
  assert.doesNotMatch(linesOf(vision).join(), /rooster|clock/);
  assert.doesNotMatch(JSON.stringify(criteriaOf(vision)), /rooster/);
  const told = tellVision(vision) as unknown as Record<string, string[]>;
  assert.match(told.onlyOurAssumption.join(), /rooster/);
  assert.deepEqual(told.refused, ["A clock counts down until morning"]);
  assert.match(told.never.join(), /no hurry/);
  // Weeks later another wish joins, and nothing of before is lost.
  const later = wished(vision, "Make the town larger");
  assert.equal(later.words.length, 3);
  assert.equal(criteriaOf(later).length, 3);
});

test("the conversation ends, however much a model wants to know", async () => {
  let n = 0;
  const topics =
    "boats mirrors snow trains gardens clocks whales kites tunnels bells".split(
      " ",
    );
  const model = async (_: string, data: unknown) => {
    const none = /None/.test((data as { questions: string }).questions);
    return listening({
      heard: [heard("A game about light")],
      ...(none
        ? {}
        : {
            clear: false,
            ask: [ask("q" + n, `Where do the ${topics[n++]} come from?`)],
          }),
    });
  };
  const v = await understandCustomer(beginVision("A game about light"), {
    ask: model,
    keep,
    show: async (r) => ({
      answers: { [r.questions[0].id]: { picks: ["share"] } },
    }),
  });
  assert.equal(v.asked.length, talking.rounds);
  assert.ok(v.items.some((i) => i.from === "picked"));
});

test("compact planning limits interview rounds and preserves the choice", async (t) => {
  const prior = process.env;
  process.env = { ...prior, RISEBRICK_COMPACT_PLAN: "1" };
  t.after(() => { process.env = prior; });
  let rounds = 0;
  let calls = 0;
  const v = await understandCustomer(beginVision("A game about light"), {
    ask: async (_, data) => { calls++; return listening({
      heard: [heard("A game about light")],
      ...(/None/.test((data as {questions: string}).questions) ? {} :
        {clear:false, ask:[ask("light", "Who carries the lantern?")]}),
    }); },
    keep,
    show: async () => { rounds++; return { answers: { light: { picks: ["share"] } } }; },
  });
  assert.equal(rounds, 1);
  assert.equal(calls, 1);
  assert.ok(v.items.some(i => i.from === "picked"));
});
