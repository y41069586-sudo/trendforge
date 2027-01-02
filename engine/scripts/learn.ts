/**
 * npm run learn -- <folder of a build>: shows what the director found out there
 * and takes it over with --keep. Never out of a private game of a customer.
 *
 * npm run learn -- <folder> also shows how the chosen ideas went (record.json).
 * npm run learn -- --said "<what happened>" --so "<what to do next time>"
 *   --game "<kind of game>" --cards alive,goal [--good]   somebody saw it and said so
 * npm run learn -- --idea "<the idea in one sentence>" --said "<their words>"
 *   --so "<what it means for the next idea>" [--good]   about a whole idea
 */
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { keepRows, Row } from "../src/record.ts";
import { design } from "../src/mind.ts";
import { Tried, tried } from "../src/imagine.ts";
import { causes, keepLearned, Learned } from "../src/learned.ts";
import { keepLessons, Lesson } from "../src/lessons.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    keep: { type: "boolean", default: false },
    said: { type: "string" },
    so: { type: "string" },
    game: { type: "string" },
    cards: { type: "string" },
    idea: { type: "string" },
    good: { type: "boolean", default: false },
  },
});
if (values.idea) {
  const row = Tried.parse({
    at: new Date().toISOString().slice(0, 10),
    from: "person",
    idea: values.idea,
    good: values.good,
    said: values.said,
    so: values.so,
  });
  const file = new URL("../research/tried.json", import.meta.url);
  const all = JSON.parse(readFileSync(file, "utf8"));
  const there = tried().some((t) => t.idea === row.idea && t.said === row.said);
  if (!there)
    writeFileSync(
      file,
      JSON.stringify({ ...all, rows: [...all.rows, row] }, null, 2) + "\n",
    );
  console.log(there ? "Das stand schon da." : "Gemerkt für jede spätere Idee.");
  process.exit(0);
}
if (values.said) {
  const cards = (values.cards ?? "").split(",").filter(Boolean);
  const known = design.cards.map((c) => c.id);
  const strange = cards.filter((c) => !known.includes(c));
  if (!cards.length || strange.length)
    throw Error(
      `--cards: ${strange.join(", ") || "fehlt"}. Es gibt: ${known.join(", ")}`,
    );
  const n = keepRows([
    {
      at: new Date().toISOString().slice(0, 10),
      from: "person",
      game: values.game,
      cards,
      good: values.good,
      happened: values.said,
      so: values.so,
    },
  ]);
  console.log(n ? "Gemerkt für jedes spätere Spiel." : "Das stand schon da.");
  process.exit(0);
}
const from = positionals[0];
if (!from || !existsSync(from))
  throw Error("npm run learn -- <Ordner eines Baus> [--keep]");
const named = (name: string) =>
  statSync(from).isDirectory()
    ? readdirSync(from, { recursive: true, encoding: "utf8" })
        .filter((f) => f.split(/[/\\]/).at(-1) === name)
        .map((f) => join(from, f))
    : from.endsWith(name)
      ? [from]
      : [];
const files = named("lessons.json");
const rows = named("record.json").flatMap((f) =>
  z.array(Row).parse(JSON.parse(readFileSync(f, "utf8"))),
);
for (const r of rows)
  console.log(
    `\n${r.good ? "Gut" : "Schlecht"} (${r.from}), ${r.cards.join(", ")}: ${r.happened}\nNächstes Mal: ${r.so}`,
  );
const lessons = files.flatMap((f) =>
  z.array(Lesson).parse(JSON.parse(readFileSync(f, "utf8"))),
);
for (const l of lessons)
  console.log(
    `\nWenn: ${l.when}\nDann: ${l.did}\nWarum: ${l.why}\nVorher:  ${l.before.numbers} (${l.before.weak.join(", ") || "keine Schwäche"})\nNachher: ${l.after.numbers} (${l.after.weak.join(", ") || "keine Schwäche"})`,
  );
const learned = named("learned.json").map((f) =>
  z
    .object({
      rows: z.array(Learned),
      helped: z
        .record(z.string(), z.object({ told: z.int(), again: z.int() }))
        .default({}),
    })
    .parse(JSON.parse(readFileSync(f, "utf8"))),
);
for (const l of learned.flatMap((l) => l.rows))
  console.log(
    `\nAus dem Bau selbst (${causes[l.cause]})\nWenn: ${l.when}\nDann: ${l.did}\nFrüher merken: ${l.early}`,
  );
const own = learned.some((l) => l.rows.length || Object.keys(l.helped).length);
if (!lessons.length && !rows.length && !own)
  console.log("Dort hat niemand etwas herausgefunden.");
else if (values.keep) {
  for (const l of learned) {
    const n = keepLearned(l.rows, l.helped);
    console.log(
      `\n${n.added} neue Lehren in research/learned.json, ${n.known} schon bekannt${n.dropped.length ? `, ohne Wirkung entfernt: ${n.dropped.join(", ")}` : ""}.`,
    );
  }
  console.log(
    `\n${keepLessons(lessons)} übernommen in research/lessons.json, ${keepRows(rows)} in research/record.json.`,
  );
} else
  console.log(
    "\nNur gezeigt. Mit --keep gelten sie für jedes spätere Spiel. Kundenspiele nur mit Erlaubnis.",
  );
