"use client";

import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PromptToGame } from "@/components/pipeline/PromptToGame";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { Mechanic } from "@/lib/types";
import { cn } from "@/lib/utils";

const THEMES = ["Weltraum", "Unterwasser", "Dschungel-Tempel", "Cyberpunk-Stadt", "Süßigkeiten-Fabrik"];
const EASE = [0.16, 1, 0.3, 1] as const;

export function GenerateForm({ mechanics }: { mechanics: Mechanic[] }) {
  const params = useSearchParams();
  const initialMechanic = mechanics.find((m) => m.id === params.get("mechanic"))?.id ?? mechanics[0]?.id ?? "";
  const [mechanicId, setMechanicId] = useState(initialMechanic);
  const [theme, setTheme] = useState(params.get("theme") ?? "");
  const [run, setRun] = useState<{ id: number; prompt: string; title: string } | null>(null);
  const [done, setDone] = useState(false);

  const mechanic = mechanics.find((x) => x.id === mechanicId);
  const canSubmit = Boolean(mechanic && theme.trim().length >= 2);

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!mechanic) return;
    setDone(false);
    setRun({
      id: Date.now(),
      prompt: `${mechanic.mechanic_tag}, aber im Theme „${theme.trim()}“`,
      title: `${theme.trim()}-${mechanic.mechanic_tag.split(" ")[0]}`,
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <form onSubmit={start} className="glass flex flex-col gap-6 rounded-2xl p-6">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium text-fg">1 · Mechanik wählen</legend>
          <div className="flex max-h-[340px] flex-col gap-2 overflow-y-auto pr-1" data-lenis-prevent>
            {mechanics.map((x) => {
              const active = x.id === mechanicId;
              return (
                <label
                  key={x.id}
                  className={cn(
                    "relative flex cursor-pointer flex-col gap-1 rounded-xl border px-4 py-3 transition-colors",
                    active ? "border-accent/45 bg-accent/[0.06]" : "border-line hover:border-line-strong",
                  )}
                >
                  <input type="radio" name="mechanic" value={x.id} checked={active} onChange={() => setMechanicId(x.id)} className="sr-only" />
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-fg">{x.mechanic_tag}</span>
                    <span className={cn("size-3.5 rounded-full border transition-colors", active ? "border-accent bg-accent" : "border-line-strong")} />
                  </span>
                  <span className="text-xs leading-relaxed text-muted">{x.core_loop}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="theme" className="text-sm font-medium text-fg">
            2 · Dein Theme
          </label>
          <input
            id="theme"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="z. B. Weltraum-Station"
            maxLength={60}
            className="h-11 rounded-xl border border-line-strong bg-black/30 px-4 text-[15px] text-fg placeholder:text-subtle outline-none transition-colors focus:border-accent/60"
          />
          <div className="flex flex-wrap gap-1.5">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className="rounded-full border border-line px-2.5 py-1 text-xs text-muted transition-colors hover:border-line-strong hover:text-fg"
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <p className="rounded-xl border border-line bg-white/[0.02] px-4 py-3 text-xs leading-relaxed text-muted">
          Übernommen wird nur die Mechanik. Namen, Assets und Code des Originals werden nie verwendet.
        </p>

        <Button type="submit" size="lg" disabled={!canSubmit}>
          Generieren
        </Button>
      </form>

      <div className="flex flex-col gap-4">
        <AnimatePresence mode="wait" initial={false}>
          {run ? (
            <m.div key={run.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }}>
              <PromptToGame
                prompt={run.prompt}
                gameTitle={run.title}
                trigger="immediate"
                loop={false}
                skipTyping
                onComplete={() => setDone(true)}
              />
            </m.div>
          ) : (
            <m.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass grid aspect-square place-items-center rounded-[22px] p-8 text-center sm:aspect-[16/10]"
            >
              <div className="flex max-w-xs flex-col items-center gap-3">
                <span className="grid size-12 place-items-center rounded-full border border-dashed border-line-strong text-accent">
                  <svg viewBox="0 0 20 20" className="size-5" fill="currentColor" aria-hidden>
                    <path d="M10 1.5c.7 4 1.9 5.2 6 6-4.1.8-5.3 2-6 6-.7-4-1.9-5.2-6-6 4.1-.8 5.3-2 6-6Z" />
                  </svg>
                </span>
                <p className="text-fg">Wähle Mechanik und Theme</p>
                <p className="text-sm text-muted">Der Fortschritt der Pipeline erscheint hier live.</p>
              </div>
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
              className="glass flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-fg">Fertig (Demo-Durchlauf)</p>
                <p className="text-xs text-muted">Noch wird nichts generiert oder veröffentlicht. Der echte Generator kommt in Phase 5/6.</p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => { setRun(null); setDone(false); }}>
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
          Noch nicht mit Roblox verbunden? Die Verbindung per OAuth folgt in Phase 6. <Link href="/dashboard/billing" className="underline decoration-line-strong underline-offset-2 hover:text-muted">Abo ansehen</Link>
        </p>
      </div>
    </div>
  );
}
