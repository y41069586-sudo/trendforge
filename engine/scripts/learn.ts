/**
 * npm run learn -- <folder of a build>: shows what the director found out there
 * and takes it over with --keep. Never out of a private game of a customer.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { keepLessons, Lesson } from "../src/lessons.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { keep: { type: "boolean", default: false } },
});
const from = positionals[0];
if (!from || !existsSync(from))
  throw Error("npm run learn -- <Ordner eines Baus> [--keep]");
const files = statSync(from).isDirectory()
  ? readdirSync(from, { recursive: true, encoding: "utf8" })
      .filter((f) => /(^|[/\\])lessons\.json$/.test(f))
      .map((f) => join(from, f))
  : [from];
const lessons = files.flatMap((f) =>
  z.array(Lesson).parse(JSON.parse(readFileSync(f, "utf8"))),
);
for (const l of lessons)
  console.log(
    `\nWenn: ${l.when}\nDann: ${l.did}\nWarum: ${l.why}\nVorher:  ${l.before.numbers} (${l.before.weak.join(", ") || "keine Schwäche"})\nNachher: ${l.after.numbers} (${l.after.weak.join(", ") || "keine Schwäche"})`,
  );
if (!lessons.length) console.log("Dort hat niemand etwas herausgefunden.");
else if (values.keep)
  console.log(`\n${keepLessons(lessons)} übernommen in research/lessons.json.`);
else
  console.log(
    "\nNur gezeigt. Mit --keep gelten sie für jedes spätere Spiel. Kundenspiele nur mit Erlaubnis.",
  );
