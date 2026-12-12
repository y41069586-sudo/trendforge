"use client";

import { AnimatePresence, m } from "framer-motion";
import { useMemo, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Sparkline } from "@/components/ui/Sparkline";
import type { TrendRiser } from "@/lib/types";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

export function TrendsList({ risers }: { risers: TrendRiser[] }) {
  const genres = useMemo(() => ["Alle", ...Array.from(new Set(risers.map((r) => r.game.genre ?? "Sonstige")))], [risers]);
  const [genre, setGenre] = useState("Alle");
  const [openId, setOpenId] = useState<number | null>(null);
  const list = genre === "Alle" ? risers : risers.filter((r) => r.game.genre === genre);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Genre-Filter">
        {genres.map((g) => (
          <button
            key={g}
            role="tab"
            aria-selected={genre === g}
            onClick={() => setGenre(g)}
            className={cn("relative rounded-full px-3.5 py-1.5 text-[13px] transition-colors", genre === g ? "text-fg" : "text-muted hover:text-fg")}
          >
            {genre === g && (
              <m.span layoutId="genre-pill" className="absolute inset-0 rounded-full border border-line-strong bg-white/[0.06]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
            )}
            <span className="relative">{g}</span>
          </button>
        ))}
      </div>

      <div className="glass overflow-hidden rounded-2xl">
        <div className="hidden grid-cols-[56px_minmax(0,1.6fr)_minmax(0,1fr)_120px_96px_96px_auto] items-center gap-4 border-b border-line px-5 py-3 text-xs text-subtle md:grid">
          <span>Rang</span>
          <span>Spiel</span>
          <span>Mechanik</span>
          <span>72 h</span>
          <span className="text-right">24 h</span>
          <span className="text-right">CCU</span>
          <span className="w-[164px]" />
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
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay: i * 0.04 } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  className="border-b border-line last:border-b-0"
                >
                  <div className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-5 py-4 transition-colors hover:bg-white/[0.02] md:grid-cols-[56px_minmax(0,1.6fr)_minmax(0,1fr)_120px_96px_96px_auto]">
                    <div className="flex flex-col">
                      <span className="font-mono text-lg font-semibold text-fg tabular-nums">#{r.rank_now}</span>
                      {jump > 0 && <span className="font-mono text-[11px] text-accent">▲ {jump}</span>}
                    </div>
                    <button className="min-w-0 text-left" onClick={() => setOpenId(isOpen ? null : r.game.universe_id)} aria-expanded={isOpen}>
                      <p className="truncate text-[15px] font-medium text-fg">{r.game.name}</p>
                      <p className="truncate text-xs text-muted">
                        {r.game.genre} · {r.game.creator} · Score {r.score}
                      </p>
                    </button>
                    <div className="hidden min-w-0 md:block">
                      <Badge tone="accent" className="max-w-full truncate">
                        {r.mechanic?.mechanic_tag}
                      </Badge>
                    </div>
                    <div className="hidden md:block">
                      <Sparkline id={`tr-${r.game.universe_id}`} values={r.snapshots.map((s) => s.playing)} width={112} height={32} />
                    </div>
                    <span className="hidden text-right font-mono text-sm text-accent tabular-nums md:block">{formatPercent(r.growth_24h)}</span>
                    <span className="hidden text-right font-mono text-sm text-fg tabular-nums md:block">{formatNumber(last.playing)}</span>
                    <div className="col-span-3 flex items-center justify-between gap-3 md:col-span-1">
                      <span className="flex items-center gap-3 md:hidden">
                        <Badge tone="accent">{r.mechanic?.mechanic_tag}</Badge>
                        <span className="font-mono text-xs text-accent">{formatPercent(r.growth_24h)}</span>
                      </span>
                      <ButtonLink href={`/dashboard/generate?mechanic=${r.mechanic?.id}`} size="sm" variant="secondary">
                        Spiel daraus bauen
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
                        <dl className="grid gap-4 px-5 pb-5 text-sm sm:grid-cols-3 md:pl-[92px]">
                          <div>
                            <dt className="text-xs text-subtle">Core Loop</dt>
                            <dd className="mt-1 text-fg/85">{r.mechanic.core_loop}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-subtle">Monetarisierung</dt>
                            <dd className="mt-1 text-fg/85">{r.mechanic.monetization}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-subtle">Wachstum 72 h · Besuche</dt>
                            <dd className="mt-1 font-mono text-fg/85">
                              {formatPercent(r.growth_72h)} · {formatNumber(last.visits)}
                            </dd>
                          </div>
                        </dl>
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
