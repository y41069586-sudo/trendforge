import assert from "node:assert/strict";
import test from "node:test";
import { type Bet, betting, held, reviewBets, settle } from "./bets.ts";
import { badness, type Felt, type Played, reportOf } from "./fun.ts";

const bet = (measure: Bet["measure"], value: number, n = 1): Bet => ({
  measure,
  value,
  because: `Rule number ${n} of the round brings it: three coins for every plate`,
  otherwise: `Make plate number ${n} worth a coin more`,
});
const good = [bet("first", 20, 1), bet("choice", 2, 2), bet("answers", 6, 3)];
const calm = { mood: "cosy", systems: ["core/coins"] };
const felt: Felt = {
  far: { careful: 4, follow: 3.5, hasty: 2 },
  hits: { careful: 0, follow: 0.2, hasty: 0.6 },
  lead: 4,
  first: 12,
  options: 2,
  gains: 3,
  nags: 1,
  answers: 6,
  warned: 5,
};
const played = (f: Partial<Felt> = {}, weak: Played["weak"] = []) =>
  ({
    party: { careful: [], follow: [], hasty: [] },
    felt: { ...felt, ...f },
    weak,
  }) as Played;

test("three bets of its own rules are enough for a calm game, none are not", () => {
  assert.deepEqual(reviewBets(good, calm), []);
  assert.match(reviewBets([], calm)[0], /at least three/);
});

test("where something hunts, listening has to be worth something", () => {
  for (const game of [
    { ...calm, mood: "scary" },
    { ...calm, systems: ["npc/hunter"] },
  ]) {
    const said = reviewBets(good, game).join("\n");
    assert.match(said, /attention belongs/);
    assert.match(said, /careless belongs/);
  }
  assert.deepEqual(
    reviewBets([...good, bet("attention", 35, 4), bet("careless", 0.5, 5)], {
      ...calm,
      mood: "scary",
    }),
    [],
  );
});

test("a bet nobody could lose or nobody could win goes back", () => {
  const say = (b: Bet) => reviewBets([...good.slice(0, 2), b], calm).join("\n");
  assert.match(say(bet("answers", 1, 3)), /asks less than/);
  assert.match(say(bet("careful", 4, 3)), /asks less than/);
  assert.match(say(bet("gains", 90, 3)), /nobody reaches/);
  assert.match(
    say({
      ...bet("answers", 6, 3),
      otherwise: "Lower the bet to five a minute",
    }),
    /never the bet/,
  );
  assert.match(say(bet("answers", 6, 2)), /same reason/);
  assert.match(say(good[0]), /there twice/);
});

test("what came out is laid beside the bet, and a lost one says why", () => {
  const rows = settle(
    [bet("attention", 45), bet("first", 11), bet("choice", 4)],
    felt,
  );
  assert.deepEqual(
    rows.map((r) => [r.measure, r.came, r.kept]),
    [
      ["attention", 50, true],
      // A tenth beside it is still a hit.
      ["first", 12, true],
      ["choice", 2, false],
    ],
  );
  assert.match(rows[2].text, /at least 4 things was the bet, 2 came out/);
  assert.match(rows[2].text, /three coins for every plate/);
});

test("nothing that could be counted is no bet that was won", () => {
  const nobody = {
    ...felt,
    hits: { careful: 0, follow: 0, hasty: 0 },
    lead: undefined,
  };
  const [a, b] = settle([bet("attention", 30), bet("warning", 3)], nobody);
  for (const row of [a, b]) {
    assert.equal(row.kept, false);
    assert.equal(row.came, undefined);
    assert.match(row.text, /nothing happened that could be counted/);
  }
});

test("a lost bet weighs a little and is never counted twice", () => {
  const bets = [bet("choice", 4), bet("answers", 20)];
  const one = held(played(), bets);
  assert.deepEqual(
    one.weak.map((w) => w.what),
    ["bet-choice", "bet-answers"],
  );
  assert.equal(badness(held(one, bets).weak), 2);
  const single = [{ what: "single", weight: 3, text: "No choice" }];
  assert.deepEqual(
    held(played({}, single), bets).weak.map((w) => w.what),
    ["single", "bet-answers"],
  );
  assert.equal(reportOf(one).bets?.length, 2);
  // Older games have none, for them nothing changes.
  const old = played();
  assert.equal(held(old, []), old);
  assert.equal("bets" in reportOf(old), false);
});

test("whoever bets reads what can be counted and what holds for every game", () => {
  const rows = betting();
  assert.ok(
    rows.some((r) => r.measure === "first" && r.everyGame === "at most 45"),
  );
  assert.ok(rows.every((r) => r.says.length > 20));
});
