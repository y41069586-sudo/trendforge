"use client";

import { useEffect, useState } from "react";
import { cancelBuild } from "@/app/[lang]/dashboard/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import type { Build } from "@/lib/types";
import { useLanguage } from "@/lib/use-language";
import { cn, formatTimer } from "@/lib/utils";
import { buildError, isDraft } from "./buildError";
import { LINK, SLAB } from "./stage/Stage";
import type { Following } from "./useBuild";

/** Demo run length (accelerated) and the example build time it counts up to. */
const DEMO_MS = 6400;
const EXAMPLE_SECONDS = 8 * 60 + 42;

export interface BuildRun {
  id: number;
  title: string;
  /** Id of a real build. Without it the panel plays the labelled demo. */
  build?: string;
}

/**
 * One panel for the whole build: the current step, then the file. With
 * `run.build` it follows the real build, without it this is a demo and says so.
 */
export function BuildPanel({ run, follow: { build, seconds }, onReset, onProgress }: { run: BuildRun; follow: Following; onReset: () => void; /** How far it is, for the stage. */ onProgress?: (p: number) => void }) {
  const de = useLanguage() === "de";
  const reduced = usePrefersReducedMotion();
  const live = Boolean(run.build);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (run.build) return;
    const start = performance.now();
    const total = reduced ? 600 : DEMO_MS;
    // Ten times a second is enough, the bar and the stage glide in between.
    const timer = setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / total);
      setProgress(p);
      if (p >= 1) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, [run, reduced]);

  const p = live ? (build?.progress ?? 0) / 100 : progress;
  const failed = live && (build?.status === "failed" || build?.status === "cancelled");
  const done = !failed && (live ? build?.status === "done" : p >= 1);
  useEffect(() => onProgress?.(done ? 1 : failed ? 0 : Math.min(p, 0.99)), [p, done, failed, onProgress]);
  // Only what the engine really does.
  const steps = de ? ["Liest deine Idee", "Plant Karte und Regeln", "Baut das Spiel", "Prüft das Spiel"] : ["Reading your idea", "Planning the map and rules", "Building the game", "Checking the game"];
  const step =
    live && (!build || build.status === "queued")
      ? de ? "Wartet auf einen freien Platz" : "Waiting for a free slot"
      : build?.talk
        ? de ? "Wartet auf deine Antwort" : "Waiting for your answer"
        : steps[Math.min(steps.length - 1, Math.floor(p * steps.length))];

  return (
    <section className={SLAB}>
      <div aria-live="polite">
          <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-display text-[1.35rem] leading-tight font-extrabold tracking-[-0.02em] sm:text-[1.6rem] text-balance text-fg">{done && build && isDraft(build) ? (de ? "Dein Entwurf ist da" : "Your draft is here") : done ? (de ? "Dein Spiel ist fertig" : "Your game is ready") : failed ? (de ? "Nicht fertig geworden" : "Not finished") : step}</h2>
          {!done && !failed && (
            <span className="text-[16px] text-muted tabular-nums" aria-hidden>
              {formatTimer(live ? seconds : p * EXAMPLE_SECONDS)}
            </span>
          )}
          </div>

          {!done && !failed && (
            <>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={de ? "Fortschritt" : "Progress"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
                <div className={cn("h-full origin-left bg-accent", "transition-transform", live ? "duration-1000 ease-out" : "duration-100 ease-linear")} style={{ transform: `scaleX(${p})` }} />
              </div>
              <p className="mt-3.5 text-[14px] leading-relaxed text-muted">
                {live
                  ? de ? "Du kannst die Seite schließen, der Bau läuft weiter. Du findest ihn unter Meine Spiele." : "You can close this page. The build keeps running and shows up under My games."
                  : de ? "Demo: beschleunigt, es wird noch nichts gebaut. Die Bauzeit ist ein Beispielwert." : "Accelerated demo. Nothing is built yet, and the build time is an example."}
              </p>
              {live && (
                <button type="button" onClick={() => void cancelBuild(run.build!)} className={cn(LINK, "mt-4")}>
                  {de ? "Abbrechen" : "Cancel"}
                </button>
              )}
            </>
          )}

          {failed && (
            <>
              <p className="mt-2 text-[16px] leading-relaxed text-fg-2">{buildError(build!, de)}</p>
              <Button variant="secondary" onClick={onReset} className="mt-5">
                {de ? "Idee ändern" : "Change the idea"}
              </Button>
            </>
          )}

          {done && (
            <>
              <p className="mt-2 text-[16px] leading-relaxed text-fg-2">
                {live && isDraft(build!)
                  ? de ? "Noch nicht fertig. Du kannst den Entwurf laden oder unter „Meine Spiele“ daran weiterbauen." : "Not finished yet. You can download the draft or go on building under “My games”."
                  : live
                  ? de ? "Automatisch geprüft, noch nicht von einem Menschen gespielt." : "Checked automatically, not played by a person yet."
                  : de ? "So sieht es aus, wenn ein Bau fertig ist. In der Demo entsteht kein Spiel." : "This is what a finished build looks like. The demo doesn’t make a game."}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                {live ? (
                  <ButtonLink size="lg" href={`/api/builds/${run.build}/file`}>
                    {de ? "Datei laden" : "Download file"}
                  </ButtonLink>
                ) : (
                  <ButtonLink size="lg" href={de ? "/de/dashboard/games" : "/en/dashboard/games"}>
                    {de ? "Meine Spiele" : "My games"}
                  </ButtonLink>
                )}
                <button type="button" onClick={onReset} className={LINK}>
                  {de ? "Noch eins bauen" : "Build another one"}
                </button>
              </div>
            </>
          )}

          {live && done && build?.report?.acceptance && <Judged report={build.report} />}
          {live && done && Boolean(build?.report?.notes?.length) && (
            <ul className="mt-5 grid gap-1.5 text-[14px] leading-relaxed text-muted">
              {build!.report!.notes!.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
          {live && done && Boolean(build?.report?.open?.length) && (
            <div className="mt-7">
              <h3 className="text-display text-[1.1rem] font-black text-fg">{de ? "Das fehlt noch von deiner Idee" : "Still missing from your idea"}</h3>
              <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[15px] leading-relaxed text-fg-2 marker:text-subtle">
                {build!.report!.open!.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                {de ? "Nichts davon ist gestrichen. Unter Meine Spiele baust du mit „Ändern“ daran weiter, auch mit den Credits vom nächsten Monat." : "None of it was dropped. Under My games you go on with “Change”, also with next month’s credits."}
              </p>
            </div>
          )}
      </div>
    </section>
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
    <div className="mt-8">
      <h3 className="text-display text-[1.1rem] font-black text-fg">{de ? "So sieht Risebrick dein Spiel" : "How Risebrick sees your game"}</h3>
      <ul className="mt-2 divide-y divide-white/[0.09] border-y border-white/[0.09]">
        {rows.map(({ id, ask }) => (
          <li key={id} className="flex items-baseline justify-between gap-4 py-3 text-[15.5px]">
            <span className="text-fg-2">{ask}</span>
            <span className={cn("font-semibold", report.acceptance![id].ok ? "text-accent" : "text-fg")}>{report.acceptance![id].ok ? (de ? "Ja" : "Yes") : de ? "Noch nicht" : "Not yet"}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[14px] leading-relaxed text-muted">
        {de ? "Das sagen Prüfer von Risebrick auf einem nachgebauten Server. In Roblox Studio hat es noch niemand gespielt, also spiel es selbst, bevor du es veröffentlichst." : "This is what Risebrick’s reviewers say after playing on a rebuilt server. Nobody has played it in Roblox Studio yet, so play it yourself before you publish."}
        {blind && (de ? " Wie es aussieht, hat dabei niemand gesehen." : " Nobody saw what it looks like.")}
      </p>
    </div>
  );
}
