"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { BuildPanel, type BuildRun } from "@/components/dashboard/BuildPanel";
import { gameArt } from "@/components/dashboard/verdict";
import { WORLDS, WorldPicker } from "@/components/dashboard/WorldPicker";
import { Button } from "@/components/ui/Button";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconUsers } from "@/components/ui/icons";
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

const STEPS = ["Mechanik übernommen", "Welt gebaut", "Skripte geschrieben und getestet", "Spiel angeschaut und geprüft"];

function previewFor(world: string) {
  const tile = WORLDS.find((w) => w.name === world);
  if (tile) return { src: tile.src, scene: gameArt(world).scene };
  return { src: null, scene: gameArt(world).scene };
}

export function TrendBuilder({ mechanics, sources }: { mechanics: Mechanic[]; sources: Record<string, MechanicSource> }) {
  const params = useSearchParams();
  const mechanic = mechanics.find((m) => m.id === params.get("mechanic")) ?? mechanics[0];
  const src = mechanic ? sources[mechanic.id] : undefined;
  const [world, setWorld] = useState<string>(WORLDS[0].name);
  const [run, setRun] = useState<BuildRun | null>(null);
  const worldOk = world.trim().length >= 2;
  const kind = mechanic?.mechanic_tag.split(" mit ")[0] ?? "Spiel";

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!mechanic || !worldOk) return;
    setRun({ id: Date.now(), title: `${world.trim()} ${kind}` });
  }

  if (!mechanic) return <p className="text-muted">Gerade ist kein analysierter Trend verfügbar.</p>;

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] xl:items-start">
      <form onSubmit={start} className="flex flex-col gap-8">
        {/* The chosen trend */}
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="text-display text-[1.2rem] font-black text-fg">Dein Trend</h2>
            <Link href="/dashboard/trends" className="text-[14px] font-semibold text-fg-2 underline decoration-white/20 underline-offset-4 hover:text-accent">
              Anderen wählen
            </Link>
          </div>
          <div className="card-game rounded-[18px] p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <GameIcon src={src?.icon_url ?? null} name={src?.name ?? mechanic.mechanic_tag} size={56} eager />
              <div className="min-w-0 flex-1">
                <p className="text-display truncate text-[19px] font-black text-fg">{mechanic.mechanic_tag}</p>
                {src && (
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13.5px] text-muted">
                    <span className="truncate">aus {src.name}</span>
                    <span className="flex items-center gap-1 font-semibold text-accent tabular-nums">
                      <IconUsers className="size-3.5" />
                      {formatNumber(src.playing)} spielen gerade
                    </span>
                  </p>
                )}
              </div>
            </div>
            <p className="mt-4 border-t border-white/[0.07] pt-4 text-[14.5px] leading-relaxed text-fg-2">{mechanic.core_loop}</p>
          </div>
        </section>

        <section>
          <h2 className="text-display mb-3 text-[1.2rem] font-black text-fg">Deine Welt</h2>
          <WorldPicker value={world} onChange={setWorld} />
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" disabled={!worldOk} className="sm:min-w-[240px]">
            {run ? "Neu bauen" : "Spiel bauen"}
          </Button>
          <p className="text-[13.5px] text-subtle">Übernommen wird nur der Spielablauf. Veröffentlicht wird erst, wenn du es freigibst.</p>
        </div>
      </form>

      <div className="xl:sticky xl:top-6">
        <BuildPanel
          key={run?.id ?? "idle"}
          run={run}
          steps={STEPS}
          preview={previewFor(world)}
          idleHint="Wähl deine Welt und drück auf Spiel bauen."
          summary={[
            ["Mechanik", kind],
            ["Welt", worldOk ? world.trim() : null],
          ]}
          onReset={() => setRun(null)}
        />
      </div>
    </div>
  );
}
