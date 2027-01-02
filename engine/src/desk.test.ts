import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { agreed, answer, desk, open } from "../scripts/desk.ts";
import { load, store } from "./session.ts";

test("questions of the engine can be answered through files, tools included", async () => {
  const folder = mkdtempSync(join(tmpdir(), "risebrick-desk-"));
  const model = desk(folder, () => {});
  const signal = new AbortController().signal;
  const asked = async () => {
    while (!open(folder)) await new Promise((done) => setTimeout(done, 20));
    return JSON.parse(readFileSync(open(folder)!, "utf8"));
  };
  const messages: { role: string; content: unknown }[] = [
    {
      role: "user",
      content: JSON.stringify({ agent: "designer", brief: "x" }),
    },
  ];
  const turn = () => JSON.stringify({ system: "s", messages, tools: [] });

  let reply = model.complete(turn(), signal);
  assert.equal((await asked()).message.brief, "x");
  assert.throws(() => answer(folder, '{"nope":1}'), /Expected/);
  answer(folder, '{"tools":[{"name":"lookup_api","input":{"class":"Part"}}]}');
  const first = await reply;
  assert.equal(first.stop, "tool_use");
  assert.equal(first.usd, 0);

  messages.push(
    { role: "assistant", content: first.content },
    { role: "user", content: [{ type: "tool_result", content: "ok" }] },
  );
  reply = model.complete(turn(), signal);
  assert.equal((await asked()).tool_results[0].content, "ok");
  answer(folder, '{"final":{"name":"A"}}');
  assert.deepEqual(JSON.parse((await reply).text), { name: "A" });
  assert.equal(open(folder), undefined);
  assert.throws(() => answer(folder, '{"final":1}'), /no open question/);
});

test("an interrupted build goes on with the concept it had chosen", () => {
  const folder = mkdtempSync(join(tmpdir(), "risebrick-agreed-"));
  assert.equal(agreed(folder, "a"), undefined);
  const old = load(fileURLToPath(new URL("../concepts/wurf", import.meta.url)));
  store(join(folder, "concepts", "1"), { ...old, idea: "a", chosen: 2 });
  store(join(folder, "concepts", "2"), { ...old, idea: "b", chosen: 1 });
  // Asked again before anything was chosen, that is no agreement.
  store(join(folder, "concepts", "3"), {
    ...old,
    idea: "a",
    chosen: undefined,
  });
  assert.equal(agreed(folder, "a")?.chosen, 2);
  assert.equal(agreed(folder, "c"), undefined);
});
