import { test } from "node:test";
import assert from "node:assert/strict";
import { chosen, way } from "../fixtures/developer/minds.ts";
import { partsOf } from "./imagine.ts";
import { holesIn, plan, tellJourney, type Journey } from "./journey.ts";

const journey = way as Journey;
const parts = partsOf(chosen);
const without = (change: (j: Journey) => void) => {
  const j = structuredClone(journey);
  change(j);
  return holesIn(j, parts).join("\n");
};

test("every way out of the plan is followed", () => {
  assert.equal(
    without(() => {}),
    "",
  );
  assert.match(
    without((j) => (j.beats[3].goes = [{ when: "out", to: "return" }])),
    /return is a dead end/,
  );
  assert.match(
    without((j) => (j.beats[1].goes = [{ when: "still", to: "return" }])),
    /Nobody ever gets to caught/,
  );
  assert.match(
    without((j) => (j.beats[0].goes[0].to = "lobby")),
    /arrive leads to lobby, which is not there/,
  );
  assert.match(
    without((j) => j.mishaps.shift()),
    /nothing says what happens when: One dies/,
  );
  // A round has to be decided somewhere, and from there one plays on.
  assert.match(
    without((j) => delete j.round),
    /in which moment one has won or lost/,
  );
  assert.match(
    without((j) => (j.round!.won = "podium")),
    /leads to podium, which is not there/,
  );
  assert.match(
    without((j) => {
      j.beats[2].goes[0].to = "watch";
      j.beats.push({
        ...j.beats[3],
        id: "watch",
        parts: [],
        goes: [{ when: "one is bored", to: "caught" }],
      });
    }),
    /from caught nobody gets to cross again/,
  );
  // What the direction promises and nobody meets is not in the game.
  assert.match(
    without((j) => (j.beats[1].parts = [])),
    /Nobody meets being-1/,
  );
  assert.match(
    without((j) => j.beats[0].parts.push("dragon")),
    /there is no part dragon/,
  );
});

test("somebody walks the plan, and the holes they fall into are closed", async () => {
  const asked: { agent: string; data: Record<string, unknown> }[] = [];
  const better = structuredClone(journey);
  better.beats[2].does = "One hangs on a cable and swings to get free";
  const { journey: got, walk } = await plan({
    said: ["A creature that feels steps"],
    direction: chosen,
    parts,
    ask: async (agent, data) => {
      asked.push({ agent, data: data as Record<string, unknown> });
      if (agent === "walker")
        return {
          told: "It got me and then I looked at a black screen and waited for my friends.",
          holes: [
            {
              at: "caught",
              what: "I can do nothing while the others go on",
              need: "Something to do that helps them",
            },
          ],
          best: "The first step",
        };
      return asked.length === 1 ? journey : better;
    },
  });
  assert.deepEqual(
    asked.map((a) => a.agent),
    ["journey-designer", "walker", "journey-designer"],
  );
  assert.match(JSON.stringify(asked[2].data.somebodyWalkedIt), /helps them/);
  // Whoever walks it knows the way and not what was meant by it.
  assert.doesNotMatch(JSON.stringify(asked[1].data), /never explains a joke/);
  assert.equal(got.beats[2].does, better.beats[2].does);
  assert.equal(walk!.holes.length, 1);
  assert.match(tellJourney(got).way[2], /not walked yet/);
});
