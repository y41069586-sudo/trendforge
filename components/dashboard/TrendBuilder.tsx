"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { BuildPanel, type BuildRun } from "@/components/dashboard/BuildPanel";
import { TypingField } from "@/components/dashboard/TypingField";
import { gameArt } from "@/components/dashboard/verdict";
import { Button } from "@/components/ui/Button";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconCheck, IconUsers } from "@/components/ui/icons";
import type { Mechanic } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

/** The real Roblox game a mechanic was analyzed from. */
export interface MechanicSource {
  name: string;
  genre: string;
  icon_url: string | null;
  playing: number;
  rank_now: number | null;
}

const STEPS = ["Spielablauf übernommen", "Eigene Welt gebaut", "Skripte geschrieben und getestet", "Spiel angeschaut und geprüft"];

const NEW = ["Name und Story", "Welt, Map und Look", "Der ganze Code"];

/** Short name of the game type, e.g. "Fang-Tycoon mit Gehege" → "Fang-Tycoon". */
const kindOf = (tag: string) => tag.split(/ mit | im | auf /)[0];

export function TrendBuilder({ mechanics, sources }: { mechanics: Mechanic[]; sources: Record<string, MechanicSource> }) {
  const params = useSearchParams();
  const mechanic = mechanics.find((m) => m.id === params.get("mechanic")) ?? mechanics[0];
  const src = mechanic ? sources[mechanic.id] : undefined;
  const kind = mechanic ? kindOf(mechanic.mechanic_tag) : "Spiel";
  const [twist, setTwist] = useState("");
  const [run, setRun] = useState<BuildRun | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const examples = useMemo(
    () => [`${kind}, aber im Weltraum`, `${kind} unter Wasser, mit Koop für vier`, `${kind} in einem Dschungel-Tempel, etwas düsterer`, `${kind} mit Rennen gegen die Zeit`],
    [kind],
  );

  if (!mechanic) return <p className="text-muted">Gerade ist kein analysierter Trend verfügbar.</p>;

  function start(e: React.FormEvent) {
    e.preventDefault();
    const t = twist.trim();
    // Working title: the twist's setting if there is one, else the game type.
    const place = t.match(/(?:im|in einem|in einer|unter|auf dem|auf der)\s+([\wÄÖÜäöüß-]+)/i)?.[1];
    setRun({ id: Date.now(), title: place ? `${kind}: ${place}` : kind });
    // Stacked layout: bring the build into view.
    if (!window.matchMedia("(min-width: 1280px)").matches)
      requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] xl:items-start">
      <form onSubmit={start} className="flex flex-col gap-8">
        {/* The original: what it is and why it's hot */}
        <section className="card-game overflow-hidden rounded-[20px]">
          <div className="flex items-center gap-4 p-5 sm:p-6">
            <GameIcon src={src?.icon_url ?? null} name={src?.name ?? mechanic.mechanic_tag} size={60} eager />
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] text-muted">Vorbild</p>
              <p className="text-display truncate text-[20px] font-black text-fg">{src?.name ?? mechanic.mechanic_tag}</p>
              {src && (
                <p className="mt-0.5 flex items-center gap-1.5 text-[14px] font-semibold text-accent tabular-nums">
                  <IconUsers className="size-3.5" />
                  {formatNumber(src.playing)} spielen gerade
                </p>
              )}
            </div>
            <Link href="/dashboard/trends" className="hidden shrink-0 text-[14px] font-semibold text-fg-2 underline decoration-white/20 underline-offset-4 hover:text-accent sm:block">
              Anderen Trend
            </Link>
          </div>

          {/* What stays vs. what is new */}
          <div className="grid border-t border-white/[0.07] sm:grid-cols-2">
            <div className="p-5 sm:p-6">
              <h2 className="text-display text-[15px] font-extrabold text-fg">Das übernimmst du</h2>
              <p className="mt-1 text-[13px] text-subtle">Nur die Idee, die gerade funktioniert</p>
              <dl className="mt-4 flex flex-col gap-3.5 text-[14.5px] leading-relaxed">
                <div>
                  <dt className="text-display text-[13px] font-bold text-accent">{mechanic.mechanic_tag}</dt>
                  <dd className="mt-0.5 text-fg-2">{mechanic.core_loop}</dd>
                </div>
                <div>
                  <dt className="text-display text-[13px] font-bold text-fg">Geld verdient es mit</dt>
                  <dd className="mt-0.5 text-fg-2">{mechanic.monetization}</dd>
                </div>
              </dl>
            </div>
            <div className="border-t border-white/[0.07] bg-black/20 p-5 sm:border-t-0 sm:border-l sm:p-6">
              <h2 className="text-display text-[15px] font-extrabold text-fg">Das wird neu</h2>
              <p className="mt-1 text-[13px] text-subtle">Nichts vom Original wird kopiert</p>
              <ul className="mt-4 flex flex-col gap-3 text-[14.5px] text-fg-2">
                {NEW.map((n) => (
                  <li key={n} className="flex items-center gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-[7px] bg-white/[0.07] text-fg">
                      <IconCheck className="size-3.5" />
                    </span>
                    {n}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Optional twist */}
        <section>
          <label htmlFor="twist" className="text-display mb-1 block text-[1.2rem] font-black text-fg">
            Was soll bei dir anders sein?
          </label>
          <p className="mb-3 text-[13.5px] text-muted">Optional. Leer lassen geht auch, dann denkt sich Risebrick ein eigenes Thema aus.</p>
          <TypingField paused={run !== null} id="twist" value={twist} onChange={setTwist} examples={examples} focusHint="Wo spielt es, was ist dein Dreh?" rows={3} />
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" className="sm:min-w-[240px]">
            {run ? "Neu bauen" : "Spiel bauen"}
          </Button>
          <p className="text-[13.5px] text-subtle">Veröffentlicht wird erst, wenn du es freigibst.</p>
        </div>
      </form>

      <div ref={panel} className="scroll-mt-20 xl:sticky xl:top-6">
        <BuildPanel
          key={run?.id ?? "idle"}
          run={run}
          steps={STEPS}
          preview={gameArt(twist)}
          idleHint="Drück auf Spiel bauen. Mit oder ohne eigenen Dreh."
          summary={[
            ["Spielablauf", mechanic.mechanic_tag],
            ["Dein Dreh", twist.trim() || "denkt sich Risebrick aus"],
          ]}
          onReset={() => setRun(null)}
        />
      </div>
    </div>
  );
}
