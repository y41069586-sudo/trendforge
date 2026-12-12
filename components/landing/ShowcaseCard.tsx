"use client";

import { useRef } from "react";
import { GlowCard } from "@/components/ui/GlowCard";
import type { ShowcaseItem } from "@/lib/types";

/** Plays the clip on hover. Without a real clip it shows a neutral placeholder. */
export function ShowcaseCard({ item }: { item: ShowcaseItem }) {
  const video = useRef<HTMLVideoElement>(null);
  const hasClip = Boolean(item.clip_src);

  return (
    <GlowCard
      as="article"
      className="group flex flex-col"
      onPointerEnter={() => video.current?.play().catch(() => {})}
      onPointerLeave={() => {
        const v = video.current;
        if (v) {
          v.pause();
          v.currentTime = 0;
        }
      }}
    >
      <div className="relative aspect-video overflow-hidden rounded-t-2xl border-b border-line bg-black/40">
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
          <div className="placeholder-stripes absolute inset-0 grid place-items-center">
            <span className="flex flex-col items-center gap-2 text-center transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5">
              <span className="grid size-10 place-items-center rounded-full border border-dashed border-line-strong text-subtle">
                <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                  <path d="m9 7 8 5-8 5V7Z" />
                </svg>
              </span>
              <span className="text-xs text-subtle">Clip folgt</span>
            </span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 p-4">
        <span className="text-sm font-medium text-fg/80">{item.title ?? "Freier Platz"}</span>
        <span className="rounded-full border border-line-strong px-2 py-0.5 text-[11px] text-muted">{item.genre}</span>
      </div>
    </GlowCard>
  );
}
