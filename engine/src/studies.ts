import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readGame, Study, type Fetch } from "./study.ts";

type Options = { get?: Fetch; now?: Date; dir?: string; days?: number };
/** A game is read again after a week, or when a source was missing. */
export async function studyGame(
  universe: number,
  { dir, days = 7, ...o }: Options = {},
): Promise<Study> {
  if (!dir) return readGame(universe, o);
  const file = join(dir, universe + ".json");
  const now = o.now ?? new Date();
  try {
    const old = Study.parse(JSON.parse(readFileSync(file, "utf8")));
    if (
      now.getTime() - Date.parse(old.checked) < days * 864e5 &&
      !old.missing.length
    )
      return old;
  } catch {
    // Nothing usable yet, look again.
  }
  const study = await readGame(universe, { ...o, now });
  mkdirSync(dir, { recursive: true });
  writeFileSync(file + ".new", JSON.stringify(study, null, 2) + "\n");
  renameSync(file + ".new", file);
  return study;
}
