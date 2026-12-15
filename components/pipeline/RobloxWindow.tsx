"use client";

import { useLanguage } from "@/lib/use-language";
import { useEffect, useRef } from "react";
import { BlockScene, type BlockSceneTheme } from "./BlockScene";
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
  const locale = useLanguage();
  const de = locale === "de";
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
        {!clipSrc && <span className="rounded-[5px] border border-warn/30 bg-warn/10 px-1.5 py-px text-[12px] font-medium text-warn">{de ? "Platzhalter" : "Placeholder"}</span>}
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
export function ClipPlaceholder({
  compact = false,
  label,
  theme = "space",
}: {
  compact?: boolean;
  label?: string;
  theme?: BlockSceneTheme;
}) {
  const locale = useLanguage();
  const de = locale === "de";
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#05070c]">
      {/* Block illustration, never presented as gameplay */}
      <BlockScene theme={theme} className="absolute inset-0" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_85%_85%_at_50%_45%,transparent_55%,rgb(5_7_10/0.85)_100%)]" />
      <span className="absolute top-2.5 left-2.5 rounded-md border border-white/15 bg-black/55 px-1.5 py-0.5 text-[12px] font-medium text-fg/85 backdrop-blur-md">
        Illustration
      </span>
      <div className="absolute inset-x-0 bottom-0 flex justify-center p-3">
        <div className={cn("flex items-center gap-2.5 rounded-[6px] border border-white/15 bg-black/65 py-1.5 pr-3.5 pl-1.5 backdrop-blur-md", compact && "py-1 pr-3 pl-1")}>
          <span className={cn("grid place-items-center rounded-[5px] bg-white/10 text-fg", compact ? "size-6" : "size-7")}>
            <svg viewBox="0 0 24 24" className={compact ? "size-3" : "size-3.5"} fill="currentColor" aria-hidden>
              <path d="M8.5 6.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L9.7 6.1a.8.8 0 0 0-1.2.7Z" />
            </svg>
          </span>
          <span className="flex flex-col leading-tight">
            <span className={cn("font-medium text-fg", compact ? "text-[12px]" : "text-[13px]")}>{label ?? (de ? "Gameplay-Clip folgt" : "Gameplay coming soon")}</span>
            {!compact && <span className="text-[12px] text-muted">{de ? "Platzhalter bis zur echten Studio-Aufnahme" : "Placeholder until a real Studio recording is available"}</span>}
          </span>
        </div>
      </div>
    </div>
  );
}
