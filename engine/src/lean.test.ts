import assert from "node:assert/strict";
import test from "node:test";
import { mind } from "../fixtures/developer/minds.ts";
import { imagine } from "./imagine.ts";
import { namesAGame } from "./lean.ts";
import { effortOf, sizeOf, type Turn } from "./llm.ts";
import { seats, settingsFor, thrifty } from "./routing.ts";

const thriftily = (t: { after: (f: () => void) => void }) => {
  const prior = process.env;
  process.env = { ...prior, RISEBRICK_LEAN: "1" };
  t.after(() => void (process.env = prior));
};
const turnOf = (agent: string): Turn => ({
  system: "",
  tools: [],
  messages: [{ role: "user", content: JSON.stringify({ agent, data: {} }) }],
});

test("one strong head finds the idea, and what everybody would say is refused", async (t) => {
  thriftily(t);
  const asked: string[] = [];
  const refused: unknown[] = [];
  const r = await imagine({
    wish: { said: ["A blind creature hunts by feeling steps on metal"] },
    ask: async (agent, data) => {
      asked.push(agent);
      const answer = (await mind(agent, data as never)) as {
        everybodySays: string[];
        direction: { idea: string; joy: string };
      };
      if (asked.length > 1) {
        refused.push((data as { findings?: unknown }).findings);
        return answer;
      }
      const { idea, joy } = answer.direction;
      return {
        ...answer,
        everybodySays: [
          `${idea} ${joy}`.slice(0, 200),
          ...answer.everybodySays.slice(1),
        ],
      };
    },
  });
  assert.deepEqual(asked, ["creative-director", "creative-director"]);
  assert.match(JSON.stringify(refused), /everybody would say/);
  assert.ok(r.direction.idea && r.obvious.length >= 4);
});

test("only the one who decides the game thinks long with the strongest model", (t) => {
  thriftily(t);
  assert.equal(effortOf(turnOf("creative-director")), "high");
  assert.equal(effortOf(turnOf("developer")), "medium");
  assert.equal(effortOf(turnOf("walker")), "low");
  assert.equal(sizeOf(turnOf("developer")).context, 380000);
  const price = { input: 4, output: 20, write: 5, read: 0.2, writeHour: 8 };
  const names = ["made-big-5-6", "made-mid-5-6", "made-small-5-5"];
  const set = settingsFor(
    { strong: names[0], solid: names[1], light: names[2] },
    names,
    new Map(names.map((n) => [n, price])),
  );
  assert.equal(set.RISEBRICK_LEAN, "1");
  const models = JSON.parse(set.RISEBRICK_MODELS) as Record<
    string,
    { model: string }
  >;
  for (const role of Object.keys(seats)) {
    const given = Object.entries(models).find(([k]) =>
      k.split(",").includes(role),
    );
    assert.equal(
      given?.[1].model ?? names[0],
      { strong: names[0], solid: names[1], light: names[2] }[thrifty(role)],
      role,
    );
  }
  for (const role of ["creative-director", "part-critic", "reviewer"])
    assert.equal(thrifty(role), "strong", role);
  assert.equal(thrifty("developer"), "solid");
});

test("the web is only read for somebody who names a game", () => {
  for (const s of [
    "recreate that hotel game",
    "Ein Spiel wie bei Tower Defense",
    "similar to an egg game",
  ])
    assert.ok(namesAGame(s), s);
  for (const s of [
    "I like a horror game in a hotel",
    "Ein Spiel, wie man noch keins kennt",
  ])
    assert.ok(!namesAGame(s), s);
});
