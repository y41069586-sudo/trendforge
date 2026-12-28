import assert from "node:assert/strict";
import { test } from "node:test";
import { creatureOf } from "./who.ts";

test("an idea that makes a creature of its players says which one", () => {
  const is = (text: string) => creatureOf([text]);
  assert.equal(is("Man ist eine Ameise in einer riesigen Küche."), "ameise");
  assert.equal(is("Du bist ein kleiner Hai und frisst Fische"), "hai");
  assert.equal(is("You are a cat who breaks things"), "cat");
  assert.equal(is("Everybody plays as a tiny snail"), "snail");
  assert.equal(is("Klettere als Ameise durch Omas Küche"), "ameise");
});
test("who only meets creatures stays a person", () => {
  const is = (text: string) => creatureOf([text]);
  assert.equal(
    is("Ich will Pilot sein und durch ein Gewitter fliegen"),
    undefined,
  );
  assert.equal(is("Ein Hai jagt dich durch das Schwimmbad"), undefined);
  assert.equal(is("Collect dragons and raise them on your farm"), undefined);
  assert.equal(is("Man ist Wärter in einem Zoo mit Affen"), undefined);
  assert.equal(
    is("Ein kleines Restaurant, das ich mit Freunden führe."),
    undefined,
  );
});
