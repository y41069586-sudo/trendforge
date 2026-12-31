"use client";

import { useLanguage } from "@/lib/use-language";
import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { buildTiles, type Tile } from "@/components/blocks/tiles";
import { BlockScene, type BlockSceneTheme } from "@/components/pipeline/BlockScene";
import { Button, ButtonLink } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/icons";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { cn, formatTimer } from "@/lib/utils";
import { cancelBuild } from "@/app/[lang]/dashboard/actions";
import type { Build } from "@/lib/types";
import { buildError } from "./buildError";
import type { Following } from "./useBuild";

const EASE = [0.16, 1, 0.3, 1] as const;
/** Demo run length (accelerated) and the example build time it counts up to. */
const DEMO_MS = 6400;
const EXAMPLE_SECONDS = 8 * 60 + 42;
const BRICKS = 12;
/** Blocks drop between these two moments of the run (seconds). */
const DROP_FROM = 0.25;
const DROP_SPAN = 5.2;

export interface BuildRun {
  id: number;
  title: string;
  /** Id of a real build. Without it the panel plays the labelled demo. */
  build?: string;
}

type Preview = { src: string | null; scene: BlockSceneTheme };

/**
 * The build stage shared by "Aus Trend bauen" and "Eigene Idee".
 * Idle: the world you are describing, dimmed; it changes as you type.
 * Running: the world drops in block by block, bottom row first, while the
 * steps tick off. Done: ready to publish.
 * With `run.build` all of it follows the real build. Without it this is a demo
 * and labelled as such.
 */
export function BuildPanel({
  run,
  follow: { build, seconds },
  steps: demoSteps,
  summary,
  preview,
  idleHint,
  onReset,
  real = false,
}: {
  run: BuildRun | null;
  follow: Following;
  steps: string[];
  summary: Array<[string, string | null]>;
  preview: Preview;
  idleHint: string;
  onReset: () => void;
  /** With an account nothing here is a demo, also before the first build. */
  real?: boolean;
}) {
  const locale = useLanguage();
  const de = locale === "de";
  const reduced = usePrefersReducedMotion();
  const live = Boolean(run?.build);
  // Only what the engine really does. Icons and a look by a person are not part of it yet.
  const steps = live
    ? (de ? ["Idee verstanden", "Karte und Regeln geplant", "Spiel gebaut", "Automatisch geprüft"] : ["Idea understood", "Map and rules planned", "Game built", "Checked automatically"])
    : demoSteps;
  const [progress, setProgress] = useState(0);
  // The panel is re-mounted per run, so this holds the world the run started with.
  const [locked] = useState(preview);
  const view = run ? locked : preview;
  const stage = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [tiles, setTiles] = useState<{ list: Tile[]; url: string } | null>(null);

  useEffect(() => {
    if (!run || run.build) return;
    const start = performance.now();
    const total = reduced ? 600 : DEMO_MS;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / total);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, reduced]);

  // Cut the world into blocks once its image is there.
  useEffect(() => {
    if (!run || run.build || reduced || !view.src) return;
    const el = stage.current;
    const im = img.current;
    if (!el || !im) return;
    const cut = () => {
      if (!im.naturalWidth) return;
      setTiles({
        list: buildTiles(el, im, (r, c, rows, cols) => DROP_FROM + ((rows - 1 - r + (c / cols) * 0.9) / rows) * DROP_SPAN + ((r * 7 + c * 13) % 5) * 0.02),
        url: im.currentSrc || im.src,
      });
    };
    if (im.complete) cut();
    else im.addEventListener("load", cut, { once: true });
    return () => im.removeEventListener("load", cut);
  }, [run, reduced, view.src]);

  const p = !run ? 0 : live ? (build?.progress ?? 0) / 100 : progress;
  const failed = live && (build?.status === "failed" || build?.status === "cancelled");
  const state: "idle" | "running" | "done" = !run || failed ? "idle" : (live ? build?.status === "done" : p >= 1) ? "done" : "running";
  const active = Math.min(steps.length - 1, Math.floor(p * steps.length));
  const curtain = state === "running" && !reduced && (live || !view.src);

  return (
    <div
      className={cn(
        "card-game overflow-hidden !rounded-[22px] p-2.5 transition-[border-color,box-shadow] duration-500 sm:p-3",
        state !== "idle" && "card-game-accent",
      )}
    >
      {/* The stage */}
      <div ref={stage} className={cn("relative aspect-[16/10] overflow-hidden rounded-[16px] bg-[#070a0d]", state === "done" && "stage-settle")}>
        <div
          className={cn(
            "absolute inset-0",
            // Fades only while idle: at the end the blocks hand over to the full image without a dip.
            state === "idle" && "transition-opacity duration-500",
            state === "idle" ? "opacity-40" : state === "running" && tiles ? "opacity-0" : "opacity-100",
          )}
        >
          {/* Keyed: a new world zooms in softly while you type */}
          <div key={view.src ?? view.scene} className="stage-in absolute inset-0">
            {view.src ? (
              <Image ref={img} src={view.src} alt="" fill sizes="(min-width: 1280px) 640px, 100vw" className="object-cover" />
            ) : (
              <BlockScene theme={view.scene} className="absolute inset-0 h-full w-full" />
            )}
          </div>
        </div>

        {/* Running: the world drops in block by block (same file, already cached) */}
        {state === "running" && tiles && (
          <div aria-hidden className="studs absolute inset-0">
            {tiles.list.map((t, k) => (
              <span
                key={k}
                className="block-tile"
                style={
                  {
                    left: t.x,
                    top: t.y,
                    width: t.w,
                    height: t.h,
                    backgroundImage: `url("${tiles.url}")`,
                    backgroundSize: t.bgSize,
                    backgroundPosition: t.bgPos,
                    "--d": `${t.d}s`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        {/* No render for this world: a curtain lifts from the bottom instead */}
        {curtain && (
          <div aria-hidden className={cn("studs absolute inset-0 origin-top bg-[#0c0e12]", live && "transition-transform duration-1000")} style={{ transform: `scaleY(${1 - p})` }}>
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-accent" />
          </div>
        )}

        <div aria-hidden className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/75 to-transparent" />
        <span className="pill-glass absolute top-3 right-3 px-2.5 py-1 text-[12px] text-fg-2">Illustration</span>

        {state !== "idle" && (
          <span className="tile-dark absolute top-3 left-3 !bg-[rgb(14_16_20/0.88)] px-3 py-1.5">
            <span className="sr-only">{de ? "Bauzeit" : "Build time"} </span>
            <span className="text-display text-[15px] font-black text-fg tabular-nums">{formatTimer(live ? seconds : p * EXAMPLE_SECONDS)}</span>
          </span>
        )}

        <AnimatePresence mode="wait">
          {state === "idle" && (
            <m.p
              key="idle"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="tile-dark absolute inset-x-4 bottom-4 mx-auto max-w-[340px] !bg-[rgb(14_16_20/0.9)] px-4 py-2.5 text-center text-[14px] text-fg-2"
            >
              {failed ? buildError(build!, de) : idleHint}
            </m.p>
          )}
          {state === "running" && (
            <m.div
              key="run"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="tile-dark absolute inset-x-3 bottom-3 !bg-[rgb(14_16_20/0.92)] px-4 pt-3 pb-3.5 sm:inset-x-4 sm:bottom-4"
            >
              <div className="flex items-center gap-3">
                <span className="size-2 shrink-0 rounded-[2px] bg-accent motion-safe:animate-pulse" aria-hidden />
                <span className="relative h-5 min-w-0 flex-1 overflow-hidden">
                  <AnimatePresence initial={false}>
                    <m.span
                      key={build?.talk ? "ask" : active}
                      initial={{ y: 18, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -18, opacity: 0 }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className="absolute inset-0 truncate text-[14px] font-semibold text-fg"
                    >
                      {live && (!build || build.status === "queued") ? (de ? "Wartet auf einen freien Platz" : "Waiting for a free slot") : build?.talk ? (de ? "Wartet auf deine Antwort" : "Waiting for your answer") : steps[active]}
                    </m.span>
                  </AnimatePresence>
                </span>
                <span className="shrink-0 text-[13px] text-muted tabular-nums">
                  {active + 1} {de ? "von" : "of"} {steps.length}
                </span>
              </div>
              <div className="mt-2.5 flex gap-1" aria-hidden>
                {Array.from({ length: BRICKS }, (_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-2.5 flex-1 rounded-[2px] transition-[background-color,box-shadow] duration-200",
                      p * BRICKS > i + 0.02 ? "bg-[linear-gradient(180deg,#b8ff6a,#95ec3c)] shadow-[0_2px_0_#3f8a12]" : "bg-white/[0.08] shadow-[0_2px_0_#050608]",
                    )}
                  />
                ))}
              </div>
            </m.div>
          )}
          {state === "done" && (
            <m.span
              key="done"
              initial={{ opacity: 0, y: 10, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="btn-mini absolute bottom-4 left-4 inline-flex items-center gap-2 px-3.5 py-2 text-[14px]"
            >
              <IconCheck className="size-4" />
              {de ? "Fertig gebaut" : "Build complete"}
            </m.span>
          )}
        </AnimatePresence>
      </div>

      <div className="px-3.5 pt-5 pb-3 sm:px-4">
        <p className="text-[13px] text-muted">{failed ? (de ? "Nicht fertig geworden" : "Not finished") : state === "idle" ? (de ? "Dein Spiel" : "Your game") : state === "running" ? (de ? "Wird gebaut" : "Building") : live ? (de ? "Automatisch geprüft, noch nicht von einem Menschen gespielt" : "Checked automatically, not played by a person yet") : (de ? "Bereit zum Veröffentlichen" : "Ready to publish")}</p>
        <p className="text-display mt-0.5 truncate text-[23px] font-black text-fg">{run?.title ?? (de ? "Noch ohne Namen" : "Untitled")}</p>

        <ol className="mt-5 grid gap-2 sm:grid-cols-2 sm:gap-x-5" aria-live="polite">
          {steps.map((s, i) => {
            const done = state === "done" || (state === "running" && i < active);
            const now = state === "running" && i === active;
            return (
              <li key={s} className={cn("flex items-center gap-2.5 text-[14px] transition-colors duration-300", done || now ? "text-fg" : "text-subtle")}>
                <span
                  className={cn(
                    "grid size-[22px] shrink-0 place-items-center rounded-[6px] transition-colors duration-300",
                    done ? "btn-mini" : now ? "border-2 border-accent/70" : "border-2 border-white/10",
                  )}
                >
                  {done ? <IconCheck className="tick-in size-3" /> : now ? <span className="size-1.5 rounded-[1px] bg-accent" /> : null}
                </span>
                {s}
              </li>
            );
          })}
        </ol>

        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-4">
          {summary.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[13px] text-muted">{label}</dt>
              <dd className={cn("mt-0.5 truncate text-[14.5px] font-medium", value ? "text-fg" : "text-subtle")} title={value ?? undefined}>
                {value ?? (de ? "noch offen" : "pending")}
              </dd>
            </div>
          ))}
        </dl>

        <AnimatePresence initial={false}>
          {state === "done" && (
            <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
              <div className="flex flex-wrap items-center gap-3 pt-5">
                {live ? (
                  <ButtonLink href={`/api/builds/${run!.build}/file`}>{de ? "Datei laden" : "Download file"}</ButtonLink>
                ) : (
                  <Button disabled title={de ? "Kommt, sobald Roblox verbunden ist" : "Available once Roblox is connected"}>
                    {de ? "Veröffentlichen" : "Publish"}
                  </Button>
                )}
                <ButtonLink href={de ? "/de/dashboard/games" : "/en/dashboard/games"} variant="secondary">
                  {de ? "Meine Spiele" : "My games"}
                </ButtonLink>
                <Button variant="ghost" onClick={onReset}>
                  {de ? "Nochmal" : "Try again"}
                </Button>
              </div>
            </m.div>
          )}
        </AnimatePresence>

        {live && state === "done" && build?.report?.acceptance && <Judged report={build.report} />}
        {live && state === "done" && Boolean(build?.report?.notes?.length) && (
          <ul className="mt-4 grid gap-1.5 text-[13.5px] leading-relaxed text-muted">
            {build!.report!.notes!.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        {live && state === "done" && Boolean(build?.report?.open?.length) && (
          <div className="mt-5 border-t border-white/[0.07] pt-4">
            <h3 className="text-display text-[1.05rem] font-black text-fg">{de ? "Das fehlt noch von deiner Idee" : "Still missing from your idea"}</h3>
            <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[14px] leading-relaxed text-fg-2 marker:text-subtle">
              {build!.report!.open!.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              {de ? "Nichts davon ist gestrichen. Unter Meine Spiele baust du mit „Ändern“ daran weiter, auch mit den Credits vom nächsten Monat." : "None of it was dropped. Under My games you go on with “Change”, also with next month’s credits."}
            </p>
          </div>
        )}
        {(failed || (live && state === "running")) && (
          <div className="pt-5">
            <Button variant="secondary" onClick={() => (failed ? onReset() : void cancelBuild(run!.build!))}>
              {failed ? (de ? "Idee ändern" : "Change the idea") : (de ? "Abbrechen" : "Cancel")}
            </Button>
          </div>
        )}

        <p className="mt-4 text-[12.5px] leading-relaxed text-subtle">{real && !run ? null : live && state !== "running" ? (de ? "Alle Spiele findest du unter Meine Spiele." : "You’ll find all of them under My games.") : live ? (de ? "Du kannst die Seite schließen, der Bau läuft weiter. Du findest ihn unter Meine Spiele." : "You can close this page. The build keeps running and shows up under My games.") : de ? "Demo: beschleunigt, es wird noch nichts gebaut oder veröffentlicht. Die Bauzeit ist ein Beispielwert." : "Accelerated demo. Nothing is built or published yet. Build time is illustrative."}</p>
      </div>
    </div>
  );
}

/** Theirs, good, working: three answers next to each other, none stands for another. */
function Judged({ report }: { report: NonNullable<Build["report"]> }) {
  const de = useLanguage() === "de";
  const rows = [
    { id: "customer", ask: de ? "Ist es deine Idee?" : "Is it your idea?" },
    { id: "quality", ask: de ? "Ist es gut?" : "Is it good?" },
    { id: "technical", ask: de ? "Läuft alles?" : "Does all of it work?" },
  ] as const;
  const blind = report.evidence?.looks?.startsWith("nobody");
  return (
    <div className="mt-5 border-t border-white/[0.07] pt-4">
      <h3 className="text-display text-[1.05rem] font-black text-fg">{de ? "So sieht Risebrick dein Spiel" : "How Risebrick sees your game"}</h3>
      <ul className="mt-2 divide-y divide-white/[0.07]">
        {rows.map(({ id, ask }) => (
          <li key={id} className="flex items-baseline justify-between gap-4 py-2.5 text-[14.5px]">
            <span className="text-fg-2">{ask}</span>
            <span className={cn("font-semibold", report.acceptance![id].ok ? "text-accent" : "text-fg")}>{report.acceptance![id].ok ? (de ? "Ja" : "Yes") : de ? "Noch nicht" : "Not yet"}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
        {de ? "Das sagen Prüfer von Risebrick auf einem nachgebauten Server. In Roblox Studio hat es noch niemand gespielt, also spiel es selbst, bevor du es veröffentlichst." : "This is what Risebrick’s reviewers say after playing on a rebuilt server. Nobody has played it in Roblox Studio yet, so play it yourself before you publish."}
        {blind && (de ? " Wie es aussieht, hat dabei niemand gesehen." : " Nobody saw what it looks like.")}
      </p>
    </div>
  );
}
