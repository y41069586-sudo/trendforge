"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { cancelBuild } from "@/app/[lang]/dashboard/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useLanguage } from "@/lib/use-language";
import type { Build } from "@/lib/types";
import { cn, formatDate, formatNumber } from "@/lib/utils";
import { buildError, isDraft } from "./buildError";
import { TalkPanel } from "./TalkPanel";

/** Builds that are not live yet: running, finished or refused. */
/** An attempt to go on that came to nothing leaves the earlier work where it was. */
const wentOn = (b: Build) => b.resumable || (b.status !== "failed" && b.status !== "cancelled");

export function BuildList({ builds, publish }: { builds: Build[]; publish: boolean }) {
  const locale = useLanguage();
  const de = locale === "de";
  const count = formatNumber[locale];
  const router = useRouter();
  const open = builds.some((b) => b.status === "queued" || b.status === "running");
  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => !document.hidden && router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [open, router]);
  const rows = builds.filter((b) => !b.published && b.status !== "cancelled" && !(b.resumable && builds.some((next) => next.based_on === b.id && wentOn(next))));
  if (!rows.length) return null;
  return (
    <section className="mb-10">
      <h2 className="text-display mb-4 text-[1.35rem] font-black text-fg">{de ? "Noch nicht veröffentlicht" : "Not published yet"}</h2>
      {/* Questions for whoever closed the page while the build was asking */}
      {rows.map((b) => b.talk && (
        <div key={b.id} className="mb-6 max-w-[720px]">
          <p className="mb-3 line-clamp-2 text-[15px] leading-relaxed text-muted">{b.prompt.split("\n")[0]}</p>
          <TalkPanel build={b} />
        </div>
      ))}
      <ul className="card-game divide-y divide-white/[0.06] overflow-hidden rounded-[18px]">
        {rows.map((b) => {
          const running = b.status === "queued" || b.status === "running";
          const more = b.resumable || isDraft(b);
          return (
            <li key={b.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-display truncate text-[15.5px] font-extrabold text-fg">{b.theme}</p>
                <p className={cn("mt-0.5 text-[13.5px] leading-relaxed", b.status === "failed" ? "text-fg-2" : "text-muted")}>
                  {b.status === "failed"
                    ? buildError(b, de)
                    : b.status === "queued"
                      ? (de ? "Wartet auf einen freien Platz" : "Waiting for a free slot")
                      : b.talk
                        ? (de ? "Wartet auf deine Antwort" : "Waiting for your answer")
                      : running
                        ? (de ? `Wird gebaut, ${b.progress} %` : `Building, ${b.progress}%`)
                        : isDraft(b)
                          ? (de ? "Noch nicht fertig. Du kannst den Entwurf laden oder daran weiterbauen." : "Not finished yet. You can download the draft or go on building.")
                        : (de ? `Automatisch geprüft am ${formatDate[locale](b.finished_at!)}. Spiel es in Roblox Studio, bevor du es veröffentlichst.` : `Checked automatically on ${formatDate[locale](b.finished_at!)}. Play it in Roblox Studio before you publish.`)}
                </p>
                {b.credits && (
                  <p className="mt-0.5 text-[13px] text-subtle tabular-nums">
                    {b.credits.used === null
                      ? de ? `Höchstens ${count(b.credits.allowed)} Credits` : `At most ${count(b.credits.allowed)} credits`
                      : de ? `${count(b.credits.used)} von ${count(b.credits.allowed)} Credits genutzt` : `Used ${count(b.credits.used)} of ${count(b.credits.allowed)} credits`}
                  </p>
                )}
                {running && (
                  <div className="mt-3 h-2 overflow-hidden rounded-[3px] bg-white/[0.08]" role="progressbar" aria-label={b.theme} aria-valuenow={b.progress} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full origin-left bg-accent transition-transform duration-700" style={{ transform: `scaleX(${b.progress / 100})` }} />
                  </div>
                )}
              </div>
              {b.has_file && publish && <ButtonLink href={`/${locale}/dashboard/publish?build=${b.id}`}>{de ? "Veröffentlichen" : "Publish"}</ButtonLink>}
              {b.has_file && (
                <ButtonLink href={`/api/builds/${b.id}/file`} variant="secondary">
                  {de ? "Datei laden" : "Download file"}
                </ButtonLink>
              )}
              {(b.resumable || b.has_file) && (
                <ButtonLink href={`/${locale}/dashboard/idea?build=${b.id}`} variant={more ? "primary" : "ghost"}>
                  {more ? (de ? "Weiterbauen" : "Go on building") : de ? "Ändern" : "Change"}
                </ButtonLink>
              )}
              {running && (
                <Button variant="ghost" onClick={() => void cancelBuild(b.id)}>
                  {de ? "Abbrechen" : "Cancel"}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
