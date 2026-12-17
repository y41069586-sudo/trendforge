/**
 * Builds `lib/data/roblox-snapshot.json`: the current Roblox charts
 * (Up-and-Coming, Top Trending) with live numbers, icons and official
 * thumbnails. Stand-in for the Phase-4 scanner until Supabase is connected.
 *
 *   npm run snapshot:roblox  (Node ≥ 22.18, type stripping)
 *
 * Only public game data is stored (no player data).
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  ROBLOX_SORTS,
  fetchGameDetails,
  fetchHasPreviewVideo,
  fetchIcons,
  fetchSorts,
  fetchThumbnails,
  fetchVotes,
} from "../lib/roblox/endpoints.ts";

const PER_SORT = 30;
const OUT = process.env.SNAPSHOT_OUT ?? fileURLToPath(new URL("../lib/data/roblox-snapshot.json", import.meta.url));

const sorts = await fetchSorts();
if (!sorts) {
  console.error("Explore API not reachable or changed shape, snapshot left unchanged.");
  process.exit(1);
}

const sortIds: Record<string, number[]> = {};
for (const id of ROBLOX_SORTS) sortIds[id] = (sorts[id] ?? []).slice(0, PER_SORT).map((g) => g.universeId);
const ids = [...new Set(Object.values(sortIds).flat())];

const [details, votes, icons, thumbs] = await Promise.all([fetchGameDetails(ids), fetchVotes(ids), fetchIcons(ids), fetchThumbnails(ids, 3)]);
const videos = new Map<number, boolean>();
for (const id of ids) videos.set(id, await fetchHasPreviewVideo(id));

const games: Record<string, unknown> = {};
for (const d of details) {
  const v = votes.find((x) => x.id === d.id);
  games[d.id] = {
    universe_id: d.id,
    root_place_id: d.rootPlaceId,
    name: d.name,
    description: d.description ? d.description.slice(0, 700) : null,
    genre: d.genre_l1 || d.genre || null,
    subgenre: d.genre_l2 || null,
    creator: d.creator.name,
    creator_verified: d.creator.hasVerifiedBadge,
    created: d.created,
    updated: d.updated,
    playing: d.playing,
    visits: d.visits,
    favorites: d.favoritedCount,
    up_votes: v?.upVotes ?? null,
    down_votes: v?.downVotes ?? null,
    icon_url: icons.get(d.id) ?? null,
    thumbnail_urls: thumbs.get(d.id) ?? [],
    has_preview_video: videos.get(d.id) ?? false,
  };
}

for (const id of ROBLOX_SORTS) sortIds[id] = sortIds[id].filter((u) => games[u]);

writeFileSync(OUT, JSON.stringify({ taken_at: new Date().toISOString(), source: "roblox-public-api", sorts: sortIds, games }, null, 1) + "\n");
console.log(`Snapshot: ${Object.keys(games).length} games → ${OUT}`);
