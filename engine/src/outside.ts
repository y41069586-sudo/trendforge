/**
 * Work of other people. research/outside.json says what was looked at and why it
 * is not in here: that is reading for whoever grows the library, never a part a
 * game could use. And should a file of somebody else come in one day, it needs
 * its papers beside it (origin.json), or the library is refused.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { loadLibrary, type LibrarySystem } from "./library.ts";

const sha = z.string().regex(/^[0-9a-f]{40}$/);
const Looked = z.strictObject({
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  revision: sha,
  lastChange: z.iso.date(),
  licence: z.string(),
  holder: z.string().optional(),
  state: z.enum(["idea", "candidate", "blocked"]),
  what: z.string(),
  found: z.string().min(20),
  /** What the library has for the same need. */
  here: z.array(z.string()).optional(),
});
export const looked = () =>
  z
    .object({ looked: z.iso.date(), projects: z.array(Looked) })
    .parse(
      JSON.parse(
        readFileSync(
          new URL("../research/outside.json", import.meta.url),
          "utf8",
        ),
      ),
    );
/** What was looked at for a need. Every answer says that it is not installed. */
export function outside(ask: string) {
  const words = ask.toLowerCase().match(/[\p{L}\d]{4,}/gu) ?? [];
  return looked()
    .projects.filter((p) =>
      words.some((w) => `${p.repo} ${p.what}`.toLowerCase().includes(w)),
    )
    .map((p) => ({ installed: false as const, ...p }));
}

/** Licences that allow selling a game with the code in it, when their text comes along. */
const sellable = ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC"];
const Origin = z.strictObject({
  repo: z.string().url(),
  revision: sha,
  licence: z.enum(sellable),
  holder: z.string().min(2),
  /** The whole text, as it stood in that revision. */
  text: z.string().min(200),
  notice: z.string().optional(),
  /** Each file of this system that came from there, and its content as it was read. */
  files: z.record(z.string(), z.string().regex(/^[0-9a-f]{64}$/)),
  changed: z.string().min(5),
  reviewed: z.strictObject({ by: z.string().min(2), on: z.iso.date() }),
});
export type Origin = z.infer<typeof Origin>;
/** What code from outside may never do in the game of a customer. */
const forbidden: [RegExp, string][] = [
  [/\brequire\s*\(\s*\d/, "loads a foreign asset"],
  [/\bloadstring\b/, "runs text as code"],
  [/\b[gs]etfenv\b/, "changes the surroundings of other code"],
  [/\b(?:Get|Post|Request)Async\s*\(\s*["'{]/, "talks to the internet"],
  [/InsertService|LoadAsset/, "loads a foreign asset"],
  [/GetDataStore|GetOrderedDataStore|GetGlobalDataStore/, "keeps its own save"],
  [/PromptProductPurchase|PromptGamePassPurchase/, "sells something"],
  [/setclipboard|\bHttpEnabled\b/, "reaches out of the game"],
];
const marks = /copyright|licen[cs]ed? under|all rights reserved|github\.com\//i;

const originOf = (s: LibrarySystem): Origin | undefined => {
  const path = join(s.dir, "origin.json");
  return existsSync(path)
    ? Origin.parse(JSON.parse(readFileSync(path, "utf8")))
    : undefined;
};
/** Everything that is wrong with foreign work in the library. Empty is good. */
export function unvetted(library = loadLibrary()): string[] {
  const out: string[] = [];
  for (const s of library.values()) {
    const code = readdirSync(s.dir).filter((f) => f.endsWith(".luau"));
    let origin: Origin | undefined;
    try {
      origin = originOf(s);
    } catch (error) {
      out.push(
        `${s.id}: origin.json is not complete: ${(error as Error).message.slice(0, 300)}`,
      );
      continue;
    }
    for (const file of code) {
      const text = readFileSync(join(s.dir, file), "utf8");
      if (!origin?.files[file]) {
        if (marks.test(text))
          out.push(
            `${s.id}/${file}: carries the mark of somebody else and has no origin.json`,
          );
        continue;
      }
      if (
        createHash("sha256").update(text).digest("hex") !== origin.files[file]
      )
        out.push(`${s.id}/${file}: is not the file that was reviewed`);
      for (const [what, why] of forbidden)
        if (what.test(text)) out.push(`${s.id}/${file}: ${why}`);
    }
    for (const file of Object.keys(origin?.files ?? {}))
      if (!code.includes(file))
        out.push(`${s.id}: ${file} of origin.json is not there`);
  }
  return out;
}
/** The texts a game has to carry for the systems in it. Nothing without foreign work. */
export function licencesFor(
  order: readonly string[],
  library = loadLibrary(),
): string | undefined {
  const all = order.flatMap((id) => {
    const s = library.get(id);
    const o = s && originOf(s);
    return o
      ? [
          `${id}\n${o.repo} at ${o.revision}\nChanged: ${o.changed}\n\n${o.text.trim()}${o.notice ? "\n\n" + o.notice.trim() : ""}`,
        ]
      : [];
  });
  return all.length ? all.join("\n\n" + "-".repeat(72) + "\n\n") : undefined;
}
