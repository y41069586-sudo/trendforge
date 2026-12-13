"use client";

import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import { useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { GameIcon } from "@/components/ui/GameIcon";
import { StatTile } from "@/components/ui/StatTile";
import { displayName, genreLabel } from "@/lib/roblox/format";
import type { TrendRiser, TrendSnapshot, TrendSortId } from "@/lib/types";
import { cn, formatDate, formatMonthYear, formatNumber, formatShort } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

type SortKey = "rank" | "playing" | "visits" | "likes";
const SORTS: Array<{ k: SortKey; l: string }> = [
  { k: "rank", l: "Chart-Platz" },
  { k: "playing", l: "Spielen gerade" },
  { k: "visits", l: "Besuche" },
  { k: "likes", l: "Likes" },
];
const LISTS: Array<{ k: TrendSortId; l: string; hint: string }> = [
  { k: "up-and-coming", l: "Up-and-Coming", hint: "Neue Spiele mit schnell steigender Spielerzahl" },
  { k: "top-trending", l: "Top Trending", hint: "Was gerade insgesamt am stärksten wächst" },
];

const last = (r: TrendRiser) => r.snapshots[r.snapshots.length - 1];
const likes = (s: TrendSnapshot) => {
  const up = s.up_votes ?? 0;
  const down = s.down_votes ?? 0;
  return up + down > 0 ? up / (up + down) : null;
};
const gamePage = (r: TrendRiser) => (r.game.root_place_id ? `https://www.roblox.com/games/${r.game.root_place_id}` : null);

const COLS = "lg:grid-cols-[56px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.1fr)_84px_64px_auto]";

export function TrendsList({ lists, takenAt }: { lists: Record<TrendSortId, TrendRiser[]>; takenAt: string }) {
  const [listId, setListId] = useState<TrendSortId>("up-and-coming");
  const risers = lists[listId];
  const genres = useMemo(() => {
    const count = new Map<string, number>();
    risers.forEach((r) => count.set(genreLabel(r.game.genre), (count.get(genreLabel(r.game.genre)) ?? 0) + 1));
    return ["Alle", ...[...count.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g)];
  }, [risers]);
  const [genre, setGenre] = useState("Alle");
  const [sort, setSort] = useState<SortKey>("rank");
  const [openId, setOpenId] = useState<number | null>(null);
  const activeGenre = genres.includes(genre) ? genre : "Alle";

  const list = useMemo(() => {
    const f = activeGenre === "Alle" ? risers : risers.filter((r) => genreLabel(r.game.genre) === activeGenre);
    const val = (r: TrendRiser) => {
      const s = last(r);
      if (sort === "rank") return -(r.rank_now ?? 999);
      if (sort === "playing") return s.playing;
      if (sort === "visits") return s.visits;
      return likes(s) ?? 0;
    };
    return [...f].sort((a, b) => val(b) - val(a));
  }, [risers, activeGenre, sort]);
  const maxPlaying = Math.max(1, ...list.map((r) => last(r).playing));

  // KPIs follow list + filter.
  const kpi = useMemo(() => {
    const playing = list.reduce((a, r) => a + last(r).playing, 0);
    const biggest = [...list].sort((a, b) => last(b).playing - last(a).playing)[0];
    const ratios = list.map((r) => likes(last(r))).filter((x): x is number => x !== null);
    const avgLikes = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null;
    const analyzed = list.filter((r) => r.mechanic).length;
    return { playing, biggest, avgLikes, analyzed };
  }, [list]);

  return (
    <div className="flex flex-col gap-6">
      {/* Chart list switch */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex gap-1 rounded-lg border border-line bg-white/[0.02] p-1" role="tablist" aria-label="Roblox-Chart">
          {LISTS.map((l) => (
            <button
              key={l.k}
              role="tab"
              aria-selected={listId === l.k}
              onClick={() => {
                setListId(l.k);
                setOpenId(null);
              }}
              className={cn("relative flex-1 rounded-lg px-4 py-2 text-left transition-colors sm:flex-none", listId === l.k ? "text-fg" : "text-muted hover:text-fg")}
            >
              {listId === l.k && <m.span layoutId="list-pill" className="absolute inset-0 rounded-lg bg-white/[0.07] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="relative block text-[13.5px] font-medium">{l.l}</span>
              <span className="relative hidden text-[11.5px] text-muted md:block">{l.hint}</span>
            </button>
          ))}
        </div>
        <p className="text-[12px] text-muted">
          Quelle: öffentliche Roblox-Charts · {lists[listId].length} Spiele · Stand {formatDate(takenAt)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile id="k-playing" label="Spielen gerade · im Filter" value={kpi.playing} hint={`${list.length} Spiele`} />
        <StatTile
          id="k-big"
          label="Größtes Spiel im Filter"
          value={0}
          valueText={kpi.biggest ? formatShort(last(kpi.biggest).playing) : "–"}
          hint={kpi.biggest ? displayName(kpi.biggest.game.name) : undefined}
        />
        <StatTile id="k-likes" label="Ø Like-Quote" value={0} valueText={kpi.avgLikes === null ? "–" : `${Math.round(kpi.avgLikes * 100)} %`} hint="Daumen hoch / alle Stimmen" />
        <StatTile id="k-analyzed" label="Mechanik analysiert" value={0} valueText={`${kpi.analyzed} / ${list.length}`} hint="bereit für den Generator" />
      </div>

      {/* Filter row: one row above everything it scopes */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-[5px] border border-line bg-white/[0.02] p-1 [scrollbar-width:none]" role="tablist" aria-label="Genre-Filter">
          {genres.map((g) => (
            <button
              key={g}
              role="tab"
              aria-selected={activeGenre === g}
              onClick={() => setGenre(g)}
              className={cn("relative shrink-0 rounded-[5px] px-3.5 py-1.5 text-[13px] whitespace-nowrap transition-colors", activeGenre === g ? "text-fg" : "text-muted hover:text-fg")}
            >
              {activeGenre === g && <m.span layoutId="genre-pill" className="absolute inset-0 rounded-[5px] bg-white/[0.08] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="relative">{g}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-[13px] text-muted">
          Sortieren nach
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-9 rounded-[5px] border border-line-strong bg-bg-raised px-3 text-[13px] text-fg outline-none focus-visible:border-accent/60"
          >
            {SORTS.map((s) => (
              <option key={s.k} value={s.k}>
                {s.l}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-line bg-white/[0.015]">
        <div className={cn("hidden items-center gap-4 border-b border-line bg-white/[0.02] px-5 py-3 text-[11.5px] font-medium tracking-[0.02em] text-subtle lg:grid", COLS)}>
          <span>Platz</span>
          <span>Spiel</span>
          <span>Mechanik</span>
          <span>Spielen gerade</span>
          <span className="text-right">Besuche</span>
          <span className="text-right">Likes</span>
          <span className="w-[150px]" />
        </div>
        <m.ul layout initial={false}>
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((r, i) => {
              const s = last(r);
              const like = likes(s);
              const isOpen = openId === r.game.universe_id;
              const page = gamePage(r);
              return (
                <m.li
                  key={`${listId}-${r.game.universe_id}`}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay: Math.min(i, 12) * 0.03 } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  className={cn("border-b border-line transition-colors last:border-b-0", isOpen && "bg-white/[0.02]")}
                >
                  <div className={cn("grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-3.5 sm:px-5 lg:gap-x-4", COLS)}>
                    <span className="text-[17px] font-semibold tracking-tight text-fg tabular-nums">#{r.rank_now}</span>

                    <button className="group flex min-w-0 items-center gap-3 text-left" onClick={() => setOpenId(isOpen ? null : r.game.universe_id)} aria-expanded={isOpen}>
                      <GameIcon src={r.game.icon_url} name={r.game.name} size={44} eager={i < 6} className="transition-transform duration-300 group-hover:scale-105" />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 text-[14.5px] font-medium text-fg" title={r.game.name}>
                          <span className="truncate">{displayName(r.game.name)}</span>
                          <svg viewBox="0 0 16 16" className={cn("size-3 shrink-0 text-subtle transition-transform duration-300", isOpen && "rotate-180")} aria-hidden>
                            <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                        <span className="block truncate text-xs text-muted">
                          {genreLabel(r.game.genre)}
                          {r.game.subgenre && ` · ${r.game.subgenre}`} · {r.game.creator}
                        </span>
                      </span>
                    </button>

                    <div className="hidden min-w-0 lg:block">
                      {r.mechanic ? (
                        <span title={r.mechanic.mechanic_tag} className="inline-block max-w-full truncate rounded-md border border-accent/25 bg-accent/[0.06] px-2 py-1 text-[12px] text-fg/90">
                          {r.mechanic.mechanic_tag}
                        </span>
                      ) : (
                        <span className="text-[12px] text-subtle">Analyse ausstehend</span>
                      )}
                    </div>

                    {/* Players now: value + bar relative to the largest game in view */}
                    <div className="hidden items-center gap-3 lg:flex">
                      <span className="h-2 flex-1 overflow-hidden rounded-[1.5px] bg-accent/10">
                        <span className="block h-full rounded-[1.5px] bg-accent" style={{ width: `${Math.max(2, (s.playing / maxPlaying) * 100)}%` }} />
                      </span>
                      <span className="w-16 text-right text-sm font-medium text-fg tabular-nums">{formatNumber(s.playing)}</span>
                    </div>
                    <span className="hidden text-right text-sm text-muted tabular-nums lg:block">{formatShort(s.visits)}</span>
                    <span className="hidden text-right text-sm text-muted tabular-nums lg:block">{like === null ? "–" : `${Math.round(like * 100)} %`}</span>

                    <span className="flex flex-col items-end lg:hidden">
                      <span className="text-sm font-semibold text-fg tabular-nums">{formatNumber(s.playing)}</span>
                      <span className="text-[10.5px] text-subtle">spielen</span>
                    </span>

                    <div className="col-span-3 flex items-center justify-between gap-3 lg:col-span-1 lg:justify-end">
                      <span className="min-w-0 truncate text-[12px] lg:hidden">
                        {r.mechanic ? <span className="rounded-md border border-accent/25 bg-accent/[0.06] px-2 py-0.5 text-fg/90">{r.mechanic.mechanic_tag}</span> : <span className="text-subtle">Analyse ausstehend</span>}
                      </span>
                      {r.mechanic ? (
                        <ButtonLink href={`/dashboard/generate?mechanic=${r.mechanic.id}`} size="sm" variant="secondary" className="shrink-0 lg:w-[150px]">
                          <span className="sm:hidden">Bauen</span>
                          <span className="hidden sm:inline">Spiel daraus bauen</span>
                        </ButtonLink>
                      ) : (
                        <Button size="sm" variant="ghost" disabled className="shrink-0 lg:w-[150px]">
                          Noch nicht analysiert
                        </Button>
                      )}
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                        <div className="grid gap-6 px-4 pb-6 sm:px-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:pl-[76px]">
                          {/* Official page images, as published by the game's creator */}
                          <figure className="min-w-0">
                            {r.game.thumbnail_urls.length > 0 ? (
                              <div className="grid grid-cols-3 gap-2">
                                {r.game.thumbnail_urls.slice(0, 3).map((src, k) => (
                                  <div key={src} className={cn("relative overflow-hidden rounded-lg border border-line bg-white/[0.03]", k === 0 ? "col-span-3 aspect-video" : "aspect-video")}>
                                    <Image src={src} alt={`Vorschaubild ${k + 1} von ${r.game.name}`} fill unoptimized sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="studs aspect-video rounded-lg border border-line" />
                            )}
                            <figcaption className="mt-2 text-[11px] text-subtle">Bilder: Roblox-Spielseite von {r.game.creator}. Nur zur Einordnung, wird nicht übernommen.</figcaption>
                          </figure>

                          <dl className="grid content-start gap-4 text-sm">
                            {r.mechanic ? (
                              <>
                                <div>
                                  <dt className="text-[11.5px] font-medium tracking-[0.04em] text-muted uppercase">Mechanik</dt>
                                  <dd className="mt-1.5 font-medium text-fg">{r.mechanic.mechanic_tag}</dd>
                                </div>
                                <div>
                                  <dt className="text-[11.5px] font-medium tracking-[0.04em] text-muted uppercase">Core Loop</dt>
                                  <dd className="mt-1.5 leading-relaxed text-fg/85">{r.mechanic.core_loop}</dd>
                                </div>
                                <div>
                                  <dt className="text-[11.5px] font-medium tracking-[0.04em] text-muted uppercase">Monetarisierung</dt>
                                  <dd className="mt-1.5 leading-relaxed text-fg/85">{r.mechanic.monetization}</dd>
                                </div>
                              </>
                            ) : (
                              <div>
                                <dt className="text-[11.5px] font-medium tracking-[0.04em] text-muted uppercase">Beschreibung (Original)</dt>
                                <dd className="mt-1.5 line-clamp-6 leading-relaxed whitespace-pre-line text-fg/80">{r.game.description ?? "Keine Beschreibung."}</dd>
                              </div>
                            )}
                            <div className="grid grid-cols-3 gap-3 border-t border-line pt-4">
                              <div>
                                <dt className="text-[11.5px] text-muted">Favoriten</dt>
                                <dd className="mt-0.5 text-fg tabular-nums">{formatShort(s.favorites)}</dd>
                              </div>
                              <div>
                                <dt className="text-[11.5px] text-muted">Besuche</dt>
                                <dd className="mt-0.5 text-fg tabular-nums">{formatShort(s.visits)}</dd>
                              </div>
                              <div>
                                <dt className="text-[11.5px] text-muted">Erstellt</dt>
                                <dd className="mt-0.5 text-fg tabular-nums">{r.game.roblox_created_at ? formatMonthYear(r.game.roblox_created_at) : "–"}</dd>
                              </div>
                            </div>
                            {page && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                <a href={page} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-[5px] border border-line-strong px-3 py-1.5 text-[12.5px] text-fg transition-colors hover:border-accent/50">
                                  Auf Roblox ansehen
                                  <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                                    <path d="M4 2h6v6M10 2 3 9" strokeLinecap="round" />
                                  </svg>
                                </a>
                                {r.game.has_preview_video && <span className="inline-flex items-center rounded-[5px] border border-line px-3 py-1.5 text-[12px] text-muted">Trailer auf der Spielseite</span>}
                              </div>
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
      </div>
    </div>
  );
}
