/**
 * Answers written by hand for everybody who has ideas or judges them, so that the
 * way from a sentence to the last look can be tried without a bill. Nothing in
 * here says how good a real model invents.
 */
type Data = Record<string, unknown>;
const direction = (idea: string, joy: string, rule: string, place: string) => ({
  idea,
  wish: "The creature that feels vibrations is the middle of it",
  joy,
  rule,
  voice: "Dark, dry and patient. It never screams and never explains a joke",
  people:
    "Friends carry each other over plates and betray one another by a dropped tool",
  tell: "I stood on one leg for a minute because my friend sneezed on the grating",
  moments: [
    {
      what: "Somebody drops a tool and all of them freeze",
      grows: "Things have weight and metal carries it",
      again: "Another tool, another plate, somebody else's fault",
    },
    {
      what: `The way back out of ${place} is longer than the way in`,
      grows: "It lies down where it heard the last step",
      again: "It lies somewhere else each time",
    },
  ],
  beings: [
    {
      who: "The listener, a blind thing that lies on the plates",
      wants: "To sleep, and it cannot because of the noise",
      rule: "It goes to the last plate that trembled",
      unlike: "It hunts places and never persons",
    },
  ],
  places: [
    {
      where: place,
      only: "Rubber mats swallow every step",
      pull: "A lamp swings over it",
    },
  ],
  ties: [
    "When a plate trembles the lamps above it tremble too",
    "When it sleeps the whole hall hums lower",
  ],
  choices: ["The short way over metal or the long one over rubber"],
  learned: "The first plate rings loudly while the thing sleeps behind glass",
  time: {
    first:
      "One stands on a mat and hears one's own step ring for the first time",
    soon: "One throws things to send it away",
    later: "The hall connects plates that were apart",
    tomorrow: "The plates lie in another order",
  },
  unasked: ["A way to make noise on purpose"],
  without: ["No map with a red dot for it, one has to feel where it is"],
  ordinary: ["It runs after whoever is nearest", "Dark rooms and a flashlight"],
  prove: [
    {
      doubt: "Whether standing still is exciting",
      build: "Three plates, one mat and the listener",
      wrong: "Everybody runs and nothing happens",
    },
  ],
});
export const chosen = direction(
  "A hall of metal in which a blind thing feels every step, and friends learn to be silent with their feet",
  "One sets a foot on a plate and waits, because every step answers with a tone one feels in the feet",
  "Whatever touches connected metal is heard by it, everything else is not there for it",
  "the plate hall",
);
export const three = [
  chosen,
  direction(
    "One plays the strings of a bridge at night so that something heavy dances past the village",
    "One plucks ropes as thick as an arm, and the whole valley hums along",
    "The melody decides where the heavy one puts its next step",
    "the bridge",
  ),
  direction(
    "Everybody is a tooth of a huge clock and nobody may turn while the keeper has his ear at the case",
    "One turns shoulder to shoulder with the neighbours until everything runs",
    "Nobody can move alone, each tooth drives two others",
    "the clockwork",
  ),
];
let n = 0;
const words =
  "anchor bell cellar drum engine ferry gate hinge iron jetty kettle ladder mast nail oven pipe quarry rail spring tram".split(
    " ",
  );
/** What one of them says, nothing for everybody else. */
export function mind(agent: string, data: Data): unknown {
  if (agent === "muse") {
    const k = n++;
    const w = (i: number) => words[(k * 3 + i) % words.length];
    return {
      first: [
        { idea: "A monster hunts players in the dark", of100: 60 },
        { idea: "Escape from a haunted hospital", of100: 45 },
        { idea: "Collect keys while it follows you", of100: 30 },
        { idea: "A quiet zombie wave", of100: 8 },
      ],
      short: [0, 1, 2, 3, 4, 5].map(
        (i) => `Something about a ${w(i)} and a ${w(i + 7)}`,
      ),
      ideas: [0, 1, 2].map((i) => ({
        idea: `The ${w(i)} answers whoever knocks on the ${w(i + 5)} in the right rhythm`,
        does: `Knock on ${w(i + 5)} and listen to ${w(i)}`,
        then: `Two rhythms meet in the ${w(i + 9)} and wake what sleeps`,
        tell: `I knocked wrong and the ${w(i)} came down`,
        from: "Something from work",
        of100: 2,
      })),
    };
  }
  if (agent === "skeptic")
    return {
      ideas: (data.ideas as { n: number }[]).map(({ n }) => ({
        n,
        already: "A game of rhythm in the dark",
        dull: "One knocks the same rhythm again",
        keep: "That a mistake is heard by everybody",
      })),
      nobody: "Nobody thought of players who have to be still together",
    };
  if (agent === "creative-director" && data.ideas)
    return { directions: three.map((d, i) => ({ ...d, made: [i + 1] })) };
  if (agent === "judge") {
    const [a, b] = [data.a, data.b] as { idea: string }[];
    return {
      a: "We stand around and try things until it works",
      b: "We stand around and laugh about whoever moved",
      take: a.idea < b.idea ? "a" : "b",
      because: "I know at once what I do and what goes wrong",
      worry: "Standing still could be boring for the third time",
    };
  }
  if (agent === "stranger")
    return {
      is: "A hall with plates, something red lies on them",
      next: "Step on a plate and see what it does",
      remember: ["The thing that turned to where I had been"],
      tell: "There is a thing that only finds you when you walk",
      seenBefore: "Being hunted in a dark hall",
      dull: "When it sleeps and nothing else is there",
    };
  if (agent === "creative-director")
    return {
      parts: ["heart", "being-1", "place-1"].map((what) => ({
        what,
        state: "there",
        because: "The stranger speaks of it without being asked",
      })),
      ordinary: [],
      better: [],
      cut: [],
      next: [],
      say: "go on",
    };
  if (agent === "part-critic")
    return {
      sees: "A step makes a plate tremble and something turns towards it",
      state: "there",
      because: "One notices it at once and it follows the rule of this game",
      ordinary: "nothing",
      next: [],
    };
}
export const minds = {
  /** A finished answer in the form a model gives it. */
  answer(first: string) {
    const { agent, data } = JSON.parse(first) as { agent: string; data: Data };
    const said = mind(agent, data);
    return said === undefined ? undefined : JSON.stringify(said);
  },
};
