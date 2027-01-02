// The model in this file is a script written by hand. It proves what the runtime
// does with the decisions of a model: that a mechanic no system of the library
// knows is written, run, seen, repaired, judged and delivered. It proves nothing
// about how good the decisions of a real model are.
import { workbench } from "./workbench.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { develop } from "./developer.ts";
import type { Block, Message, Model, Turn } from "./llm.ts";
import { meter } from "./meter.ts";
import { filesOf, Project, specOf } from "./project.ts";
import { compileWith } from "./invent.ts";
import { chosen, meant, mind, way } from "../fixtures/developer/minds.ts";

const code = (name: string) =>
  readFileSync(
    new URL(`../fixtures/developer/${name}.luau`, import.meta.url),
    "utf8",
  );
type Call = [name: string, input: unknown];
/** What the last results said. */
const heard = (messages: Message[]) => {
  const last = messages.at(-1)!.content;
  return typeof last === "string"
    ? last
    : (last as { content?: unknown }[])
        .map((b) =>
          typeof b.content === "string" ? b.content : JSON.stringify(b.content),
        )
        .join("\n");
};
type Say = Call[] | string | ((heard: string) => Call[] | string);
type Asked = { agent: string; turn: Turn };
/** A model that says what stands in the script, one entry a turn. */
function scripted(
  script: Say[],
  review: () => unknown,
  dies?: number,
  /** Says something else than the usual answers, for one of the other minds. */
  other: (agent: string, data: Record<string, unknown>) => unknown = () =>
    undefined,
) {
  const asked: Asked[] = [];
  let at = 0;
  let ids = 0;
  const model: Model = {
    name: "script",
    protocol: "messages",
    fixture: true,
    reserve: () => ({ tokens: 1000, usd: 0.01 }),
    async complete(text) {
      const turn = JSON.parse(text) as Turn;
      const agent = /"agent":"([\w-]+)"/.exec(
        String(turn.messages[0].content),
      )![1];
      asked.push({ agent, turn });
      const bill = { input: 600, output: 100, usd: 0.005, cacheRead: 500 };
      const others =
        agent === "developer"
          ? undefined
          : (JSON.parse(String(turn.messages[0].content)) as {
              data: Record<string, unknown>;
            });
      const answer =
        others && (other(agent, others.data) ?? mind(agent, others.data));
      if (others) {
        const text = JSON.stringify(answer ?? review());
        return {
          text,
          content: [{ type: "text", text }],
          stop: "end_turn",
          ...bill,
        };
      }
      if (at === dies) {
        at++;
        throw Error("The machine lost its power");
      }
      const next = script[at++];
      if (next === undefined) throw Error("The script is over");
      let say: Call[] | string;
      try {
        say = typeof next === "function" ? next(heard(turn.messages)) : next;
      } catch (error) {
        // The meter hides why a model failed, a test wants to know.
        console.error(error);
        throw error;
      }
      const thought = {
        type: "thinking" as const,
        thinking: "",
        signature: "s" + at,
      };
      const content: Block[] =
        typeof say === "string"
          ? [thought, { type: "text", text: say }]
          : [
              thought,
              ...say.map(([name, input]) => ({
                type: "tool_use" as const,
                id: "t" + ++ids,
                name,
                input,
              })),
            ];
      return {
        text: typeof say === "string" ? say : "",
        content,
        stop: typeof say === "string" ? "end_turn" : "tool_use",
        ...bill,
      };
    },
  };
  return { model, asked };
}
const limitsFor = (model: Model, dir: string) =>
  meter(model, {
    dir,
    skills: join(dir, "skills"),
    budgetUsd: 1,
    maxTokens: 100_000,
    minutes: 10,
  });
const fresh = () => mkdtempSync(join(tmpdir(), "developer-"));

const files: Call[] = [
  [
    "write_file",
    { path: "modules/shared/Plates.luau", content: code("Plates") },
  ],
  [
    "write_file",
    { path: "modules/client/TremorView.luau", content: code("TremorView") },
  ],
  [
    "write_file",
    {
      path: "modules/server/Listener.json",
      content: JSON.stringify({
        purpose: "A blind hunter that feels steps through connected metal",
        config: { fades: 0.2, forgets: 4, speed: 10 },
      }),
    },
  ],
];
const scenario = (name: string, steps: unknown[]) =>
  [
    "write_file",
    {
      path: `scenarios/${name}.json`,
      content: JSON.stringify({
        name: name.replaceAll("-", " "),
        covers: "Listener",
        steps: [
          { do: "join", who: "Ann" },
          { do: "wait", seconds: 1 },
          ...steps,
        ],
      }),
    },
  ] satisfies Call;
const at = "Workspace/Works/Listener";
const parts = [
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
];
const judged = (id: string): Call => [
  "judge_part",
  {
    id,
    steps: [
      { do: "join", who: "Ann" },
      { do: "go", who: "Ann", at: "Workspace/Works/P2" },
      { do: "wait", seconds: 1 },
      // A being and how it all begins are judged by how they move, one picture is refused.
      /^(being|first)/.test(id)
        ? { do: "film", seconds: 1, frames: 3 }
        : { do: "look" },
    ],
  },
];
const request =
  "A creature that detects players through vibrations transmitted through connected metal surfaces";
const good = {
  criteria: [
    { id: "feels", met: true, because: "The scenario shows it hunting" },
  ],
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
};

test(
  "a mechanic nobody prepared is written, played, seen, repaired, judged and delivered",
  { skip: !process.env.RISEBRICK_TYPES && "types of Roblox missing" },
  async () => {
    const dir = fresh();
    const project = Project.create(join(dir, "game"), request);
    let reviews = 0;
    const said: string[] = [];
    const { model, asked } = scripted(
      [
        [
          [
            "criteria",
            {
              add: [
                {
                  id: "feels",
                  what: "It hunts whoever walks on connected metal, and nobody else",
                  from: request,
                },
              ],
            },
          ],
          [
            "plan",
            {
              vision: "One crosses a hall of metal without being felt.",
              tasks: [
                { id: "hunter", what: "The creature that feels steps" },
                { id: "proof", what: "Prove it", needs: ["hunter"] },
              ],
            },
          ],
          ["direction", { set: chosen }],
          // A way with a hole in it is not kept.
          [
            "journey",
            {
              set: {
                ...way,
                beats: way.beats.map((b) =>
                  b.id === "caught" ? { ...b, id: "taken" } : b,
                ),
              },
            },
          ],
          ["journey", { set: way }],
          ["knowledge", { question: "a hunter that is fair" }],
          ["search_library", { query: "npc/stalker" }],
        ],
        // The first version has a mistake in it, the checks have to find it.
        (heard) => {
          assert.match(heard, /holes:[\s\S]*cross leads to caught, which is/);
          return [
            ...files,
            [
              "write_file",
              {
                path: "modules/server/Listener.luau",
                content: code("Listener").replace(
                  "S.rules.reach(S.plates, plate)",
                  "S.rules.reaches(S.plates, plate)",
                ),
              },
            ],
            scenario("steps-on-metal-wake-it", [
              { do: "go", who: "Ann", at: "Workspace/Works/P2" },
              { do: "wait", seconds: 0.4 },
              { do: "expect", at, attribute: "Heard", value: "P2" },
            ]),
            scenario("rubber-and-gaps-carry-nothing", [
              { do: "go", who: "Ann", at: "Workspace/Works/Island" },
              { do: "wait", seconds: 1 },
              { do: "go", who: "Ann", at: "Workspace/Works/Mat" },
              { do: "wait", seconds: 1 },
              { do: "expect", at, attribute: "Mood", value: "asleep" },
            ]),
            ["check", { stage: "full", why: "first try" }],
          ];
        },
        (heard) => {
          said.push(heard);
          return [
            [
              "problem",
              {
                problems: [
                  {
                    id: "reaches",
                    what: "Listener calls a function that is not there",
                  },
                ],
              },
            ],
            ["search_files", { text: "reaches", inside: "modules/" }],
          ];
        },
        (heard) => {
          assert.match(heard, /modules\/server\/Listener\.luau:\d+/);
          return [
            [
              "edit_file",
              {
                path: "modules/server/Listener.luau",
                old: "S.rules.reaches(",
                new: "S.rules.reach(",
              },
            ],
            ["check", { stage: "full", why: "calls the right function" }],
          ];
        },
        (heard) => {
          said.push(heard);
          return [
            [
              "play",
              {
                steps: [
                  { do: "join", who: "Ann" },
                  { do: "go", who: "Ann", at: "Workspace/Works/P1" },
                  { do: "walk", who: "Ann", at: "Workspace/Works/P2" },
                  { do: "wait", seconds: 6 },
                ],
                watch: [
                  at.replace("Workspace/", "Workspace/") + ".Mood",
                  "Ann.Tremor",
                ],
              },
            ],
            ["connections", {}],
          ];
        },
        (heard) => {
          said.push(heard);
          return [
            ["test_players", { minutes: 1 }],
            ["trouble", {}],
            [
              "journey",
              {
                walked: way.beats.map(({ id }) => ({
                  id,
                  // How a round ends and begins again needs a test.
                  ...(id === "arrive"
                    ? {
                        by: "play",
                        what: "One walks over the plates and it comes",
                      }
                    : { by: "scenario", what: "steps-on-metal-wake-it" }),
                })),
              },
            ],
            // Thinking about it gives back what it must fit and what it must not be.
            [
              "part",
              {
                id: "being-1",
                serves: "Everybody becomes silent because of it",
                usual: "It sees players and runs after them",
                ours: "It goes to where metal trembled and knows no players",
                files: [
                  "modules/server/Listener.luau",
                  "modules/client/TremorView.luau",
                ],
              },
            ],
            ...parts.map(judged),
            // Nothing was changed, so nobody looks again.
            judged("being-1"),
            [
              "criteria",
              {
                prove: [
                  {
                    id: "feels",
                    by: "scenario",
                    what: "steps-on-metal-wake-it",
                  },
                ],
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
                  { id: "proof", what: "Prove it", state: "done" },
                ],
              },
            ],
            ["finish", { summary: "It feels steps through connected metal." }],
          ];
        },
        // The engine does not believe it: a problem is still open.
        (heard) => {
          assert.match(
            heard,
            /no name yet[\s\S]*being-1 is there and weak: Let it tremble before it goes[\s\S]*Open problem reaches/,
          );
          // What happens to players without a plan is asked before it goes out.
          assert.match(
            heard,
            /Look at this, or say why[^\n]*When somebody dies/,
          );
          assert.match(heard, /What does it notice, how, and how far/);
          assert.match(heard, /mustNotResemble/);
          assert.match(heard, /Nothing it is made in changed since/);
          return [
            meant(heard),
            [
              "edit_file",
              { path: "game.json", old: "Untitled", new: "It Feels Steps" },
            ],
            [
              "edit_file",
              {
                path: "modules/server/Listener.luau",
                old: "--!strict",
                new: "--!strict\n-- It trembles before it goes.",
              },
            ],
            judged("being-1"),
            ["check", { stage: "full", why: "it has a name" }],
            [
              "problem",
              {
                problems: [
                  {
                    id: "reaches",
                    what: "Listener calls a function that is not there",
                    state: "solved",
                  },
                ],
              },
            ],
            ["finish", { summary: "It feels steps through connected metal." }],
          ];
        },
        // And the reviewer does not either. Saying it is solved is not enough.
        (heard) => {
          assert.match(heard, /One cannot see that it hears/);
          assert.match(heard, /For the customer feels is different/);
          return [
            [
              "problem",
              {
                problems: [
                  {
                    id: "review-1-1",
                    what: "One cannot see that it hears anything",
                    state: "solved",
                  },
                ],
              },
            ],
          ];
        },
        (heard) => {
          assert.match(heard, /exactly those in which it was found/);
          return [
            [
              "edit_file",
              {
                path: "modules/server/Listener.luau",
                old: '				S.body:SetAttribute("Mood", if S.quiet',
                new: '				S.body.Color = Color3.fromRGB(150, 30, 24)\n				S.body:SetAttribute("Mood", if S.quiet',
              },
            ],
            ["check", { stage: "full", why: "it turns red when it hears" }],
            [
              "problem",
              {
                problems: [
                  ...[1, 2, 3].map((n) => ({
                    id: `review-1-${n}`,
                    what: "One cannot see that it hears anything",
                    state: "solved",
                    tried: ["The body turns red"],
                  })),
                ],
              },
            ],
            ["finish", { summary: "It feels steps and shows it." }],
          ];
        },
      ],
      () =>
        reviews++
          ? good
          : {
              ...good,
              problems: [
                {
                  what: "One cannot see that it hears anything",
                  weight: "blocking",
                },
              ],
              ship: false,
            },
      undefined,
      (agent, data) => {
        const { id, lastTime } = {
          id: (data.part as { id: string } | undefined)?.id,
          lastTime: data.lastTimeYouAskedFor,
        };
        // It is good and not theirs: only one of three says so, and that is enough.
        if (agent === "advocate" && !reviews)
          throw Error("Asked before anybody reviewed");
        if (agent === "advocate" && reviews === 1)
          return {
            sees: "A hall in which something red walks towards me",
            items: [
              {
                id: "feels",
                state: "different",
                because: "It looks as if it sees me",
              },
            ],
            against: [],
            theirs: false,
            because: "They wrote that it feels, and I see it look",
            next: [
              { do: "Show what it feels", because: "That is their whole idea" },
            ],
          };
        if (agent === "part-critic" && id === "being-1" && !lastTime)
          return {
            sees: "A red block jumps from one plate to the next",
            state: "weak",
            because: "It works and moves like every other hunter",
            ordinary: "It comes straight at one",
            next: [
              {
                do: "Let it tremble before it goes",
                because: "One has to see that it felt something",
              },
            ],
          };
      },
    );
    const ending = await develop({
      model,
      project,
      meter: limitsFor(model, dir),
    });
    assert.deepEqual(
      [ending.state, ending.reason, reviews],
      ["finished", undefined, 2],
    );
    // Theirs, good and working were asked apart.
    const { customer, quality, technical } = project.book.acceptance!;
    assert.deepEqual(
      [customer.ok, quality.ok, technical.ok],
      [true, true, true],
    );
    assert.match(technical.why.join(" "), /nothing broke[\s\S]*4 moments/);
    const speaks = asked.filter((a) => a.agent === "advocate");
    assert.equal(speaks.length, 2);
    for (const { turn } of speaks)
      assert.doesNotMatch(JSON.stringify(turn), /never explains a joke/);
    // Every part of the idea was seen in the game by somebody who did not make it.
    assert.deepEqual(
      project.book.parts.map((p) => [p.id, p.state, p.looks]),
      parts.map((id) => [id, "there", id === "being-1" ? 2 : 1]),
    );
    // The stranger was not told what was meant.
    const stranger = asked.filter((a) => a.agent === "stranger");
    assert.equal(stranger.length, 2);
    for (const { turn } of stranger) {
      assert.doesNotMatch(JSON.stringify(turn), /blind thing|never explains/);
      assert.deepEqual(turn.tools, []);
    }
    assert.equal(project.book.look!.digest, project.digest);
    // What the checks said about the first version was enough to repair it.
    assert.match(
      said[0],
      /There it says:\nmodules\/server\/Listener\.luau:62: .*S\.rules\.reaches/,
    );
    assert.match(said[1], /everything passes, 2 scenarios/);
    assert.match(said[2], /Works\/Listener\.Mood: asleep to hunting/);
    assert.match(said[2], /Ann\.Tremor/);
    const versions = project.book.versions.map((v) => v.green);
    assert.deepEqual(versions, [false, true, true, true]);
    assert.equal(project.best!.digest, project.digest);
    // Thoughts go back as they came, and the history only ever grows.
    const turns = asked
      .filter((a) => a.agent === "developer")
      .map((a) => a.turn);
    for (const [i, t] of turns.slice(1).entries())
      assert.deepEqual(
        t.messages.slice(0, turns[i].messages.length),
        turns[i].messages,
      );
    assert.match(JSON.stringify(turns.at(-1)), /"signature":"s1"/);
    assert.equal(specOf(project.files).systems.length, 1);
  },
);

test("an interrupted build goes on where it was, also in another process", async () => {
  const dir = fresh();
  const where = join(dir, "game");
  const first = scripted(
    [[["note", { kind: "decision", text: "It rains all the time" }]], []],
    () => good,
    1,
  );
  const one = Project.create(where, "a quiet game about rain");
  const a = await develop({
    model: first.model,
    project: one,
    meter: limitsFor(first.model, dir),
  });
  assert.equal(a.state, "paused");
  // The machine went down between a call and its result.
  const talk = readdirSync(where).find((f) => f.startsWith("talk-"))!;
  const lines = readFileSync(join(where, talk), "utf8").trim().split("\n");
  writeFileSync(join(where, talk), lines.slice(0, 2).join("\n") + "\n");
  const second = scripted([[["status", {}]], "I stop here"], () => good);
  const again = Project.open(where);
  const b = await develop({
    model: second.model,
    project: again,
    meter: limitsFor(second.model, dir),
    turns: 2,
  });
  assert.equal(b.state, "paused");
  const [turn] = second.asked;
  assert.match(heard(turn.turn.messages), /interrupted/);
  assert.equal(turn.turn.messages.length, 3);
  assert.match(heard(second.asked[1].turn.messages), /It rains all the time/);
});

test("a wish of the customer opens a new shift with the notebook", async () => {
  const dir = fresh();
  const project = Project.create(join(dir, "game"), "a quiet game about rain");
  const first = scripted(
    [[["note", { kind: "decision", text: "Always grey" }]]],
    () => good,
  );
  await develop({
    model: first.model,
    project,
    meter: limitsFor(first.model, dir),
    turns: 1,
  });
  project.book.wishes.push("Make it thunder");
  const second = scripted([[["status", {}]]], () => good);
  await develop({
    model: second.model,
    project,
    meter: limitsFor(second.model, dir),
    turns: 1,
  });
  assert.equal(project.book.shift, 2);
  const [{ turn }] = second.asked;
  assert.equal(turn.messages.length, 1);
  assert.match(
    String(turn.messages[0].content),
    /Make it thunder.*Always grey/s,
  );
});

test("money ends the work, not the project", async () => {
  const dir = fresh();
  const project = Project.create(join(dir, "game"), "a quiet game about rain");
  const { model, asked } = scripted(
    Array.from(
      { length: 50 },
      (_, i): Say => [["read_file", { path: "game.json", from: i + 1 }]],
    ),
    () => good,
  );
  const ending = await develop({
    model,
    project,
    meter: meter(model, {
      dir,
      skills: join(dir, "skills"),
      budgetUsd: 0.1,
      maxTokens: 1_000_000,
      minutes: 10,
    }),
  });
  assert.equal(ending.state, "paused");
  assert.match(ending.reason!, /budget/);
  assert.equal(asked.length, 19);
  assert.match(
    JSON.stringify(asked.at(-1)!.turn),
    /percent of the budget is left/,
  );
  assert.ok(Project.exists(project.dir));
});

test("whoever only talks or runs in circles is told so, and stopped in the end", async () => {
  const dir = fresh();
  const project = Project.create(join(dir, "game"), "a quiet game about rain");
  const same: Say = [["read_file", { path: "game.json" }]];
  const { model, asked } = scripted(
    [same, same, same, same, ...Array.from({ length: 5 }, () => "It is done!")],
    () => good,
  );
  const ending = await develop({
    model,
    project,
    meter: limitsFor(model, dir),
  });
  assert.equal(ending.state, "paused");
  assert.match(heard(asked[4].turn.messages), /number 4 of exactly this call/);
  assert.match(heard(asked[5].turn.messages), /only finish says that it is/);
});

test("when the solid model stops early the strong one goes on, and the money is not left over", async () => {
  const dir = fresh();
  const project = Project.create(join(dir, "game"), "a quiet game about rain");
  const strong = scripted(
    [[["read_file", { path: "game.json" }]], ...Array(5).fill("Done.")],
    () => good,
  );
  const solid = scripted(Array(5).fill("It is done!"), () => good);
  const model: Model = {
    ...solid.model,
    strong: (agent) => (agent === "developer" ? strong.model : undefined),
  };
  const purse = limitsFor(model, dir);
  const ending = await develop({ model, project, meter: purse });
  assert.equal(solid.asked.length, 5);
  // A new conversation that knows what the other one said last.
  assert.equal(strong.asked[0].turn.messages.length, 1);
  assert.match(JSON.stringify(strong.asked[0].turn), /It is done!/);
  assert.equal(strong.asked.length, 6);
  assert.equal(purse.cost.escalated, 6);
  // Nobody stronger is left. Then it is a draft and says so.
  assert.equal(ending.state, "paused");
});

test("the strong one takes over only for a stretch and then hands back", async () => {
  const dir = fresh();
  const project = Project.create(join(dir, "game"), "a quiet game about rain");
  const read: Say = [["read_file", { path: "game.json" }]];
  const strong = scripted(Array(20).fill(read), () => good);
  const solid = scripted(["It is done!", "It is done!", "It is done!", "It is done!", "It is done!", read, read], () => good);
  let off = false;
  const model: Model = {
    ...solid.model,
    strong: () => (off ? undefined : strong.model),
  };
  await develop({ model, project, meter: limitsFor(model, dir), turns: 15 });
  off = true;
  // Five turns until it stops, eight by the strong one, then the usual one again.
  assert.equal(strong.asked.length, 8);
  assert.equal(solid.asked.length, 7);
});

test("a long answer is not paid for twice, and circles come to an end", async () => {
  const dir = fresh();
  const project = Project.create(join(dir, "game"), "a quiet game about rain");
  const picture: Say = [["format", { of: "world" }]];
  const { model, asked } = scripted(Array(12).fill(picture), () => good);
  const ending = await develop({
    model,
    project,
    meter: limitsFor(model, dir),
  });
  const said = (i: number) =>
    (asked[i].turn.messages.at(-1)!.content as { content: string }[])[0]
      .content;
  assert.ok(said(1).length > 1500);
  assert.match(said(2), /^\[Exactly the same answer as before/);
  assert.ok(said(3).length < 200);
  assert.match(said(4), /brought nothing new/);
  // Eight turns without a new word, not the whole budget.
  assert.equal(ending.reason, "The work went in circles and was stopped");
  assert.equal(asked.length, 9);
});
test("an answer that was cut can be read to its end", async () => {
  const project = Project.create(join(fresh(), "game"), "rain");
  const bench = workbench(project);
  const long = Array.from({ length: 9000 }, (_, i) => `-- line ${i}`);
  await bench.use("write_file", {
    path: "modules/server/Long.luau",
    content: long.join("\n"),
  });
  const { text } = await bench.use("read_file", {
    path: "modules/server/Long.luau",
  });
  const [, id, from] = /read_rest (\w{10}) from (\d+) goes on/.exec(text)!;
  const next = await bench.use("read_rest", { id, from: Number(from) });
  assert.ok(
    long.join("\n").includes(next.text.split("\n")[1].split("\t")[1]),
    next.text.slice(0, 200),
  );
  const found = await bench.use("read_rest", { id, find: "line 8999" });
  assert.match(found.text, /line 8999/);
  await assert.rejects(bench.use("read_rest", { id: "../../../etc" }));
});
test("the customer's wishes cannot be dropped, and no name becomes a path", async () => {
  const dir = fresh();
  const project = Project.create(join(dir, "game"), "a quiet game about rain");
  const wrong: Call[] = [
    ["criteria", { drop: [{ id: "rain", why: "too much work" }] }],
    ["write_file", { path: "../../outside.json", content: "{}" }],
    ["write_file", { path: "modules/server/../../x.luau", content: "x" }],
    ["edit_file", { path: "game.json", old: "{", new: "", all: true }],
    ["no_such_tool", {}],
    ["finish", { summary: "All of it is wonderful and done." }],
  ];
  const { model, asked } = scripted(
    [
      [["criteria", { add: [{ id: "rain", what: "It rains", from: "rain" }] }]],
      wrong,
      "end",
    ],
    () => good,
  );
  await develop({ model, project, meter: limitsFor(model, dir), turns: 3 });
  const results = asked[2].turn.messages.at(-1)!.content as {
    is_error: boolean;
    content: string;
  }[];
  assert.deepEqual(
    results.map((r) => r.is_error),
    [true, true, true, true, true, false],
  );
  assert.match(results[5].content, /never fully checked.*No proof for rain/s);
  assert.equal(project.files.size, 2);
});

test("a game of the planner becomes files and the same game again", () => {
  const spec = compileWith(
    "Collect glowing mushrooms in a forest and sell them",
    [],
  );
  const files = filesOf(spec);
  assert.ok([...files.keys()].some((p) => p.startsWith("models/")));
  const sorted = (x: unknown) =>
    JSON.stringify(x, (_, v: unknown) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).sort())
        : v,
    );
  assert.equal(sorted(specOf(files)), sorted(spec));
});
