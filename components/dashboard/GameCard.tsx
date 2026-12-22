import { localized } from "@/lib/language";
import { getLanguage } from "@/lib/server-language";
import Image from "next/image";
import { GameSwitch } from "@/components/dashboard/GameSwitch";
import { BlockScene } from "@/components/pipeline/BlockScene";
import { AreaChart } from "@/components/ui/AreaChart";
import { ButtonLink } from "@/components/ui/Button";
import { IconClock, IconRefresh } from "@/components/ui/icons";
import type { UserGameOverview, UserGameStatus } from "@/lib/types";
import { cn, formatDate as formatDateByLanguage, formatNumber as formatNumberByLanguage, formatPercent as formatPercentByLanguage } from "@/lib/utils";
import { gameArt, VERDICT as VERDICTByLanguage } from "./verdict";

const STATUSByLanguage = localized((de): Record<UserGameStatus, { label: string; dot: string }> => ({
  live: { label: "Live", dot: "bg-accent" },
  paused: { label: (de ? "Pausiert" : "Paused"), dot: "bg-warn" },
  draft: { label: (de ? "Entwurf" : "Draft"), dot: "bg-subtle" },
}));

const NEXTByLanguage = localized((de): Record<"update" | "keep" | "kill", string> => ({
  update: (de ? "Nächster Schritt" : "Next step"),
  keep: (de ? "Diese Woche" : "This week"),
  kill: (de ? "Nächster Schritt" : "Next step"),
}));

function Figure({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12.5px] text-subtle">{label}</dt>
      <dd className={cn("text-display mt-0.5 truncate text-[1.45rem] leading-tight font-black text-fg tabular-nums", className)}>{value}</dd>
    </div>
  );
}

/** One game: numbers and 14-day chart on the left, this Monday's verdict on the right. */
export async function GameCard({ item, live = false }: { item: UserGameOverview; live?: boolean }) {
  const locale = await getLanguage();
  const de = locale === "de";
  const STATUS = STATUSByLanguage[locale];
  const NEXT = NEXTByLanguage[locale];
  const VERDICT = VERDICTByLanguage[locale];
  const formatNumber = formatNumberByLanguage[locale];
  const formatDate = formatDateByLanguage[locale];
  const formatPercent = formatPercentByLanguage[locale];
  const values = item.snapshots.map((s) => s.playing);
  const last = values.at(-1);
  const weekAgo = values[Math.max(0, values.length - 8)];
  const change7 = weekAgo && last !== undefined ? last / weekAgo - 1 : 0;
  const visits = item.snapshots.at(-1)?.visits;
  const rec = item.recommendation;
  const v = rec ? VERDICT[rec.action] : null;
  const status = STATUS[item.status];
  const a = gameArt(item.generation.theme);

  return (
    <article className="card-game grid overflow-hidden rounded-[20px] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-6 p-5 sm:p-7">
        <header className="flex items-center gap-4">
          <span className="relative block aspect-[4/3] w-[68px] shrink-0 sm:w-[84px] overflow-hidden rounded-[12px] border border-white/10 bg-white/[0.04]">
            {a.src ? <Image src={a.src} alt="" fill sizes="84px" className="object-cover" /> : <BlockScene theme={a.scene} className="h-full w-full" />}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="text-display text-[1.2rem] leading-tight font-black text-fg sm:truncate sm:text-[1.35rem]">{item.generation.theme}</h2>
              <span className="flex items-center gap-1.5 text-[13px] font-semibold text-fg-2">
                <span className={cn("size-2 rounded-[2px]", status.dot)} />
                {status.label}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[14px] text-muted">{item.mechanic_tag}</p>
            {live && <GameSwitch id={item.game.id} live={item.status === "live"} />}
            {item.game.published_at && <p className="mt-0.5 text-[13px] text-subtle">{de ? "Veröffentlicht am" : "Published on"} {formatDate(item.game.published_at)}</p>}
          </div>
        </header>

        <dl className="grid grid-cols-3 gap-4">
          <Figure label={live ? (de ? "Schnitt heute" : "Average today") : (de ? "Spielen gerade" : "Playing now")} value={last === undefined ? "–" : formatNumber(last)} />
          <Figure label={de ? "Seit 7 Tagen" : "Last 7 days"} value={values.length < 2 ? "–" : formatPercent(change7)} className={change7 >= 0 ? "text-accent" : "text-fg-2"} />
          <Figure label={de ? "Besuche" : "Visits"} value={visits === undefined ? "–" : formatNumber(visits)} />
        </dl>

        <div className="-mx-1">
          {values.length < 2 ? (
            <p className="px-1 py-10 text-center text-[14px] text-muted">{de ? "Die erste Kurve gibt es nach zwei Messungen." : "The first chart appears after two measurements."}</p>
          ) : (
          <AreaChart
            values={values}
            labels={item.snapshots.map((s) => formatDate(s.taken_at))}
            height={150}
            tone={v?.tone ?? "muted"}
            title={(de ? `Spieler in ${item.generation.theme}, letzte 14 Tage` : `Players in ${item.generation.theme}, last 14 days`)}
          />
          )}
        </div>
      </div>

      {rec && v && (
        <section aria-label={de ? "Ansage für diese Woche" : "This week’s recommendation"} className="flex flex-col gap-5 border-t border-white/[0.07] bg-black/25 p-5 sm:p-7 lg:border-t-0 lg:border-l">
          <div>
            <p className="flex items-center gap-1.5 text-[13px] text-muted">
              <IconClock className="size-3.5" />
              {de ? "Ansage vom Montag," : "Monday’s recommendation,"} {formatDate(rec.week_start)}
            </p>
            <p className={cn("text-display mt-2 text-[2.6rem] leading-none font-black", v.toy)}>{v.label}</p>
          </div>
          <p className="text-[15px] leading-relaxed text-fg-2">{rec.reasoning}</p>
          <div>
            <h3 className="text-display text-[14px] font-extrabold text-fg">{NEXT[rec.action]}</h3>
            <ul className="mt-2.5 flex flex-col gap-2 text-[14.5px] text-fg-2">
              {rec.suggested_changes.map((c) => (
                <li key={c} className="flex gap-3">
                  <span aria-hidden className={cn("mt-[7px] size-2 shrink-0 rounded-[2px]", rec.action === "update" ? "bg-accent" : rec.action === "keep" ? "bg-info" : "bg-[#a9aeb6]")} />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          {rec.action === "update" && (
            <div className="mt-auto pt-1">
              <ButtonLink href={`/${locale}/dashboard/idea${live ? `?update=${item.game.id}` : ""}`}>
                <IconRefresh className="size-4" />
                {de ? "Update bauen" : "Build update"}
              </ButtonLink>
            </div>
          )}
          {rec.action === "kill" && (
            <div className="mt-auto pt-1">
              <ButtonLink href={de ? "/de/dashboard/trends" : "/en/dashboard/trends"} variant="secondary">
                {de ? "Neuen Trend wählen" : "Choose a new trend"}
              </ButtonLink>
            </div>
          )}
        </section>
      )}
    </article>
  );
}
