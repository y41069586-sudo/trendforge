"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Game window that plays a real gameplay clip, or shows a clearly marked
 * placeholder while no real recording exists (never fake gameplay).
 */
export function RobloxWindow({
  title,
  clipSrc,
  posterSrc,
  playing = true,
  children,
  className,
}: {
  title: string;
  clipSrc: string | null;
  posterSrc?: string | null;
  playing?: boolean;
  /** Overlay content (HUD), rendered above the clip. */
  children?: React.ReactNode;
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
    <div className={cn("flex h-full w-full flex-col overflow-hidden bg-[#0b0e12]", className)}>
      <div className="flex h-9 shrink-0 items-center gap-2.5 border-b border-line bg-white/[0.025] px-3">
        <span className="grid size-[18px] place-items-center rounded-[5px] bg-white/90" aria-hidden>
          <span className="size-[7px] rotate-[14deg] rounded-[1px] bg-[#0b0e12]" />
        </span>
        <span className="truncate text-[12.5px] font-medium text-fg/90">{title}</span>
        {!clipSrc && <span className="rounded-full border border-warn/30 bg-warn/10 px-1.5 py-px text-[10px] font-medium text-warn">Platzhalter</span>}
        <span className="ml-auto flex items-center gap-3.5 text-subtle" aria-hidden>
          <span className="h-px w-2.5 bg-current" />
          <span className="size-2.5 rounded-[2px] border border-current" />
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
          <ClipPlaceholder />
        )}
        {children}
      </div>
    </div>
  );
}

/** Neutral, clearly labelled stand-in for a real gameplay recording. */
export function ClipPlaceholder({ compact = false, label = "Gameplay-Clip folgt" }: { compact?: boolean; label?: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#090c0f]">
      <div aria-hidden className="iso-grid absolute inset-0 opacity-70" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_50%,rgb(166_255_77/0.07),transparent_70%)]" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_50%,transparent_40%,#090c0f_100%)]" />
      {/* Corner marks like a camera viewfinder */}
      <span aria-hidden className="absolute top-3 left-3 size-4 border-t border-l border-white/20" />
      <span aria-hidden className="absolute top-3 right-3 size-4 border-t border-r border-white/20" />
      <span aria-hidden className="absolute bottom-3 left-3 size-4 border-b border-l border-white/20" />
      <span aria-hidden className="absolute right-3 bottom-3 size-4 border-r border-b border-white/20" />

      <div className="absolute inset-0 grid place-items-center p-4">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <span className={cn("grid place-items-center rounded-full border border-white/15 bg-white/[0.04] text-fg/80 backdrop-blur", compact ? "size-10" : "size-12")}>
            <svg viewBox="0 0 24 24" className={compact ? "size-4" : "size-5"} fill="currentColor" aria-hidden>
              <path d="M8.5 6.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L9.7 6.1a.8.8 0 0 0-1.2.7Z" />
            </svg>
          </span>
          <p className={cn("font-medium tracking-[-0.01em] text-fg", compact ? "text-[13px]" : "text-sm")}>{label}</p>
          {!compact && (
            <p className="max-w-[17rem] text-[11.5px] leading-snug text-muted">
              Platzhalter. Hier läuft später eine echte Roblox-Studio-Aufnahme des generierten Spiels.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
