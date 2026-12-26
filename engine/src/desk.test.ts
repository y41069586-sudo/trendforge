import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { answer, desk, open } from "../scripts/desk.ts";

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
