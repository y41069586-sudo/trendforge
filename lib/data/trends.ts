import { localized } from "@/lib/language";
import english from "./roblox-mechanics.en.json";
/**
 * Real Roblox chart data from `roblox-snapshot.json` (built by
 * `npm run snapshot:roblox`) plus the mechanic analysis in
 * `roblox-mechanics.json`. Shaped exactly like the future Supabase rows
 * (`trend_games`, `trend_snapshots`, `mechanics`), so Phase 3/4 only swaps
 * the source. No history yet: growth and score stay null until the scanner
 * has collected 24 h of snapshots.
 */
import type {
  Mechanic,
  TrendGame,
  TrendRiser,
  TrendSnapshot,
  TrendSortId,
} from "@/lib/types";
import analysis from "./roblox-mechanics.json";
import snapshot from "./roblox-snapshot.json";

interface RawGame {
  universe_id: number;
  root_place_id: number;
  name: string;
  description: string | null;
  genre: string | null;
  subgenre: string | null;
  creator: string;
  created: string | null;
  playing: number;
  visits: number;
  favorites: number;
  up_votes: number | null;
  down_votes: number | null;
  icon_url: string | null;
  thumbnail_urls: string[];
  has_preview_video: boolean;
}

const RAW = snapshot.games as unknown as Record<string, RawGame>;
const SORTS = snapshot.sorts as Record<TrendSortId, number[]>;

/** When the snapshot was taken (ISO). */
export const TRENDS_TAKEN_AT: string = snapshot.taken_at;
export const SORT_LABEL: Record<TrendSortId, string> = {
  "up-and-coming": "Up-and-Coming",
  "top-trending": "Top Trending",
};

export const mechanics = localized((de): Mechanic[] => analysis.items
  .filter((a) => RAW[a.universe_id])
  .map((a) => ({
    id: `mech-${a.universe_id}`,
    universe_id: a.universe_id,
    mechanic_tag: a.mechanic_tag,
    core_loop: a.core_loop,
    monetization: a.monetization,
    ...(!de && english[String(a.universe_id) as keyof typeof english]),
    analyzed_at: analysis.analyzed_at,
  })));

function toGame(g: RawGame): TrendGame {
  return {
    universe_id: g.universe_id,
    root_place_id: g.root_place_id,
    name: g.name,
    description: g.description,
    genre: g.genre,
    subgenre: g.subgenre,
    creator: g.creator,
    icon_url: g.icon_url,
    thumbnail_urls: g.thumbnail_urls,
    has_preview_video: g.has_preview_video,
    roblox_created_at: g.created,
    first_seen_at: TRENDS_TAKEN_AT,
  };
}

function toSnapshot(
  g: RawGame,
  sort: TrendSortId,
  rank: number,
): TrendSnapshot {
  return {
    universe_id: g.universe_id,
    taken_at: TRENDS_TAKEN_AT,
    playing: g.playing,
    visits: g.visits,
    favorites: g.favorites,
    up_votes: g.up_votes,
    down_votes: g.down_votes,
    sort_name: sort,
    rank,
  };
}

/** Games of one Roblox chart, in chart order. */
export function getRisers(sort: TrendSortId, de: boolean): TrendRiser[] {
  const out: TrendRiser[] = [];
  (SORTS[sort] ?? []).forEach((id, i) => {
    const g = RAW[id];
    if (!g) return;
    out.push({
      game: toGame(g),
      mechanic: mechanics[de ? "de" : "en"].find((m) => m.universe_id === g.universe_id) ?? null,
      sort,
      snapshots: [toSnapshot(g, sort, i + 1)],
      score: null,
      growth_24h: null,
      growth_72h: null,
      rank_now: i + 1,
      rank_72h_ago: null,
    });
  });
  return out;
}

/** Default list: Roblox "Up-and-Coming". */
export const trendRisers = localized(de => getRisers("up-and-coming", de));
export const trendingRisers = localized(de => getRisers("top-trending", de));

export const latest = (r: TrendRiser) => r.snapshots[r.snapshots.length - 1];

/** Share of likes, 0–1, or null without votes. */
export function likeRatio(s: TrendSnapshot): number | null {
  const up = s.up_votes ?? 0;
  const down = s.down_votes ?? 0;
  return up + down > 0 ? up / (up + down) : null;
}
