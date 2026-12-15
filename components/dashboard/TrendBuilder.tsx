"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { BuildPanel, type BuildRun } from "@/components/dashboard/BuildPanel";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TypingField } from "@/components/dashboard/TypingField";
import { gameArt } from "@/components/dashboard/verdict";
import { Button } from "@/components/ui/Button";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconCheck, IconRefresh, IconUsers } from "@/components/ui/icons";
import type { Mechanic } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

/** The real Roblox game a mechanic was analyzed from. */
export interface MechanicSource {
  name: string;
  genre: string;
  icon_url: string | null;
  playing: number;
  rank_now: number | null;
}

type Mode = "close" | "twist";

const EASE = [0.16, 1, 0.3, 1] as const;

const STEPS = [
  "Spielablauf übernommen",
  "Eigene Welt und Figuren gebaut",
  "Skripte geschrieben und getestet",
  "Mit dem Original verglichen: keine Kopie",
  "Spiel angeschaut und geprüft",
];

/** Worlds Risebrick proposes when the user wants it "almost the same". */
const WORLDS = [
  { name: "Weltraum", place: "Auf einer Raumstation", key: "weltraum" },
  { name: "Unterwasser", place: "In einer Stadt unter Wasser", key: "unterwasser" },
  { name: "Dschungel-Tempel", place: "In einem Tempel im Dschungel", key: "dschungel" },
];

/** What is always new, whatever the user picks. */
const ALWAYS_NEW = [
  ["Figuren und Modelle", "Eigene, nichts aus dem Original"],
  ["Code", "Komplett neu geschrieben"],
] as const;

const MODES: Array<{ id: Mode; title: string; text: string }> = [
  {
    id: "close",
    title: "Fast gleich",
    text: "Spielt sich wie das Original. Risebrick gibt ihm nur eine eigene Welt, einen eigenen Namen und eigenen Code.",
  },
  {
    id: "twist",
    title: "Mit eigenem Dreh",
    text: "Du sagst, was anders sein soll: Welt, Modus, Story oder Regeln.",
  },
];

/** Short name of the game type, e.g. "Fang-Tycoon mit Gehege" → "Fang-Tycoon". */
const kindOf = (tag: string) => tag.split(/ mit | im | auf /)[0];

/** Stable start proposal per trend, so not every trend lands in space. */
const seedOf = (id: string) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % WORLDS.length;

export function TrendBuilder({ mechanics, sources }: { mechanics: Mechanic[]; sources: Record<string, MechanicSource> }) {
  const params = useSearchParams();
  const mechanic = mechanics.find((x) => x.id === params.get("mechanic")) ?? mechanics[0];
  const src = mechanic ? sources[mechanic.id] : undefined;
  const kind = mechanic ? kindOf(mechanic.mechanic_tag) : "Spiel";
  const [mode, setMode] = useState<Mode | null>(null);
  const [worldStep, setWorldStep] = useState(0);
  const [twist, setTwist] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState<BuildRun | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const examples = useMemo(
    () => [`Im Weltraum statt auf der Erde`, `Mit Koop für vier Spieler`, `Düsterer, mit einer kleinen Story`, `Mit Rennen gegen die Zeit`],
    [],
  );

  if (!mechanic) return <p className="text-muted">Gerade ist kein analysierter Trend verfügbar.</p>;

  const world = WORLDS[(seedOf(mechanic.id) + worldStep) % WORLDS.length];
  const twistText = twist.trim();
  const preview = mode === "close" ? gameArt(world.key) : gameArt(twistText);
  const name = src?.name ?? mechanic.mechanic_tag;

  function choose(next: Mode) {
    setMode(next);
    setError(null);
  }

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!mode) return setError("Wähl zuerst, wie nah dein Spiel am Original sein soll.");
    if (mode === "twist" && twistText.length < 4) return setError("Schreib kurz, was anders sein soll, oder nimm Fast gleich.");
    setError(null);
    let title = `${kind}: ${world.name}`;
    if (mode === "twist") {
      // Working title: a known world, else the twist's setting, else the game type.
      const known = WORLDS.find((w) => gameArt(w.key).src && gameArt(w.key).src === gameArt(twistText).src);
      const place = twistText.match(/(?:im|in einem|in einer|auf dem|auf der)\s+([A-ZÄÖÜ][\wÄÖÜäöüß-]+)/)?.[1];
      title = known ? `${kind}: ${known.name}` : place ? `${kind}: ${place}` : kind;
    }
    setRun({ id: Date.now(), title });
    // Stacked layout: bring the build into view.
    if (!window.matchMedia("(min-width: 1280px)").matches)
      requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <>
      <BuildSteps steps={["Trend wählen", "Änderungen", "Nachbauen"]} current={run ? 2 : 1} className="mb-7" />
      <PageHeader
        title={
          <>
            {kind} <span className="text-accent">nachbauen</span>
          </>
        }
        sub="Du übernimmst, wie das Spiel funktioniert. Wie es aussieht und heißt, wird neu. So wird es dein eigenes Spiel und keine Kopie."
      />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] xl:items-start">
        <form onSubmit={start} className="flex flex-col gap-9" noValidate>
          {/* The original and what you take from it */}
          <section className="card-game overflow-hidden rounded-[20px]">
            <div className="flex items-center gap-4 p-5 sm:p-6">
              <GameIcon src={src?.icon_url ?? null} name={name} size={60} eager />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] text-muted">Vorbild auf Roblox</p>
                <p className="text-display truncate text-[20px] font-black text-fg">{name}</p>
                {src && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-[14px] font-semibold text-accent tabular-nums">
                    <IconUsers className="size-3.5" />
                    {formatNumber(src.playing)} spielen gerade
                  </p>
                )}
              </div>
              <Link href="/dashboard/trends" className="shrink-0 text-[14px] font-semibold text-fg-2 underline decoration-white/20 underline-offset-4 hover:text-accent">
                Anderer Trend
              </Link>
            </div>
            <div className="border-t border-white/[0.07] p-5 sm:p-6">
              <h2 className="text-display text-[15px] font-extrabold text-fg">Das übernimmst du</h2>
              <dl className="mt-3 grid gap-4 text-[14.5px] leading-relaxed sm:grid-cols-2">
                <div>
                  <dt className="text-display text-[13px] font-bold text-accent">So spielt es sich</dt>
                  <dd className="mt-0.5 text-fg-2">{mechanic.core_loop}</dd>
                </div>
                <div>
                  <dt className="text-display text-[13px] font-bold text-accent">So verdient es Geld</dt>
                  <dd className="mt-0.5 text-fg-2">{mechanic.monetization}</dd>
                </div>
              </dl>
            </div>
          </section>

          {/* The question: how close to the original? */}
          <section>
            <h2 id="mode-q" className="text-display text-[1.3rem] font-black text-fg">
              Was soll anders sein als beim Original?
            </h2>
            <p className="mt-1.5 max-w-[36rem] text-[14px] leading-relaxed text-muted">
              Eine 1:1-Kopie gibt es nicht. Das Spielprinzip darf man übernehmen, Name, Bilder, Modelle und Code gehören dem Creator des Originals.
            </p>
            <div role="radiogroup" aria-labelledby="mode-q" className="mt-4 grid gap-3 sm:grid-cols-2">
              {MODES.map((o) => {
                const active = mode === o.id;
                return (
                  <label
                    key={o.id}
                    className={cn(
                      "flex cursor-pointer gap-3.5 rounded-[14px] border-2 p-4 transition-[border-color,transform,box-shadow,background-color] duration-200 sm:p-5",
                      "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                      active
                        ? "-translate-y-1 border-accent bg-accent/[0.07] shadow-[0_5px_0_#2c5c0f]"
                        : "border-white/10 bg-white/[0.02] shadow-[0_4px_0_#050608] hover:-translate-y-0.5 hover:border-white/25",
                    )}
                  >
                    <input type="radio" name="mode" checked={active} onChange={() => choose(o.id)} className="sr-only" />
                    <span
                      aria-hidden
                      className={cn(
                        "mt-0.5 grid size-6 shrink-0 place-items-center rounded-[7px] transition-colors",
                        active ? "btn-mini" : "border-2 border-white/15",
                      )}
                    >
                      {active && <IconCheck className="size-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("text-display block text-[16px] font-extrabold", active ? "text-fg" : "text-fg-2")}>{o.title}</span>
                      <span className="mt-1 block text-[14px] leading-relaxed text-muted">{o.text}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* What changes, depending on the answer */}
          <AnimatePresence mode="wait" initial={false}>
            {mode && (
              <m.section
                key={mode}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35, ease: EASE }}
              >
                {mode === "twist" && (
                  <div className="mb-5">
                    <label htmlFor="twist" className="text-display mb-1 block text-[1.05rem] font-black text-fg">
                      Dein Dreh
                    </label>
                    <p className="mb-3 text-[13.5px] text-muted">Ein Satz reicht. Alles, was du nicht nennst, bleibt wie beim Original.</p>
                    <TypingField
                      paused={run !== null}
                      id="twist"
                      value={twist}
                      onChange={(v) => {
                        setTwist(v);
                        if (error) setError(null);
                      }}
                      examples={examples}
                      focusHint="Was soll anders sein?"
                      rows={3}
                    />
                  </div>
                )}

                <div className="tile-dark rounded-[14px] p-5 sm:p-6">
                  <h3 className="text-display text-[15px] font-extrabold text-fg">Das macht Risebrick neu</h3>
                  <dl className="mt-4 grid gap-3.5 text-[14.5px]">
                    {mode === "close" && (
                      <>
                        <Row label="Welt">
                          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            {world.place}
                            <button
                              type="button"
                              onClick={() => setWorldStep((s) => s + 1)}
                              className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-fg-2 underline decoration-white/20 underline-offset-4 hover:text-accent"
                            >
                              <IconRefresh className="size-3.5" />
                              Anderer Vorschlag
                            </button>
                          </span>
                        </Row>
                        <Row label="Name">
                          {kind}: {world.name} <span className="text-subtle">(Arbeitstitel)</span>
                        </Row>
                      </>
                    )}
                    {mode === "twist" && (
                      <>
                        <Row label="Dein Dreh">{twistText || <span className="text-subtle">noch offen</span>}</Row>
                        <Row label="Name">Eigener, passend zu deinem Dreh</Row>
                      </>
                    )}
                    {ALWAYS_NEW.map(([label, text]) => (
                      <Row key={label} label={label}>
                        {text}
                      </Row>
                    ))}
                  </dl>
                </div>
              </m.section>
            )}
          </AnimatePresence>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button type="submit" size="lg" className="sm:min-w-[240px]">
              {run ? "Neu bauen" : "Nachbauen"}
            </Button>
            <p role={error ? "alert" : undefined} className={cn("text-[13.5px]", error ? "font-semibold text-danger" : "text-subtle")}>
              {error ?? "Veröffentlicht wird erst, wenn du es freigibst."}
            </p>
          </div>
        </form>

        <div ref={panel} className="scroll-mt-20 xl:sticky xl:top-6">
          <BuildPanel
            key={run?.id ?? "idle"}
            run={run}
            steps={STEPS}
            preview={preview}
            idleHint={mode ? "Drück auf Nachbauen." : "Wähl links, was anders sein soll."}
            summary={[
              ["Übernommen", mechanic.mechanic_tag],
              ["Neu", mode === "close" ? `Welt: ${world.name}` : mode === "twist" ? twistText || null : null],
            ]}
            onReset={() => setRun(null)}
          />
        </div>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[22px_minmax(0,1fr)] gap-3 sm:grid-cols-[22px_150px_minmax(0,1fr)]">
      <span aria-hidden className="mt-0.5 grid size-[22px] place-items-center rounded-[6px] bg-white/[0.07] text-fg">
        <IconCheck className="size-3" />
      </span>
      <dt className="text-display text-[13.5px] font-bold text-fg sm:pt-px">{label}</dt>
      <dd className="col-start-2 text-fg-2 sm:col-start-3">{children}</dd>
    </div>
  );
}
