/**
 * npm run audit -- <folder of a build>: what every request of it was made of, and
 * what was sent more often than needed. The build has to run with
 * RISEBRICK_RECORD=1. Reads files, asks nobody and costs nothing.
 *
 *   --count <model>   asks the service how many tokens the parts have. Counting
 *                     is free there, and needs the key.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { parseArgs } from "node:util";
import {
  apiKey,
  heads,
  requestOf,
  sizeOf,
  type Completion,
  type Turn,
} from "../src/llm.ts";
import { replay } from "../src/prefix.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { count: { type: "string" }, json: { type: "boolean" } },
});
const base = positionals[0];
const dir = [
  join(base ?? "", "project", "requests"),
  join(base ?? "", "requests"),
].find((d) => base && existsSync(d));
if (!dir) {
  console.error("Kein Ordner requests da. Der Bau braucht RISEBRICK_RECORD=1.");
  process.exit(1);
}
type Kept = {
  id: string;
  agent: string;
  at: number;
  text: string;
  got: Completion;
};
const all = readdirSync(dir)
  .map(
    (f) =>
      JSON.parse(gunzipSync(readFileSync(join(dir, f))).toString()) as Kept,
  )
  .sort((a, b) => a.at - b.at);
const played = replay(
  all.map(({ text, at }) => ({
    body: requestOf(text, "one", { cache: true }),
    at,
    began: at,
  })),
);
const size = (v: unknown) => Buffer.byteLength(JSON.stringify(v) ?? "");
type Row = {
  requests: number;
  tools: number;
  rules: number;
  material: number;
  history: number;
  /** Bytes of fields another request of this order had word for word. */
  again: number;
  schema: number;
  answers: number;
  longest: number;
  room: number;
  found: number;
};
const rows: Record<string, Row> = {};
const seen = new Map<string, string>();
const twice: Record<string, number> = {};
for (const [i, { agent, text, got }] of all.entries()) {
  const turn = JSON.parse(text) as Turn;
  const r = (rows[agent] ??= {
    requests: 0,
    tools: 0,
    rules: 0,
    material: 0,
    history: 0,
    again: 0,
    schema: 0,
    answers: 0,
    longest: 0,
    room: sizeOf(turn).output,
    found: 0,
  });
  r.requests++;
  r.tools += turn.tools.length ? size(turn.tools) : 0;
  r.rules += size(turn.system);
  r.material += size(turn.messages[0]);
  r.history += size(turn.messages.slice(1));
  r.answers += got.output;
  r.longest = Math.max(r.longest, got.output);
  r.found += played[i].read;
  if (turn.messages.length > 1) continue;
  const { data } = JSON.parse(String(turn.messages[0].content)) as {
    data: Record<string, unknown>;
  };
  r.schema += data.schema ? size(data.schema) : 0;
  for (const [k, v] of Object.entries(data)) {
    const bytes = size(v);
    const print = JSON.stringify(v);
    if (bytes < 400 || k === "schema") continue;
    if (seen.has(print)) {
      r.again += bytes;
      twice[k] = (twice[k] ?? 0) + bytes;
    } else seen.set(print, agent);
  }
}
if (values.json) console.log(JSON.stringify({ rows, twice }, null, 2));
else {
  const kb = (n: number) => (n / 1000).toFixed(1);
  console.table(
    Object.fromEntries(
      Object.entries(rows)
        .sort(
          ([, a], [, b]) =>
            b.tools +
            b.rules +
            b.material +
            b.history -
            (a.tools + a.rules + a.material + a.history),
        )
        .map(([k, r]) => [
          k,
          {
            requests: r.requests,
            "tools kB": kb(r.tools),
            "rules kB": kb(r.rules),
            "material kB": kb(r.material),
            "history kB": kb(r.history),
            "said before kB": kb(r.again),
            "answer form kB": kb(r.schema),
            "found again (tokens, guessed)": r.found,
            "longest answer": `${r.longest} of ${r.room}`,
          },
        ]),
    ),
  );
  console.log("Sent more than once, by field (kB):", twice);
}
if (values.count) {
  const key = apiKey();
  if (!key) throw Error("RISEBRICK_API_KEY is missing");
  const last = new Map(all.map((k) => [k.agent, k]));
  for (const [agent, { text }] of last) {
    const {
      stream: _,
      max_tokens: __,
      ...body
    } = requestOf(text, values.count, {
      cache: true,
    });
    const res = await fetch(
      "https://api.anthropic.com/v1/messages/count_tokens",
      { method: "POST", headers: heads(key), body: JSON.stringify(body) },
    );
    const said = (await res.json()) as {
      input_tokens?: number;
      error?: { message: string };
    };
    console.log(
      `${agent}: ${said.input_tokens ?? "refused, " + said.error?.message} tokens in the last request`,
    );
  }
}
