"use client";

import Image from "next/image";
import { useState } from "react";
import { BlockScene, type BlockSceneTheme } from "@/components/pipeline/BlockScene";
import { art } from "@/lib/config";
import { cn } from "@/lib/utils";

const THEMES: { id: BlockSceneTheme; label: string; prompt: string; src: string | null }[] = [
  { id: "space", label: "Weltraum", prompt: "Tycoon wie Platz 3, aber im Weltraum", src: art.themeSpace },
  { id: "ocean", label: "Unterwasser", prompt: "Tycoon wie Platz 3, aber unter Wasser", src: art.themeOcean },
  { id: "jungle", label: "Dschungel", prompt: "Tycoon wie Platz 3, aber im Dschungel", src: art.themeJungle },
];

/**
 * One sentence, one theme: a big render per theme, switched by three tabs.
 * The renders are illustrations, not generated games, and are labelled so.
 */
export function ThemeShowcase() {
  const [active, setActive] = useState(0);
  const theme = THEMES[active];

  return (
    <div className="card-game card-game-accent mx-auto max-w-5xl overflow-hidden !rounded-[24px] p-2.5 sm:p-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-[#070a0d] sm:aspect-video">
        {THEMES.map((t, i) => (
          <div key={t.id} aria-hidden={i !== active} className={cn("absolute inset-0 transition-opacity duration-500 ease-out", i === active ? "opacity-100" : "opacity-0")}>
            {t.src ? (
              <Image src={t.src} alt="" fill sizes="(min-width: 1024px) 1000px, 100vw" className="object-cover" />
            ) : (
              <BlockScene theme={t.id} className="size-full" />
            )}
          </div>
        ))}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/70 to-transparent" />
        <span className="pill-glass absolute top-3 right-3 px-2.5 py-1 text-[12px] text-fg-2">Illustration</span>

        {/* The prompt that would produce it */}
        <div className="absolute inset-x-3 bottom-3 mx-auto flex max-w-xl items-center gap-2 rounded-full border border-white/15 bg-black/70 py-1.5 pr-1.5 pl-5 backdrop-blur-md sm:bottom-6">
          <span key={theme.id} className="rise-in min-w-0 flex-1 truncate text-[14px] text-fg sm:text-[15px]">
            {theme.prompt}
          </span>
          <span className="shrink-0 rounded-full bg-accent px-4 py-1.5 text-[13px] font-bold text-[#0a0f04] shadow-[0_0_24px_-6px_rgb(166_255_77/0.7)]">Bauen</span>
        </div>
      </div>

      <div role="tablist" aria-label="Theme" className="mt-2.5 grid grid-cols-3 gap-2 sm:mt-3">
        {THEMES.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            className={cn(
              "h-11 rounded-full border text-[14px] font-semibold transition-[color,background-color,border-color,box-shadow] duration-200",
              i === active
                ? "border-accent/50 bg-accent/12 text-fg shadow-[0_0_24px_-8px_rgb(166_255_77/0.6)]"
                : "border-white/10 text-muted hover:border-white/20 hover:text-fg",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
