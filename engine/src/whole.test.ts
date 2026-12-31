import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { way } from "../fixtures/developer/minds.ts";
import type { Journey, Walked } from "./journey.ts";
import { closeTo, wholeOf } from "./whole.ts";

const journey = way as Journey;
const files = new Map([["scenarios/round.json", "{}"]]);
const book = (walked: Walked, green = true) => ({
  journey,
  walked,
  versions: [{ n: 1, digest: "now", green, why: "", scenarios: 1, at: "" }],
});
const by = (by: "scenario" | "picture" | "play", digest = "now") => ({
  by,
  what: "round",
  digest,
});

test("only what was shown on the delivered files makes a whole game", () => {
  const all = {
    arrive: by("play"),
    cross: by("scenario", "earlier"),
    caught: by("scenario"),
  };
  const of = (walked: Walked, green?: boolean) =>
    wholeOf(book(walked, green), { digest: "now", files });
  const good = of(all);
  assert.equal(good.whole, true, JSON.stringify(good));
  assert.match(good.decided.proof, /caught|It has got somebody/);
  // Losing is enough, and winning alone as well.
  assert.equal(of({ ...all, caught: undefined! }).decided.ok, false);
  assert.match(
    of({ ...all, caught: by("play") }).decided.proof,
    /no test played up to it/,
  );
  // A picture of an older version says nothing about this one.
  assert.equal(of({ ...all, arrive: by("picture", "old") }).begins.ok, false);
  assert.equal(of(all, false).again.ok, false);
  assert.equal(of({}).whole, false);
  assert.equal(
    wholeOf({ versions: [] }, { digest: "now", files }).whole,
    false,
  );
  const gone = wholeOf(book(all), { digest: "now", files: new Map() });
  assert.match(gone.decided.proof, /which is gone/);
});

test("an idea that was used here before is found", () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const found = closeTo(
    "A cozy night bakery on a tram driving through a sleeping city",
    root,
  );
  assert.ok(
    found.some((f) => f.path.endsWith("trials.json")),
    JSON.stringify(found),
  );
});
