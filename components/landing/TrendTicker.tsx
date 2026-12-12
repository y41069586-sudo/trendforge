"use client";

import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { m } from "framer-motion";
import { Sparkline } from "@/components/ui/Sparkline";
import { DemoBadge } from "@/components/ui/Badge";
import type { TrendRiser } from "@/lib/types";
import { formatPercent } from "@/lib/utils";

/** Horizontally running ticker of current risers. */
export function TrendTicker({ risers }: { risers: TrendRiser[] }) {
  const reduce = usePrefersReducedMotion();
  const items = [...risers, ...risers]; // duplicated for a seamless loop

  return (
    <section aria-label="Aktuelle Aufsteiger" className="relative border-y border-line bg-bg-raised/60 py-5">
      <div className="mx-auto mb-3 flex max-w-6xl items-center gap-3 px-5 sm:px-8">
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
          <span className="relative size-2 rounded-full bg-accent" />
        </span>
        <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Aufsteiger in den Charts</span>
        <DemoBadge className="ml-auto" />
      </div>
      <div
        className="relative overflow-hidden"
        style={{ maskImage: "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)" }}
      >
        <m.ul
          className={reduce ? "flex w-max gap-3 overflow-x-auto px-5" : "flex w-max gap-3"}
          animate={reduce ? undefined : { x: ["0%", "-50%"] }}
          transition={{ duration: 48, ease: "linear", repeat: Infinity }}
        >
          {items.map((r, i) => (
            <li
              key={`${r.game.universe_id}-${i}`}
              aria-hidden={i >= risers.length}
              className="glass flex shrink-0 items-center gap-4 rounded-xl py-2.5 pr-4 pl-3.5"
            >
              <span className="font-mono text-xs text-subtle tabular-nums">#{r.rank_now}</span>
              <span className="flex flex-col">
                <span className="text-sm font-medium text-fg">{r.game.name}</span>
                <span className="text-[11.5px] text-muted">{r.mechanic?.mechanic_tag}</span>
              </span>
              <Sparkline id={`tk-${i}`} values={r.snapshots.map((s) => s.playing)} width={64} height={24} />
              <span className="font-mono text-[13px] text-accent tabular-nums">{formatPercent(r.growth_24h)}</span>
            </li>
          ))}
        </m.ul>
      </div>
    </section>
  );
}
