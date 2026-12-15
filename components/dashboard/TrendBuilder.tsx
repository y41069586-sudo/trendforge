"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { BuildPanel, type BuildRun } from "@/components/dashboard/BuildPanel";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { TypingField } from "@/components/dashboard/TypingField";
import { gameArt } from "@/components/dashboard/verdict";
import { Button } from "@/components/ui/Button";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconCheck, IconSparkle, IconUsers } from "@/components/ui/icons";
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

const STEPS = [
  "Mechanik übernommen",
  "Eigene Welt und Items gebaut",
  "Skripte geschrieben und getestet",
  "Ähnlichkeits-Check: keine Kopie",
  "Icon und Thumbnails aus Screenshots",
  "Spiel angeschaut und geprüft",
];

/** Examples that type themselves into the empty field. */
const EXAMPLES = ["Im Weltraum statt auf der Erde", "Mit Koop für vier Spieler", "Düsterer, mit einer kleinen Story", "Mit Rennen gegen die Zeit"];

/** Full twists Risebrick proposes on request ("Vorschlag"). Each one changes world and play. */
const PROPOSALS = [
  "Auf einer Raumstation, mit Koop für vier Spieler",
  "In einer Stadt unter Wasser, jede Runde steigt das Wasser",
  "In einem Tempel im Dschungel, düsterer und mit kleiner Story",
  "Im Weltraum, mit Rennen gegen die Zeit",
  "Unter Wasser, mit einem Boss am Ende jeder Zone",
  "Im Dschungel, zwei Teams treten gegeneinander an",
];

/** What differs from the original, whatever the twist is. */
const ALWAYS_NEW = [
  ["Name", "Eigener, passend zu deinem Dreh"],
  ["Welt und Map", "Eigene, nichts vom Original"],
  ["Items, Preise und Menüs", "Eigene"],
  ["Code", "Komplett neu geschrieben"],
  ["Icon und Thumbnails", "Aus echten Screenshots deines Spiels"],
] as const;

/** Short name of the game type, e.g. "Fang-Tycoon mit Gehege" → "Fang-Tycoon". */
const kindOf = (tag: string) => tag.split(/ mit | im | auf /)[0];

/** Stable first proposal per trend, so not every trend starts in space. */
const seedOf = (id: string) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0);

/** Worlds that have cover art; used for the working title. */
const WORLD_NAMES: Array<[RegExp, string]> = [
  [/weltraum|raumstation|space/i, "Weltraum"],
  [/unter ?wasser|ozean|meer/i, "Unterwasser"],
  [/dschungel|jungle/i, "Dschungel"],
];

export function TrendBuilder({ mechanics, sources }: { mechanics: Mechanic[]; sources: Record<string, MechanicSource> }) {
  const params = useSearchParams();
  const mechanic = mechanics.find((x) => x.id === params.get("mechanic")) ?? mechanics[0];
  const src = mechanic ? sources[mechanic.id] : undefined;
  const kind = mechanic ? kindOf(mechanic.mechanic_tag) : "Spiel";
  const [twist, setTwist] = useState("");
  const [proposal, setProposal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState<BuildRun | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  if (!mechanic) return <p className="text-muted">Gerade ist kein analysierter Trend verfügbar.</p>;

  const twistText = twist.trim();
  const name = src?.name ?? mechanic.mechanic_tag;

  function propose() {
    setTwist(PROPOSALS[(seedOf(mechanic!.id) + proposal) % PROPOSALS.length]);
    setProposal((p) => p + 1);
    setError(null);
  }

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (twistText.length < 4) return setError("Schreib kurz deinen Dreh oder hol dir einen Vorschlag.");
    setError(null);
    // Working title: a known world, else the twist's setting, else the game type.
    const world = WORLD_NAMES.find(([re]) => re.test(twistText))?.[1];
    const place = twistText.match(/(?:im|in einem|in einer|auf dem|auf der)\s+([A-ZÄÖÜ][\wÄÖÜäöüß-]+)/)?.[1];
    setRun({ id: Date.now(), title: world ? `${kind}: ${world}` : place ? `${kind}: ${place}` : kind });
    // Stacked layout: bring the build into view.
    if (!window.matchMedia("(min-width: 1280px)").matches)
      requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <>
      <BuildSteps steps={["Trend wählen", "Dein Dreh", "Bauen"]} current={run ? 2 : 1} className="mb-7" />
      <PageHeader
        title={
          <>
            {kind} mit <span className="text-accent">deinem Dreh</span>
          </>
        }
        sub="Du übernimmst die Mechanik, die gerade steigt. Welt, Name, Items und Code werden neu. So wird es dein eigenes Spiel."
      />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] xl:items-start">
        <form onSubmit={start} className="flex flex-col gap-9" noValidate>
          {/* The original and the mechanic you take from it */}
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
              <h2 className="text-display text-[15px] font-extrabold text-fg">Diese Mechanik übernimmst du</h2>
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

          {/* The twist: required */}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
              <label htmlFor="twist" className="text-display block text-[1.3rem] font-black text-fg">
                Was ist dein Dreh?
              </label>
              <button
                type="button"
                onClick={propose}
                className="btn-game-dark inline-flex items-center gap-2 rounded-[10px] px-3.5 py-2 text-[14px] font-semibold text-fg"
              >
                <IconSparkle className="size-4 text-accent" />
                {proposal === 0 ? "Vorschlag" : "Anderer Vorschlag"}
              </button>
            </div>
            <p className="mt-1.5 mb-3 max-w-[36rem] text-[14px] leading-relaxed text-muted">
              Ein Satz reicht: wo es spielt und was anders läuft. Spiele mit eigenem Dreh wachsen, reine Kopien zeigt Roblox kaum an.
            </p>
            <TypingField
              paused={run !== null}
              id="twist"
              value={twist}
              onChange={(v) => {
                setTwist(v);
                if (error) setError(null);
              }}
              examples={EXAMPLES}
              focusHint="Wo spielt es, was läuft anders?"
              rows={3}
            />
          </section>

          {/* What differs from the original */}
          <section className="tile-dark rounded-[14px] p-5 sm:p-6">
            <h3 className="text-display text-[15px] font-extrabold text-fg">Das ist anders als beim Vorbild</h3>
            <dl className="mt-4 grid gap-3.5 text-[14.5px]">
              <Row label="Dein Dreh" done={twistText.length >= 4}>
                {twistText || <span className="text-subtle">noch offen</span>}
              </Row>
              {ALWAYS_NEW.map(([label, text]) => (
                <Row key={label} label={label}>
                  {text}
                </Row>
              ))}
            </dl>
            <p className="mt-5 border-t border-white/[0.07] pt-4 text-[13.5px] leading-relaxed text-muted">
              Vor dem Veröffentlichen prüft Risebrick, ob Titel, Bilder oder Aufbau dem Vorbild zu ähnlich sind. Dann wird nachgebessert, bevor etwas rausgeht.
            </p>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button type="submit" size="lg" className="sm:min-w-[240px]">
              {run ? "Neu bauen" : "Bauen"}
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
            preview={gameArt(twistText)}
            idleHint={twistText ? "Drück auf Bauen." : "Schreib links deinen Dreh."}
            summary={[
              ["Mechanik", mechanic.mechanic_tag],
              ["Dein Dreh", twistText || null],
            ]}
            onReset={() => setRun(null)}
          />
        </div>
      </div>
    </>
  );
}

function Row({ label, children, done = true }: { label: string; children: React.ReactNode; done?: boolean }) {
  return (
    <div className="grid grid-cols-[22px_minmax(0,1fr)] gap-3 sm:grid-cols-[22px_170px_minmax(0,1fr)]">
      <span
        aria-hidden
        className={cn("mt-0.5 grid size-[22px] place-items-center rounded-[6px] transition-colors", done ? "bg-white/[0.07] text-fg" : "border-2 border-white/15")}
      >
        {done && <IconCheck className="size-3" />}
      </span>
      <dt className="text-display text-[13.5px] font-bold text-fg sm:pt-px">{label}</dt>
      <dd className="col-start-2 text-fg-2 sm:col-start-3">{children}</dd>
    </div>
  );
}
