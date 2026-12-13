"use client";

import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { ActionPill } from "@/components/ui/ActionPill";
import { AreaChart } from "@/components/ui/AreaChart";
import { DemoBadge } from "@/components/ui/Badge";
import { Sparkline } from "@/components/ui/Sparkline";
import type { RecommendationAction } from "@/lib/types";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

export interface ReportGame {
  id: string;
  theme: string;
  tag: string;
  values: number[];
  labels: string[];
  action: RecommendationAction;
  reasoning: string;
  changes: string[];
}

const TONE: Record<RecommendationAction, "accent" | "info" | "danger"> = { update: "accent", keep: "info", kill: "danger" };
const CTA: Record<RecommendationAction, string> = {
  update: "Update generieren",
  keep: "Nächste Woche neu bewerten",
  kill: "Slot freigeben",
};
const EASE = [0.22, 1, 0.36, 1] as const;

const change7 = (v: number[]) => {
  const last = v[v.length - 1];
  const prev = v[Math.max(0, v.length - 8)];
  return prev ? last / prev - 1 : 0;
};

/** The Monday report: one decision per game, click through the games. */
export function WeeklyReport({ games, week }: { games: ReportGame[]; week: string }) {
  const [id, setId] = useState(games[0]?.id);
  const g = games.find((x) => x.id === id) ?? games[0];
  if (!g) return null;
  const last = g.values[g.values.length - 1];
  const d7 = change7(g.values);

  return (
    <div className="overflow-hidden rounded-[12px] border border-line-strong bg-[#08090b] shadow-[0_60px_160px_-40px_rgb(0_0_0/0.95)]">
      {/* Report header */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-4 sm:px-6">
        <p className="text-[14px] font-medium text-fg">Wochenreport</p>
        <p className="text-[12.5px] text-muted">Woche ab {week} · Montag, 09:00</p>
        <DemoBadge className="ml-auto" label="Beispiel-Spiele" />
      </div>

      {/* Games */}
      <div role="tablist" aria-label="Spiele im Report" className="grid gap-2 border-b border-line p-3 sm:grid-cols-3 sm:p-4">
        {games.map((x) => {
          const active = x.id === g.id;
          return (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="report-panel"
              onClick={() => setId(x.id)}
              className={cn(
                "flex flex-col gap-2 rounded-[8px] border p-3 text-left transition-[border-color,background-color,transform] duration-200 active:translate-y-px",
                active ? "border-white/20 bg-white/[0.05] shadow-[inset_0_-3px_0_rgb(255_255_255/0.06)]" : "border-line bg-white/[0.015] shadow-[inset_0_-3px_0_rgb(0_0_0/0.35)] hover:border-line-strong",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-[14px] font-medium text-fg">{x.theme}</span>
                <ActionPill action={x.action} size="sm" />
              </span>
              <span className="flex items-end justify-between gap-3">
                <span className="truncate text-[12px] text-muted">{x.tag}</span>
                <Sparkline id={`wr-${x.id}`} values={x.values} width={84} height={26} tone={TONE[x.action]} surface="#0c0d0f" />
              </span>
            </button>
          );
        })}
      </div>

      <div>
        {/* Selected game */}
        <div id="report-panel" role="tabpanel" className="min-w-0 p-5 sm:p-7">
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={g.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: EASE }}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-lg font-semibold tracking-[-0.025em] text-fg">{g.theme}</p>
                  <p className="text-[12px] text-muted">{g.tag} · CCU der letzten 14 Tage</p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="sm:text-right">
                    <span className="block text-2xl font-semibold tracking-tight text-fg tabular-nums">{formatNumber(last)}</span>
                    <span className={cn("text-[12px] tabular-nums", d7 >= 0 ? "text-accent" : "text-danger")}>{formatPercent(d7)} in 7 Tagen</span>
                  </p>
                  <ActionPill action={g.action} />
                </div>
              </div>

              <div className="mt-4">
                <AreaChart values={g.values} labels={g.labels} height={170} tone={TONE[g.action]} title={`CCU ${g.theme}, letzte 14 Tage`} />
              </div>

              <div className="mt-5 grid gap-5 border-t border-line pt-5 md:grid-cols-2">
                <div>
                  <p className="mb-2 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Warum</p>
                  <p className="text-[13.5px] leading-relaxed text-fg/80">{g.reasoning}</p>
                  <p className="mt-3 text-[11.5px] leading-relaxed text-subtle">
                    Grundlage: CCU und Besuche der letzten 14 Tage plus der Verlauf des Trends, aus dem das Spiel entstanden ist.
                  </p>
                </div>
                <div className="flex flex-col">
                  <p className="mb-2 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Vorschlag</p>
                  <ul className="flex flex-col gap-2 text-[13.5px] text-fg/90">
                    {g.changes.map((c) => (
                      <li key={c} className="flex gap-2.5">
                        <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-[1.5px] bg-accent" />
                        {c}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/dashboard/games"
                    className={cn(
                      "mt-5 inline-flex h-10 w-fit items-center gap-2 rounded-[10px] px-4 text-[13.5px] font-medium transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-px",
                      g.action === "update"
                        ? "bg-accent text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.24),inset_0_1px_0_rgb(255_255_255/0.5)]"
                        : "border border-line-strong bg-white/[0.04] text-fg shadow-[inset_0_-3px_0_rgb(0_0_0/0.35)]",
                    )}
                  >
                    {CTA[g.action]} <span aria-hidden>→</span>
                  </Link>
                </div>
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
