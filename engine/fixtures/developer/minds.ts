/**
 * Answers written by hand for everybody who has ideas or judges them, so that the
 * way from a sentence to the last look can be tried without a bill. Nothing in
 * here says how good a real model invents.
 */
import { mishaps } from "../../src/journey.ts";

type Data = Record<string, unknown>;
const direction = (idea: string, joy: string, rule: string, place: string) => ({
  idea,
  wish: "The creature that feels vibrations is the middle of it",
  joy,
  rule,
  voice: "Dark, dry and patient. It never screams and never explains a joke",
  people:
    "Friends carry each other over plates and betray one another by a dropped tool",
  look: {
    form: "Heavy plates on thin legs, everything hangs or rests on something",
    surface: "Rolled steel, worn bright where people walked, rust at the seams",
    light: "Lamps on long cables, they tremble with the plates under them",
    colours:
      "Cold greys, one warm yellow that always means metal carries sound",
    scale: "A plate is four steps wide, the listener is as long as six of them",
    never: "Neon strips and clean white walls",
  },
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
  size: "About four hundred studs from the door to the far end, a minute on foot, so that steps are heard long before anything is seen.",
  amount: [
    { what: "A hall where every floor plate rings differently", when: "the second round" },
    { what: "Pipes overhead that carry a sound to another room", when: "after five minutes" },
    { what: "A creature that learns which plates are avoided", when: "the third round" },
    { what: "A deeper floor under water where nothing rings", when: "after half an hour" },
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
const beat = (
  id: string,
  name: string,
  to: [string, string][],
  parts: string[] = [],
) => ({
  id,
  name,
  sees: `The hall with its plates while this happens: ${name}`,
  understands: "Metal rings when one steps on it, rubber does not",
  wants: "To get further without being felt",
  does: "Sets one foot after the other and stops to listen",
  answer: "The plate sings and the lamp above it trembles",
  goes: to.map(([when, to]) => ({ when, to })),
  how: "One walks there, nothing is cut",
  new: "One more thing the plates can do",
  parts,
});
export const way = {
  start: "arrive",
  opening: {
    what: "One stands on a rubber mat in the hall at once",
    because: "The first step has to ring for the first time",
    not: "No menu and no lobby, there is nothing to choose yet",
  },
  story: {
    what: "Bent plates and dropped tools show who worked here",
    because: "Whoever walks slowly has time to look",
    not: "No texts and no voices, reading would stop the feet",
  },
  end: {
    what: "Whoever is out rings the bell, the plates are laid anew",
    because: "The way back uses everything one has learned",
    not: "No last picture, the next round is the reward",
  },
  round: {
    won: "return",
    lost: "caught",
    again: "cross",
    because: "The plates lie differently every time",
  },
  beats: [
    beat(
      "arrive",
      "The first step rings",
      [["one walks on", "cross"]],
      ["first-seconds"],
    ),
    beat(
      "cross",
      "It feels a step",
      [
        ["one is still", "return"],
        ["one runs", "caught"],
      ],
      ["being-1", "moment-1", "place-1"],
    ),
    beat("caught", "It has got somebody", [["one is back", "arrive"]]),
    beat(
      "return",
      "The way back out",
      [["the bell rings", "arrive"]],
      ["moment-2", "more-1", "more-2", "more-3", "more-4"],
    ),
  ],
  mishaps: Object.keys(mishaps).map((what) => ({
    what,
    happens: "One stands on the mat again, sees the hall and hears why",
    to: "arrive",
  })),
};
/** Says of everything the disturbances only want looked at that it is on purpose. */
export const meant = (heard: string): [string, unknown] => [
  "trouble",
  {
    meant: [
      ...new Set(
        [
          ...heard.matchAll(
            /(?:trouble, |"id":\s*"|\\"id\\":\s*\\")((?:dies|falls|together|late|leaves|uses|cut|alone|full|cheats|long)-[0-9a-f]{6})/g,
          ),
        ].map((m) => m[1]),
      ),
    ].map((id) => ({
      id,
      because: "One wakes on the mat and knows it from the first time",
    })),
  },
];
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
  if (agent === "listener") {
    const said = data.customer as string[];
    const schema = data.schema as { properties: Record<string, unknown> };
    if (schema.properties.sentences)
      return {
        sentences: [
          "You walk through a hall of metal in which every step rings.",
          "Something blind lies in there and feels where you step.",
          "With your friends you learn to be silent with your feet.",
        ],
        decided: [
          {
            id: "bell",
            what: "Whoever gets out rings a bell and the plates are laid anew",
            because: "So the same hall is different every time",
          },
        ],
        dials: [],
      };
    return {
      heard: said.map((words, i) => ({
        id: `wish-${i + 1}`,
        what: words.slice(0, 280),
        force: "must",
        words: words.slice(0, 600),
      })),
      imagines: "They see something that finds players by what they do",
      clear: true,
      because: "They said what the creature is and what it feels",
    };
  }
  if (agent === "journey-designer") return way;
  if (agent === "walker")
    return {
      told: "I stand on a mat and hear my own step. I stop, because something turned its head over there.",
      holes: [],
      best: "That I understood it without reading a word",
    };
  if (agent === "producer")
    return {
      missing: "Everything hangs on whether one hears what one's own feet do",
      ask: [
        {
          id: "ears",
          who: "the sound designer",
          about: "How does a plate sound?",
        },
        {
          id: "waiting",
          who: "whoever looks at the waits",
          about: "What does one do after being caught?",
        },
        {
          who: "somebody who worked in a steel mill",
          about: "How did they walk there at night?",
        },
      ],
    };
  if (agent === "specialist")
    return {
      found: data.visit
        ? []
        : [
            {
              what: "Nobody says what one hears between two steps",
              moment: "When one stands still for the first time",
              without: "One thinks the game has stopped",
              do: "The hall hums, and lower while it sleeps",
              why: "unfinished",
            },
          ],
    };
  if (agent === "creative-director" && data.found) {
    const [first, ...rest] = data.found as { n: number }[];
    const { n, ...one } = first;
    return {
      keep: [{ ...one, of: [n], because: "Silence is half of this game" }],
      leave: rest.map(({ n }) => ({
        n,
        because: "It is the same thing again",
      })),
    };
  }
  if (agent === "creative-director" && data.theySaidNow) return data.direction;
  if (agent === "learner")
    return {
      lessons: [
        {
          from: [1],
          cause: "noticing",
          when: "The game runs without an error and still nothing tells a player what just happened to them",
          did: "Play every bad moment yourself before the first review and give it a sound and a word",
          early:
            "Ask after each new danger what one sees in the second after it",
        },
      ],
    };
  if (agent === "advocate")
    return {
      sees: "A hall in which something finds me by my steps",
      items: (data.points as { id: string }[]).map(({ id }) => ({
        id,
        state: "there",
        because: "The scenario shows it",
      })),
      against: [],
      theirs: true,
      because: "It feels the metal and not the player, as they said",
      next: [],
    };
  if (agent === "creative-director" && data.beginnings)
    return {
      everybodySays: [
        "A monster chases you through a dark house",
        "Collect keys and run to the exit",
        "Hide in lockers until it is gone",
        "Survive five nights with a flashlight",
      ],
      ideas: [0, 1, 2, 3, 4].map((i) => ({
        idea: `${three[i % 3].idea} ${i}`,
        dull: "Once everybody knows where to stand",
      })),
      direction: three[0],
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
