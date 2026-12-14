"use client";

import { useState } from "react";
import { BlockPile, type P3 } from "@/components/blocks/iso";
import { BuildPanel, type BuildRun } from "@/components/dashboard/BuildPanel";
import { gameArt } from "@/components/dashboard/verdict";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const STEPS = ["Idee verstanden", "Bausteine gewählt", "Skripte geschrieben und getestet", "Spiel angeschaut und geprüft"];

const EXAMPLES = [
  "Horror im alten Krankenhaus mit Story und Cutscenes",
  "Pizza-Tycoon auf dem Mars mit Lieferdrohnen",
  "Obby durch einen Vulkan, der langsam ausbricht",
  "Flugzeug-Rennen über schwebende Inseln",
  "Arena-Kampf mit Klassen und Fähigkeiten",
];

/** Genres as tiny block builds (decoration only; the engine is never taught genres one by one). */
const GENRES: Array<{ name: string; color: string; cubes: P3[] }> = [
  { name: "Automatisch", color: "#a6ff4d", cubes: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  { name: "Horror", color: "#8a919c", cubes: [[0, 0, 0], [0, 0, 1], [1, 1, 0]] },
  { name: "Tycoon", color: "#ffc24d", cubes: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 0, 1], [2, 0, 1], [2, 0, 2]] },
  { name: "Obby", color: "#ff7a85", cubes: [[0, 0, 0], [2, 0, 1], [4, 0, 2]] },
  { name: "Fahrzeuge", color: "#6ca8ff", cubes: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 0, 1]] },
  { name: "Kampf", color: "#ff5c6c", cubes: [[0, 0, 0], [0, 0, 1], [2, 0, 0], [2, 0, 1]] },
  { name: "Simulator", color: "#3df2c9", cubes: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1]] },
];

export function IdeaBuilder() {
  const [idea, setIdea] = useState("");
  const [genre, setGenre] = useState("Automatisch");
  const [run, setRun] = useState<BuildRun | null>(null);
  const ok = idea.trim().length >= 8;
  const art = gameArt(idea);

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!ok) return;
    // Working title: the first clause of the sentence, cut at a word.
    const clause = idea.trim().split(/,| mit | und | der | die | das /)[0];
    let title = "";
    for (const w of clause.split(/\s+/)) {
      if ((title + " " + w).trim().length > 30) break;
      title = (title + " " + w).trim();
    }
    setRun({ id: Date.now(), title: title || "Dein Spiel" });
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] xl:items-start">
      <form onSubmit={start} className="flex flex-col gap-8">
        <section>
          <label htmlFor="idea" className="text-display mb-3 block text-[1.2rem] font-black text-fg">
            Deine Idee
          </label>
          <div className="relative">
            <textarea
              id="idea"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Beschreib dein Spiel in einem Satz. Was macht man, wo spielt es, was ist der Twist?"
              rows={4}
              maxLength={280}
              className="input-game block min-h-[148px] w-full resize-none px-5 py-4 text-[16px] leading-relaxed"
            />
            <span className="pointer-events-none absolute right-4 bottom-3 text-[12.5px] text-subtle tabular-nums">{idea.length}/280</span>
          </div>
          <p className="mt-4 mb-2.5 text-[13.5px] text-muted">Keine Idee? Nimm eine davon:</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setIdea(t)}
                className={cn(
                  "rounded-[10px] border px-3 py-1.5 text-left text-[13.5px] transition-colors",
                  idea === t ? "border-accent/60 bg-accent/10 text-fg" : "border-white/10 text-fg-2 hover:border-white/25 hover:text-fg",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-display mb-1 text-[1.2rem] font-black text-fg">Genre</h2>
          <p className="mb-3 text-[13.5px] text-muted">Optional. Automatisch erkennt es aus deinem Satz.</p>
          <fieldset>
            <legend className="sr-only">Genre</legend>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-7 xl:grid-cols-4 2xl:grid-cols-7">
              {GENRES.map((g) => {
                const active = genre === g.name;
                return (
                  <label
                    key={g.name}
                    className={cn(
                      "group flex cursor-pointer flex-col items-center gap-2 rounded-[14px] border-2 px-2 pt-4 pb-3 transition-[border-color,transform,box-shadow,background-color] duration-200",
                      "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                      active
                        ? "-translate-y-1 border-accent bg-accent/[0.07] shadow-[0_5px_0_#2c5c0f]"
                        : "border-white/10 bg-white/[0.02] shadow-[0_4px_0_#050608] hover:-translate-y-0.5 hover:border-white/25",
                    )}
                  >
                    <input type="radio" name="genre" checked={active} onChange={() => setGenre(g.name)} className="sr-only" />
                    <span className="flex h-12 items-end justify-center transition-transform duration-300 group-hover:-translate-y-0.5">
                      <BlockPile cubes={g.cubes} color={g.color} size={g.cubes.some((c) => c[0] > 2) ? 56 : 42} />
                    </span>
                    <span className={cn("text-display text-[13px] font-bold", active ? "text-fg" : "text-fg-2")}>{g.name}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" disabled={!ok} className="sm:min-w-[240px]">
            {run ? "Neu bauen" : "Spiel bauen"}
          </Button>
          <p className="text-[13.5px] text-subtle">{ok ? "Veröffentlicht wird erst, wenn du es freigibst." : "Ein Satz mit ein paar Wörtern reicht."}</p>
        </div>
      </form>

      <div className="xl:sticky xl:top-6">
        <BuildPanel
          key={run?.id ?? "idle"}
          run={run}
          steps={STEPS}
          preview={art}
          idleHint="Schreib deine Idee und drück auf Spiel bauen."
          summary={[
            ["Genre", genre === "Automatisch" ? "erkennt Risebrick" : genre],
            ["Idee", ok ? idea.trim() : null],
          ]}
          onReset={() => setRun(null)}
        />
      </div>
    </div>
  );
}
