/**
 * Public Roblox web endpoints used by the trend scanner.
 *
 * - Explore API (`apis.roblox.com/explore-api`) is NOT officially documented.
 *   It can change without notice, so every call logs and returns `null`
 *   instead of throwing; callers keep the last good data.
 * - games / thumbnails endpoints are public and need no auth.
 *
 * Server-side only (no secrets involved, but Roblox does not send CORS
 * headers for browsers). Phase 4 calls these from a scheduled function;
 * `scripts/roblox-snapshot.ts` uses them to build a static snapshot.
 */

export const ROBLOX_SORTS = ["up-and-coming", "top-trending"] as const;
export type RobloxSortId = (typeof ROBLOX_SORTS)[number];

export interface ExploreGame {
  universeId: number;
  rootPlaceId: number;
  name: string;
  playerCount: number;
  totalUpVotes: number;
  totalDownVotes: number;
  isSponsored: boolean;
  genreL1?: string;
}

export interface GameDetails {
  id: number;
  rootPlaceId: number;
  name: string;
  description: string | null;
  creator: { id: number; name: string; type: "User" | "Group"; hasVerifiedBadge: boolean };
  playing: number;
  visits: number;
  favoritedCount: number;
  genre: string;
  genre_l1?: string;
  genre_l2?: string;
  created: string;
  updated: string;
}

export interface GameVotes {
  id: number;
  upVotes: number;
  downVotes: number;
}

export interface ThumbnailResult {
  targetId: number;
  state: string;
  imageUrl: string | null;
}

export interface GameMedia {
  assetType: "Image" | "GamePreviewVideo" | string;
  imageId: number | null;
  videoId?: string | null;
}

const UA = { accept: "application/json" };

async function getJson<T>(url: string, label: string): Promise<T | null> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: UA });
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1500 * attempt));
        continue;
      }
      if (!res.ok) {
        console.warn(`[roblox] ${label}: HTTP ${res.status}`);
        return null;
      }
      return (await res.json()) as T;
    } catch (err) {
      console.warn(`[roblox] ${label}: ${(err as Error).message}`);
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  return null;
}

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** Chart sorts from the (undocumented) Explore API. Returns null on any change in shape. */
export async function fetchSorts(): Promise<Partial<Record<RobloxSortId, ExploreGame[]>> | null> {
  const sessionId = crypto.randomUUID();
  const data = await getJson<{ sorts?: Array<{ sortId: string; games?: ExploreGame[] }> }>(
    `https://apis.roblox.com/explore-api/v1/get-sorts?sessionId=${sessionId}&device=computer&country=all`,
    "explore get-sorts",
  );
  if (!data?.sorts) {
    console.warn("[roblox] explore get-sorts: unexpected shape, no `sorts`");
    return null;
  }
  const out: Partial<Record<RobloxSortId, ExploreGame[]>> = {};
  for (const id of ROBLOX_SORTS) {
    const sort = data.sorts.find((s) => s.sortId === id);
    if (!sort?.games) console.warn(`[roblox] explore: sort "${id}" missing`);
    else out[id] = sort.games.filter((g) => !g.isSponsored);
  }
  return out;
}

/** Live data (playing, visits, favorites …) for up to 100 universes per call. */
export async function fetchGameDetails(universeIds: number[]): Promise<GameDetails[]> {
  const out: GameDetails[] = [];
  for (const ids of chunk(universeIds, 50)) {
    const data = await getJson<{ data: GameDetails[] }>(`https://games.roblox.com/v1/games?universeIds=${ids.join(",")}`, "games");
    if (data?.data) out.push(...data.data);
  }
  return out;
}

export async function fetchVotes(universeIds: number[]): Promise<GameVotes[]> {
  const out: GameVotes[] = [];
  for (const ids of chunk(universeIds, 50)) {
    const data = await getJson<{ data: GameVotes[] }>(`https://games.roblox.com/v1/games/votes?universeIds=${ids.join(",")}`, "votes");
    if (data?.data) out.push(...data.data);
  }
  return out;
}

export async function fetchIcons(universeIds: number[], size = "256x256"): Promise<Map<number, string>> {
  const out = new Map<number, string>();
  for (const ids of chunk(universeIds, 50)) {
    const data = await getJson<{ data: ThumbnailResult[] }>(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${ids.join(",")}&size=${size}&format=Webp&isCircular=false`,
      "icons",
    );
    for (const t of data?.data ?? []) if (t.state === "Completed" && t.imageUrl) out.set(t.targetId, t.imageUrl);
  }
  return out;
}

/** Official game thumbnails (the images creators upload for their game page). */
export async function fetchThumbnails(universeIds: number[], perGame = 2, size = "768x432"): Promise<Map<number, string[]>> {
  const out = new Map<number, string[]>();
  for (const ids of chunk(universeIds, 25)) {
    const data = await getJson<{ data: Array<{ universeId: number; thumbnails: ThumbnailResult[] }> }>(
      `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${ids.join(",")}&countPerUniverse=${perGame}&size=${size}&format=Webp&defaults=true`,
      "thumbnails",
    );
    for (const g of data?.data ?? []) {
      out.set(
        g.universeId,
        g.thumbnails.filter((t) => t.state === "Completed" && t.imageUrl).map((t) => t.imageUrl!),
      );
    }
  }
  return out;
}

/** Whether the game page has a preview video (we only link to it, never copy it). */
export async function fetchHasPreviewVideo(universeId: number): Promise<boolean> {
  const data = await getJson<{ data: GameMedia[] }>(`https://games.roblox.com/v2/games/${universeId}/media`, "media");
  return Boolean(data?.data?.some((m) => m.assetType === "GamePreviewVideo"));
}

export const gameUrl = (rootPlaceId: number) => `https://www.roblox.com/games/${rootPlaceId}`;
