"use client";

import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrickIcon, IsoCube } from "@/components/blocks/iso";
import { BlockScene, type BlockSceneTheme } from "@/components/pipeline/BlockScene";
import { PipelineSteps } from "@/components/pipeline/PipelineSteps";
import { GameIcon } from "@/components/ui/GameIcon";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import type { PipelineStepDef } from "@/lib/types";
import { cn, formatShort } from "@/lib/utils";

export interface LabMechanic {
  id: string;
  name: string;
  icon_url: string | null;
  rank: number;
  playing: number;
  tag: string;
  loop: string[];
  monetization: string;
}

const THEMES: Array<{ id: BlockSceneTheme; label: string; color: string; plot: string; dropper: string; currency: string }> = [
  { id: "space", label: "Weltraum", color: "#a6ff4d", plot: "Raumstation", dropper: "AsteroidenDropper", currency: "Sternenstaub" },
  { id: "ocean", label: "Unterwasser", color: "#3df2c9", plot: "Riffbasis", dropper: "PerlenDropper", currency: "Perlen" },
  { id: "jungle", label: "Dschungel", color: "#ffd166", plot: "Tempelruine", dropper: "FruchtDropper", currency: "Goldmünzen" },
];

const STEPS: PipelineStepDef[] = [
  { id: "trend", label: "Trend analysiert" },
  { id: "mechanic", label: "Mechanik erkannt" },
  { id: "scripts", label: "Skripte geplant" },
  { id: "publish", label: "Bauplan fertig" },
];
/** Demo pacing per step (ms). The real pipeline takes minutes. */
const STEP_MS = 520;

const EASE = [0.22, 1, 0.36, 1] as const;

const KIND_COLOR: Record<string, string> = {
  Script: "bg-accent",
  ModuleScript: "bg-accent-2",
  LocalScript: "bg-[#ffd166]",
  Model: "bg-[#8a97ab]",
};

/** "Fang-Tycoon mit Gehege" → "Fang-Tycoon" */
const baseType = (tag: string) => tag.split(" mit ")[0];

function StepLabel({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">
      <span className="grid h-5 min-w-5 place-items-center rounded-[3px] bg-white/[0.06] px-1 text-[10.5px] text-fg">{n}</span>
      {children}
    </p>
  );
}

/**
 * Interactive demo: pick a real chart mechanic and a theme, the pipeline
 * runs (accelerated) and the blueprint builds up. Runs once on its own when
 * scrolled into view, again on every change.
 */
export function MechanicLab({ items, takenAt }: { items: LabMechanic[]; takenAt: string }) {
  const reduce = usePrefersReducedMotion();
  const [mechId, setMechId] = useState(items[0]?.id ?? "");
  const [themeId, setThemeId] = useState<BlockSceneTheme>("space");
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [seen, setSeen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const mech = items.find((x) => x.id === mechId) ?? items[0];
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];

  const run = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    if (reduce) {
      setDone(STEPS.length);
      setRunning(false);
      return;
    }
    setDone(0);
    setRunning(true);
    for (let i = 1; i <= STEPS.length; i++) {
      timers.current.push(
        window.setTimeout(() => {
          setDone(i);
          if (i === STEPS.length) setRunning(false);
        }, i * STEP_MS),
      );
    }
  }, [reduce]);

  // First run when the demo scrolls into view.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          run();
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [run, seen]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const pick = (next: () => void) => {
    next();
    setSeen(true);
    run();
  };

  if (!mech) return null;

  const title = `${theme.label}-${baseType(mech.tag)}`;
  const tree: Array<[string, string, string]> = [
    ["Workspace", `Plots/${theme.plot}`, "Model"],
    ["ServerScriptService", "TycoonService", "Script"],
    ["ServerScriptService", theme.dropper, "Script"],
    ["ReplicatedStorage", "Config/Mechanik", "ModuleScript"],
    ["StarterGui", `HUD/${theme.currency}`, "LocalScript"],
  ];
  const details: Record<string, string> = {
    trend: `#${mech.rank} ${mech.name} · ${formatShort(mech.playing)} spielen`,
    mechanic: mech.tag,
    scripts: `${tree.length} Instanzen · ${theme.dropper}`,
    publish: title,
  };
  const ready = done >= STEPS.length;
  const href = `/dashboard/generate?mechanic=${encodeURIComponent(mech.id)}&theme=${encodeURIComponent(theme.label)}`;

  return (
    <div ref={rootRef} className="overflow-hidden rounded-[12px] border border-line-strong bg-[#0d0f12] shadow-[0_50px_140px_-40px_rgb(0_0_0/0.9)]">
      <div className="grid lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        {/* Controls */}
        <div className="flex flex-col gap-8 border-b border-line p-5 sm:p-7 lg:border-r lg:border-b-0">
          <div>
            <StepLabel n="01">Mechanik aus den Charts</StepLabel>
            <div className="grid gap-2" role="radiogroup" aria-label="Mechanik wählen">
              {items.map((x) => {
                const active = x.id === mech.id;
                return (
                  <button
                    key={x.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pick(() => setMechId(x.id))}
                    className={cn(
                      "group flex items-center gap-3 rounded-[8px] border p-2.5 text-left transition-[border-color,background-color,transform] duration-200 active:translate-y-px",
                      active
                        ? "border-accent/50 bg-accent/[0.07] shadow-[inset_0_-3px_0_rgb(166_255_77/0.18)]"
                        : "border-line bg-white/[0.015] shadow-[inset_0_-3px_0_rgb(0_0_0/0.35)] hover:border-line-strong",
                    )}
                  >
                    <GameIcon src={x.icon_url} name={x.name} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className={cn("font-mono text-[11.5px] tabular-nums", active ? "text-accent" : "text-subtle")}>#{x.rank}</span>
                        <span className="truncate text-[13.5px] font-medium text-fg">{x.name}</span>
                      </span>
                      <span className="block truncate text-[12px] text-muted">{x.tag}</span>
                    </span>
                    <span className="shrink-0 text-right text-[12px] tabular-nums text-muted">
                      {formatShort(x.playing)}
                      <span className="block text-[10.5px] text-subtle">spielen</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11.5px] text-subtle">
              Roblox Up-and-Coming · echte Daten vom{" "}
              {new Date(takenAt).toLocaleDateString("de-DE", { day: "numeric", month: "short", timeZone: "Europe/Berlin" })}
            </p>
          </div>

          <div>
            <StepLabel n="02">Dein Theme</StepLabel>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Theme wählen">
              {THEMES.map((t) => {
                const active = t.id === theme.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pick(() => setThemeId(t.id))}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-[8px] border px-2 pt-3 pb-2.5 transition-[border-color,background-color,transform] duration-200 active:translate-y-px",
                      active
                        ? "border-white/25 bg-white/[0.06] shadow-[inset_0_-3px_0_rgb(255_255_255/0.08)]"
                        : "border-line bg-white/[0.015] shadow-[inset_0_-3px_0_rgb(0_0_0/0.35)] hover:border-line-strong",
                    )}
                  >
                    <IsoCube color={t.color} size={30} className={cn("transition-transform duration-300", active && "-translate-y-0.5")} />
                    <span className={cn("text-[12.5px]", active ? "text-fg" : "text-muted")}>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-2.5">
            <Link
              href={href}
              className="group flex h-11 items-center justify-center gap-2 rounded-[10px] bg-accent text-[14px] font-medium text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.24),inset_0_1px_0_rgb(255_255_255/0.5)] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-px"
            >
              Diesen Bauplan bauen
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">
                →
              </span>
            </Link>
            <p className="text-center text-[11.5px] text-subtle">Öffnet die Generierung im Dashboard</p>
          </div>
        </div>

        {/* Output */}
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <BrickIcon className="shrink-0 text-accent" />
              <p className="truncate text-[14px] font-medium text-fg">Bauplan: {title}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => pick(() => undefined)}
                disabled={running}
                className="rounded-[5px] border border-line-strong px-2 py-0.5 text-[11.5px] text-muted transition-colors hover:text-fg disabled:opacity-40"
              >
                ↻ Nochmal
              </button>
              <span className="rounded-[4px] border border-white/15 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em] text-muted uppercase">Illustration</span>
            </div>
          </div>

          <div className="relative aspect-[16/10] min-h-[260px] overflow-hidden bg-[#05070c] sm:aspect-[16/8]">
            <AnimatePresence initial={false}>
              <m.div
                key={theme.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: ready ? 1 : 0.22, scale: ready ? 1 : 0.96 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: EASE }}
                className="absolute inset-0"
              >
                <BlockScene theme={theme.id} />
              </m.div>
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0d0f12] to-transparent" />

            {/* Pipeline overlay while the blueprint is being made */}
            <AnimatePresence>
              {!ready && (
                <m.div
                  key="pipeline"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="absolute inset-0 grid place-items-center p-5"
                >
                  <div className="w-full max-w-[340px] rounded-[10px] border border-line-strong bg-[#0f1215]/95 p-5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9),inset_0_-3px_0_rgb(0_0_0/0.4)]">
                    <p className="mb-4 flex items-center justify-between font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">
                      <span>Pipeline</span>
                      <span>Demo · beschleunigt</span>
                    </p>
                    <PipelineSteps steps={STEPS} done={done} running={running} details={details} />
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>

          <m.div initial={false} animate={{ opacity: ready ? 1 : 0.3 }} transition={{ duration: 0.4 }} className="grid gap-px bg-line sm:grid-cols-2">
            {/* Core loop + monetisation from the real analysis */}
            <div className="flex flex-col gap-5 bg-[#0d0f12] p-5 sm:p-6">
              <div>
                <p className="mb-3 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Core Loop · von Claude analysiert</p>
                <ol key={mech.id + String(ready)} className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
                  {mech.loop.map((step, i) => (
                    <li key={step} className="flex items-center gap-1.5">
                      <m.span
                        initial={ready && !reduce ? { opacity: 0, y: 8 } : false}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.05 + i * 0.06, ease: EASE }}
                        className="inline-block rounded-[5px] border border-line-strong bg-white/[0.03] px-2.5 py-1.5 text-[12.5px] leading-snug text-fg/90 shadow-[inset_0_-2px_0_rgb(0_0_0/0.4)]"
                      >
                        {step}
                      </m.span>
                      {i < mech.loop.length - 1 && (
                        <span aria-hidden className="text-[12px] text-accent">
                          →
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <p className="mb-2 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Monetarisierung</p>
                <p className="text-[13px] leading-relaxed text-muted">{mech.monetization}</p>
              </div>
            </div>

            {/* What gets generated */}
            <div className="bg-[#0d0f12] p-5 sm:p-6">
              <p className="mb-3 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase">Wird generiert</p>
              <ul className="flex flex-col gap-1.5 font-mono text-[12px]">
                {tree.map(([svc, path, kind], i) => (
                  <m.li
                    key={svc + path + String(ready)}
                    initial={ready && !reduce ? { opacity: 0, x: -6 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 + i * 0.06, ease: EASE }}
                    className="flex min-w-0 items-center gap-2"
                    title={kind}
                  >
                    <span aria-hidden className={cn("size-2 shrink-0 rounded-[1.5px]", KIND_COLOR[kind])} />
                    <span className="min-w-0 truncate">
                      <span className="text-subtle">{svc}/</span>
                      <span className="text-fg">{path}</span>
                    </span>
                    <span className="sr-only">({kind})</span>
                  </m.li>
                ))}
              </ul>
              <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-subtle">
                {Object.entries(KIND_COLOR).map(([k, c]) => (
                  <span key={k} className="flex items-center gap-1.5">
                    <span aria-hidden className={cn("size-1.5 rounded-[1px]", c)} />
                    {k}
                  </span>
                ))}
              </p>
              <p className="mt-4 border-t border-line pt-3 text-[12px] leading-relaxed text-muted">
                Übernommen wird nur die Mechanik. Name, Assets und Code von „{mech.name}“ bleiben beim Original.
              </p>
            </div>
          </m.div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {ready ? `Bauplan ${title} fertig.` : ""}
      </p>
    </div>
  );
}
