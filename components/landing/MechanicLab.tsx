"use client";

import { animate, AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IsoCube } from "@/components/blocks/iso";
import { BlockScene, type BlockSceneTheme } from "@/components/pipeline/BlockScene";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconCheck, IconExternal, IconRefresh } from "@/components/ui/icons";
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
          <span key={i} className="text-[#9fd8c4]">
            {part}
          </span>
        ) : (
          part.split(/\b(local|return)\b/).map((p, j) =>
            p === "local" || p === "return" ? (
              <span key={`${i}-${j}`} className="text-[#9db8e8]">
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

/** Sentence-case label, never an all-caps eyebrow (DESIGN.md). */
function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("mb-3 text-[14px] font-medium text-muted", className)}>{children}</p>;
}

/**
 * Interactive demo: pick a real chart mechanic and a theme, the generator
 * log counts its (accelerated) work and the blueprint builds up. The three
 * steps of "So funktioniert's" are the state rail on top. Runs once on its
 * own when the stage is in view, again on every change.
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

  // First run when the stage is well in view (the panel itself can be taller than a phone screen).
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
  const facts = (x: LabMechanic) =>
    [
      `Aufsteiger #${x.rank}`,
      x.rank_trending ? `Trending #${x.rank_trending}` : null,
      x.age_days ? `${x.age_days} Tage alt` : null,
      x.like_ratio !== null ? `${Math.round(x.like_ratio * 100)} % Likes` : null,
    ]
      .filter(Boolean)
      .join(", ");

  const log: Array<{ label: string; detail: React.ReactNode }> = [
    { label: "Trend gelesen", detail: `Up-and-Coming #${mech.rank}${mech.rank_trending ? `, Top Trending #${mech.rank_trending}` : ""}` },
    { label: "Mechanik zerlegt", detail: `${baseType(mech.tag)}, ${mech.loop.length} Loop-Schritte` },
    {
      label: "Instanzen erzeugt",
      detail: (
        <>
          <span className="text-fg tabular-nums">{reduce ? bp.total : <CountUp to={bp.total} duration={(STEP_MS * 0.9) / 1000} />}</span>{" "}
          ({(Object.keys(bp.counts) as Kind[]).map((k) => `${bp.counts[k]} ${KIND_SHORT[k]}`).join(", ")})
        </>
      ),
    },
    { label: "Luau-Check", detail: `${bp.scripts} Skripte geprüft, 0 Fehler` },
    { label: "Bauplan fertig", detail: bp.title },
  ];

  const rail = [
    { n: "1", short: "Trend", label: "Trend wählen", fill: 1 },
    { n: "2", short: "Bauplan", label: "Bauplan generieren", fill: ready ? 1 : seen ? done / LOG_N : 0 },
    { n: "3", short: "Optimieren", label: "Jede Woche optimieren", fill: ready ? 1 : 0, href: "#dashboard" },
  ];

  return (
    <div>
      <div className="overflow-hidden rounded-[14px] border border-line bg-[#0e1013] shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_40px_120px_-50px_rgb(0_0_0/0.9)]">
        {/* State rail = the three steps (a real sequence) */}
        <ol className="grid grid-cols-3 border-b border-line">
          {rail.map((s, i) => {
            const lit = s.fill > 0;
            const inner = (
              <>
                <span className={cn("flex items-baseline gap-2 text-[14px] font-medium transition-colors sm:text-[15px]", lit ? "text-fg" : "text-muted")}>
                  <span className="text-muted tabular-nums">{s.n}</span>
                  <span className="sm:hidden">{s.short}</span>
                  <span className="hidden sm:inline">{s.label}</span>
                </span>
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] bg-white/[0.04]">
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
                  <a href={s.href} className="block h-full px-4 py-4 transition-colors hover:bg-white/[0.02] sm:px-6">
                    {inner}
                  </a>
                ) : (
                  <div className="h-full px-4 py-4 sm:px-6">{inner}</div>
                )}
              </li>
            );
          })}
        </ol>

        <div className="grid lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          {/* Controls */}
          <div className="flex flex-col gap-9 border-b border-line py-6 lg:border-r lg:border-b-0">
            <div>
              <Label className="px-5 sm:px-6">Mechanik aus den Charts</Label>
              <div className="grid grid-cols-[minmax(0,1fr)] border-y border-line" role="radiogroup" aria-label="Mechanik wählen">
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
                        "flex min-w-0 items-start gap-3 border-b border-line px-5 py-3 text-left transition-colors duration-200 last:border-b-0 sm:px-6",
                        active ? "bg-white/[0.045]" : "hover:bg-white/[0.02]",
                      )}
                    >
                      <GameIcon src={x.icon_url} name={x.name} size={36} className={cn("mt-0.5 transition-opacity", !active && "opacity-70")} />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-[15px] font-medium", active ? "text-fg" : "text-fg-2")}>{x.name}</span>
                        <span className="block truncate text-[13px] text-muted">{x.tag}</span>
                        <span className="mt-0.5 block text-[12px] leading-snug text-subtle tabular-nums">
                          {formatNumber(x.playing)} spielen gerade, {facts(x)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 px-5 text-[12px] leading-snug text-subtle sm:px-6">
                Stand {formatStand(takenAt)}, öffentliche Roblox-API.
              </p>
            </div>

            <div className="px-5 sm:px-6">
              <Label>Dein Theme</Label>
              <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label="Theme wählen">
                {THEMES.map((t) => {
                  const active = t.id === theme.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => pick(() => setThemeId(t.id))}
                      className="group flex flex-col items-center gap-2 rounded-[10px] px-1 pt-2 pb-2.5 transition-colors duration-200 hover:bg-white/[0.03]"
                    >
                      <IsoCube
                        color={t.color}
                        size={34}
                        className={cn("transition-[transform,opacity] duration-300 ease-out", active ? "-translate-y-1" : "opacity-45 group-hover:opacity-70")}
                      />
                      <span className={cn("text-[13px]", active ? "font-medium text-fg" : "text-muted")}>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <m.div className="px-5 sm:px-6" initial={false} animate={{ opacity: ready ? 1 : 0.4 }} transition={{ duration: 0.4 }}>
              <Label>Core Loop, wird übernommen</Label>
              <ol key={mech.id + String(ready)} className="flex flex-col gap-2">
                {mech.loop.map((step, i) => (
                  <m.li
                    key={step}
                    initial={ready && !reduce ? { opacity: 0, y: 4 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.04 + i * 0.05, ease: EASE }}
                    className="grid grid-cols-[18px_minmax(0,1fr)] gap-2 text-[14px] leading-snug"
                  >
                    <span className="text-muted tabular-nums">{i + 1}</span>
                    <span className="text-fg-2">{step}</span>
                  </m.li>
                ))}
              </ol>
              <p className="mt-2 pl-[26px] text-[13px] text-subtle">Danach beginnt der Loop von vorn.</p>
            </m.div>
          </div>

          {/* Output */}
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6">
              <p className="truncate text-[17px] font-semibold tracking-[-0.02em] text-fg">Bauplan: {bp.title}</p>
              <button
                type="button"
                onClick={() => pick(() => undefined)}
                disabled={running}
                className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-fg disabled:opacity-40"
              >
                <IconRefresh className="size-3.5" />
                Neu generieren
              </button>
            </div>

            {/* Stage: original and your version */}
            <figure className="px-5 pt-4 sm:px-7">
              <div ref={stageRef} className="grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <div className="relative aspect-video overflow-hidden rounded-[10px] bg-white/[0.03] sm:aspect-auto sm:h-full">
                  {mech.thumb_url ? (
                    <Image
                      key={mech.thumb_url}
                      src={mech.thumb_url}
                      alt={`Vorschaubild von ${mech.name} auf Roblox`}
                      fill
                      unoptimized
                      sizes="(min-width: 1024px) 280px, 90vw"
                      className="object-cover"
                    />
                  ) : (
                    <span aria-hidden className="studs absolute inset-0" />
                  )}
                  <span aria-hidden className="absolute inset-0 rounded-[10px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" />
                </div>

                <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] bg-[#05070c]">
                  <AnimatePresence initial={false}>
                    <m.div
                      key={theme.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: ready ? 1 : 0.15, scale: ready ? 1 : 0.97 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.6, ease: EASE }}
                      className="absolute inset-0"
                    >
                      <BlockScene theme={theme.id} />
                    </m.div>
                  </AnimatePresence>
                  <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[10px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" />

                  {/* Generator log: counts the work instead of ticking boxes */}
                  <AnimatePresence>
                    {!ready && (
                      <m.div
                        key="log"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3, ease: EASE }}
                        className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#05070c] via-[#05070c]/85 to-[#05070c]/30 p-4"
                      >
                        <ol className="flex flex-col gap-1.5 font-mono text-[12px] leading-snug">
                          {log.slice(0, seen ? Math.min(done + 1, LOG_N) : 0).map((l, i) => {
                            const ok = i < done;
                            return (
                              <m.li
                                key={l.label}
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, ease: EASE }}
                                className="grid min-w-0 grid-cols-[14px_minmax(0,1fr)] gap-2"
                              >
                                {ok ? <IconCheck className="mt-px size-3.5 text-fg-2" /> : <span aria-hidden className="lab-tick mt-[5px] size-1.5 rounded-[1px] bg-fg" />}
                                <span className="min-w-0">
                                  <span className={ok ? "text-fg-2" : "text-fg"}>{l.label}</span>
                                  <span className="block truncate text-muted">{l.detail}</span>
                                </span>
                              </m.li>
                            );
                          })}
                        </ol>
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[13px] text-subtle">
                <span>
                  Links das Original{" "}
                  <a href={mech.place_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-muted underline decoration-white/20 underline-offset-[3px] hover:text-fg">
                    {mech.name} auf Roblox
                    <IconExternal className="size-3" />
                  </a>
                  {mech.creator ? ` (Bild: ${mech.creator})` : ""}, rechts deine Version als Illustration.{" "}
                  <span className="text-warn">Demo</span>, beschleunigt.
                </span>
                <span className={cn("transition-colors", ready ? "text-accent" : "text-muted")}>{ready ? "Bauplan fertig" : "Wird generiert"}</span>
              </figcaption>
            </figure>

            {/* Result */}
            <m.div
              initial={false}
              animate={{ opacity: ready ? 1 : 0.35 }}
              transition={{ duration: 0.4 }}
              className="mt-6 grid flex-1 border-t border-line md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]"
            >
              {/* Explorer tree */}
              <div className="px-5 py-5 sm:px-7">
                <Label className="flex items-baseline justify-between">
                  <span>Wird generiert</span>
                  <span className="text-[13px] font-normal text-subtle tabular-nums">
                    {bp.total} Instanzen, {bp.scripts} Skripte
                  </span>
                </Label>
                <ul key={theme.id + mech.id + String(ready)} className="hidden flex-col gap-2.5 font-mono text-[12px] md:flex">
                  {bp.tree.map((s, si) => (
                    <li key={s.svc}>
                      <p className="text-muted">{s.svc}</p>
                      <ul className="mt-1 flex flex-col gap-0.5 border-l border-line pl-3">
                        {s.items.map(([name, kind], ii) => (
                          <m.li
                            key={name}
                            initial={ready && !reduce ? { opacity: 0, x: -4 } : false}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.25, delay: 0.05 + (si * 4 + ii) * 0.025, ease: EASE }}
                            className="flex min-w-0 items-baseline justify-between gap-3"
                          >
                            <span className="min-w-0 truncate text-fg-2">{name}</span>
                            <span className="shrink-0 text-subtle">{KIND_SHORT[kind]}</span>
                          </m.li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Config module */}
              <div className="min-w-0 border-t border-line bg-black/20 px-5 py-5 sm:px-7 md:border-t-0 md:border-l">
                <Label className="flex items-baseline justify-between">
                  <span>Config/Mechanik.lua</span>
                  <span className="text-[13px] font-normal text-subtle">ModuleScript</span>
                </Label>
                <pre className="overflow-x-auto font-mono text-[12px] leading-[1.7] text-fg-2 [tab-size:2]">
                  <code key={theme.id + mech.id + String(ready)}>
                    {bp.code.map((line, i) => (
                      <m.span
                        key={i}
                        initial={ready && !reduce ? { opacity: 0 } : false}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.2, delay: 0.1 + i * 0.035 }}
                        className="block min-h-[1.7em] whitespace-pre"
                      >
                        <span aria-hidden className="mr-3 inline-block w-4 text-right text-subtle select-none">
                          {i + 1}
                        </span>
                        <Luau line={line} />
                      </m.span>
                    ))}
                  </code>
                </pre>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">Monetarisierung laut Analyse: {mech.monetization}</p>
              </div>
            </m.div>
          </div>
        </div>

        {/* One CTA, objections as plain sentences */}
        <div className="flex flex-col gap-4 border-t border-line px-5 py-5 sm:px-7 md:flex-row md:items-center md:justify-between">
          <p className="max-w-[62ch] text-[14px] leading-relaxed text-muted">
            Übernommen wird nur die Mechanik. Name, Assets und Code von „{mech.name}“ bleiben beim Original, und veröffentlicht wird erst nach deiner Freigabe.
          </p>
          <Link
            href={href}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-[10px] bg-accent px-5 text-[15px] font-semibold text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.24),inset_0_1px_0_rgb(255_255_255/0.5)] transition-colors duration-200 hover:bg-[#b4ff66]"
          >
            Diesen Bauplan als Spiel bauen
          </Link>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {ready ? `Bauplan ${bp.title} fertig: ${bp.total} Instanzen.` : ""}
      </p>
    </div>
  );
}
