"use client";

import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { BlockScene, type BlockSceneTheme } from "@/components/pipeline/BlockScene";
import { Button, ButtonLink } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/icons";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { cn, formatTimer } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;
/** Demo run length (accelerated) and the example build time it counts up to. */
const DEMO_MS = 6400;
const EXAMPLE_SECONDS = 8 * 60 + 42;
const BRICKS = 12;

export interface BuildRun {
  id: number;
  title: string;
}

/**
 * The right-hand build panel shared by "Trend nachbauen" and "Eigene Idee".
 * Idle: preview of the chosen world. Running: the world is revealed from the
 * bottom up while the steps tick off. Done: ready to publish.
 * Demo only: nothing is generated yet; all of it is labelled as such.
 */
export function BuildPanel({
  run,
  steps,
  summary,
  preview,
  idleHint,
  onReset,
}: {
  run: BuildRun | null;
  steps: string[];
  summary: Array<[string, string | null]>;
  preview: { src: string | null; scene: BlockSceneTheme };
  idleHint: string;
  onReset: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0);
  const runRef = useRef<number | null>(null);

  useEffect(() => {
    if (!run) return;
    runRef.current = run.id;
    const start = performance.now();
    const total = reduced ? 600 : DEMO_MS;
    let raf = 0;
    const tick = (now: number) => {
      if (runRef.current !== run.id) return;
      const p = Math.min(1, (now - start) / total);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, reduced]);

  const p = run ? progress : 0;
  const state: "idle" | "running" | "done" = !run ? "idle" : p >= 1 ? "done" : "running";
  const active = Math.min(steps.length - 1, Math.floor(p * steps.length));

  return (
    <div className="card-game overflow-hidden rounded-[20px]">
      {/* Preview of the world */}
      <div className="relative aspect-[16/10] overflow-hidden border-b border-white/[0.07] bg-[#0b0d10]">
        <div className={cn("absolute inset-0 transition-opacity duration-500", state === "idle" ? "opacity-45" : "opacity-100")}>
          {preview.src ? (
            <Image key={preview.src} src={preview.src} alt="" fill sizes="(min-width: 1280px) 520px, 100vw" className="object-cover" />
          ) : (
            <BlockScene theme={preview.scene} className="absolute inset-0 h-full w-full" />
          )}
        </div>
        {/* Curtain: lifts from the bottom as the world gets built */}
        {state === "running" && (
          <div
            aria-hidden
            className="studs absolute inset-0 origin-top bg-[#0c0e12]"
            style={{ transform: `scaleY(${1 - p})` }}
          >
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-accent shadow-[0_0_24px_4px_rgb(166_255_77/0.5)]" />
          </div>
        )}
        <span className="pill-glass absolute top-3 left-3 px-2.5 py-1 text-[12.5px] text-fg-2">Illustration</span>
        <AnimatePresence>
          {state === "idle" && (
            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="tile-dark absolute inset-x-6 bottom-6 mx-auto max-w-[320px] px-4 py-2.5 text-center text-[14px] text-fg-2"
            >
              {idleHint}
            </m.p>
          )}
          {state === "done" && (
            <m.span
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="btn-mini absolute bottom-4 left-4 inline-flex items-center gap-2 px-3.5 py-2 text-[14px]"
            >
              <IconCheck className="size-4" />
              Fertig gebaut
            </m.span>
          )}
        </AnimatePresence>
      </div>

      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13px] text-muted">{state === "idle" ? "Dein Spiel" : state === "running" ? "Wird gebaut" : "Bereit zum Veröffentlichen"}</p>
            <p className="text-display mt-0.5 truncate text-[22px] font-black text-fg">{run?.title ?? "Noch ohne Namen"}</p>
          </div>
          <div className="text-right">
            <p className="text-[13px] text-muted">Bauzeit</p>
            <p className="text-display mt-0.5 text-[22px] font-black text-fg tabular-nums">{formatTimer(p * EXAMPLE_SECONDS)}</p>
          </div>
        </div>

        {/* Brick progress */}
        <div className="mt-5 flex gap-1.5" aria-hidden>
          {Array.from({ length: BRICKS }, (_, i) => {
            const on = p * BRICKS > i + 0.02;
            return (
              <span
                key={i}
                className={cn(
                  "h-4 flex-1 rounded-[3px] transition-[background-color,box-shadow] duration-200",
                  on ? "bg-[linear-gradient(180deg,#b8ff6a,#95ec3c)] shadow-[0_3px_0_#3f8a12]" : "bg-white/[0.07] shadow-[0_3px_0_#050608]",
                )}
              />
            );
          })}
        </div>

        <ol className="mt-6 grid gap-2.5" aria-live="polite">
          {steps.map((s, i) => {
            const done = state === "done" || (state === "running" && i < active);
            const now = state === "running" && i === active;
            return (
              <li key={s} className={cn("flex items-center gap-3 text-[14.5px] transition-colors", done ? "text-fg" : now ? "text-fg" : "text-subtle")}>
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-[7px] transition-colors",
                    done ? "btn-mini" : now ? "border-2 border-accent/70" : "border-2 border-white/10",
                  )}
                >
                  {done ? <IconCheck className="size-3.5" /> : now ? <span className="size-2 rounded-[2px] bg-accent motion-safe:animate-pulse" /> : null}
                </span>
                {s}
              </li>
            );
          })}
        </ol>

        <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-5">
          {summary.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[13px] text-muted">{label}</dt>
              <dd className={cn("mt-0.5 truncate text-[14.5px] font-medium", value ? "text-fg" : "text-subtle")} title={value ?? undefined}>
                {value ?? "noch offen"}
              </dd>
            </div>
          ))}
        </dl>

        <AnimatePresence initial={false}>
          {state === "done" && (
            <m.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
              <div className="flex flex-wrap items-center gap-3 pt-6">
                <Button disabled title="Kommt, sobald Roblox verbunden ist">
                  Veröffentlichen
                </Button>
                <ButtonLink href="/dashboard/games" variant="secondary">
                  Meine Spiele
                </ButtonLink>
                <Button variant="ghost" onClick={onReset}>
                  Nochmal
                </Button>
              </div>
            </m.div>
          )}
        </AnimatePresence>

        <p className="mt-5 text-[13px] leading-relaxed text-subtle">
          Demo: beschleunigt, es wird noch nichts gebaut oder veröffentlicht. Die Bauzeit ist ein Beispielwert.
        </p>
      </div>
    </div>
  );
}
