/**
 * What the library should learn next. The notes on 500 real games say what comes
 * up again and again, this counts it and sets it against the building blocks that
 * exist. Counted are own notes from looking at games, not their code: it says what
 * is common, not what makes a game good.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadLibrary, type LibrarySystem } from "./library.ts";

const read = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`../research/${name}`, import.meta.url), "utf8"),
  ) as unknown;
type Row = [
  id: string,
  group: string,
  does: string,
  find: string,
  by: string[],
];
type Game = { kind: string; record: Record<string, unknown> };

/** Everything a note says, its tags in front. German words say the same again. */
function text(game: Game): string {
  const r = game.record as {
    words: { en: string[] };
    parts: string[];
    acts: string[];
  } & Record<string, unknown>;
  const said = [
    ..."pitch hook loop start special progress social world look hud shop"
      .split(" ")
      .map((k) => r[k]),
    r.words.en,
  ].flatMap((v) => (typeof v === "string" ? [v] : Array.isArray(v) ? v : []));
  return [
    r.parts.map((p) => `part:${p}`).join(" "),
    r.acts.map((a) => `act:${a}`).join(" "),
    ...said.map(String),
  ]
    .join("\n")
    .toLowerCase();
}
/** Words of Luau a block spares, about: four signs are one token. */
export const codeTokens = (s: LibrarySystem) =>
  Math.round(
    (["server", "client", "shared"] as const)
      .filter((k) => s.sides[k])
      .reduce(
        (n, k) => n + readFileSync(join(s.dir, `${k}.luau`), "utf8").length,
        0,
      ) / 4,
  );

export type Need = {
  id: string;
  group: string;
  does: string;
  by: string[];
  games: number;
  /** In how many of the ten kinds of games it comes up at least twice. */
  kinds: number;
  /** Code nobody writes again when a game uses it. A guess where none exists. */
  tokens: number;
  /** games x kinds x tokens, in thousands. Only for the order. */
  worth: number;
};
export function needs(library = loadLibrary()): Need[] {
  const games = (read("games.json") as { games: Game[] }).games;
  const notes = games.map((g) => ({ kind: g.kind, text: text(g) }));
  const sizes = [...library.values()].map(codeTokens).sort((a, b) => a - b);
  const usual = sizes[Math.floor(sizes.length / 2)] ?? 0;
  return (read("needs.json") as { needs: Row[] }).needs
    .map(([id, group, does, find, by]) => {
      const is = new RegExp(find);
      const met = notes.filter((n) => is.test(n.text));
      const count = new Map<string, number>();
      for (const m of met) count.set(m.kind, (count.get(m.kind) ?? 0) + 1);
      const kinds = [...count.values()].filter((n) => n > 1).length;
      const known = by.flatMap((b) => {
        const s = library.get(b);
        return s ? [codeTokens(s)] : [];
      });
      const tokens = known.length ? Math.max(...known) : usual;
      return {
        id,
        group,
        does,
        by,
        games: met.length,
        kinds,
        tokens,
        worth: Math.round((met.length * kinds * tokens) / 1000),
      };
    })
    .sort((a, b) => b.worth - a.worth);
}
/** How much of what the games need is there, each need as heavy as it is common. */
export function covered(list = needs()) {
  const all = list.reduce((n, x) => n + x.games, 0);
  const there = list.filter((x) => x.by.length);
  return {
    needs: list.length,
    there: there.length,
    share: there.reduce((n, x) => n + x.games, 0) / all,
  };
}
