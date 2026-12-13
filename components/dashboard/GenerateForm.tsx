"use client";

import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PipelineSteps } from "@/components/pipeline/PipelineSteps";
import { PromptToGame } from "@/components/pipeline/PromptToGame";
import { Button, ButtonLink } from "@/components/ui/Button";
import { DemoBadge } from "@/components/ui/Badge";
import { Panel } from "@/components/ui/Panel";
import { PIPELINE_STEPS } from "@/lib/mock/pipeline";
import type { Mechanic } from "@/lib/types";
import { GameIcon } from "@/components/ui/GameIcon";
import { cn, formatNumber } from "@/lib/utils";

const THEMES = ["Weltraum", "Unterwasser", "Dschungel-Tempel", "Cyberpunk-Stadt", "Süßigkeiten-Fabrik"];
const EASE = [0.16, 1, 0.3, 1] as const;

/** The real Roblox game a mechanic was analyzed from. */
export interface MechanicSource {
  name: string;
  genre: string;
  icon_url: string | null;
  playing: number;
  rank_now: number | null;
}

function Step({ n, title, hint, children, last }: { n: number; title: string; hint?: string; children: React.ReactNode; last?: boolean }) {
  return (
    <section className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-x-4">
      <div className="flex flex-col items-center">
        <span className="grid size-7 place-items-center rounded-[5px] border border-line-strong bg-white/[0.03] text-[12px] font-medium tabular-nums text-fg">{n}</span>
        {!last && <span aria-hidden className="mt-2 w-px flex-1 bg-gradient-to-b from-line-strong to-transparent" />}
      </div>
      <div className={cn("min-w-0", !last && "pb-9")}>
        <h2 className="text-[15px] font-medium leading-7 text-fg">{title}</h2>
        {hint && <p className="mb-4 text-[13px] text-muted">{hint}</p>}
        {children}
      </div>
    </section>
  );
}

export function GenerateForm({ mechanics, sources }: { mechanics: Mechanic[]; sources: Record<string, MechanicSource> }) {
  const params = useSearchParams();
  const initialMechanic = mechanics.find((m) => m.id === params.get("mechanic"))?.id ?? mechanics[0]?.id ?? "";
  const [mechanicId, setMechanicId] = useState(initialMechanic);
  const [theme, setTheme] = useState(params.get("theme") ?? "");
  const [run, setRun] = useState<{ id: number; prompt: string; title: string; tag: string } | null>(null);
  const [done, setDone] = useState(false);

  const mechanic = mechanics.find((x) => x.id === mechanicId);
  const themeOk = theme.trim().length >= 2;
  const canSubmit = Boolean(mechanic && themeOk);
  const prompt = mechanic ? `${mechanic.mechanic_tag}, aber im Theme „${themeOk ? theme.trim() : "…"}“` : "";

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!mechanic || !themeOk) return;
    setDone(false);
    setRun({
      id: Date.now(),
      prompt,
      title: `${theme.trim()}-${mechanic.mechanic_tag.split(/[\s-]/)[0]}`,
      tag: mechanic.mechanic_tag,
    });
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
      <form onSubmit={start} className="rounded-[10px] border border-line bg-white/[0.015] p-5 sm:p-7">
        <Step n={1} title="Mechanik wählen" hint="Aus den aktuellen Aufsteigern. Übernommen wird nur der Spielablauf.">
          <fieldset>
            <legend className="sr-only">Mechanik</legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {mechanics.map((x) => {
                const active = x.id === mechanicId;
                const src = sources[x.id];
                return (
                  <label
                    key={x.id}
                    className={cn(
                      "group relative flex cursor-pointer flex-col gap-2 rounded-lg border p-3.5 transition-[border-color,background-color] duration-200",
                      "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                      active ? "border-accent/50 bg-accent/[0.05] shadow-[inset_0_0_0_1px_rgb(166_255_77/0.12)]" : "border-line hover:border-line-strong hover:bg-white/[0.02]",
                    )}
                  >
                    <input type="radio" name="mechanic" value={x.id} checked={active} onChange={() => setMechanicId(x.id)} className="sr-only" />
                    <span className="flex items-start justify-between gap-3">
                      <span className="text-[13.5px] font-medium leading-snug text-fg">{x.mechanic_tag}</span>
                      <span
                        aria-hidden
                        className={cn(
                          "mt-0.5 grid size-4 shrink-0 place-items-center rounded-[5px] border transition-colors",
                          active ? "border-accent bg-accent text-bg" : "border-line-strong",
                        )}
                      >
                        {active && (
                          <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="m2.5 6.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                    </span>
                    <span className="line-clamp-2 text-[12px] leading-relaxed text-muted">{x.core_loop}</span>
                    {src && (
                      <span className={cn("mt-auto flex items-center gap-2 pt-1 text-[11.5px]", active ? "text-muted" : "text-subtle")}>
                        <GameIcon src={src.icon_url} name={src.name} size={20} />
                        <span className="truncate" title={src.name}>
                          aus {src.name}
                        </span>
                        {src.rank_now && <span className="shrink-0 tabular-nums">· #{src.rank_now}</span>}
                        <span className="ml-auto shrink-0 font-medium tabular-nums text-fg/80">{formatNumber(src.playing)}</span>
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Step>

        <Step n={2} title="Dein Theme" hint="Setting, Stil, Stimmung. Kurz reicht.">
          <label htmlFor="theme" className="sr-only">
            Theme
          </label>
          <div className="relative">
            <input
              id="theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="z. B. Weltraum-Station"
              maxLength={60}
              autoComplete="off"
              className="h-12 w-full rounded-lg border border-line-strong bg-black/40 pr-14 pl-4 text-[15px] text-fg outline-none transition-[border-color,box-shadow] placeholder:text-subtle focus:border-accent/60 focus:shadow-[0_0_0_4px_rgb(166_255_77/0.08)]"
            />
            <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[11px] tabular-nums text-subtle">{theme.length}/60</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={cn(
                  "rounded-[5px] border px-3 py-1 text-[12px] transition-colors",
                  theme === t ? "border-accent/50 bg-accent/10 text-accent" : "border-line text-muted hover:border-line-strong hover:text-fg",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </Step>

        <Step n={3} title="Prüfen und starten" last>
          <div className="overflow-hidden rounded-lg border border-line bg-black/40">
            <div className="flex items-center justify-between border-b border-line px-4 py-2 text-[11px] text-subtle">
              <span>Prompt an den Generator</span>
              <span className="hidden sm:inline">Tycoon-Basis · Luau</span>
            </div>
            <p className="px-4 py-3.5 font-mono text-[13px] leading-relaxed text-fg/90">
              <span className="text-accent">›</span> {prompt}
            </p>
          </div>
          <ul className="mt-4 grid gap-2 text-[12.5px] text-muted sm:grid-cols-2">
            {["Nur die Mechanik, nie Namen, Assets oder Code des Originals", "Keine externen HTTP-Calls im Spiel", "Kein DataStore-Missbrauch", "Veröffentlichung erst nach deiner Freigabe"].map((r) => (
              <li key={r} className="flex gap-2">
                <svg viewBox="0 0 16 16" className="mt-0.5 size-3.5 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M8 1.8 13.5 4v4c0 3.2-2.3 5.4-5.5 6.2C4.8 13.4 2.5 11.2 2.5 8V4L8 1.8Z" strokeLinejoin="round" />
                  <path d="m5.6 8 1.7 1.7 3.2-3.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {r}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button type="submit" size="lg" disabled={!canSubmit} className="sm:min-w-[220px]">
              <svg viewBox="0 0 20 20" className="size-4" fill="currentColor" aria-hidden>
                <path d="M10 1.5c.7 4 1.9 5.2 6 6-4.1.8-5.3 2-6 6-.7-4-1.9-5.2-6-6 4.1-.8 5.3-2 6-6Z" />
              </svg>
              Spiel generieren
            </Button>
            <p className="text-[12px] text-subtle">{canSubmit ? "Demo-Durchlauf, es wird noch nichts erzeugt." : "Erst ein Theme eingeben."}</p>
          </div>
        </Step>
      </form>

      <div className="flex flex-col gap-4 xl:sticky xl:top-24">
        <AnimatePresence mode="wait" initial={false}>
          {run ? (
            <m.div key={run.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }}>
              <PromptToGame prompt={run.prompt} gameTitle={run.title} mechanicTag={run.tag} trigger="immediate" loop={false} skipTyping onComplete={() => setDone(true)} />
            </m.div>
          ) : (
            <m.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <Panel
                title="trendforge / Pipeline"
                meta={
                  <span className="flex items-center gap-1.5 rounded-[5px] border border-line px-2 py-0.5 text-[11px] text-muted">
                    <span className="size-1.5 rounded-[1.5px] bg-subtle" />
                    Bereit
                  </span>
                }
                bodyClassName="relative grid gap-6 p-6 sm:grid-cols-[minmax(0,1fr)_200px] sm:p-8"
              >
                <div aria-hidden className="iso-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(70%_70%_at_70%_40%,black,transparent)]" />
                <div className="relative">
                  <p className="text-[11px] font-medium tracking-[0.14em] text-subtle uppercase">Ablauf</p>
                  <PipelineSteps steps={PIPELINE_STEPS} done={0} running={false} className="mt-4 opacity-70" />
                </div>
                <div className="relative flex flex-col justify-between gap-6 rounded-lg border border-line bg-black/30 p-4">
                  <div>
                    <p className="text-[11px] text-subtle">Mechanik</p>
                    <p className="mt-1 text-[13px] font-medium leading-snug text-fg">{mechanic?.mechanic_tag ?? "–"}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-subtle">Theme</p>
                    <p className={cn("mt-1 text-[13px] font-medium leading-snug", themeOk ? "text-fg" : "text-subtle")}>{themeOk ? theme.trim() : "noch offen"}</p>
                  </div>
                  <div>
                    <p className="flex items-center gap-2 text-[11px] text-subtle">
                      Dauer <DemoBadge label="Beispielwert" />
                    </p>
                    <p className="mt-1 text-[22px] font-semibold tracking-[-0.03em] text-fg">≈ 9 Min.</p>
                  </div>
                </div>
              </Panel>
            </m.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {done && (
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="flex flex-col gap-3 rounded-[10px] border border-accent/25 bg-accent/[0.04] p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-fg">Fertig (Demo-Durchlauf)</p>
                <p className="text-xs text-muted">Noch wird nichts generiert oder veröffentlicht. Der echte Generator kommt in Phase 5 und 6.</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setRun(null);
                    setDone(false);
                  }}
                >
                  Neu
                </Button>
                <ButtonLink href="/dashboard/games" size="sm">
                  Zu meinen Spielen
                </ButtonLink>
              </div>
            </m.div>
          )}
        </AnimatePresence>
        <p className="text-xs text-subtle">
          Roblox ist noch nicht verbunden. Die Verbindung per OAuth folgt in Phase 6.{" "}
          <Link href="/dashboard/billing" className="underline decoration-line-strong underline-offset-2 hover:text-muted">
            Abo ansehen
          </Link>
        </p>
      </div>
    </div>
  );
}
