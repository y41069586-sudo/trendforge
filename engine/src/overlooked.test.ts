import { test } from "node:test";
import assert from "node:assert/strict";
import { chosen, mind } from "../fixtures/developer/minds.ts";
import { disciplines, overlooked } from "./overlooked.ts";

type Data = Record<string, unknown>;
const customer = { theyWrote: ["A creature that feels steps"] };

test("each one looks alone, one of them is not on our list, and most is left away", async () => {
  const asked: { agent: string; data: Data }[] = [];
  const found = await overlooked(
    { customer, direction: chosen },
    async (agent, data) => {
      asked.push({ agent, data: data as Data });
      if (
        agent === "producer" &&
        asked.filter((a) => a.agent === "producer").length === 1
      )
        return {
          missing: "Everything hangs on what one hears of one's own feet",
          ask: disciplines.slice(0, 3).map(({ id, who }) => ({
            id,
            who,
            about: "Think about the first step",
          })),
        };
      return mind(agent, data as Data);
    },
  );
  const producers = asked.filter((a) => a.agent === "producer");
  assert.equal(producers.length, 2);
  assert.match(
    JSON.stringify(producers[1].data.findings),
    /somebody who is not on the list/,
  );
  const seats = asked.filter((a) => a.agent === "specialist");
  assert.equal(seats.length, 3);
  assert.match(String(seats[2].data.you), /steel mill/);
  assert.equal(seats[2].data.yourQuestions, undefined);
  for (const s of seats) assert.equal(s.data.saidAlready, undefined);
  // Three found it, one thing is built.
  assert.equal(found.length, 1);
  assert.equal(found[0].when, "plan");
});

test("what was found is never lost without a word", async () => {
  let tries = 0;
  await assert.rejects(
    overlooked({ customer, direction: chosen }, async (agent, data) => {
      if (agent !== "creative-director") return mind(agent, data as Data);
      tries++;
      return { keep: [], leave: [{ n: 1, because: "Not needed here" }] };
    }),
    /Nothing is said about 2, 3/,
  );
  assert.ok(tries > 1);
});

test("one who falls silent does not stop the others", async () => {
  const found = await overlooked(
    {
      customer,
      direction: chosen,
      built: { visit: "One stood in a hall", pictures: [] },
      before: [{ what: "The hall hums", state: "done" }],
    },
    async (agent, data) => {
      const d = data as Data;
      if (agent === "specialist") {
        if (/sound/.test(String(d.you))) throw Error("busy");
        assert.deepEqual(d.saidAlready, ["The hall hums"]);
        const { visit: _, ...blind } = d;
        return mind(agent, blind);
      }
      return mind(agent, d);
    },
  );
  assert.equal(found[0].when, "game");
});
