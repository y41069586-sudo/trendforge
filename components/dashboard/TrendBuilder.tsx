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
  ["Name"],
  ["Welt und Map"],
  ["Items, Preise und Menüs"],
  ["Code, komplett neu geschrieben"],
  ["Icon und Thumbnails aus Screenshots deines Spiels"],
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
        sub="Die Mechanik, die gerade steigt, übernimmst du. Alles andere wird neu und deins."
      />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] xl:items-start">
        <form onSubmit={start} className="flex min-w-0 flex-col gap-7" noValidate>
          {/* The original, small: it is only the starting point */}
          <div className="tile-dark flex items-center gap-3.5 !rounded-[16px] p-3 pr-4">
            <GameIcon src={src?.icon_url ?? null} name={name} size={48} eager />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-muted">Vorbild auf Roblox</p>
              <p className="text-display truncate text-[17px] font-black text-fg">{name}</p>
            </div>
            {src && (
              <p className="hidden shrink-0 items-center gap-1.5 text-[14px] font-semibold text-accent tabular-nums sm:flex">
                <IconUsers className="size-3.5" />
                {formatNumber(src.playing)} spielen gerade
              </p>
            )}
            <Link
              href="/dashboard/trends"
              className="btn-game-dark shrink-0 rounded-[10px] border-[1.5px] border-white/10 bg-[linear-gradient(180deg,#22272e,#191d23)] px-3 py-1.5 text-[13.5px] font-semibold text-fg-2 hover:text-fg"
            >
              Wechseln
            </Link>
          </div>

          {/* The twist: required, the one thing you decide */}
          <section>
            <label htmlFor="twist" className="text-display block text-[1.45rem] leading-tight font-black text-fg">
              Was ist dein Dreh?
            </label>
            <p className="mt-1.5 mb-3.5 text-[14.5px] leading-relaxed text-muted">Ein Satz: wo es spielt und was anders läuft.</p>
            <TypingField
              paused={run !== null}
              id="twist"
              value={twist}
              invalid={error !== null}
              onChange={(v) => {
                setTwist(v);
                if (error) setError(null);
              }}
              examples={EXAMPLES}
              focusHint="Wo spielt es, was läuft anders?"
              rows={2}
              bar={
                <>
                  <button
                    type="button"
                    onClick={propose}
                    className="btn-game-dark inline-flex h-10 items-center gap-2 rounded-[10px] border-[1.5px] border-white/10 bg-[linear-gradient(180deg,#22272e,#191d23)] px-3.5 text-[14px] font-semibold text-fg"
                  >
                    <IconSparkle className="size-4 text-accent" />
                    {proposal === 0 ? "Vorschlag" : "Noch einer"}
                  </button>
                  <Button type="submit" className="min-w-[112px]">
                    {run ? "Neu bauen" : "Bauen"}
                  </Button>
                </>
              }
            />
            <p role={error ? "alert" : undefined} className={cn("mt-2.5 text-[13.5px]", error ? "font-semibold text-danger" : "text-subtle")}>
              {error ?? "Veröffentlicht wird erst, wenn du es freigibst."}
            </p>
          </section>

          {/* What stays, what is new */}
          <section className="card-game grid overflow-hidden !rounded-[18px] sm:grid-cols-2">
            <div className="p-5 sm:p-6">
              <h2 className="text-display text-[15px] font-extrabold text-fg">Bleibt: die Mechanik</h2>
              <dl className="mt-3.5 grid gap-3.5 text-[14px] leading-relaxed">
                <div>
                  <dt className="font-semibold text-fg-2">So spielt es sich</dt>
                  <dd className="mt-0.5 text-muted">{mechanic.core_loop}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-fg-2">So verdient es Geld</dt>
                  <dd className="mt-0.5 text-muted">{mechanic.monetization}</dd>
                </div>
              </dl>
            </div>
            <div className="border-t border-white/[0.07] bg-white/[0.015] p-5 sm:border-t-0 sm:border-l sm:p-6">
              <h2 className="text-display text-[15px] font-extrabold text-fg">
                Wird <span className="text-accent">neu</span>
              </h2>
              <ul className="mt-3.5 grid gap-2.5 text-[14px]">
                <Row done={twistText.length >= 4} delay={0}>
                  {twistText.length >= 4 ? <span className="line-clamp-2 text-fg">{twistText}</span> : <span className="text-subtle">Dein Dreh</span>}
                </Row>
                {ALWAYS_NEW.map(([label], i) => (
                  <Row key={label} delay={0.12 + i * 0.08}>
                    {label}
                  </Row>
                ))}
              </ul>
            </div>
            <p className="border-t border-white/[0.07] px-5 py-3.5 text-[13px] leading-relaxed text-muted sm:col-span-2 sm:px-6">
              Vor dem Veröffentlichen prüft Risebrick, ob Titel, Bilder oder Aufbau dem Vorbild zu ähnlich sind, und bessert nach.
            </p>
          </section>
        </form>

        <div ref={panel} className="scroll-mt-20 xl:sticky xl:top-6">
          <BuildPanel
            key={run?.id ?? "idle"}
            run={run}
            steps={STEPS}
            preview={gameArt(twistText)}
            idleHint={twistText ? "Drück auf Bauen." : "Schreib deinen Dreh."}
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

function Row({ children, done = true, delay }: { children: React.ReactNode; done?: boolean; delay: number }) {
  return (
    <li className="flex items-start gap-2.5">
      <span
        aria-hidden
        className={cn(
          "mt-px grid size-[20px] shrink-0 place-items-center rounded-[6px] transition-colors duration-300",
          done ? "btn-mini" : "border-2 border-dashed border-white/20",
        )}
      >
        {done && (
          <span className="tick-in grid place-items-center" style={{ "--d": `${delay}s` } as React.CSSProperties}>
            <IconCheck className="size-3" />
          </span>
        )}
      </span>
      <span className="min-w-0 text-fg-2">{children}</span>
    </li>
  );
}
