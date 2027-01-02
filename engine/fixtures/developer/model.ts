/**
 * A script written by hand in place of a model, to try the whole way from the
 * order of a customer to the file without a bill. It proves the way, nothing
 * about how well a real model would decide. It has no memory of its own: what it
 * says next depends on the conversation it is sent, like with a real model.
 */
import { readFileSync } from "node:fs";
import type { Block, Model, Turn } from "../../src/llm.ts";
import { meant, minds, way } from "./minds.ts";

const code = (name: string) =>
  readFileSync(new URL(name + ".luau", import.meta.url), "utf8");
type Call = [name: string, input: unknown];
const write = (path: string, content: unknown): Call => [
  "write_file",
  {
    path,
    content: typeof content === "string" ? content : JSON.stringify(content),
  },
];
const creature = "Workspace/Works/Listener";
const wish = "It hunts whoever walks on connected metal, and nobody else";
type Step = Call[] | ((heard: string) => Call[]);
const build: Step[] = [
  [
    [
      "criteria",
      { add: [{ id: "feels", what: wish, from: "detects players" }] },
    ],
    [
      "plan",
      {
        vision: "One crosses a hall of metal without being felt.",
        tasks: [{ id: "hunter", what: "The creature that feels steps" }],
      },
    ],
  ],
  [
    // The same mistake twice, so that there is something to learn from.
    ["edit_file", { path: "game.json", old: "Never there", new: "x" }],
    ["edit_file", { path: "game.json", old: "Not there either", new: "x" }],
    [
      "edit_file",
      { path: "game.json", old: "Untitled", new: "It Feels Steps" },
    ],
    write("modules/shared/Plates.luau", code("Plates")),
    write("modules/client/TremorView.luau", code("TremorView")),
    write("modules/server/Listener.luau", code("Listener")),
    write("modules/server/Listener.json", {
      purpose: "A blind hunter that feels steps through connected metal",
      config: { fades: 0.2, forgets: 4, speed: 10 },
    }),
    write("scenarios/steps-on-metal-wake-it.json", {
      name: "steps on metal wake it",
      covers: "Listener",
      steps: [
        { do: "join", who: "Ann" },
        { do: "wait", seconds: 1 },
        { do: "go", who: "Ann", at: "Workspace/Works/P2" },
        { do: "wait", seconds: 0.4 },
        { do: "expect", at: creature, attribute: "Heard", value: "P2" },
      ],
    }),
    [
      "part",
      {
        id: "being-1",
        serves: "Everybody becomes silent because of it",
        usual: "It sees players and runs after them",
        ours: "It goes to where metal trembled and knows nothing of players",
        files: [
          "modules/server/Listener.luau",
          "modules/client/TremorView.luau",
        ],
      },
    ],
    ["check", { stage: "full", why: "the creature" }],
  ],
  [
    "heart",
    "first-seconds",
    "whole-look",
    "whole-size",
    "more-1",
    "more-2",
    "more-3",
    "more-4",
    "moment-1",
    "moment-2",
    "being-1",
    "place-1",
  ].map(
    (id): Call => [
      "judge_part",
      {
        id,
        steps: [
          { do: "join", who: "Ann" },
          { do: "go", who: "Ann", at: "Workspace/Works/P2" },
          { do: "wait", seconds: 1 },
          // What lives by how it moves is judged by how it moves.
          /^(being|first)/.test(id)
            ? { do: "film", seconds: 1, frames: 3 }
            : { do: "look" },
        ],
      },
    ],
  ),
  [
    ["test_players", { minutes: 1 }],
    ["trouble", {}],
    [
      "journey",
      {
        walked: way.beats.map(({ id }) => ({
          id,
          ...(id === "arrive"
            ? { by: "play", what: "One walks over the plates and it comes" }
            : { by: "scenario", what: "steps-on-metal-wake-it" }),
        })),
      },
    ],
    [
      "overlooked",
      {
        answer: [
          {
            id: "gap-1",
            state: "left",
            because: "The plates ring on after it",
          },
        ],
      },
    ],
    [
      "criteria",
      {
        prove: ["feels", "c-wish-1", "c-bell"].map((id) => ({
          id,
          by: "scenario",
          what: "steps-on-metal-wake-it",
        })),
      },
    ],
    [
      "plan",
      {
        tasks: [
          {
            id: "hunter",
            what: "The creature that feels steps",
            state: "done",
          },
        ],
      },
    ],
  ],
  (heard) => [
    meant(heard),
    ["finish", { summary: "It feels steps through connected metal." }],
  ],
];
const change: Step[] = [
  [
    [
      "criteria",
      { add: [{ id: "faster", what: "It is faster", from: "faster" }] },
    ],
    [
      "edit_file",
      { path: "modules/server/Listener.json", old: "10", new: "18" },
    ],
    ["check", { stage: "full", why: "faster, as the customer wants" }],
    [
      "criteria",
      {
        prove: [
          { id: "faster", by: "scenario", what: "steps-on-metal-wake-it" },
        ],
      },
    ],
    ["test_players", { minutes: 1 }],
    ["finish", { summary: "It is faster than it was before." }],
  ],
];

export default (): Model => ({
  name: "script",
  protocol: "messages",
  fixture: true,
  reserve: () => ({ tokens: 1000, usd: 0.01 }),
  async complete(text) {
    const { messages } = JSON.parse(text) as Turn;
    const first = String(messages[0].content);
    const bill = { input: 600, output: 100, usd: 0.005 };
    const thought = minds.answer(first);
    if (thought)
      return {
        text: thought,
        content: [{ type: "text", text: thought }],
        stop: "end_turn",
        ...bill,
      };
    if (first.startsWith('{"agent":"reviewer"')) {
      const { data } = JSON.parse(first) as {
        data: { criteria: { id: string }[] };
      };
      const answer = JSON.stringify({
        criteria: data.criteria.map(({ id }) => ({
          id,
          met: true,
          because: "The scenario shows it",
        })),
        fields: [
          {
            id: "first-minute",
            is: "holds",
            by: "play",
            sees: "A new player stands before the metal and walks on it",
          },
          {
            id: "moment-to-moment",
            is: "holds",
            by: "play",
            sees: "Every step on metal is answered by the listener",
          },
          {
            id: "threat",
            is: "holds",
            by: "test",
            sees: "It comes where the last step was felt",
          },
          {
            id: "ears",
            is: "unseen",
            by: "nothing",
            sees: "Nobody has listened to any of it",
          },
          {
            id: "taste",
            is: "unseen",
            by: "nothing",
            sees: "A script cannot say whether it is of one piece",
          },
        ],
        problems: [],
        good: [],
        ship: true,
      });
      return {
        text: answer,
        content: [{ type: "text", text: answer }],
        stop: "end_turn",
        ...bill,
      };
    }
    // Told that a step was interrupted, it does that step again.
    const lost = (m: (typeof messages)[number]) =>
      m.role === "user" &&
      JSON.stringify(m.content).includes("interrupted here");
    const at =
      messages.filter((m) => m.role === "assistant").length -
      messages.filter(lost).length;
    const script = first.includes('"laterWishes"') ? change : build;
    const step = script[at];
    const say =
      typeof step === "function"
        ? step(JSON.stringify(messages.at(-1)!.content))
        : step;
    if (!say) throw Error("The script is over");
    // Slow enough to be interrupted.
    await new Promise((r) => setTimeout(r, 400));
    const content: Block[] = say.map(([name, input], i) => ({
      type: "tool_use",
      id: `t${messages.length}-${i}`,
      name,
      input,
    }));
    return { text: "", content, stop: "tool_use", ...bill };
  },
});
