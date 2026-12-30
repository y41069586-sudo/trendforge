import assert from "node:assert/strict";
import { test } from "node:test";
import { studied } from "./brain.ts";
import { type Concept, conceptRequest, critiqueRequest } from "./concept.ts";
import { blueprintRequest, pointsOf } from "./blueprint.ts";
import { loadLibrary } from "./library.ts";
import {
  type Sense,
  type Walk,
  cardIndex,
  cardsFor,
  design,
  makeSense,
  mindFor,
  moments,
  playedAlike,
  reviewSense,
  reviewWalk,
  sameShape,
  senseRequest,
  walkRequest,
  walkThrough,
  withOurs,
} from "./mind.ts";
import { chosenOf } from "./session.ts";

const wish = { said: ["Make a game where I am a giant dog. No shop."] };
const long = (s: string) => s + ", said in a way somebody can picture";
const sense = (): Sense => ({
  fantasy: long("I am the biggest dog in town and the town is my toy"),
  said: [
    { words: "I am a giant dog", means: long("One is the dog, not its owner") },
    { words: "No shop", means: long("Nothing is sold in it") },
  ],
  expected: [
    {
      what: long("Cars and fences break when one runs into them"),
      because: long("Everybody pictures it when hearing giant"),
      sure: "everybody",
    },
    {
      what: long("One can bark and people run away"),
      because: long("It is the first thing a child tries"),
      sure: "everybody",
    },
    {
      what: long("Other dogs are around, each a player"),
      because: long("Servers hold many people"),
      sure: "likely",
    },
  ],
  body: {
    size: long("As high as a house of two floors, people reach the paw"),
    moves: long("Sets off late, cannot stop at once, slides round corners"),
    sees: long("From behind and above, over the roofs"),
    world: long("Wide streets, low houses, many things that tip over"),
    play: long("A wag of the tail sweeps the parked cars away"),
  },
  hands: [
    {
      does: long("Runs through a fence"),
      answer: long("Boards fly and the owner shouts"),
      again: long("The next garden has a pool"),
    },
    {
      does: long("Barks"),
      answer: long("Windows shake and people run"),
      again: long("It pushes light things ahead"),
    },
  ],
  against: long("The catchers come with nets when one makes too much noise"),
  mood: long("Silly and mighty at first, hunted and proud later"),
  acts: ["destroy", "hangout"],
  parts: ["physics-fun", "destruction", "leaderboard"],
  shapes: (["open-place", "rounds", "gather"] as const).map((shape) => ({
    shape,
    game: long("A town one romps in while the noise grows"),
    wins: long("The body is used all the time"),
    loses: long("It needs a reason to go on"),
  })),
  needs: [
    { card: "size", how: long("Doors, cars and people show how large one is") },
    { card: "break", how: long("Fences first, whole garages later") },
    { card: "others", how: long("Two dogs pull one bus between them") },
  ],
  leaves: [
    { card: "tale", because: long("A story would stop the romping") },
    { card: "collect", because: long("Rare dogs would be another game") },
  ],
  open: [],
  dull: long("A dog twice as large walks over a lawn and collects bones"),
});

test("a card says why, when and when not, and leads to real systems", () => {
  const library = loadLibrary();
  assert.equal(
    new Set(design.cards.map((c) => c.id)).size,
    design.cards.length,
  );
  for (const c of design.cards)
    for (const id of c.blocks) assert.ok(library.has(id), `${c.id}: ${id}`);
  // No card teaches with the name of a game.
  const all = JSON.stringify(design.cards);
  for (const g of studied())
    if (/^[A-Z]\w+ [A-Z]\w+/.test(g.title))
      assert.ok(!all.includes(g.title), g.title);
});
test("a wish is read with its consequences before anything is planned", () => {
  const good = reviewSense(sense(), wish);
  assert.deepEqual(good.findings, []);
  // Everything is offered with its reason, the model decides and no word list.
  const request = senseRequest(wish);
  assert.equal(request.cards.length, design.cards.length);
  assert.ok(cardIndex().every((c) => c.when && c.not));
});
test("a guess is never sold as a wish of the customer", () => {
  const s = sense();
  s.said.push({
    words: "with upgrades for my dog",
    means: long("The dog gets better"),
  });
  assert.match(
    reviewSense(s, wish).findings.join(),
    /is not what the customer wrote/,
  );
  const deaf = sense();
  deaf.said.pop();
  assert.match(reviewSense(deaf, wish).findings.join(), /shop/);
});
test("games to learn from are played alike, whatever they are about", () => {
  const near = playedAlike({
    acts: ["destroy"],
    parts: sense().parts,
  });
  assert.ok(near.length >= 3);
  for (const r of near) assert.ok(r.game.record.acts.includes("destroy"));
  // Not one kind alone: other kinds show other ways to use the same play.
  assert.ok(new Set(near.map((r) => r.game.kind)).size >= 2);
});
test("designers and critics work with the meaning, not with the words", () => {
  const request = conceptRequest(wish, { size: 3, sense: sense() });
  assert.equal(request.understood?.fantasy, sense().fantasy);
  assert.deepEqual(
    request.design?.cards.map((c) => c.id),
    ["size", "break", "others"],
  );
  assert.match(
    JSON.stringify(critiqueRequest(wish, [], undefined, sense())),
    /cannot stop at once/,
  );
  // Additions are not asked for here, they come from somebody else later.
  assert.ok(!("ours" in (request.schema.properties ?? {})));
});

const hit = new URL("../concepts/wurf-ei", import.meta.url).pathname;
const concept = (): Concept => chosenOf(hit, "1").concept;
const walk = (): Walk => ({
  moments: (Object.keys(moments) as (keyof typeof moments)[]).map((at) => ({
    at,
    sees: long("The hill and somebody who throws"),
    does: long("Throws an egg"),
    wants: long("To get further than the red line"),
    state: at === "together" ? "thin" : "alive",
  })),
  adds: [
    {
      what: long("Two who throw at the same time meet in the air and burst"),
      at: ["together"],
      card: "others",
      better: long("One waits for the other or aims at them"),
      without: long("I would not notice that others are there"),
      by: [],
    },
  ],
  stays: [],
  leaves: [
    {
      what: long("A daily chest"),
      because: long("It has nothing to do with it"),
    },
    { what: long("A crowd"), because: long("It would hide the hill") },
  ],
  needs: [
    { card: "others", how: long("Eggs meet in the air") },
    { card: "goal", how: long("The red line") },
    { card: "mastery", how: long("The moment of letting go") },
  ],
});
test("a hole in the game is closed or explained, never passed over", () => {
  const free = { said: ["Throw an egg"] };
  assert.deepEqual(reviewWalk(walk(), concept(), free).findings, []);
  const lazy = walk();
  lazy.adds = [];
  assert.match(
    reviewWalk(lazy, concept(), free).findings.join(),
    /together: it is thin and nothing is done about it/,
  );
  lazy.stays = [{ at: "together", because: long("One is alone on purpose") }];
  assert.deepEqual(reviewWalk(lazy, concept(), free).findings, []);
});
test("an addition never brings back what the customer ruled out", () => {
  const w = walk();
  w.adds[0].what = long("A shop sells golden eggs at the foot of the hill");
  assert.match(
    reviewWalk(w, concept(), {
      said: ["Throw an egg, no shop"],
    }).findings.join(),
    /ruled that out/,
  );
});
test("what the studio added is built and checked, and told apart from wishes", async () => {
  const asked: unknown[] = [];
  const { concept: whole } = await walkThrough({
    concept: concept(),
    said: ["Throw an egg"],
    ask: async (data) => {
      asked.push(data);
      return walk();
    },
    until: async (ask, check) => check(await ask()),
  });
  const points = pointsOf(whole);
  assert.match(points.ours1, /meet in the air/);
  assert.equal(Object.keys(pointsOf(concept())).includes("ours1"), false);
  assert.deepEqual(whole.wishes, concept().wishes);
  assert.equal(withOurs(concept(), { ...walk(), adds: [] }).ours, undefined);
  // Who plays it in their mind sees what stands there, not what was added.
  assert.ok(!("ours" in walkRequest(whole, wish).concept));
  // The one who plans it reads what such things need, with its place in this game.
  const plan = blueprintRequest(whole, ["Throw an egg"], [], {
    needs: walk().needs,
  }) as ReturnType<typeof blueprintRequest> & {
    mind?: { cards: { id: string; here: string }[] };
  };
  assert.deepEqual(
    plan.mind?.cards.map((c) => c.id),
    ["others", "goal", "mastery"],
  );
  assert.ok(plan.mind?.cards.every((c) => c.here && "ties" in c));
});
test("everybody gets the side of the knowledge they need", () => {
  const map = mindFor({ sense: sense() }, "map").mind!;
  assert.ok("body" in map && "look" in map.cards[0]);
  assert.ok(!("ties" in map.cards[0]));
  assert.deepEqual(mindFor({}, "lead"), {});
  assert.equal(cardsFor([{ card: "size", how: "x" }])[0].here, "x");
});
test("three journeys on rails are no choice", () => {
  const story = { shape: "story" } as never;
  assert.equal(sameShape([story, story, story]).length, 1);
  assert.deepEqual(sameShape([story, story, { shape: "run" } as never]), []);
});
test("a wish nobody could read stays as it is, and says so", async () => {
  const { sense: none, refused } = await makeSense(
    wish,
    async () => ({}),
    undefined,
    2,
  );
  assert.equal(none, undefined);
  assert.equal(refused.length, 2);
});
