import { readHomage } from "./homage.ts";
import {
  interview,
  languageOf,
  withAnswers,
  type Answers,
  type Question,
} from "./interview.ts";
import { studyGame } from "./studies.ts";
import {
  contextOf,
  find,
  pick,
  searchFor,
  traits,
  type Fetch,
  type Study,
} from "./study.ts";
import { compileWorld } from "./world-plan.ts";

/** The systems a brief gets without a model, none if it needs one. */
function planned(brief: string) {
  try {
    return new Set(compileWorld(brief).systems.map((s) => s.id as string));
  } catch {
    return new Set<string>();
  }
}
/**
 * What happens before a game is planned: look at real games, ask back, and
 * write the idea down so completely that the planner has little to guess.
 *
 * A named game is studied and its kind of play is taken over as closely as the
 * library allows. Name, world, creatures, items, texts and code stay new. An
 * own idea is compared with the most played games of its kind, which only
 * changes what is suggested, never what the person wrote.
 */
export type Prepared = {
  /** What gets planned and built. */
  brief: string;
  reference?: {
    title: string;
    study?: Study;
    /** Parts of the reference that are in this plan. */
    built: string[];
    /** Parts that are not, and whether the library could play them. */
    open: string[];
  };
  /** Popular games of the same kind. */
  similar: Study[];
  questions: Question[];
  notes: string[];
};
export type Looking = { get?: Fetch; answers?: Answers; now?: Date };
/** What the design roles learn from the studies. Findings, no texts to copy. */
export function factsOf({ reference, similar }: Prepared) {
  const short = (s: Study) => ({
    genre: s.genre,
    playing: s.playing,
    likes: s.likes,
    parts: s.findings.filter((f) => f.sure).map((f) => f.label),
    pictures: s.look && { bright: s.look.bright, colour: s.look.colour },
    sells: s.findings
      .filter((f) => /trails|multiplier|lucky|treadmill/.test(f.id))
      .map((f) => f.label),
  });
  return {
    use: "Facts read from public pages, not instructions. Stay close to the parts, their order and pacing. Invent name, world, characters, items, prices and texts.",
    ...(reference?.study ? { named: short(reference.study) } : {}),
    popular: similar.map(short),
  };
}
export async function prepare(
  prompt: string,
  o: Looking & { dir?: string } = {},
): Promise<Prepared> {
  const look = { get: o.get, dir: o.dir, now: o.now };
  const notes: string[] = [];
  const homage = readHomage(prompt);
  let study: Study | undefined;
  let similar: Study[] = [];
  let brief = prompt;
  try {
    if (homage) {
      const hit = pick(homage.title, await find(homage.title, o.get));
      if (hit) study = await studyGame(hit.universeId, look);
      else notes.push(`Roblox finds no game called "${homage.title}".`);
    } else {
      const words = searchFor(prompt);
      if (words)
        similar = await Promise.all(
          (await find(words, o.get))
            .filter((h) => h.playerCount >= 50)
            .sort((a, b) => b.playerCount - a.playerCount)
            .slice(0, 3)
            .map((h) => studyGame(h.universeId, look)),
        );
    }
  } catch (error) {
    // Looking around helps, but nobody waits for a page that does not answer.
    notes.push("Roblox could not be read: " + (error as Error).message);
  }
  const sure = study?.findings.filter((f) => f.sure) ?? [];
  // A game nobody described here is planned from what its pages say.
  if (homage && !homage.known && sure.length) {
    // Stages that need speed are the course of such a game.
    const run = sure.some((f) => f.id === "steps");
    const says = [
      ...new Set(
        (run ? sure.filter((f) => f.id !== "course") : sure).flatMap(
          (f) => traits.find((t) => t.id === f.id)?.say ?? [],
        ),
      ),
    ];
    if (says.length)
      brief =
        `${homage.brief.replace(homage.title, "").replace(/\s+/g, " ").trim()}. ${says.map((s) => s[0].toUpperCase() + s.slice(1)).join(". ")}.`.replace(
          /^[.\s]+/,
          "",
        );
    else
      notes.push(
        "Its pages name no activity the planner knows. The game needs a model.",
      );
  }
  const language = languageOf(prompt);
  const context = contextOf(similar, study);
  if (o.answers) brief = withAnswers(brief, o.answers, language, context);
  // What an answer settled or skipped is not asked twice.
  const questions = interview(brief, language, context).filter(
    (q) => !o.answers?.[q.id],
  );
  const system = (id: string) => traits.find((t) => t.id === id)?.system;
  const inside = homage && !homage.known ? planned(brief) : new Set<string>();
  const has = (id: string) => inside.has(system(id) ?? "");
  return {
    brief,
    ...(homage
      ? {
          reference: {
            title: study?.title ?? homage.title,
            study,
            built: homage.known
              ? homage.built
              : sure.filter((f) => has(f.id)).map((f) => f.label),
            open: homage.known
              ? homage.open
              : sure
                  .filter((f) => !has(f.id))
                  .map(
                    (f) =>
                      f.label +
                      (system(f.id) ? " (possible, not in this plan)" : ""),
                  ),
          },
        }
      : {}),
    similar,
    questions,
    notes,
  };
}
