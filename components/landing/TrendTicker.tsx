import { getLanguage } from "@/lib/server-language";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconTrend } from "@/components/ui/icons";
import { latest, likeRatio, TRENDS_TAKEN_AT } from "@/lib/data/trends";
import { displayName, genreLabel as genreLabelByLanguage } from "@/lib/roblox/format";
import type { TrendRiser } from "@/lib/types";
import { formatNumber as formatNumberByLanguage, formatStand as formatStandByLanguage } from "@/lib/utils";

/**
 * Horizontally running ticker of the real Roblox "Up-and-Coming" chart.
 * Server-rendered, CSS marquee (transform only).
 */
export async function TrendTicker({ risers }: { risers: TrendRiser[] }) {
  const locale = await getLanguage();
  const de = locale === "de";
  const formatNumber = formatNumberByLanguage[locale];
  const formatStand = formatStandByLanguage[locale];
  const genreLabel = genreLabelByLanguage[locale];
  const base = risers.slice(0, 16);
  const items = [...base, ...base]; // duplicated for a seamless loop

  return (
    <section aria-label={de ? "Aktuelle Aufsteiger auf Roblox" : "Rising games on Roblox"} className="relative py-6">
      <div className="mx-auto mb-3.5 flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-5 sm:px-8">
        <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-fg"><IconTrend className="text-accent" />{de ? "Gerade im Aufstieg auf Roblox" : "Trending on Roblox"}</span>
        <span className="text-[13px] text-subtle sm:ml-auto">{de ? "Echte Daten, Stand" : "Real data as of"} {formatStand(TRENDS_TAKEN_AT)}</span>
      </div>
      <div className="relative overflow-hidden motion-reduce:overflow-x-auto" style={{ maskImage: "linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)" }}>
        <ul className="ticker-track flex w-max gap-3">
          {items.map((r, i) => {
            const s = latest(r);
            const likes = likeRatio(s);
            return (
              <li
                key={`${r.game.universe_id}-${i}`}
                aria-hidden={i >= base.length}
                className="tile-dark mb-1 flex shrink-0 items-center gap-3 py-1.5 pr-5 pl-1.5"
              >
                <GameIcon src={r.game.icon_url} name={r.game.name} size={44} eager={i < 4} />
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-2">
                    <span className="btn-mini !rounded-[6px] px-1.5 py-px text-[12px] tabular-nums">#{r.rank_now}</span>
                    <span className="max-w-[13rem] truncate text-sm font-medium text-fg" title={r.game.name}>
                      {displayName(r.game.name)}
                    </span>
                  </span>
                  <span className="text-[12px] text-muted">
                    {genreLabel(r.game.genre)}
                    {likes !== null && <>, {Math.round(likes * 100)} % Likes</>}
                  </span>
                </span>
                <span className="ml-1 flex flex-col items-end border-l border-line pl-3">
                  <span className="text-display text-[14px] font-extrabold text-fg tabular-nums">{formatNumber(s.playing)}</span>
                  <span className="text-[12px] text-subtle">{de ? "spielen gerade" : "playing now"}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
