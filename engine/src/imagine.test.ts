// The answers here are written by hand. They prove how the engine treats ideas:
// nobody hears the others, nobody judges their own, a repeated idea is refused, and
// an interrupted start is not paid twice. Not that the ideas of a model are good.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chosen, mind, three } from "../fixtures/developer/minds.ts";
import {
  imagine,
  lookAt,
  others,
  partsOf,
  spreadOf,
  tried,
  viewParts,
} from "./imagine.ts";
import { compare } from "./inventing.ts";
import { knowhow } from "./knowhow.ts";
import type { Model } from "./llm.ts";
import { meter } from "./meter.ts";

type Data = Record<string, unknown>;
const wish = {
  said: ["Make a multiplayer horror game"],
  known: ["Being hunted"],
};
const listening = (
  other: (agent: string, data: Data, n: number) => unknown = () => undefined,
) => {
  const heard: { agent: string; data: Data }[] = [];
  const ask = async (agent: string, data: unknown) => {
    const n = heard.filter((h) => h.agent === agent).length;
    heard.push({ agent, data: data as Data });
    return other(agent, data as Data, n) ?? mind(agent, data as Data);
  };
  const of = (agent: string) => heard.filter((h) => h.agent === agent);
  return { ask, heard, of };
};

test("ideas come from people who do not hear each other and are judged by others", async () => {
  const { ask, of } = listening();
  const r = await imagine({ wish, ask });
  const muses = of("muse").map((h) => h.data);
  assert.equal(muses.length, 5);
  // Another life and another beginning for each, and one who knows it all.
  assert.equal(new Set(muses.map((m) => m.you)).size, 5);
  assert.equal(new Set(muses.map((m) => m.begin)).size, 5);
  // Whoever invents hears neither the others nor what there is already.
  for (const m of muses)
    assert.doesNotMatch(JSON.stringify(m), /knock|Being hunted|alreadyThere/i);
  // Whoever doubts is not told whose it is or how rare its author found it.
  const [doubt] = of("skeptic").map((h) => JSON.stringify(h.data));
  assert.match(doubt, /Being hunted/);
  assert.doesNotMatch(doubt, /of100|You are somebody who/);
  // Every pair was seen in both orders, without a word about where it comes from.
  const pairs = of("judge").map(({ data }) =>
    [data.a, data.b].map((x) => (x as { idea: string }).idea),
  );
  assert.equal(pairs.length, 6);
  assert.equal(new Set(pairs.map(String)).size, 6);
  assert.equal(r.direction.idea, chosen.idea);
  assert.equal(r.agreed, true);
  assert.equal(r.others.length, 2);
  assert.ok(r.worries.length >= 2);
  assert.ok(r.obvious.some((o) => /hospital/.test(o)));
  assert.ok(!r.obvious.some((o) => /quiet zombie/.test(o)), "8 of 100 is rare");
});

test("two customers with the same sentence do not begin in the same place", async () => {
  const begins = async () => {
    const { ask, of } = listening();
    await imagine({ wish, ask });
    return of("muse")
      .map((h) => `${h.data.you}${h.data.begin}`)
      .join();
  };
  assert.notEqual(await begins(), await begins());
});

test("one game told three times is refused, and nothing good sends everybody out again", async () => {
  const same = three.map((_, i) => ({ ...chosen, made: [i + 1] }));
  const a = listening((agent, data, n) =>
    agent === "creative-director" && !n ? { directions: same } : undefined,
  );
  await imagine({ wish, ask: a.ask });
  assert.match(
    JSON.stringify(a.of("creative-director")[1].data.findings),
    /one game told twice/,
  );

  const look = "Look for something players have to do together without a word";
  const b = listening((agent, data, n) =>
    agent === "creative-director" && !n
      ? { again: look, directions: [] }
      : undefined,
  );
  const r = await imagine({ wish, ask: b.ask });
  assert.equal(r.rounds, 2);
  assert.equal(b.of("muse").length, 10);
  assert.ok(
    b
      .of("muse")
      .slice(5)
      .every((m) => m.data.alsoLookFor === look),
  );
  assert.ok(
    b
      .of("muse")
      .slice(0, 5)
      .every((m) => !m.data.alsoLookFor),
  );
});

test("an interrupted start goes on, and one silent voice stops nobody", async () => {
  const dir = mkdtempSync(join(tmpdir(), "imagine-"));
  const down = listening((agent, _, n) => {
    if (agent === "muse" && n === 2) throw Error("one of them is silent");
    if (agent === "judge") throw Error("The machine went down");
  });
  await assert.rejects(imagine({ wish, ask: down.ask, dir }), /went down/);
  const up = listening();
  const r = await imagine({ wish, ask: up.ask, dir });
  assert.deepEqual([...new Set(up.heard.map((h) => h.agent))], ["judge"]);
  assert.equal(r.ideas.length, 12);
  const free = listening();
  assert.deepEqual(await imagine({ wish, ask: free.ask, dir }), r);
  assert.equal(free.heard.length, 0);
});

test("several requests at once never cost more than there is", async () => {
  let running = 0;
  let most = 0;
  const model: Model = {
    name: "slow",
    protocol: "messages",
    fixture: true,
    reserve: () => ({ tokens: 10, usd: 0.4 }),
    async complete() {
      most = Math.max(most, ++running);
      await new Promise((r) => setTimeout(r, 20));
      running--;
      return {
        text: "{}",
        content: [{ type: "text", text: "{}" }],
        stop: "end_turn",
        input: 1,
        output: 1,
        usd: 0.4,
      };
    },
  };
  const dir = mkdtempSync(join(tmpdir(), "imagine-"));
  const purse = meter(model, {
    dir,
    skills: dir,
    budgetUsd: 1,
    maxTokens: 1000,
    minutes: 1,
  });
  const all = await Promise.allSettled(
    [1, 2, 3, 4].map(() => purse.ask("judge", {})),
  );
  assert.equal(all.filter((a) => a.status === "fulfilled").length, 2);
  assert.equal(most, 2);
});

test("other heads for one question know the game and leave the decision open", async () => {
  const { ask, of } = listening();
  const r = await others("What could the way back be like?", {
    wish,
    ask,
    game: chosen.idea,
  });
  assert.equal(of("muse").length, 3);
  assert.ok(of("muse").every((m) => m.data.theGame === chosen.idea));
  assert.ok(r.ideas.every((i) => i.against.dull));
  assert.equal(of("creative-director").length, 0);
});

test("what the direction promises becomes parts, and a changed promise is open again", () => {
  const parts = partsOf(chosen).map((p) => ({ ...p, state: "there" as const }));
  assert.deepEqual(
    parts.map((p) => p.id),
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
    ],
  );
  const own = { ...parts[0], id: "door", promised: undefined };
  const next = partsOf(
    {
      ...chosen,
      moments: chosen.moments.slice(1),
      beings: [{ ...chosen.beings[0], wants: "To find out who is singing" }],
    },
    [...parts, own],
  );
  const state = Object.fromEntries(next.map((p) => [p.id, p.state]));
  assert.deepEqual(state, {
    heart: "there",
    "first-seconds": "there",
    "whole-look": "there",
    "whole-size": "there",
    "more-1": "there",
    "more-2": "there",
    "more-3": "there",
    "more-4": "there",
    // It moved up and is still the one that was seen.
    "moment-1": "there",
    "being-1": "open",
    "place-1": "there",
    door: "there",
  });
});

test("the stranger speaks first and knows nothing", async () => {
  const { ask, heard } = listening();
  await lookAt(
    {
      said: wish.said,
      direction: chosen,
      parts: partsOf(chosen),
      pictures: [{ name: "first-1", shows: "the creature", file: "/x.jpg" }],
      played: "0:03 stands on a mat",
      last: false,
    },
    ask,
  );
  assert.deepEqual(
    heard.map((h) => h.agent),
    ["stranger", "creative-director"],
  );
  // Not even the caption of a picture gives it away.
  assert.doesNotMatch(JSON.stringify(heard[0].data), /creature|horror|blind/);
  assert.match(JSON.stringify(heard[1].data.stranger), /only finds you when/);
});

test("knowledge about inventing says who said it, and people stand above the engine", () => {
  assert.match(
    knowhow("how do I make a creature people remember")
      .map((k) => k.from)
      .join(),
    /being, (?:said by people who made one|an opinion, unproven)/,
  );
  assert.ok(tried().some((t) => t.good) && tried().some((t) => !t.good));
  assert.equal(spreadOf([{ idea: "a red door", does: "open doors" }]), 1);
  const same = { idea: "Carry a heavy piano upstairs", does: "Lift and turn" };
  assert.equal(spreadOf([same, same]), 0);
});

test("with little left the ideas are still found and the comparing is saved", async () => {
  const { ask, of } = listening();
  const r = await imagine({ wish, ask, enough: () => false });
  assert.equal(of("judge").length, 0);
  assert.equal(r.agreed, false);
  assert.equal(r.direction.idea, chosen.idea);
});

test("both ways of inventing can be read without knowing which is which", async () => {
  const dir = join(mkdtempSync(join(tmpdir(), "inventing-")), "run");
  const { ask, of } = listening((agent) =>
    agent === "one-head"
      ? { ...three[1], idea: "Run from a monster through a dark hospital" }
      : undefined,
  );
  const [key] = await compare([wish.said[0]], {
    ask,
    dir,
    dice: (max) => max - 1,
  });
  assert.equal(key.imagined, "B");
  // The machine leaves the decision open.
  assert.equal(key.chosen, null);
  const page = readFileSync(join(dir, "blind.md"), "utf8");
  assert.ok(page.indexOf("dark hospital") < page.indexOf("friends learn"));
  assert.doesNotMatch(page, /one-head|oneHead|imagined/);
  // One head hears nothing of how the others find ideas.
  assert.doesNotMatch(JSON.stringify(of("one-head")), /saidAgainst|craft/);
});

test("what is known about inventing has a source, a weight and no name of a game", () => {
  const read = (name: string) =>
    JSON.parse(
      readFileSync(
        new URL(`../research/${name}.json`, import.meta.url),
        "utf8",
      ),
    );
  const { rows } = read("invention");
  assert.equal(new Set(rows.map((r: Data) => r.id)).size, rows.length);
  for (const r of rows) {
    assert.match(r.from, /^(?:makers|press|study|own|opinion)$/, r.id);
    assert.match(r.read, /^(?:whole|excerpt|none)$/, r.id);
    // Only what is our own or an opinion may stand without one.
    if (!/own|opinion/.test(r.from)) assert.ok(r.sources.length, r.id);
  }
  const text = JSON.stringify([
    ...rows.map((r: Data) => [r.says, r.so]),
    tried(),
    read("lives"),
  ]);
  assert.doesNotMatch(
    text,
    /\b(?:doors|lethal company|99 nights|peak|mario|zelda|grow a garden|the inn|valve)\b/i,
  );
  assert.equal(read("lives").lives.length, 48);
});

test("the last pair is only compared while it can still change who wins", async () => {
  // The director's first loses both times against the second, in both orders.
  const { ask, of } = listening((agent, data) => {
    if (agent !== "judge") return undefined;
    const second = three[1].idea;
    const at = (["a", "b"] as const).find(
      (k) => (data[k] as { idea: string }).idea === second,
    );
    return at ? { ...(mind(agent, data) as object), take: at } : undefined;
  });
  const r = await imagine({ wish, ask });
  assert.equal(of("judge").length, 4);
  assert.equal(r.direction.idea, three[1].idea);
  assert.ok(r.others.every((o) => o.lost.length));
});

test("compact planning keeps independent proposals and a director", async (t) => {
  const prior = process.env;
  process.env = { ...prior, RISEBRICK_COMPACT_PLAN: "1" };
  t.after(() => { process.env = prior; });
  const { ask, of } = listening();
  await imagine({ wish, ask });
  assert.equal(of("muse").length, 3);
  assert.ok(of("creative-director").length > 0);
});

test("one critic call for four promises seen together, with independent decisions", async () => {
  const parts = partsOf(chosen).slice(0, 4);
  assert.equal(parts.length, 4);
  const session = {
    parts,
    direction: chosen,
    around: [],
    played: "walked through the gate",
    pictures: [{ name: "gate", shows: "open", file: "one.jpg" }],
  };
  const views = parts.map(({ id }, i) => ({
    id,
    sees: "The gate is lit and open.",
    state: i === 2 ? "weak" : "there",
    because: "The action is visible to everyone.",
    ordinary: "metal",
    next:
      i === 2
        ? [
            {
              do: "Move the sign closer",
              because: "Unreadable at this distance",
            },
          ]
        : [],
  }));
  let calls = 0;
  const judged = await viewParts(session, async (agent, data) => {
    assert.equal(agent, "part-critic");
    assert.equal((data as { pictures: unknown[] }).pictures.length, 1);
    calls++;
    return { views: [...views].reverse() };
  });
  assert.equal(calls, 1);
  assert.deepEqual(judged, views);
  for (const wrong of [
    [...views.slice(1), views[3]],
    views.map((v) => ({ ...v, next: [] })),
  ]) {
    await assert.rejects(
      viewParts(session, async () => ({ views: wrong })),
      /No usable answer/,
    );
  }
});
