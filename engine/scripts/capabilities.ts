/**
 * Looks up what is ready, and measures how well that works.
 *   npm run capabilities -- "Spieler sollen Haustiere tauschen"
 *   npm run capabilities -- --measure      hits against the questions, old and new
 *   npm run capabilities -- --many 5000    time and size with so many parts
 * Costs nothing and asks nobody outside.
 */
import { readFileSync, readdirSync } from "node:fs";
import { find, listed, shelfOf, type Found } from "../src/capabilities.ts";
import { loadLibrary, type LibrarySystem } from "../src/library.ts";
import { outside } from "../src/outside.ts";

type Row = { ask: string; want?: string[]; not?: string[]; none?: boolean };
type Ids = { ids: string[]; sure: Found["sure"] };
const questions = JSON.parse(
  readFileSync(new URL("../research/questions.json", import.meta.url), "utf8"),
) as { tune: Row[]; test: Row[] };
const library = loadLibrary();
/** The search as it was until the 1st of January 2027, kept to compare with. */
const before = (ask: string): Ids => {
  const terms = ask
    .toLowerCase()
    .split(/[^\p{L}\d]+/u)
    .filter((w) => w.length > 2);
  const ids = [...library.values()]
    .map(({ id, summary }) => ({
      id,
      score: terms.filter((t) => `${id} ${summary}`.toLowerCase().includes(t))
        .length,
    }))
    .sort((a, b) => b.score - a.score)
    .filter((r) => r.score > 0)
    .slice(0, 8)
    .map((r) => r.id);
  return { ids, sure: ids.length ? "good" : "none" };
};
const shelf = shelfOf();
const now = (ask: string): Ids => {
  const f = find(shelf, ask, { most: 8 });
  return { ids: f.hits.map((h) => h.id), sure: f.sure };
};
export function measure(rows: Row[], search: (ask: string) => Ids) {
  const out = {
    asked: 0,
    first: 0,
    three: 0,
    wrong: 0,
    excluded: 0,
    silent: 0,
    unknown: 0,
  };
  const missed: string[] = [];
  for (const r of rows) {
    const { ids, sure } = search(r.ask);
    if (r.none) {
      out.unknown++;
      if (sure !== "good") out.silent++;
      else missed.push(`${r.ask}: claims ${ids.slice(0, 3).join(", ")}`);
      continue;
    }
    if (r.not) {
      out.excluded++;
      const bad = ids.filter((id) => r.not!.includes(id));
      if (bad.length) {
        out.wrong++;
        missed.push(`${r.ask}: excluded, still ${bad.join(", ")}`);
      }
    }
    if (!r.want) continue;
    out.asked++;
    if (r.want.includes(ids[0])) out.first++;
    if (ids.slice(0, 3).some((id) => r.want!.includes(id))) out.three++;
    else missed.push(`${r.ask}: ${ids.slice(0, 3).join(", ") || "nothing"}`);
  }
  return { ...out, missed };
}
const say = (name: string, m: ReturnType<typeof measure>) =>
  console.log(
    `${name}: first ${m.first}/${m.asked}, among three ${m.three}/${m.asked}, excluded shown ${m.wrong}/${m.excluded}, unknown not claimed ${m.silent}/${m.unknown}`,
  );

const args = process.argv.slice(2);
if (args[0] === "--measure") {
  for (const set of ["tune", "test"] as const) {
    say(`${set}, before`, measure(questions[set], before));
    const m = measure(questions[set], now);
    say(`${set}, now   `, m);
    if (args.includes("--missed"))
      for (const x of m.missed) console.log("  " + x);
  }
  // Written by others for another purpose: whole games in one sentence, and one
  // system each of them has to end up with. Most of them never name it.
  const games = readdirSync(new URL("../benchmark/", import.meta.url))
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      const t = JSON.parse(
        readFileSync(new URL("../benchmark/" + f, import.meta.url), "utf8"),
      ) as { prompt: string; criteria: { metric: string; value: string }[] };
      const system = t.criteria.find((c) => c.metric === "system");
      return { ask: t.prompt, want: system ? [system.value] : undefined };
    })
    .filter((r) => r.want);
  say("catalogue, before", measure(games, before));
  say("catalogue, now   ", measure(games, now));
} else if (args[0] === "--many") {
  const many = Number(args[1] ?? 5000);
  const big = new Map<string, LibrarySystem>(library);
  const real = [...library.values()];
  // Copies under other names, their words changed so they are not all the same.
  for (let i = 0; big.size < many; i++) {
    const s = real[i % real.length];
    const id = `${s.id.split("/")[0]}/x${i.toString(36)}`;
    big.set(id, {
      ...s,
      id,
      title: `Part ${i.toString(36)}`,
      dependsOn: [],
      summary: s.summary.replace(/\b[a-z]{6,}\b/g, (w) => w + (i % 97)),
    });
  }
  const t0 = performance.now();
  const large = shelfOf({ library: big });
  const t1 = performance.now();
  for (const r of questions.test) find(large, r.ask);
  const t2 = performance.now();
  const hits = questions.test
    .filter((r) => r.want)
    .filter((r) =>
      find(large, r.ask)
        .hits.slice(0, 3)
        .some((h) => r.want!.includes(h.id)),
    ).length;
  console.log(
    `${big.size} parts: index ${Math.round(t1 - t0)} ms, one question ${((t2 - t1) / questions.test.length).toFixed(1)} ms, still among three ${hits}/${questions.test.filter((r) => r.want).length}`,
  );
  for (const how of ["list", "both"] as const)
    console.log(`  ${how}: ${listed(big, how).length} characters in the rules`);
} else if (args.length) {
  const ask = args.join(" ");
  const { hits, sure, without } = find(shelf, ask);
  console.log(JSON.stringify({ installed: hits, sure, without }, null, 1));
  // Said apart, because none of it is part of the engine.
  console.log(
    "Only looked at, not installed:",
    JSON.stringify(outside(ask), null, 1),
  );
} else
  console.log(
    'npm run capabilities -- "what you need" | --measure | --many 5000',
  );
