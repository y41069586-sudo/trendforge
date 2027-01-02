/**
 * Whether what was handed over is a whole game: it begins, one gets further, it
 * is decided, and one plays again. Read from the way of the player and what was
 * shown of it, not from what anybody says about the game. And whether an order
 * is really new to this engine.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Book } from "./project.ts";
import { overlap } from "./spark.ts";

export type Shown = {
  ok: boolean;
  /** What a person can look at to see for themselves. */
  proof: string;
};
export type Whole = Record<"begins" | "goesOn" | "decided" | "again", Shown> & {
  whole: boolean;
};

/**
 * A scenario counts, because it was played again on exactly the files that were
 * delivered. Whatever was only looked at counts for the files it was seen on.
 */
export function wholeOf(
  book: Pick<Book, "journey" | "walked" | "versions">,
  delivered: { digest: string; files: { has(path: string): boolean } },
): Whole {
  const { journey: j, walked = {} } = book;
  const green = book.versions.some(
    (v) => v.digest === delivered.digest && v.green,
  );
  /** played: only a scenario counts, looking at it says nothing about a rule. */
  const shown = (id?: string, played = false): Shown => {
    const name = j?.beats.find((b) => b.id === id)?.name;
    if (!id || !name) return { ok: false, proof: "There is no such moment" };
    const w = walked[id];
    if (!w) return { ok: false, proof: `${name}: never walked` };
    if (w.by === "scenario") {
      const there = delivered.files.has(`scenarios/${w.what}.json`);
      return {
        ok: there && green,
        proof: `${name}: scenario "${w.what}"${there ? (green ? ", played on the delivered files" : ", but these files did not pass") : ", which is gone"}`,
      };
    }
    const same = w.digest === delivered.digest;
    return {
      ok: same && !played,
      proof: `${name}: ${w.by} "${w.what}"${same ? (played ? ", but no test played up to it" : "") : ", seen on an earlier version"}`,
    };
  };
  const { won, lost, again } = j?.round ?? {};
  const ends = [won, lost].filter((id) => id !== undefined);
  const middle = (j?.beats ?? []).filter(
    (b) => b.id !== j!.start && !ends.includes(b.id),
  );
  const steps = middle.map((b) => shown(b.id));
  const decided = ends.map((id) => shown(id, true));
  const out = {
    begins: shown(j?.start),
    goesOn: {
      ok: steps.some((s) => s.ok),
      proof:
        steps.map((s) => s.proof).join(" | ") ||
        "Nothing lies between beginning and end",
    },
    decided: {
      ok: decided.some((s) => s.ok),
      proof:
        decided.map((s) => s.proof).join(" | ") ||
        "Nobody can win or lose here",
    },
    again: again
      ? shown(again, true)
      : { ok: false, proof: "Nothing says how one plays again" },
  };
  return { ...out, whole: Object.values(out).every((s) => s.ok) };
}

/** Every sentence in a file that could have been an order or a finished idea. */
const linesOf = (path: string, text: string): string[] => {
  if (!path.endsWith(".json")) return text.split(/\n|(?<=[.!?])\s/);
  const out: string[] = [];
  try {
    JSON.parse(text, (_, v: unknown) => {
      if (typeof v === "string") out.push(v);
      return v;
    });
  } catch {
    return text.split("\n");
  }
  return out;
};
/**
 * What in this repository is close to an idea. Compared by words, so it finds
 * the same thing said again and not the same thing said completely differently.
 */
export function closeTo(
  idea: string,
  root: string,
): { path: string; text: string; share: number }[] {
  const paths = execFileSync(
    "git",
    [
      "ls-files",
      "engine/concepts",
      "engine/examples",
      "engine/fixtures",
      "engine/abilities",
      "engine/research",
      "engine/library",
      "engine/*.md",
      "docs",
      "*.md",
    ],
    { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 },
  )
    .split("\n")
    .filter((p) => /\.(?:json|md|ts)$/.test(p));
  const out = [];
  for (const path of paths) {
    let text;
    try {
      text = readFileSync(join(root, path), "utf8");
    } catch {
      continue;
    }
    if (text.length > 3_000_000) continue;
    for (const line of linesOf(path, text)) {
      const said = line.trim();
      // Long texts hold every word sooner or later, short ones say nothing.
      if (said.length < 20 || said.length > 400) continue;
      const share = overlap(idea, said);
      if (share >= 0.6) out.push({ path, text: said, share });
    }
  }
  return out.sort((a, b) => b.share - a.share).slice(0, 12);
}
