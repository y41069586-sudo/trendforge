"use client";

import { useRef, useState } from "react";
import { BlockPile, type P3 } from "@/components/blocks/iso";
import { BuildPanel, type BuildRun } from "@/components/dashboard/BuildPanel";
import { gameArt } from "@/components/dashboard/verdict";
import { TypingField } from "@/components/dashboard/TypingField";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const STEPS = ["Idee verstanden", "Bausteine gewählt", "Skripte geschrieben und getestet", "Icon und Thumbnails aus Screenshots", "Spiel angeschaut und geprüft"];

const EXAMPLES = [
  "Horror im alten Krankenhaus mit Story und Cutscenes",
  "Pizza-Tycoon auf dem Mars mit Lieferdrohnen",
  "Zombie-Überleben in einer Kleinstadt, nachts wird es schwerer",
  "Obby durch einen Vulkan, der langsam ausbricht",
  "Flugzeug-Rennen über schwebende Inseln",
  "Arena-Kampf mit Klassen und Fähigkeiten",
];

/** Genres as tiny block builds (decoration only; the engine is never taught genres one by one). */
const GENRES: Array<{ name: string; color: string; cubes: P3[] }> = [
  { name: "Automatisch", color: "#a6ff4d", cubes: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  { name: "Horror", color: "#8a919c", cubes: [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 1, 0]] },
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
  const panel = useRef<HTMLDivElement>(null);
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
    // Stacked layout: bring the build into view.
    if (!window.matchMedia("(min-width: 1280px)").matches)
      requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] xl:items-start">
      <form onSubmit={start} className="flex min-w-0 flex-col gap-8">
        <section>
          <label htmlFor="idea" className="text-display block text-[1.45rem] leading-tight font-black text-fg">
            Deine Idee
          </label>
          <p className="mt-1.5 mb-3.5 text-[14.5px] leading-relaxed text-muted">Was macht man, wo spielt es, was ist besonders. Je genauer, desto näher kommt das Spiel an deine Idee.</p>
          <TypingField
            paused={run !== null}
            id="idea"
            value={idea}
            onChange={setIdea}
            examples={EXAMPLES}
            focusHint="Was macht man, wo spielt es, was ist der Twist?"
            rows={3}
            bar={
              <Button type="submit" disabled={!ok} className="min-w-[136px]">
                {run ? "Neu bauen" : "Spiel bauen"}
              </Button>
            }
          />
          <p className="mt-2.5 text-[13.5px] text-subtle">{ok ? "Veröffentlicht wird erst, wenn du es freigibst." : "Ein Satz mit ein paar Wörtern reicht."}</p>
        </section>

        <section>
          <div className="mb-3.5 flex items-baseline justify-between gap-4">
            <h2 className="text-display text-[1.1rem] font-black text-fg">Genre</h2>
            <p className="text-[13.5px] text-muted">Optional, sonst erkennt es Risebrick</p>
          </div>
          <fieldset>
            <legend className="sr-only">Genre</legend>
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7 xl:grid-cols-4 2xl:grid-cols-7">
              {GENRES.map((g) => {
                const active = genre === g.name;
                return (
                  <label
                    key={g.name}
                    className={cn(
                      "group flex cursor-pointer flex-col items-center gap-1.5 rounded-[14px] border-2 px-1.5 pt-3.5 pb-2.5 transition-[border-color,transform,box-shadow,background-color] duration-200",
                      "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                      active
                        ? "-translate-y-1 border-accent bg-accent/[0.07] shadow-[0_5px_0_#2c5c0f]"
                        : "border-white/10 bg-white/[0.02] shadow-[0_4px_0_#050608] hover:-translate-y-0.5 hover:border-white/25",
                    )}
                  >
                    <input type="radio" name="genre" checked={active} onChange={() => setGenre(g.name)} className="sr-only" />
                    <span className="flex h-11 items-end justify-center transition-transform duration-300 group-hover:-translate-y-0.5">
                      <BlockPile cubes={g.cubes} color={g.color} size={50} maxHeight={42} />
                    </span>
                    <span className={cn("text-display text-[12.5px] font-bold", active ? "text-fg" : "text-fg-2")}>{g.name}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </section>
      </form>

      <div ref={panel} className="scroll-mt-20 xl:sticky xl:top-6">
        <BuildPanel
          key={run?.id ?? "idle"}
          run={run}
          steps={STEPS}
          preview={art}
          idleHint={ok ? "Drück auf Spiel bauen." : "Schreib deine Idee."}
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
