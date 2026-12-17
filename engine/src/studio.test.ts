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
test("discovered plan drafts cannot run with unresolved inputs", async () => {
  const { draftPlan } = await import("./studio.ts");
  const tools = [
    "user_keyboard_input",
    "user_mouse_input",
    "character_navigation",
    "screen_capture",
    "get_console_output",
  ].map((name) => ({
    name,
    inputSchema: { required: ["studio_id", "installed_arg"] },
  }));
  const draft = draftPlan(4, tools);
  assert.throws(() => validatePlan(draft, tools), /Complete/);
  assert.equal(
    draft.steps.filter((s) => s.name === "get_console_output").length,
    4,
  );
  assert.equal(
    draft.steps.filter((s) => s.name === "screen_capture").length,
    8,
  );
  assert.ok(
    draft.steps.every((s) => s.args.installed_arg === "REPLACE_installed_arg"),
  );
});
test("local capture triage detects black screens, malformed images and console warnings", async () => {
  const { inspectFrame, consoleSummary } = await import("./studio.ts");
  const sharp = (await import("sharp")).default;
  const png = await sharp({
    create: { width: 720, height: 405, channels: 3, background: "black" },
  })
    .png()
    .toBuffer();
  assert.equal((await inspectFrame(png)).review, true);
  await assert.rejects(inspectFrame(Buffer.from("invalid")));
  assert.deepEqual(consoleSummary("initializing\nWARNING private"), {
    lines: 2,
    flagged: 1,
    review: true,
  });
});
