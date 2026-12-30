import assert from "node:assert/strict";
import test from "node:test";
import { until } from "./blueprint.ts";
import {
  reviewBuilders,
  reviewCards,
  reviewFrame,
  reviewShorter,
  shorten,
  unbuilt,
  writeSteps,
  type Card,
  type Frame,
} from "./steps.ts";

const frame: Frame = {
  story: true,
  question: "Who still winds the clock in the empty lighthouse every night?",
  answer:
    "The keeper never left: she winds the clock from inside the lamp, because the ship of her brother has not come home.",
  again:
    "Whoever put the lamp out first saw the ship sink, and wants to bring it home next time.",
};
const good: Card[] = [
  {
    name: "Landing",
    task: "Pull the boat ashore, the clock up there is ticking.",
    link: "start",
    reason:
      "The clock in the empty lighthouse ticks, and nobody has lived here for years.",
    verb: "pull",
    thing: "boat",
    hands:
      "Both hands grip the wet rope at the bow and pull it over the shingle",
    place: "Beach",
    where:
      "Forty studs of shingle under a cliff, a boathouse without a door, nets that nobody mends",
    way: "The only lit window hangs right above the stairs cut into the cliff",
    light: "Grey dawn over the water, a warm square high up",
    body: "The figure leans back, the feet slip, the boat follows in jerks",
    camera: "Over the shoulder, the first second belongs to the window above",
    sound: {
      before: "Surf and, far up, a slow ticking",
      during: "Shingle grinding under the keel",
      after: "The ticking stops for one beat",
    },
    answer: "The boat lies dry and the window above goes dark for a moment",
    play: "Pull with the wave and it is light, pull against it and the rope burns the hands",
    ahead: {
      beyond: "Somebody lets the rope go to run up to the window at once",
      sign: "The keel scrapes backwards and the rope snakes over the stones",
      then: "The next wave lifts the boat off, it drifts and knocks against the pier",
      back: "Whoever grabs the end of the rope within some seconds has it again",
    },
    fails: "If one lets go the wave takes the boat back three studs",
    second: "Pushes at the stern, then it takes half the time",
    alone: "One person pulls longer, the wave is weaker then",
    fresh: "It is the beginning: wind, cold and nobody there",
    without: "Nobody would know that something up there reacts to them",
  },
  {
    name: "Door",
    task: "Someone stopped the clock. Lift the bar off the door.",
    link: "therefore",
    from: "Landing",
    reason: "The window went dark when the boat came, so somebody is inside",
    verb: "lift",
    thing: "iron bar",
    hands: "Fingers under the rusty bar, one shove upwards out of its hooks",
    place: "Tower",
    where:
      "A round room of twenty studs, oilskins on hooks, one plate still wet",
    way: "Wet footprints lead from the sill to the stairs",
    light: "A single candle on the first landing, burnt down by half",
    body: "The knees push, the bar tips over the shoulder and drops hard",
    camera: "First person from the threshold on, it stays with the player",
    sound: {
      before: "Steps overhead that stop with one's own",
      during: "Iron scraping out of its hook",
      after: "The bar rings on stone, the whole tower answers",
    },
    answer: "The door swings in and the candle goes out in the draught",
    play: "Quick and loud, or slowly past the second hook without a sound",
    ahead: {
      beyond: "Somebody throws the bar down the steps to be rid of it",
      sign: "It slides out of the hand and rolls towards the edge first",
      then: "It clangs from step to step and splits the lowest one in two",
      back: "A foot on it stops the rolling, put down gently it stays silent",
    },
    fails: "Drop it and gulls scream, upstairs somebody bolts the hatch",
    second: "Holds the door against the wind so the candle survives",
    alone: "A stone under the door does what a friend would",
    fresh:
      "From open sky into a narrow stairwell, the first thing somebody left",
    without: "The clock would stay a sound without a person behind it",
  },
  {
    name: "Lamp",
    task: "Wind the clock: her brother's ship needs the light.",
    link: "but",
    from: "Door",
    reason:
      "The keeper is not hiding from the visitor, she cannot leave the lamp while the ship is out",
    verb: "turn",
    thing: "crank",
    hands:
      "One hand on the worn crank, a full turn with every wave of the light",
    place: "LampRoom",
    where:
      "Glass all around, the lens taller than two people, letters on the floor",
    way: "The beam sweeps through the hatch and across the steps",
    light: "Blinding for a second, then black sea until it returns",
    body: "The shoulder works, the crank fights back when the wind hits the glass",
    camera: "Scene of four seconds as the ship appears, then back in the hands",
    sound: {
      before: "The clock runs down, slower and slower",
      during: "A ratchet, tooth by tooth",
      after: "A ship's horn from the dark",
    },
    answer: "The ship turns into the beam and passes the rocks, she lets go",
    play: "The beam goes where one turns: to the ship or to the rocks, never both",
    ahead: {
      beyond: "Somebody cranks as fast as they can to help the ship sooner",
      sign: "The gears howl and the lens begins to tremble in its ring",
      then: "The chain jumps off and the beam swings around wildly over the sea",
      back: "Slow down when it howls, or lift the chain back onto its wheel",
    },
    fails: "The light stands still and the hull hits, next night begins",
    second: "Reads the letters aloud and calls out the rocks",
    alone: "The rocks glint when the beam passes, that is enough",
    fresh: "For the first time one gives light instead of following it",
    without: "Nobody would learn who winds the clock and why",
  },
];
const copy = () => structuredClone(good);
const say = (steps: Card[]) =>
  reviewCards({ steps }, frame).findings.join("\n");

test("a plan that hangs together passes", () => {
  assert.deepEqual(reviewFrame(frame).findings, []);
  assert.equal(say(copy()), "");
});

test("a bad plan comes back and every refusal names its reason", () => {
  const cases: [(s: Card[]) => void, RegExp][] = [
    [
      (s) => (s[1].body = "Passende Animation beim Öffnen der Tür"),
      /Door: body is empty: "Passende Animation"/,
    ],
    [
      (s) => (s[1].sound.during = "atmospheric sound"),
      /sound\.during is empty/,
    ],
    [(s) => (s[2].light = s[1].light), /Lamp: light says the same as in Door/],
    [(s) => (s[1].from = undefined), /Door: it only comes "and then"/],
    [(s) => (s[2].from = "Landing"), /Door: nothing follows from it/],
    [(s) => (s[1].task = "Find 3 fuses in the dark"), /asks for 3 of a kind/],
    [
      (s) => (s[1].task = "Finde drei alte Sicherungen"),
      /asks for 3 of a kind/,
    ],
    [
      (s) => (s[1].task = "Find 3 fuses in the dark"),
      /darkness the difficulty[\s\S]*does not say where[\s\S]*does not notice the iron bar/,
    ],
    [
      (s) => (s[1].task = "Suche die Eisenstange im Dunkeln"),
      /darkness the difficulty[\s\S]*does not say where/,
    ],
    [(s) => (s[1].verb = "pull"), /the hands do the same as in Landing/],
    [
      (s) => (s[1].play = "One holds the key down until the bar is full"),
      /no play\. Say what one decides/,
    ],
    [(s) => (s[1].ahead.then = s[1].fails), /this is what happens anyway/],
    [
      (s) => (s[1].ahead.sign = s[1].ahead.then),
      /Whoever is not warned feels cheated/,
    ],
    [
      (s) => (s[1].answer = "A text says that the door is open now"),
      /only says or writes it/,
    ],
    [
      (s) => (s[1].way = "A message tells the player to climb the stairs"),
      /a text is no guidance/,
    ],
    [
      (s) => (
        (s[2].task = "Go home."),
        (s[2].reason = "It is late and everybody is tired"),
        (s[2].answer = "The screen fades to black slowly"),
        (s[2].without = "The game would have no last scene")
      ),
      /last step does not answer the question/,
    ],
  ];
  for (const [spoil, why] of cases) {
    const steps = copy();
    spoil(steps);
    assert.match(say(steps), why);
  }
  const each = copy();
  // With a room, and with something that shows them from the entrance.
  each[1].task = "Find the 3 fuses in the keeper's kitchen";
  each[1].light = "The radio glows green, beside it smoke rises from a fuse";
  each[1].each = [
    "The burnt one in the kitchen, it smells and shows what happened",
    "The spare in the coat of the keeper, she still wears it",
    "The one inside the radio, taking it silences the only voice",
  ];
  assert.equal(
    say(each),
    "",
    "three things with a reason of their own are fine",
  );
  assert.match(
    reviewFrame({
      ...frame,
      again: "There is a daily login gift waiting",
    }).findings.join(),
    /daily gift/,
  );
});

test("tasks come from what is fun in real games, not from the air", async () => {
  const asked: any[] = [];
  const found = [{ does: "Carry loot past a sleeping owner" }];
  const tasks = [
    {
      seen: "Carry loot past a sleeping owner",
      works: "More loot is more money and more noise at once",
      ours: "Pull the boat with the wave, or fast and loud against it",
    },
    {
      seen: "Pick a lock while a friend keeps watch",
      works: "Two people need each other and only one sees the danger",
      ours: "One lifts the bar, the other shields the candle from the wind",
    },
    {
      seen: "Decide who may enter the lift",
      works: "One has seconds to judge and lives with the mistake",
      ours: "Turn the light to the ship or to the rocks in front of it",
    },
  ];
  let first = true;
  await writeSteps({
    concept: {} as never,
    said: ["A lighthouse"],
    found,
    ask: (async (role: string, data: any) => {
      asked.push(data);
      if (role === "listener")
        return {
          sentences: [
            "Somebody lands.",
            "They open a door.",
            "They turn a lamp.",
          ],
          question: "Who is up there?",
          answer: "Somebody who waits for a ship",
          lost: [],
        };
      if (role === "judge") return { same: true, differs: [] };
      if (data.frame) return { steps: good };
      if (!first) return { ...frame, tasks };
      first = false;
      return frame;
    }) as never,
    until,
  });
  assert.deepEqual(asked[0].found, found);
  assert.match(asked[1].findings.join(), /at least three of their tasks/);
  assert.match(
    reviewFrame({
      ...frame,
      tasks: [{ ...tasks[0], ours: tasks[0].seen }],
    }).findings.join(),
    /Take over the reason, not the task/,
  );
});

test("somebody who reads only the tasks has to understand the game", async () => {
  const heard: unknown[] = [];
  let round = 0;
  const ask = async (role: string, data: any) => {
    if (role === "listener") {
      heard.push(data);
      return {
        sentences: [
          "Somebody lands at a tower.",
          "They open the door.",
          "They wind a clock.",
        ],
        question: "Who is up there?",
        answer: "Somebody who waits for a ship",
        lost: [],
      };
    }
    if (role === "judge")
      return round++
        ? { same: true, differs: [] }
        : {
            same: false,
            differs: ["Nobody learns that the ship matters, task Lamp"],
          };
    if (!data.frame) return frame;
    if (data.findings)
      assert.match(data.findings.join(), /understood another game.*Lamp/);
    return { steps: good };
  };
  const made = await writeSteps({
    concept: {} as never,
    said: ["A lighthouse"],
    ask: ask as never,
    until,
  });
  assert.equal(heard.length, 2);
  // Nothing but the tasks: no reason, no place, no question.
  assert.deepEqual(Object.keys(heard[0] as object).sort(), [
    "schema",
    "task",
    "tasks",
  ]);
  assert.ok(!JSON.stringify((heard[0] as any).tasks).includes("keeper"));
  assert.equal(made.steps.length, 3);
});

test("a card nobody builds keeps the game from being finished", () => {
  const b = {
    systems: [{ id: "story/chapters", config: {}, serves: [] }],
    use: [],
    missing: [],
    ground: { from: "own", draw: "Beach, Tower and LampRoom", serves: [] },
    steps: [
      { step: "Landing", by: ["story/chapters"] },
      { step: "Door", by: ["world/doors"] },
    ],
  } as any;
  const planned = reviewBuilders(b, good).join("\n");
  assert.match(planned, /nobody builds Lamp/);
  assert.match(planned, /Door: this blueprint has no world\/doors/);
  const spec = {
    systems: [{ id: "story/chapters" }],
    custom: [],
    world: { rooms: [{ id: "Beach" }] },
  } as any;
  const gone = unbuilt(spec, b, good).join("\n");
  assert.match(gone, /Lamp is not built/);
  assert.match(gone, /Door depends on world\/doors/);
  assert.match(gone, /Door happens in Tower/);
  assert.doesNotMatch(gone, /Landing/);
});

test("out of time the game gets smaller, never half done", async () => {
  // A step in the middle nobody managed to build.
  const cellar: Card = {
    ...structuredClone(good[1]),
    name: "Cellar",
    task: "The bar was wet. Follow the drops down to the pump.",
    from: "Door",
    verb: "follow",
    thing: "drops of water",
  };
  const before = [good[0], good[1], cellar, good[2]];
  const says = (steps: Card[]) =>
    reviewShorter({ steps }, frame, before, ["Cellar"]).findings.join("\n");
  assert.match(says(before), /Cellar: this one was not built, leave it out/);
  assert.match(
    says([good[0], good[1], { ...good[2], name: "Attic" }]),
    /Attic: this is a new card/,
  );
  let asked = 0;
  const made = await shorten({
    concept: {} as never,
    steps: { frame, steps: before },
    lost: ["Cellar"],
    ask: (async (_: string, data: { findings?: string[] }) => {
      asked++;
      return { steps: data.findings ? good : before };
    }) as never,
    until,
  });
  assert.equal(asked, 2);
  assert.deepEqual(
    made.steps.map((s) => s.name),
    ["Landing", "Door", "Lamp"],
  );
});
