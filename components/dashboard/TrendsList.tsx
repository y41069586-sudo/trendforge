"use client";

import { AnimatePresence, m } from "framer-motion";
import { useMemo, useState } from "react";
import { AreaChart } from "@/components/ui/AreaChart";
import { ButtonLink } from "@/components/ui/Button";
import { Sparkline } from "@/components/ui/Sparkline";
import { StatTile } from "@/components/ui/StatTile";
import type { TrendRiser } from "@/lib/types";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

type SortKey = "score" | "growth_24h" | "growth_72h" | "ccu";
const SORTS: Array<{ k: SortKey; l: string }> = [
  { k: "score", l: "Score" },
  { k: "growth_24h", l: "Wachstum 24 h" },
  { k: "growth_72h", l: "Wachstum 72 h" },
  { k: "ccu", l: "CCU" },
];

const ccuOf = (r: TrendRiser) => r.snapshots[r.snapshots.length - 1].playing;

export function TrendsList({ risers }: { risers: TrendRiser[] }) {
  const genres = useMemo(() => ["Alle", ...Array.from(new Set(risers.map((r) => r.game.genre ?? "Sonstige")))], [risers]);
  const [genre, setGenre] = useState("Alle");
  const [sort, setSort] = useState<SortKey>("score");
  const [openId, setOpenId] = useState<number | null>(null);

  const list = useMemo(() => {
    const f = genre === "Alle" ? risers : risers.filter((r) => r.game.genre === genre);
    const val = (r: TrendRiser) => (sort === "ccu" ? ccuOf(r) : r[sort]);
    return [...f].sort((a, b) => val(b) - val(a));
  }, [risers, genre, sort]);
  const maxScore = Math.max(...risers.map((r) => r.score));

  // KPIs follow the active filter.
  const kpi = useMemo(() => {
    const avg72 = list.reduce((a, r) => a + r.growth_72h, 0) / Math.max(1, list.length);
    const jumps = list.map((r) => ({ r, j: (r.rank_72h_ago ?? 0) - (r.rank_now ?? 0) })).sort((a, b) => b.j - a.j);
    const byGenre = new Map<string, number>();
    risers.forEach((r) => byGenre.set(r.game.genre ?? "Sonstige", (byGenre.get(r.game.genre ?? "Sonstige") ?? 0) + 1));
    const topGenre = [...byGenre.entries()].sort((a, b) => b[1] - a[1])[0];
    return { avg72, jump: jumps[0], topGenre };
  }, [list, risers]);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile id="k-count" label="Aufsteiger im Filter" value={list.length} hint={`von ${risers.length} beobachteten Spielen`} />
        <StatTile id="k-avg" label="Ø CCU-Wachstum · 72 h" value={0} valueText={formatPercent(kpi.avg72)} hint="über alle Spiele im Filter" />
        <StatTile
          id="k-jump"
          label="Größter Rang-Sprung"
          value={0}
          valueText={kpi.jump ? `▲ ${kpi.jump.j}` : "–"}
          hint={kpi.jump ? `${kpi.jump.r.game.name} · jetzt #${kpi.jump.r.rank_now}` : undefined}
        />
        <StatTile id="k-genre" label="Häufigstes Genre" value={0} valueText={kpi.topGenre?.[0] ?? "–"} hint={`${kpi.topGenre?.[1] ?? 0} Aufsteiger`} />
      </div>

      {/* Filter row: one row above everything it scopes */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-white/[0.02] p-1 [scrollbar-width:none]" role="tablist" aria-label="Genre-Filter">
          {genres.map((g) => (
            <button
              key={g}
              role="tab"
              aria-selected={genre === g}
              onClick={() => setGenre(g)}
              className={cn("relative shrink-0 rounded-full px-3.5 py-1.5 text-[13px] whitespace-nowrap transition-colors", genre === g ? "text-fg" : "text-muted hover:text-fg")}
            >
              {genre === g && (
                <m.span layoutId="genre-pill" className="absolute inset-0 rounded-full bg-white/[0.08] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
              )}
              <span className="relative">{g}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-[13px] text-muted">
          Sortieren nach
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-9 rounded-full border border-line-strong bg-bg-raised px-3 text-[13px] text-fg outline-none focus-visible:border-accent/60"
          >
            {SORTS.map((s) => (
              <option key={s.k} value={s.k}>
                {s.l}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white/[0.015]">
        <div className="hidden grid-cols-[64px_minmax(0,1.15fr)_minmax(0,1.1fr)_132px_76px_88px_120px_auto] items-center gap-4 border-b border-line bg-white/[0.02] px-5 py-3 text-[11.5px] font-medium tracking-[0.02em] text-subtle lg:grid">
          <span>Rang</span>
          <span>Spiel</span>
          <span>Mechanik</span>
          <span>CCU · 72 h</span>
          <span className="text-right">24 h</span>
          <span className="text-right">CCU</span>
          <span>Score</span>
          <span className="w-[150px]" />
        </div>
        <m.ul layout initial={false}>
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((r, i) => {
              const last = r.snapshots[r.snapshots.length - 1];
              const jump = (r.rank_72h_ago ?? 0) - (r.rank_now ?? 0);
              const isOpen = openId === r.game.universe_id;
              return (
                <m.li
                  key={r.game.universe_id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay: i * 0.035 } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  className={cn("border-b border-line transition-colors last:border-b-0", isOpen && "bg-white/[0.02]")}
                >
                  <div className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-5 py-4 lg:grid-cols-[64px_minmax(0,1.15fr)_minmax(0,1.1fr)_132px_76px_88px_120px_auto]">
                    <div className="flex flex-col">
                      <span className="text-lg font-semibold tracking-tight text-fg tabular-nums">#{r.rank_now}</span>
                      {jump > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] text-accent tabular-nums">
                          <svg viewBox="0 0 10 10" className="size-2" aria-hidden>
                            <path d="M5 1.5 9 8H1Z" fill="currentColor" />
                          </svg>
                          {jump}
                        </span>
                      )}
                    </div>
                    <button className="group min-w-0 text-left" onClick={() => setOpenId(isOpen ? null : r.game.universe_id)} aria-expanded={isOpen}>
                      <p className="flex items-center gap-2 truncate text-[15px] font-medium text-fg">
                        {r.game.name}
                        <svg viewBox="0 0 16 16" className={cn("size-3 shrink-0 text-subtle transition-transform duration-300", isOpen && "rotate-180")} aria-hidden>
                          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </p>
                      <p className="truncate text-xs text-muted">
                        {r.game.genre} · {r.game.creator}
                      </p>
                    </button>
                    <div className="hidden min-w-0 lg:block">
                      <span title={r.mechanic?.mechanic_tag} className="inline-block max-w-full truncate rounded-md border border-line-strong bg-white/[0.03] px-2 py-1 text-[12px] text-fg/85">
                        {r.mechanic?.mechanic_tag}
                      </span>
                    </div>
                    <div className="hidden lg:block">
                      <Sparkline id={`tr-${r.game.universe_id}`} values={r.snapshots.map((s) => s.playing)} width={124} height={32} surface="#0b0d10" />
                    </div>
                    <span className="hidden text-right text-sm font-medium text-accent tabular-nums lg:block">{formatPercent(r.growth_24h)}</span>
                    <span className="hidden text-right text-sm text-fg tabular-nums lg:block">{formatNumber(last.playing)}</span>
                    <span className="hidden items-center gap-2 lg:flex">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent/10">
                        <span className="block h-full rounded-full bg-accent" style={{ width: `${(r.score / maxScore) * 100}%` }} />
                      </span>
                      <span className="w-8 text-right text-[12px] text-muted tabular-nums">{r.score}</span>
                    </span>
                    <div className="col-span-3 flex items-center justify-between gap-3 lg:col-span-1">
                      <span className="flex min-w-0 items-center gap-3 lg:hidden">
                        <span title={r.mechanic?.mechanic_tag} className="truncate rounded-md border border-line-strong px-2 py-0.5 text-[12px] text-fg/85">{r.mechanic?.mechanic_tag}</span>
                        <span className="text-xs font-medium text-accent tabular-nums">{formatPercent(r.growth_24h)}</span>
                      </span>
                      <ButtonLink href={`/dashboard/generate?mechanic=${r.mechanic?.id}`} size="sm" variant="secondary" className="shrink-0 lg:w-[150px]">
                        <span className="sm:hidden">Bauen</span>
                        <span className="hidden sm:inline">Spiel daraus bauen</span>
                      </ButtonLink>
                    </div>
                  </div>
                  <AnimatePresence initial={false}>
                    {isOpen && r.mechanic && (
                      <m.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <div className="grid gap-6 px-5 pb-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:pl-[100px]">
                          <div className="rounded-xl border border-line bg-black/20 p-4">
                            <p className="mb-2 text-[12px] text-muted">CCU · letzte 72 Stunden</p>
                            <AreaChart
                              values={r.snapshots.map((s) => s.playing)}
                              labels={r.snapshots.map((_, k) => (k === r.snapshots.length - 1 ? "jetzt" : `vor ${(r.snapshots.length - 1 - k) * 3} h`))}
                              height={130}
                              title={`CCU ${r.game.name}`}
                            />
                          </div>
                          <dl className="grid content-start gap-4 text-sm">
                            <div>
                              <dt className="text-[11.5px] font-medium tracking-[0.04em] text-subtle uppercase">Core Loop</dt>
                              <dd className="mt-1.5 leading-relaxed text-fg/85">{r.mechanic.core_loop}</dd>
                            </div>
                            <div>
                              <dt className="text-[11.5px] font-medium tracking-[0.04em] text-subtle uppercase">Monetarisierung</dt>
                              <dd className="mt-1.5 leading-relaxed text-fg/85">{r.mechanic.monetization}</dd>
                            </div>
                            <div className="grid grid-cols-3 gap-3 border-t border-line pt-4">
                              <div>
                                <dt className="text-[11.5px] text-subtle">72 h</dt>
                                <dd className="mt-0.5 font-medium text-accent tabular-nums">{formatPercent(r.growth_72h)}</dd>
                              </div>
                              <div>
                                <dt className="text-[11.5px] text-subtle">Besuche</dt>
                                <dd className="mt-0.5 text-fg tabular-nums">{formatNumber(last.visits)}</dd>
                              </div>
                              <div>
                                <dt className="text-[11.5px] text-subtle">Rang vor 72 h</dt>
                                <dd className="mt-0.5 text-fg tabular-nums">#{r.rank_72h_ago}</dd>
                              </div>
                            </div>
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
