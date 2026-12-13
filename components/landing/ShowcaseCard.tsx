"use client";

import { useRef } from "react";
import { GlowCard } from "@/components/ui/GlowCard";
import { ClipPlaceholder } from "@/components/pipeline/RobloxWindow";
import type { ShowcaseItem } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Plays the clip on hover. Without a real clip it shows a neutral, labelled placeholder. */
export function ShowcaseCard({ item, index, featured = false }: { item: ShowcaseItem; index: number; featured?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const hasClip = Boolean(item.clip_src);
  const slot = String(index + 1).padStart(2, "0");

  return (
    <GlowCard
      as="article"
      className="group flex h-full flex-col"
      onPointerEnter={() => video.current?.play().catch(() => {})}
      onPointerLeave={() => {
        const v = video.current;
        if (v) {
          v.pause();
          v.currentTime = 0;
        }
      }}
    >
      <div className={cn("relative overflow-hidden rounded-t-2xl border-b border-line", featured ? "aspect-video lg:aspect-auto lg:flex-1" : "aspect-video")}>
        {hasClip ? (
          <video
            ref={video}
            src={item.clip_src!}
            poster={item.poster_src ?? undefined}
            muted
            loop
            playsInline
            preload="none"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
          />
        ) : (
          <div className="absolute inset-0 transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.02]">
            <ClipPlaceholder compact={!featured} theme={(["space", "ocean", "jungle"] as const)[index % 3]} label={featured ? "Erstes Spiel folgt" : "Clip folgt"} />
          </div>
        )}
        <span className="absolute top-2.5 right-2.5 rounded-full border border-white/10 bg-black/55 px-2 py-0.5 font-mono text-[10.5px] text-muted backdrop-blur">
          Slot {slot}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-fg/85">{item.title ?? "Freier Platz"}</span>
          {!hasClip && <span className="block text-[11.5px] text-subtle">Platzhalter</span>}
        </span>
        <span className="rounded-full border border-line-strong px-2 py-0.5 text-[11px] text-muted">{item.genre}</span>
      </div>
    </GlowCard>
  );
}
