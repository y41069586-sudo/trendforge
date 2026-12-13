"use client";

import { animate, AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrickIcon, IsoCube } from "@/components/blocks/iso";
import { BlockScene, type BlockSceneTheme } from "@/components/pipeline/BlockScene";
import { GameIcon } from "@/components/ui/GameIcon";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { cn, formatNumber, formatStand } from "@/lib/utils";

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

const THEMES: Array<{ id: BlockSceneTheme; label: string; color: string; plot: string; zone: string; currency: string }> = [
  { id: "space", label: "Weltraum", color: "#a6ff4d", plot: "Raumstation", zone: "Asteroidengürtel", currency: "Sternenstaub" },
  { id: "ocean", label: "Unterwasser", color: "#3df2c9", plot: "Riffbasis", zone: "Tiefseegraben", currency: "Perlen" },
  { id: "jungle", label: "Dschungel", color: "#ffd166", plot: "Tempelruine", zone: "Wasserfall", currency: "Goldmünzen" },
];
type Theme = (typeof THEMES)[number];

type Kind = "Script" | "ModuleScript" | "LocalScript" | "Model";
const KIND_COLOR: Record<Kind, string> = {
  Script: "bg-accent",
  ModuleScript: "bg-accent-2",
  LocalScript: "bg-[#ffd166]",
  Model: "bg-[#8a97ab]",
};
const KIND_SHORT: Record<Kind, string> = { Script: "Script", ModuleScript: "Module", LocalScript: "Local", Model: "Model" };

/** Demo pacing per log step (ms). The real pipeline takes minutes. */
const STEP_MS = 480;
const EASE = [0.22, 1, 0.36, 1] as const;

/** "Fang-Tycoon mit Gehege" → "Fang-Tycoon" */
const baseType = (tag: string) => tag.split(" mit ")[0];

/** Everything the blueprint shows, derived from mechanic + theme. */
function blueprint(mech: LabMechanic, theme: Theme) {
  const core = baseType(mech.tag).split("-")[0].replace(/[^A-Za-zÄÖÜäöüß]/g, "") || "Kern";
  const tree: Array<{ svc: string; items: Array<[string, Kind]> }> = [
    {
      svc: "Workspace",
      items: [
        [theme.plot, "Model"],
        [`${theme.plot}/Upgrades`, "Model"],
        [`${theme.plot}/Förderband`, "Model"],
        [`Zonen/${theme.zone}`, "Model"],
        ["SpawnPunkte", "Model"],
      ],
    },
    {
      svc: "ServerScriptService",
      items: [
        ["TycoonService", "Script"],
        [`${core}Service`, "Script"],
        ["Gamepasses", "Script"],
      ],
    },
    {
      svc: "ReplicatedStorage",
      items: [
        ["Config/Mechanik", "ModuleScript"],
        ["Config/Upgrades", "ModuleScript"],
        ["Shared/Wirtschaft", "ModuleScript"],
        ["Shared/Fortschritt", "ModuleScript"],
      ],
    },
    {
      svc: "StarterGui",
      items: [
        [`HUD/${theme.currency}`, "LocalScript"],
        ["Shop", "LocalScript"],
      ],
    },
  ];
  const counts: Record<Kind, number> = { Script: 0, ModuleScript: 0, LocalScript: 0, Model: 0 };
  for (const s of tree) for (const [, k] of s.items) counts[k]++;
  const total = counts.Script + counts.ModuleScript + counts.LocalScript + counts.Model;
  const scripts = total - counts.Model;
  const q = (s: string) => `"${s.replace(/"/g, "'")}"`;
  const code = [
    "-- ReplicatedStorage/Config/Mechanik",
    `-- Mechanik: ${mech.tag}`,
    "local Mechanik = {",
    `\tTheme = ${q(theme.label)},`,
    `\tBasis = ${q(theme.plot)},`,
    `\tWaehrung = ${q(theme.currency)},`,
    "\tCoreLoop = {",
    ...mech.loop.map((s) => `\t\t${q(s)},`),
    "\t},",
    "}",
    "",
    "return Mechanik",
  ];
  return { tree, counts, total, scripts, code, title: `${theme.label}-${baseType(mech.tag)}` };
}

/** Minimal Luau highlighting: comments, strings, keywords. */
function Luau({ line }: { line: string }) {
  if (line.trim().startsWith("--")) return <span className="text-subtle">{line}</span>;
  return (
    <>
      {line.split(/("[^"]*")/).map((part, i) =>
        part.startsWith('"') ? (
          <span key={i} className="text-accent-2">
            {part}
          </span>
        ) : (
          part.split(/\b(local|return)\b/).map((p, j) =>
            p === "local" || p === "return" ? (
              <span key={`${i}-${j}`} className="text-info">
                {p}
              </span>
            ) : (
              <span key={`${i}-${j}`}>{p}</span>
            ),
          )
        ),
      )}
    </>
  );
}

/** Counts up once on mount (text node only, no re-renders). */
function CountUp({ to, duration }: { to: number; duration: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const c = animate(0, to, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = String(Math.round(v));
      },
    });
    return () => c.stop();
  }, [to, duration]);
  return <span ref={ref}>0</span>;
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("mb-3 font-mono text-[11px] tracking-[0.14em] text-subtle uppercase", className)}>{children}</p>;
}

/**
 * Interactive demo: pick a real chart mechanic and a theme, the generator
 * log counts its (accelerated) work and the blueprint builds up. The three
 * steps of "So funktioniert's" are the state rail on top. Runs once on its
 * own when scrolled into view, again on every change.
 */
export function MechanicLab({ items, takenAt }: { items: LabMechanic[]; takenAt: string }) {
  const reduce = usePrefersReducedMotion();
  const [mechId, setMechId] = useState(items[0]?.id ?? "");
  const [themeId, setThemeId] = useState<BlockSceneTheme>("space");
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [seen, setSeen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const mech = items.find((x) => x.id === mechId) ?? items[0];
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  const LOG_N = 5;

  const run = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    if (reduce) {
      setDone(LOG_N);
      setRunning(false);
      return;
    }
    setDone(0);
    setRunning(true);
    for (let i = 1; i <= LOG_N; i++) {
      timers.current.push(
        window.setTimeout(() => {
          setDone(i);
          if (i === LOG_N) setRunning(false);
        }, i * STEP_MS),
      );
    }
  }, [reduce]);

  // First run when the demo is well in view.
  useEffect(() => {
    const el = stageRef.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          run();
          io.disconnect();
        }
      },
      { threshold: 0.6 },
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

  const bp = blueprint(mech, theme);
  const ready = reduce || (seen && done >= LOG_N);
  const href = `/dashboard/generate?mechanic=${encodeURIComponent(mech.id)}&theme=${encodeURIComponent(theme.label)}`;

  const log: Array<{ label: string; detail: React.ReactNode }> = [
    {
      label: "Trend gelesen",
      detail: `Up-and-Coming #${mech.rank}${mech.rank_trending ? ` · Top Trending #${mech.rank_trending}` : ""}`,
    },
    { label: "Mechanik zerlegt", detail: `${baseType(mech.tag)} · ${mech.loop.length} Loop-Schritte` },
    {
      label: "Instanzen erzeugt",
      detail: (
        <>
          <span className="text-fg tabular-nums">
            {reduce ? bp.total : <CountUp to={bp.total} duration={(STEP_MS * 0.9) / 1000} />}
          </span>{" "}
          · {(Object.keys(bp.counts) as Kind[]).map((k) => `${bp.counts[k]} ${KIND_SHORT[k]}`).join(" · ")}
        </>
      ),
    },
    { label: "Luau-Check", detail: `${bp.scripts} Skripte geprüft · 0 Fehler` },
    { label: "Bauplan fertig", detail: bp.title },
  ];

  const rail = [
    { n: "01", short: "Trend", label: "Trend wählen", sub: "aus den echten Charts", fill: 1 },
    { n: "02", short: "Bauplan", label: "Bauplan generieren", sub: "Mechanik + dein Theme", fill: ready ? 1 : seen ? done / LOG_N : 0 },
    { n: "03", short: "Optimieren", label: "Jede Woche optimieren", sub: "Urteil pro Spiel", fill: ready ? 1 : 0, href: "#dashboard" },
  ];

  return (
    <div className="overflow-hidden rounded-[12px] border border-line-strong bg-[#0d0f12] shadow-[0_50px_140px_-40px_rgb(0_0_0/0.9)]">
      {/* State rail = the three steps */}
      <ol className="grid grid-cols-3 border-b border-line">
        {rail.map((s, i) => {
          const lit = s.fill > 0;
          const inner = (
            <>
              <span className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "grid h-6 min-w-6 place-items-center rounded-[4px] px-1 font-mono text-[11px] transition-colors duration-300",
                    lit ? "bg-accent text-[#0a0f04] shadow-[inset_0_-2px_0_rgb(0_0_0/0.25)]" : "bg-white/[0.06] text-muted",
                  )}
                >
                  {s.n}
                </span>
                <span className={cn("text-[12.5px] font-medium leading-tight transition-colors sm:text-[14px]", lit ? "text-fg" : "text-muted")}>
                  <span className="sm:hidden">{s.short}</span>
                  <span className="hidden sm:inline">{s.label}</span>
                  {s.href && <span aria-hidden> →</span>}
                </span>
              </span>
              <span className="mt-1 hidden pl-[34px] text-[12px] text-subtle sm:block">{s.sub}</span>
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-white/[0.04]">
                <m.span
                  className="absolute inset-0 origin-left bg-accent"
                  initial={false}
                  animate={{ scaleX: s.fill }}
                  transition={{ duration: reduce ? 0 : 0.45, ease: EASE }}
                />
              </span>
            </>
          );
          return (
            <li key={s.n} className={cn("relative", i > 0 && "border-l border-line")}>
              {s.href ? (
                <a href={s.href} className="block h-full px-3 py-3.5 transition-colors hover:bg-white/[0.02] sm:px-5 sm:py-4">
                  {inner}
                </a>
              ) : (
                <div className="h-full px-3 py-3.5 sm:px-5 sm:py-4">{inner}</div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="grid lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        {/* Controls */}
        <div className="flex flex-col gap-8 border-b border-line p-5 sm:p-6 lg:border-r lg:border-b-0">
          <div>
            <Label>Mechanik aus den Charts</Label>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-2" role="radiogroup" aria-label="Mechanik wählen">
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
                      "flex min-w-0 flex-col gap-2 rounded-[8px] border p-2.5 text-left transition-[border-color,background-color,transform] duration-200 active:translate-y-px",
                      active
                        ? "border-accent/50 bg-accent/[0.06] shadow-[inset_0_-3px_0_rgb(166_255_77/0.18)]"
                        : "border-line bg-white/[0.015] shadow-[inset_0_-3px_0_rgb(0_0_0/0.35)] hover:border-line-strong",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <GameIcon src={x.icon_url} name={x.name} size={38} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium text-fg">{x.name}</span>
                        <span className="block truncate text-[12px] text-muted">{x.tag}</span>
                      </span>
                      <span className="shrink-0 text-right text-[12.5px] font-medium text-fg tabular-nums">
                        {formatNumber(x.playing)}
                        <span className="block text-[10.5px] font-normal text-subtle">spielen</span>
                      </span>
                    </span>
                    <span className="flex flex-wrap gap-x-2.5 gap-y-0.5 font-mono text-[10.5px] text-subtle tabular-nums">
                      <span className={cn(active && "text-accent")}>Aufsteiger #{x.rank}</span>
                      {x.rank_trending && <span className={cn(active && "text-accent")}>Trending #{x.rank_trending}</span>}
                      {x.age_days && <span>{x.age_days} Tage alt</span>}
                      {x.like_ratio !== null && <span>{Math.round(x.like_ratio * 100)} % Likes</span>}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-snug text-subtle">
              <span aria-hidden className="mt-[5px] size-1.5 shrink-0 rounded-[1.5px] bg-accent" />
              <span>Stand {formatStand(takenAt)} · öffentliche Roblox-API, Charts Up-and-Coming und Top Trending</span>
            </p>
          </div>

          <div>
            <Label>Dein Theme</Label>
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
                    <IsoCube color={t.color} size={28} className={cn("transition-transform duration-300", active && "-translate-y-0.5")} />
                    <span className={cn("text-[12.5px]", active ? "text-fg" : "text-muted")}>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <m.div initial={false} animate={{ opacity: ready ? 1 : 0.35 }} transition={{ duration: 0.4 }}>
            <Label>Core Loop · wird übernommen</Label>
            <ol key={mech.id + String(ready)} className="relative flex flex-col gap-1.5">
              <span aria-hidden className="absolute top-3 bottom-3 left-[11px] w-px bg-line-strong" />
              {mech.loop.map((step, i) => (
                <m.li
                  key={step}
                  initial={ready && !reduce ? { opacity: 0, y: 6 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.04 + i * 0.05, ease: EASE }}
                  className="relative flex items-start gap-3"
                >
                  <span className="z-[1] grid size-[23px] shrink-0 place-items-center rounded-[5px] border border-line-strong bg-[#14171b] font-mono text-[10.5px] text-accent shadow-[inset_0_-2px_0_rgb(0_0_0/0.4)]">
                    {i + 1}
                  </span>
                  <span className="pt-[3px] text-[13px] leading-snug text-fg/90">{step}</span>
                </m.li>
              ))}
              <li className="flex items-center gap-3 pl-[5px] text-[11.5px] text-subtle">
                <span aria-hidden className="text-accent">↺</span> und wieder von vorn
              </li>
            </ol>
          </m.div>
        </div>

        {/* Output */}
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <BrickIcon className="shrink-0 text-accent" />
              <p className="truncate text-[14px] font-medium text-fg">Bauplan: {bp.title}</p>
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
              <span className="rounded-[4px] border border-warn/30 bg-warn/10 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em] text-warn uppercase">Demo</span>
            </div>
          </div>

          {/* Stage: original → your version */}
          <div ref={stageRef} className="grid items-stretch gap-3 bg-[#07090c] p-3 sm:grid-cols-[minmax(0,0.85fr)_auto_minmax(0,1.15fr)] sm:p-4">
            {/* Original (reference, linked) */}
            <figure className="grid grid-cols-[minmax(0,44%)_minmax(0,1fr)] items-center gap-3 sm:flex sm:flex-col sm:items-stretch sm:gap-2.5">
              <div className="relative aspect-video overflow-hidden rounded-[8px] border border-white/10 bg-white/[0.03]">
                {mech.thumb_url ? (
                  <Image
                    key={mech.thumb_url}
                    src={mech.thumb_url}
                    alt={`Vorschaubild von ${mech.name} auf Roblox`}
                    fill
                    unoptimized
                    sizes="(min-width: 1024px) 300px, 45vw"
                    className="object-cover"
                  />
                ) : (
                  <span aria-hidden className="studs absolute inset-0" />
                )}
                <span className="absolute top-2 left-2 rounded-[4px] bg-black/70 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em] text-fg uppercase">
                  Original
                </span>
              </div>
              <figcaption className="min-w-0 text-[12px] leading-snug">
                <span className="block truncate font-medium text-fg">{mech.name}</span>
                <span className="block truncate text-subtle">Bild: Roblox{mech.creator ? ` · ${mech.creator}` : ""}</span>
                <a
                  href={mech.place_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-accent/90 transition-colors hover:text-accent"
                >
                  Auf Roblox ansehen ↗
                </a>
              </figcaption>
            </figure>

            {/* Connector */}
            <div className="flex items-center gap-2 sm:flex-col sm:justify-center" aria-hidden>
              <span className="h-px flex-1 bg-line-strong sm:h-auto sm:w-px" />
              <span className="rounded-[5px] border border-accent/35 bg-accent/[0.08] px-2 py-1 text-center font-mono text-[10px] leading-tight tracking-[0.08em] text-accent uppercase">
                nur die
                <br className="hidden sm:block" /> Mechanik
              </span>
              <span className="h-px flex-1 bg-line-strong sm:h-auto sm:w-px" />
            </div>

            {/* Your version */}
            <figure className="flex min-w-0 flex-col gap-2.5">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[8px] border border-white/10 bg-[#05070c]">
                <AnimatePresence initial={false}>
                  <m.div
                    key={theme.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: ready ? 1 : 0.18, scale: ready ? 1 : 0.97 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: EASE }}
                    className="absolute inset-0"
                  >
                    <BlockScene theme={theme.id} />
                  </m.div>
                </AnimatePresence>
                <span className="absolute top-2 left-2 rounded-[4px] bg-black/70 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em] text-fg uppercase">
                  Deine Version · Illustration
                </span>

                {/* Generator log: counts the work instead of ticking boxes */}
                <AnimatePresence>
                  {!ready && (
                    <m.div
                      key="log"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.3, ease: EASE }}
                      className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#05070c] via-[#05070c]/85 to-[#05070c]/30 p-3 sm:p-4"
                    >
                      <p className="mb-2 flex justify-between font-mono text-[10px] tracking-[0.12em] text-subtle uppercase">
                        <span>Generator</span>
                        <span>Demo · beschleunigt</span>
                      </p>
                      <ol className="flex flex-col gap-1.5 font-mono text-[11.5px] leading-snug">
                        {log.slice(0, seen ? Math.min(done + 1, LOG_N) : 0).map((l, i) => {
                          const ok = i < done;
                          return (
                            <m.li
                              key={l.label}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.25, ease: EASE }}
                              className="flex min-w-0 gap-2"
                            >
                              <span
                                aria-hidden
                                className={cn(
                                  "mt-[3px] grid size-3 shrink-0 place-items-center rounded-[2px] text-[9px] leading-none",
                                  ok ? "bg-accent text-[#0a0f04]" : "lab-tick border border-accent/60",
                                )}
                              >
                                {ok ? "✓" : ""}
                              </span>
                              <span className="min-w-0">
                                <span className={ok ? "text-fg" : "text-accent"}>{l.label}</span>
                                <span className="block truncate text-[10.5px] text-muted">{l.detail}</span>
                              </span>
                            </m.li>
                          );
                        })}
                      </ol>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
              <figcaption className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">
                <span className={cn("flex items-center gap-1.5 font-medium transition-colors", ready ? "text-accent" : "text-muted")}>
                  <span aria-hidden className={cn("size-1.5 rounded-[1.5px]", ready ? "bg-accent" : "bg-white/20")} />
                  {ready ? "Bauplan fertig" : "Wird generiert …"}
                </span>
                <span className="text-subtle tabular-nums">
                  {bp.total} Instanzen · {bp.scripts} Skripte · Luau-Check 0 Fehler
                </span>
              </figcaption>
            </figure>
          </div>

          {/* Result */}
          <m.div
            initial={false}
            animate={{ opacity: ready ? 1 : 0.35 }}
            transition={{ duration: 0.4 }}
            className="flex flex-1 flex-col border-t border-line"
          >
            <div className="grid flex-1 gap-px bg-line md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
              {/* Explorer tree */}
              <div className="bg-[#0d0f12] px-5 py-4 sm:px-6">
                <Label className="flex items-center justify-between">
                  <span>Wird generiert</span>
                  <span className="tabular-nums normal-case tracking-normal">{bp.total} Instanzen</span>
                </Label>
                <ul key={theme.id + mech.id + String(ready)} className="hidden flex-col gap-2 font-mono text-[11.5px] md:flex">
                  {bp.tree.map((s, si) => (
                    <li key={s.svc}>
                      <p className="text-muted">{s.svc}</p>
                      <ul className="mt-1 flex flex-col gap-0.5 border-l border-line-strong pl-3">
                        {s.items.map(([name, kind], ii) => (
                          <m.li
                            key={name}
                            initial={ready && !reduce ? { opacity: 0, x: -6 } : false}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.25, delay: 0.05 + (si * 4 + ii) * 0.025, ease: EASE }}
                            className="flex min-w-0 items-center gap-2"
                            title={kind}
                          >
                            <span aria-hidden className={cn("size-2 shrink-0 rounded-[1.5px]", KIND_COLOR[kind])} />
                            <span className="min-w-0 truncate text-fg/90">{name}</span>
                            <span className="sr-only">({kind})</span>
                          </m.li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
                <p className="flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-subtle md:mt-3">
                  {(Object.keys(KIND_COLOR) as Kind[]).map((k) => (
                    <span key={k} className="flex items-center gap-1.5">
                      <span aria-hidden className={cn("size-1.5 rounded-[1px]", KIND_COLOR[k])} />
                      {KIND_SHORT[k]} {bp.counts[k]}
                    </span>
                  ))}
                </p>
              </div>

              {/* Config module */}
              <div className="min-w-0 bg-[#0a0c0f] px-5 py-4 sm:px-6">
                <Label className="flex items-center justify-between">
                  <span>Config/Mechanik.lua</span>
                  <span className="normal-case tracking-normal">ModuleScript</span>
                </Label>
                <pre className="overflow-x-auto font-mono text-[11.5px] leading-[1.7] text-fg/90 [tab-size:2]">
                  <code key={theme.id + mech.id + String(ready)}>
                    {bp.code.map((line, i) => (
                      <m.span
                        key={i}
                        initial={ready && !reduce ? { opacity: 0, x: -4 } : false}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: 0.1 + i * 0.035 }}
                        className="block min-h-[1.7em] whitespace-pre"
                      >
                        <span aria-hidden className="mr-3 inline-block w-4 text-right text-white/20 select-none">
                          {i + 1}
                        </span>
                        <Luau line={line} />
                      </m.span>
                    ))}
                  </code>
                </pre>
                <p className="mt-3 text-[11.5px] leading-relaxed text-subtle">Monetarisierung laut Analyse: {mech.monetization}</p>
              </div>
            </div>
          </m.div>
        </div>
      </div>

      {/* One CTA + objections */}
      <div className="flex flex-col gap-4 border-t border-line bg-white/[0.015] px-5 py-4 sm:px-6 md:flex-row md:items-center md:justify-between">
        <ul className="flex flex-col gap-1.5 text-[12.5px] text-muted sm:flex-row sm:flex-wrap sm:gap-x-5">
          {[
            `Nur die Mechanik – Name, Assets und Code von „${mech.name}“ bleiben beim Original`,
            "Veröffentlicht wird erst nach deiner Freigabe",
          ].map((t) => (
            <li key={t} className="flex items-start gap-2">
              <span aria-hidden className="mt-[3px] grid size-3.5 shrink-0 place-items-center rounded-[3px] bg-accent/15 text-[9px] text-accent">
                ✓
              </span>
              {t}
            </li>
          ))}
        </ul>
        <Link
          href={href}
          className="group flex h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-accent px-5 text-[14px] font-medium text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.24),inset_0_1px_0_rgb(255_255_255/0.5)] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-px"
        >
          Diesen Bauplan als Spiel bauen
          <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      </div>

      <p className="sr-only" aria-live="polite">
        {ready ? `Bauplan ${bp.title} fertig: ${bp.total} Instanzen.` : ""}
      </p>
    </div>
  );
}
