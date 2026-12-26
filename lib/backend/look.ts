import "server-only";
import { cacheLife } from "next/cache";
import { named, recall, type Relative, type Studied } from "@/engine/src/brain";
import { readHomage } from "@/engine/src/homage";
import type { Context } from "@/engine/src/interview";
import { contextOf, find, pick, readGame, searchFor, type Study } from "@/engine/src/study";
import { displayName } from "@/lib/roblox/format";

/** Real games Risebrick looked at, and what they change about the questions. */
export type Looked = {
  context: Context;
  games: Array<{ name: string; playing: number; url: string }>;
  /** Set when the idea names one game. */
  reference?: string;
};
const known = ({ title, playing, url }: Studied) => ({ name: displayName(title), playing, url });
/** Related games the engine studied before, next to the ones found just now. */
const kin = (relatives: Relative[], found: Study[]) =>
  relatives.length < 3
    ? []
    : relatives.map((r) => r.game).filter((g) => !found.some((s) => s.universe === g.record.universe)).slice(0, 3).map(known);
const card = (s: Study) => ({ name: displayName(s.title), playing: s.playing, url: s.sources[0] });

async function study(universe: number) {
  "use cache";
  cacheLife("days");
  return readGame(universe);
}
async function hits(words: string) {
  "use cache";
  cacheLife("hours");
  return find(words);
}
/** One game by its number, e.g. the one a trend was read from. */
export async function lookAtGame(universe: number): Promise<Looked> {
  const s = await study(universe);
  return { context: contextOf([], s), games: [card(s)], reference: displayName(s.title) };
}
export async function lookAround(idea: string): Promise<Looked> {
  const homage = readHomage(idea);
  if (homage) {
    const title = homage.title.slice(0, 60);
    const twin = named(title);
    // A studied game is understood without asking Roblox again.
    if (twin) return { context: contextOf([], undefined, { named: twin.record }), games: [known(twin)], reference: displayName(twin.title) };
    const hit = pick(title, await hits(title));
    return hit ? lookAtGame(hit.universeId) : { context: {}, games: [] };
  }
  const words = searchFor(idea);
  const relatives = recall(idea);
  if (!words) return { context: contextOf([], undefined, { relatives }), games: kin(relatives, []) };
  const top = (await hits(words))
    .filter((h) => h.playerCount >= 50)
    .sort((a, b) => b.playerCount - a.playerCount)
    .slice(0, 3);
  const games = await Promise.all(top.map((h) => study(h.universeId)));
  return { context: contextOf(games, undefined, { relatives }), games: [...games.map(card), ...kin(relatives, games)] };
}
