import { test } from "node:test";
import assert from "node:assert/strict";
import { review, wrongIn, type Review } from "./judging.ts";

const field = (
  id: string,
  is: Review["fields"][number]["is"] = "holds",
  by: Review["fields"][number]["by"] = "play",
) => ({ id, is, by, sees: "Seen while the test players were in" });
const yes = (more: Partial<Review> = {}): Review => ({
  criteria: [{ id: "bell", met: true, because: "The scenario shows it" }],
  fields: [
    field("first-minute"),
    field("moment-to-moment"),
    field("space", "strong", "picture"),
    field("ears", "unseen", "nothing"),
    field("taste", "strong", "picture"),
  ],
  problems: [],
  good: [],
  ship: true,
  ...more,
});
const still = { name: "a", shows: "step 3", file: "a.jpg" };
const film = {
  name: "b",
  shows: "step 4, a film from left to right and down, at 0, 1 seconds",
  file: "b.jpg",
};
const all = { criteria: ["bell"], pictures: [still, film], played: true };
const swap = (f: Review["fields"][number]) => ({
  fields: yes().fields.map((x) => (x.id === f.id ? f : x)),
});

test("nobody can say more than what they saw", () => {
  assert.deepEqual(wrongIn(yes(), all), []);
  const found = (r: Review, o = all) => wrongIn(r, o).join("\n");
  assert.match(
    found(yes(), { ...all, pictures: [] }),
    /space: there are no pictures/,
  );
  assert.match(
    found(yes(), { ...all, played: false }),
    /first-minute: nobody played it/,
  );
  assert.match(
    found(yes(swap(field("moment-to-moment", "holds", "picture")))),
    /one picture does not show/,
  );
  const filmed = yes(swap(field("moment-to-moment", "strong", "film")));
  assert.equal(found(filmed), "");
  assert.match(
    found(filmed, { ...all, pictures: [still] }),
    /there is no film/,
  );
  assert.match(
    found(yes(swap(field("ears", "strong", "play")))),
    /nobody has listened/,
  );
  assert.match(
    found(yes(swap(field("space", "holds", "nothing")))),
    /is unseen/,
  );
  assert.match(
    found(yes({ fields: yes().fields.slice(1) })),
    /every game has first-minute/,
  );
});

test("beautiful pictures do not carry a game that does not play", async () => {
  const dull = yes({
    ...swap(field("moment-to-moment", "weak")),
    problems: [
      {
        what: "Nothing answers when one does the one thing there is to do",
        weight: "minor",
        field: "moment-to-moment",
      },
    ],
  });
  assert.match(wrongIn(dull, all).join(), /Nothing that looks good/);
  assert.deepEqual(wrongIn({ ...dull, ship: false }, all), []);
  // A weakness without a word about it helps nobody.
  assert.match(
    wrongIn({ ...dull, problems: [], ship: false }, all).join(),
    /no problem says what is wrong/,
  );
  // The reviewer is told what was wrong and answers again.
  const asked: Record<string, unknown>[] = [];
  const said = [dull, { ...dull, ship: false }];
  const seen = await review(
    {
      material: { criteria: [{ id: "bell" }] },
      pictures: [still],
      played: true,
    },
    async (agent, data) => {
      assert.equal(agent, "reviewer");
      asked.push(data as Record<string, unknown>);
      return said.shift();
    },
  ).catch((e: Error) => e);
  assert.equal((seen as Review).ship, false);
  assert.match(JSON.stringify(asked[1].findings), /Nothing that looks good/);
});
