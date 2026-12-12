"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Game window that plays a real gameplay clip, or shows a clearly marked
 * placeholder while no real recording exists.
 */
export function RobloxWindow({
  title,
  clipSrc,
  posterSrc,
  playing = true,
  className,
}: {
  title: string;
  clipSrc: string | null;
  posterSrc?: string | null;
  playing?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (playing) v.play().catch(() => {});
    else v.pause();
  }, [playing]);

  return (
    <div className={cn("flex h-full w-full flex-col overflow-hidden bg-[#0d1014]", className)}>
      <div className="flex h-8 shrink-0 items-center gap-2 border-b border-line bg-white/[0.03] px-3 sm:h-9">
        <span className="grid size-4 place-items-center rounded-[4px] bg-white/90">
          <span className="size-1.5 rotate-12 bg-[#0d1014]" />
        </span>
        <span className="truncate text-xs font-medium text-fg/90">{title}</span>
        {!clipSrc && <span className="rounded-full border border-warn/30 bg-warn/10 px-1.5 py-px text-[10px] text-warn">Platzhalter</span>}
        <span className="ml-auto flex items-center gap-3 text-subtle" aria-hidden>
          <span className="h-px w-2.5 bg-current" />
          <span className="size-2.5 border border-current" />
          <span className="text-[13px] leading-none">×</span>
        </span>
      </div>

      <div className="relative min-h-0 flex-1">
        {clipSrc ? (
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            src={clipSrc}
            poster={posterSrc ?? undefined}
            muted
            loop
            playsInline
            autoPlay
            preload="metadata"
          />
        ) : (
          <div className="placeholder-stripes absolute inset-0 grid place-items-center p-4">
            <div className="flex max-w-xs flex-col items-center gap-2 rounded-xl border border-dashed border-line-strong bg-bg/70 px-5 py-4 text-center">
              <svg viewBox="0 0 24 24" className="size-6 text-muted" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m10 9.5 4.5 2.5-4.5 2.5v-5Z" fill="currentColor" stroke="none" />
              </svg>
              <p className="text-sm font-medium text-fg">Gameplay-Clip folgt</p>
              <p className="text-[11.5px] leading-snug text-muted">
                Platzhalter. Hier läuft später eine echte Roblox-Studio-Aufnahme des generierten Spiels.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
