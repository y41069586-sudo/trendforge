import "server-only";
import { mechanics } from "@/lib/data/trends";
import { mondayEmail } from "@/lib/email/monday-email";
import { sendEmail } from "@/lib/email/resend";
import { fetchGameDetails, fetchIcons, fetchSorts, fetchThumbnails, fetchVotes, ROBLOX_SORTS } from "@/lib/roblox/endpoints";
import { settleUpload } from "@/lib/roblox/cloud";
import type { RecommendationAction } from "@/lib/types";
import { serviceClient } from "./server";
import { stopToken } from "./seal";
import { siteUrl } from "./site";
import { berlin, verdict, type Day } from "./verdict";

type Rpc = <T>(name: string, args?: Record<string, unknown>) => Promise<T>;
const PER_SORT = 30;

/** Every three hours: both charts with live numbers. */
export async function scan(rpc: Rpc) {
  const sorts = await fetchSorts();
  // The charts API is undocumented. When it changes, customers keep the last good scan.
  if (!sorts) throw new Error("The Roblox charts did not answer as expected");
  const ranks = ROBLOX_SORTS.flatMap((sort_name) => (sorts[sort_name] ?? []).slice(0, PER_SORT).map((g, i) => ({ universe_id: g.universeId, sort_name, rank: i + 1 })));
  const ids = [...new Set(ranks.map((r) => r.universe_id))];
  if (!ids.length) throw new Error("The Roblox charts were empty");
  const [details, votes, icons, thumbs] = await Promise.all([fetchGameDetails(ids), fetchVotes(ids), fetchIcons(ids), fetchThumbnails(ids, 3)]);
  const vote = new Map(votes.map((v) => [v.id, v]));
  const games = details.map((d) => ({
    universe_id: d.id,
    root_place_id: d.rootPlaceId,
    name: d.name,
    description: d.description?.slice(0, 700) ?? null,
    // "All" is what Roblox says when a creator has chosen no genre.
    genre: [d.genre_l1, d.genre].find((g) => g && g !== "All") ?? null,
    subgenre: d.genre_l2 || null,
    creator: d.creator.name,
    icon_url: icons.get(d.id) ?? null,
    thumbnail_urls: thumbs.get(d.id) ?? [],
    roblox_created_at: d.created,
    playing: d.playing,
    visits: d.visits,
    favorites: d.favoritedCount,
    up_votes: vote.get(d.id)?.upVotes ?? null,
    down_votes: vote.get(d.id)?.downVotes ?? null,
  }));
  // Mechanics that were analysed by hand so far. New ones need the model.
  const known = mechanics.en.map((m) => {
    const { mechanic_tag, core_loop, monetization } = mechanics.de.find((d) => d.id === m.id)!;
    return { universe_id: m.universe_id, mechanic_tag: m.mechanic_tag, core_loop: m.core_loop, monetization: m.monetization, analyzed_at: m.analyzed_at, german: { mechanic_tag, core_loop, monetization } };
  });
  const rows = await rpc<number>("save_scan", { p: { taken_at: new Date().toISOString(), games, ranks, mechanics: known } });
  return { games: games.length, rows };
}

/** Player counts of all published games. Totals only, never anything about a player. */
export async function track(rpc: Rpc) {
  const at = new Date().toISOString();
  let after = 0, universes = 0, rows = 0;
  for (;;) {
    const ids = await rpc<number[]>("tracked_universes", { p_after: after, p_limit: 50 });
    if (!ids.length) return { universes, rows };
    const live = await fetchGameDetails(ids);
    rows += await rpc<number>("save_counts", { p_at: at, p: live.map((d) => ({ universe_id: d.id, playing: d.playing, visits: d.visits })) });
    universes += ids.length;
    after = ids.at(-1)!;
  }
}

/** Uploads whose page was closed before Roblox had answered. */
export async function uploads() {
  const { data } = await serviceClient().from("publications").select("id, user_id, operation").eq("status", "pending").order("created_at").limit(20);
  const open = (data ?? []).filter((p) => p.operation);
  const states = await Promise.all(open.map((p) => settleUpload(p.user_id, p.id, p.operation)));
  return { open: open.length, closed: states.filter((x) => x !== "pending").length };
}

/**
 * Runs several times in the hour. Each run does what is still open, so a run
 * that is cut off only delays the rest.
 */
export async function monday(rpc: Rpc, now = new Date(), until = Date.now() + 20_000) {
  const { week, due } = berlin(now);
  if (!due) return { week, due };
  let judged = 0, mailed = 0;
  while (Date.now() < until) {
    const games = await rpc<{ id: string; published_at: string; language: string; days: Day[] }[]>("monday_games", { p_week: week });
    if (!games.length) break;
    await rpc("save_recommendations", { p_week: week, p: games.map((g) => ({ user_game_id: g.id, ...verdict({ days: g.days, published_at: g.published_at, week, de: g.language === "de" }) })) });
    judged += games.length;
  }
  const failed = new Set<string>();
  while (Date.now() < until) {
    const mails = (await rpc<{ user_id: string; email: string; language: string; games: { name: string; action: RecommendationAction; reasoning: string }[] }[]>("monday_mails", { p_week: week })).filter((m) => !failed.has(m.user_id));
    if (!mails.length) break;
    for (const m of mails) {
      const stopUrl = `${siteUrl}/api/email/stop?t=${stopToken(m.user_id)}`;
      try {
        await sendEmail({
          to: m.email,
          ...mondayEmail({ de: m.language === "de", games: m.games, site: siteUrl, stopUrl }),
          type: "monday",
          idempotencyKey: `monday-${week}-${m.user_id}`,
          headers: { "List-Unsubscribe": `<${stopUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        });
        await rpc("mark_emailed", { p_user: m.user_id, p_week: week });
        mailed++;
      } catch (e) {
        failed.add(m.user_id);
        console.error("[monday] mail failed", (e as Error).message);
      }
    }
  }
  return { week, due, judged, mailed, failed: failed.size };
}
