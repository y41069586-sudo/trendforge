import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePlan } from "./studio.ts";
test("Studio evidence requires every checkpoint, distinct routes and console", () => {
  const args = { studio_id: "one" };
  const tools = [
    "character_navigation",
    "screen_capture",
    "get_console_output",
  ].map((name) => ({ name, inputSchema: { required: ["studio_id"] } }));
  const steps = [
    { name: "character_navigation", args },
    ...[
      "intro",
      "card",
      "locker",
      "door",
      "chase",
      "down",
      "revive",
      "finale",
    ].map((checkpoint) => ({ name: "screen_capture", checkpoint, args })),
    { name: "get_console_output", args },
  ];
  assert.equal(validatePlan({ players: 1, steps }, tools).players, 1);
  assert.throws(() => validatePlan({ players: 4, steps }, tools), /distinct/);
  assert.throws(
    () => validatePlan({ players: 1, steps: steps.slice(0, -1) }, tools),
    /Console/,
  );
  assert.throws(
    () => validatePlan({ players: 1, steps: steps.slice(0, -2) }, tools),
    /capture/,
  );
});
