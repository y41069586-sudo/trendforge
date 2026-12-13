"use client";

import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { IsoCube } from "@/components/blocks/iso";
import { BlockScene, type BlockSceneTheme } from "@/components/pipeline/BlockScene";
import { IconArrow, IconCheck, IconExternal, IconSparkle, IconTrend } from "@/components/ui/icons";
import { art } from "@/lib/config";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { cn, formatNumber } from "@/lib/utils";

export interface LabMechanic {
  id: string;
  name: string;
  icon_url: string | null;
  /** First Roblox thumbnail of the original game (reference only). */
  thumb_url: string | null;
  place_url: string;
  creator: string | null;
  /** Rank in Up-and-Coming. */
  rank: number;
  /** Rank in Top Trending, null if not listed there. */
  rank_trending: number | null;
  age_days: number | null;
  like_ratio: number | null;
  playing: number;
  tag: string;
  loop: string[];
  monetization: string;
}

const THEMES: Array<{ id: BlockSceneTheme; label: string; color: string; place: string }> = [
  { id: "space", label: "Weltraum", color: "#a6ff4d", place: "Raumstation" },
  { id: "ocean", label: "Unterwasser", color: "#3df2c9", place: "Riffbasis" },
  { id: "jungle", label: "Dschungel", color: "#ffd166", place: "Tempelruine" },
];

const EASE = [0.22, 1, 0.36, 1] as const;
const ART: Record<BlockSceneTheme, string | null> = { space: art.themeSpace, ocean: art.themeOcean, jungle: art.themeJungle };

/** "Fang-Tycoon mit Gehege" → "Tycoon" */
const genreWord = (tag: string) => tag.split(" mit ")[0].split("-").pop() ?? "Tycoon";

/**
 * Vorher → Nachher: one real chart game on the left, the visitor's own
 * version on the right. The only control is the theme; switching it rebuilds
 * the right side. Deliberately no logs, trees or code: the point is the idea.
 */
export function MechanicLab({ items }: { items: LabMechanic[] }) {
  const mech = items[0];
  const [themeId, setThemeId] = useState<BlockSceneTheme>("space");
  const reduce = usePrefersReducedMotion();
  if (!mech) return null;

  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  const title = `${theme.place}-${genreWord(mech.tag)}`;
  const idea = mech.loop.slice(0, 3);
  const rankLine =
    mech.rank_trending !== null ? `Platz ${mech.rank_trending} der Roblox-Trends` : `Platz ${mech.rank} der Aufsteiger`;
  const href = `/dashboard/generate?mechanic=${encodeURIComponent(mech.id)}&theme=${encodeURIComponent(theme.label)}`;

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-6">
        {/* Vorher: the real game */}
        <figure className="card-game flex flex-col p-4 sm:p-5">
          <figcaption className="mb-3 inline-flex items-center gap-2 text-[13px] font-semibold text-fg-2">
            <IconTrend className="size-4 text-accent" />
            Gerade in den Charts
          </figcaption>
          <div className="relative aspect-video overflow-hidden rounded-[14px] bg-white/[0.03]">
            {mech.thumb_url && (
              <Image
                src={mech.thumb_url}
                alt={`Vorschaubild von ${mech.name} auf Roblox`}
                fill
                unoptimized
                sizes="(min-width: 1024px) 460px, 100vw"
                className="object-cover"
              />
            )}
          </div>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-display truncate text-[20px] font-bold text-fg">{mech.name}</p>
              <p className="mt-1 text-[14px] text-muted">
                <span className="text-fg-2 tabular-nums">{formatNumber(mech.playing)}</span> spielen gerade, {rankLine}
              </p>
            </div>
            <a
              href={mech.place_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex shrink-0 items-center gap-1 text-[13px] text-muted transition-colors hover:text-fg"
            >
              Auf Roblox
              <IconExternal className="size-3.5" />
            </a>
          </div>

          <div className="mt-5 border-t border-white/[0.07] pt-4">
            <p className="text-[13px] text-muted">Die Spielidee, die übernommen wird</p>
            <ol className="mt-2 flex flex-col gap-1.5 text-[14px] text-fg-2">
              {idea.map((step, i) => (
                <li key={step} className="flex gap-2.5">
                  <span className="w-3 shrink-0 text-subtle tabular-nums">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </figure>

        {/* The bridge */}
        <div aria-hidden className="flex items-center justify-center lg:w-12">
          <span className="grid size-12 place-items-center rounded-full bg-accent text-[#0a0f04] shadow-[0_8px_30px_-8px_rgb(166_255_77/0.8)]">
            <IconArrow className="hidden lg:block" />
            <IconArrow down className="lg:hidden" />
          </span>
        </div>

        {/* Nachher: your game */}
        <figure className="card-game card-game-accent flex flex-col p-4 sm:p-5">
          <figcaption className="mb-3 inline-flex items-center gap-2 text-[13px] font-semibold text-accent">
            <IconSparkle className="size-4" />
            Dein Spiel
          </figcaption>
          <div className="relative aspect-video overflow-hidden rounded-[14px] bg-[#070a0d]">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.div
                key={theme.id}
                className="absolute inset-0"
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                {ART[theme.id] ? (
                  <Image src={ART[theme.id]!} alt="" fill sizes="(min-width: 1024px) 460px, 100vw" className="object-cover" />
                ) : (
                  <BlockScene theme={theme.id} className="size-full" />
                )}
              </m.div>
            </AnimatePresence>
            <span className="pill-glass absolute bottom-2.5 left-2.5 px-2.5 py-0.5 text-[12px] text-fg-2">Illustration</span>
          </div>
          <div className="mt-4 min-w-0">
            <p className="text-display truncate text-[20px] font-bold text-fg">{title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[14px] text-muted">
              <IconCheck className="text-accent" />
              Bereit zum Veröffentlichen
            </p>
          </div>

          <div className="mt-5 border-t border-white/[0.07] pt-4">
            <p id="lab-theme" className="text-[13px] text-muted">
              Wähl dein Theme
            </p>
            <div role="radiogroup" aria-labelledby="lab-theme" className="mt-2 flex gap-2">
              {THEMES.map((t) => {
                const active = t.id === theme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setThemeId(t.id)}
                    className={cn(
                      "group flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-[16px] border px-2 py-2 text-center text-[13px] font-medium transition-colors sm:flex-row sm:gap-2 sm:rounded-full sm:px-3 sm:text-left sm:text-[14px]",
                      active ? "border-accent/50 bg-accent/12 text-fg shadow-[0_0_24px_-8px_rgb(166_255_77/0.6)]" : "border-white/10 text-muted hover:border-white/20 hover:text-fg",
                    )}
                  >
                    <IsoCube
                      color={t.color}
                      size={22}
                      className={cn(
                        "shrink-0 transition-[transform,opacity] duration-300 ease-out",
                        active ? "-translate-y-0.5" : "opacity-50 group-hover:opacity-80",
                      )}
                    />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </figure>
      </div>

      {/* What carries over, in plain words, and one CTA */}
      <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <p className="max-w-[60ch] text-[15px] leading-relaxed text-fg-2">
          Name, Grafiken und Code von „{mech.name}“ bleiben beim Original. Veröffentlicht wird erst, wenn du es freigibst.
        </p>
        <Link
          href={href}
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-accent px-6 h-[52px] text-[15px] font-semibold text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.18),inset_0_1px_0_rgb(255_255_255/0.55),0_10px_32px_-10px_rgb(166_255_77/0.7)] transition-colors duration-200 hover:bg-[#b4ff66]"
        >
          So ein Spiel bauen
        </Link>
      </div>
    </div>
  );
}
