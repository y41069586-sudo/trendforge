"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import { useMemo, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconExternal, IconUsers } from "@/components/ui/icons";
import { displayName, genreLabel as genreLabelByLanguage } from "@/lib/roblox/format";
import type { TrendRiser, TrendSnapshot, TrendSortId } from "@/lib/types";
import { cn, formatMonthYear as formatMonthYearByLanguage, formatNumber as formatNumberByLanguage, formatShort as formatShortByLanguage } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

type SortKey = "rank" | "playing" | "likes";
const SORTSByLanguage = localized((de): Array<{ k: SortKey; l: string }> => ([
  { k: "rank", l: (de ? "Chart-Platz" : "Chart rank") },
  { k: "playing", l: (de ? "Spielen gerade" : "Playing now") },
  { k: "likes", l: "Likes" },
]));
const LISTSByLanguage = localized((de): Array<{ k: TrendSortId; l: string }> => ([
  { k: "up-and-coming", l: (de ? "Steigen gerade" : "Up and coming") },
  { k: "top-trending", l: "Top Trending" },
]));

const last = (r: TrendRiser) => r.snapshots[r.snapshots.length - 1];
const likes = (s: TrendSnapshot) => {
  const up = s.up_votes ?? 0;
  const down = s.down_votes ?? 0;
  return up + down > 0 ? up / (up + down) : null;
};
const gamePage = (r: TrendRiser) => (r.game.root_place_id ? `https://www.roblox.com/games/${r.game.root_place_id}` : null);

const COLS = "md:grid-cols-[52px_minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,0.9fr)_150px]";

/** Segmented control in the game style: selected = lime key. */
function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ k: T; l: string }>; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="tile-dark flex max-w-full gap-1 overflow-x-auto p-1 [scrollbar-width:none]">
      {options.map((o) => (
        <button
          key={o.k}
          role="tab"
          aria-selected={value === o.k}
          onClick={() => onChange(o.k)}
          className={cn(
            "text-display h-9 shrink-0 rounded-[9px] px-3.5 text-[13.5px] font-bold whitespace-nowrap transition-colors",
            value === o.k ? "btn-mini" : "text-muted hover:text-fg",
          )}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

export function TrendsList({ lists }: { lists: Record<TrendSortId, TrendRiser[]> }) {
  const locale = useLanguage();
  const de = locale === "de";
  const SORTS = SORTSByLanguage[locale];
  const LISTS = LISTSByLanguage[locale];
  const formatNumber = formatNumberByLanguage[locale];
  const formatShort = formatShortByLanguage[locale];
  const formatMonthYear = formatMonthYearByLanguage[locale];
  const genreLabel = genreLabelByLanguage[locale];
  const [listId, setListId] = useState<TrendSortId>("up-and-coming");
  const risers = lists[listId];
  const genres = useMemo(() => {
    const count = new Map<string, number>();
    risers.forEach((r) => count.set(genreLabel(r.game.genre), (count.get(genreLabel(r.game.genre)) ?? 0) + 1));
    return [(de ? "Alle" : "All"), ...[...count.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g)].slice(0, 7);
  }, [risers, de, genreLabel]);
  const [genre, setGenre] = useState((de ? "Alle" : "All"));
  const [sort, setSort] = useState<SortKey>("rank");
  const [ready, setReady] = useState(true);
  const [openId, setOpenId] = useState<number | null>(null);
  const activeGenre = genres.includes(genre) ? genre : (de ? "Alle" : "All");

  const list = useMemo(() => {
    let f = activeGenre === (de ? "Alle" : "All") ? risers : risers.filter((r) => genreLabel(r.game.genre) === activeGenre);
    if (ready) f = f.filter((r) => r.mechanic);
    const val = (r: TrendRiser) => {
      const s = last(r);
      if (sort === "rank") return -(r.rank_now ?? 999);
      if (sort === "playing") return s.playing;
      return likes(s) ?? 0;
    };
    return [...f].sort((a, b) => val(b) - val(a));
  }, [risers, de, genreLabel, activeGenre, sort, ready]);
  const maxPlaying = Math.max(1, ...list.map((r) => last(r).playing));

  return (
    <div className="flex flex-col gap-5">
      {/* One filter row above the list it scopes */}
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label={de ? "Roblox-Chart" : "Roblox chart"}
          value={listId}
          options={LISTS}
          onChange={(v) => {
            setListId(v);
            setOpenId(null);
          }}
        />
        <Segmented label="Genre" value={activeGenre} options={genres.map((g) => ({ k: g, l: g }))} onChange={setGenre} />
        <div className="ml-auto flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] text-fg-2 select-none">
            <input type="checkbox" checked={ready} onChange={(e) => setReady(e.target.checked)} className="peer sr-only" />
            <span className="grid size-5 place-items-center rounded-[6px] border-2 border-white/20 transition-colors peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
              {ready && (
                <svg viewBox="0 0 12 12" className="size-3 text-[#0a1404]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                  <path d="m2.5 6.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            {de ? "Nur baubare Trends" : "Buildable trends only"}
          </label>
          <label className="sr-only" htmlFor="trend-sort">
            {de ? "Sortieren nach" : "Sort by"}
          </label>
          <select
            id="trend-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="tile-dark h-11 px-3 text-[13.5px] text-fg outline-none focus-visible:border-accent/60"
          >
            {SORTS.map((s) => (
              <option key={s.k} value={s.k}>
                {s.l}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card-game overflow-hidden rounded-[18px]">
        <div className={cn("hidden items-center gap-4 border-b border-white/[0.07] px-5 py-3 text-[13px] text-subtle md:grid", COLS)}>
          <span>{de ? "Platz" : "Rank"}</span>
          <span>{de ? "Spiel" : "Game"}</span>
          <span>{de ? "Mechanik" : "Mechanic"}</span>
          <span>{de ? "Spielen gerade" : "Playing now"}</span>
          <span />
        </div>
        <m.ul layout initial={false}>
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((r, i) => {
              const s = last(r);
              const like = likes(s);
              const isOpen = openId === r.game.universe_id;
              const page = gamePage(r);
              const rank = r.rank_now ?? i + 1;
              return (
                <m.li
                  key={`${listId}-${r.game.universe_id}`}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay: Math.min(i, 10) * 0.03 } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  className={cn("border-b border-white/[0.06] last:border-b-0", isOpen && "bg-white/[0.025]")}
                >
                  <div className={cn("grid grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-3.5 sm:px-5 md:gap-x-4", COLS)}>
                    <span className={cn("text-display text-[19px] font-extrabold tabular-nums", rank <= 3 ? "text-toy text-accent" : "text-fg-2")}>{rank}</span>

                    <button className="group flex min-w-0 items-center gap-3 text-left" onClick={() => setOpenId(isOpen ? null : r.game.universe_id)} aria-expanded={isOpen}>
                      <GameIcon src={r.game.icon_url} name={r.game.name} size={48} eager={i < 6} className="transition-transform duration-300 group-hover:-translate-y-0.5" />
                      <span className="min-w-0">
                        <span className="text-display flex items-center gap-2 text-[15px] font-extrabold text-fg" title={r.game.name}>
                          <span className="truncate">{displayName(r.game.name)}</span>
                          <svg viewBox="0 0 16 16" className={cn("size-3 shrink-0 text-subtle transition-transform duration-300", isOpen && "rotate-180")} aria-hidden>
                            <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                        <span className="block truncate text-[13px] text-muted">{genreLabel(r.game.genre)}</span>
                      </span>
                    </button>

                    <div className="hidden min-w-0 md:block">
                      {r.mechanic ? (
                        <span className="block truncate text-[14px] font-medium text-fg" title={r.mechanic.mechanic_tag}>
                          {r.mechanic.mechanic_tag}
                        </span>
                      ) : (
                        <span className="text-[13.5px] text-subtle">{de ? "Wird noch analysiert" : "Analysis in progress"}</span>
                      )}
                    </div>

                    {/* Players now: value + bar relative to the biggest game in view */}
                    <div className="hidden items-center gap-3 md:flex">
                      <span className="w-[68px] shrink-0 text-right text-[14.5px] font-semibold text-fg tabular-nums">{formatNumber(s.playing)}</span>
                      <span className="h-2.5 flex-1 overflow-hidden rounded-[3px] bg-white/[0.06]">
                        <span className="block h-full rounded-[3px] bg-[linear-gradient(180deg,#b8ff6a,#95ec3c)]" style={{ width: `${Math.max(3, (s.playing / maxPlaying) * 100)}%` }} />
                      </span>
                    </div>

                    <span className="flex items-center gap-1 text-[14px] font-semibold text-fg tabular-nums md:hidden">
                      <IconUsers className="size-3.5 text-muted" />
                      {formatShort(s.playing)}
                    </span>

                    <div className="col-span-3 flex items-center justify-between gap-3 md:col-span-1 md:justify-end">
                      <span className="min-w-0 truncate text-[13.5px] text-fg-2 md:hidden">{r.mechanic ? r.mechanic.mechanic_tag : <span className="text-subtle">{de ? "Wird noch analysiert" : "Analysis in progress"}</span>}</span>
                      {r.mechanic ? (
                        <ButtonLink href={(de ? `/de/dashboard/generate?mechanic=${r.mechanic.id}` : `/en/dashboard/generate?mechanic=${r.mechanic.id}`)} size="sm" variant="secondary" className="shrink-0 hover:!border-accent/60 hover:!text-accent md:w-[140px]">
                          {de ? "Daraus bauen" : "Build from this"}
                        </ButtonLink>
                      ) : (
                        <span className="hidden w-[140px] md:block" />
                      )}
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                        <div className="grid gap-6 px-4 pb-6 sm:px-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:pl-[72px]">
                          <figure className="min-w-0">
                            {r.game.thumbnail_urls.length > 0 ? (
                              <div className="relative aspect-video overflow-hidden rounded-[12px] border border-white/10 bg-white/[0.03]">
                                <Image src={r.game.thumbnail_urls[0]} alt={(de ? `Vorschaubild von ${r.game.name}` : `Thumbnail for ${r.game.name}`)} fill unoptimized sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
                              </div>
                            ) : (
                              <div className="studs aspect-video rounded-[12px] border border-white/10" />
                            )}
                            <figcaption className="mt-2 text-[12.5px] text-subtle">{de ? "Bild von der Roblox-Spielseite von" : "Image from the Roblox page for"} {r.game.creator}{de ? ". Nur zur Einordnung, wird nicht übernommen." : ". For context only. This content won’t be reused."}</figcaption>
                          </figure>

                          <dl className="grid content-start gap-4 text-[14.5px]">
                            {r.mechanic ? (
                              <>
                                <div>
                                  <dt className="text-[13px] text-muted">{de ? "So läuft eine Runde" : "How a round works"}</dt>
                                  <dd className="mt-1 leading-relaxed text-fg-2">{r.mechanic.core_loop}</dd>
                                </div>
                                <div>
                                  <dt className="text-[13px] text-muted">{de ? "Womit es Geld verdient" : "How it makes money"}</dt>
                                  <dd className="mt-1 leading-relaxed text-fg-2">{r.mechanic.monetization}</dd>
                                </div>
                              </>
                            ) : (
                              <div>
                                <dt className="text-[13px] text-muted">{de ? "Beschreibung des Originals" : "Original description"}</dt>
                                <dd className="mt-1 line-clamp-5 leading-relaxed whitespace-pre-line text-fg-2">{r.game.description ?? (de ? "Keine Beschreibung." : "No description available.")}</dd>
                              </div>
                            )}
                            <div className="grid grid-cols-3 gap-3 border-t border-white/[0.07] pt-4">
                              <div>
                                <dt className="text-[13px] text-muted">{de ? "Besuche" : "Visits"}</dt>
                                <dd className="mt-0.5 font-semibold text-fg tabular-nums">{formatShort(s.visits)}</dd>
                              </div>
                              <div>
                                <dt className="text-[13px] text-muted">Likes</dt>
                                <dd className="mt-0.5 font-semibold text-fg tabular-nums">{like === null ? "–" : (de ? `${Math.round(like * 100)} %` : `${Math.round(like * 100)}%`)}</dd>
                              </div>
                              <div>
                                <dt className="text-[13px] text-muted">{de ? "Seit" : "Since"}</dt>
                                <dd className="mt-0.5 font-semibold text-fg tabular-nums">{r.game.roblox_created_at ? formatMonthYear(r.game.roblox_created_at) : "–"}</dd>
                              </div>
                            </div>
                            {page && (
                              <a href={page} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1.5 text-[14px] font-semibold text-fg-2 underline decoration-white/20 underline-offset-4 transition-colors hover:text-accent">
                                {de ? "Original auf Roblox ansehen" : "View original on Roblox"}
                                <IconExternal className="size-3.5" />
                              </a>
                            )}
                          </dl>
                        </div>
                      </m.div>
                    )}
                  </AnimatePresence>
                </m.li>
              );
            })}
          </AnimatePresence>
        </m.ul>
        {list.length === 0 && <p className="px-5 py-10 text-center text-[14.5px] text-muted">{de ? "Kein Spiel passt zu diesem Filter." : "No games match this filter."}</p>}
      </div>
    </div>
  );
}
