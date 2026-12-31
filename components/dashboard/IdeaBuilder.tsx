"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { useRef, useState } from "react";
import { BlockPile, type P3 } from "@/components/blocks/iso";
import { useBuildRun } from "@/components/dashboard/useBuildRun";
import { TalkPanel } from "@/components/dashboard/TalkPanel";
import { BuildBudget } from "@/components/dashboard/BuildBudget";
import { BuildPanel } from "@/components/dashboard/BuildPanel";
import { gameArt } from "@/components/dashboard/verdict";
import { Interview } from "@/components/dashboard/Interview";
import { useInterview } from "@/components/dashboard/useInterview";
import { TypingField } from "@/components/dashboard/TypingField";
import { Button } from "@/components/ui/Button";
import { longestIdea } from "@/lib/config";
import type { Credits } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPSByLanguage = localized((de) => ([(de ? "Idee verstanden" : "Idea understood"), (de ? "Bausteine gewählt" : "Building blocks selected"), (de ? "Skripte geschrieben und getestet" : "Scripts written and tested"), (de ? "Icon und Thumbnails aus Screenshots" : "Icon and thumbnails from screenshots"), (de ? "Spiel angeschaut und geprüft" : "Game reviewed and tested")]));

const EXAMPLESByLanguage = localized((de) => ([
  (de ? "Horror im alten Krankenhaus mit Story und Cutscenes" : "Horror in an old hospital with a story and cutscenes"),
  (de ? "Pizza-Tycoon auf dem Mars mit Lieferdrohnen" : "Pizza tycoon on Mars with delivery drones"),
  (de ? "Zombie-Überleben in einer Kleinstadt, nachts wird es schwerer" : "Small-town zombie survival that gets harder at night"),
  (de ? "Obby durch einen Vulkan, der langsam ausbricht" : "An obby through a slowly erupting volcano"),
  (de ? "Flugzeug-Rennen über schwebende Inseln" : "Plane racing over floating islands"),
  (de ? "Arena-Kampf mit Klassen und Fähigkeiten" : "Arena combat with classes and abilities"),
]));

/** Genres as tiny block builds (decoration only; the engine is never taught genres one by one). */
const GENRESByLanguage = localized((de): Array<{ name: string; color: string; cubes: P3[] }> => ([
  { name: (de ? "Automatisch" : "Automatic"), color: "#a6ff4d", cubes: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  { name: "Horror", color: "#8a919c", cubes: [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 1, 0]] },
  { name: "Tycoon", color: "#ffc24d", cubes: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 0, 1], [2, 0, 1], [2, 0, 2]] },
  { name: "Obby", color: "#ff7a85", cubes: [[0, 0, 0], [2, 0, 1], [4, 0, 2]] },
  { name: (de ? "Fahrzeuge" : "Vehicles"), color: "#6ca8ff", cubes: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 0, 1]] },
  { name: (de ? "Kampf" : "Combat"), color: "#ff5c6c", cubes: [[0, 0, 0], [0, 0, 1], [2, 0, 0], [2, 0, 1]] },
  { name: "Simulator", color: "#3df2c9", cubes: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1]] },
]));

const CHANGES = {
  de: ["Mach die Karte größer und setz einen Hafen hinein", "Die Gegner sind zu schnell am Anfang", "Der Laden soll nach einem alten Kiosk aussehen"],
  en: ["Make the map bigger and add a harbor", "The enemies are too fast at the start", "Make the shop look like an old kiosk"],
};

export function IdeaBuilder({ live = false, asks = false, initial = "", update, on, credits = null }: { live?: boolean; asks?: boolean; initial?: string; update?: string; /** A build of theirs to go on with. half: it was never finished. */ on?: { id: string; title: string; half: boolean }; credits?: Credits | null }) {
  const locale = useLanguage();
  const de = locale === "de";
  const STEPS = STEPSByLanguage[locale];
  const EXAMPLES = EXAMPLESByLanguage[locale];
  const GENRES = GENRESByLanguage[locale];
  const [idea, setIdea] = useState(initial);
  const [genre, setGenre] = useState((de ? "Automatisch" : "Automatic"));
  const { run, follow, start: begin, reset, busy, error: refused, budget } = useBuildRun(live, credits, Boolean(update || on));
  const panel = useRef<HTMLDivElement>(null);
  const ask = useInterview();
  // Going on needs no new words.
  const ok = idea.trim().length >= 8 || Boolean(on?.half && !idea.trim());
  const art = gameArt(ask.active ? ask.text : idea);
  const own = genre === (de ? "Automatisch" : "Automatic") ? idea.trim() : `${idea.trim()}\nGenre: ${genre}`;

  async function start() {
    if (!ok || busy) return;
    // Working title: the first clause of the sentence, cut at a word.
    const clause = idea.trim().split(/,| mit | und | der | die | das /)[0];
    let title = "";
    for (const w of clause.split(/\s+/)) {
      if ((title + " " + w).trim().length > 30) break;
      title = (title + " " + w).trim();
    }
    title = title.replace(/(?: (?:and|or|with|the|a|an|to|in|on|of|und|oder|mit|im|in|auf|zu|ein|eine))+$/i, "");
    title = ask.answers.name?.own?.trim() || (ask.answers.name?.picks?.[0] && ask.trail.find((q) => q.id === "name")?.options.find((o) => o.id === ask.answers.name.picks![0])?.label) || title;
    if (!(await begin({ title: on?.title || title || (de ? "Dein Spiel" : "Your game"), text: ask.active ? ask.text : on ? idea.trim() : own, update, build: on?.id }))) return;
    // Stacked layout: bring the build into view.
    if (!window.matchMedia("(min-width: 1280px)").matches)
      requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] xl:items-start">
      <div className="min-w-0">
      {budget && <BuildBudget {...budget} />}
      {asks && run?.build ? (
        <TalkPanel key={run.id} build={follow.build} idea={idea.trim()} />
      ) : ask.active ? (
        <Interview on={ask} idea={idea.trim()} busy={busy} refused={refused} onBuild={start} />
      ) : (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          // The questions are about a new game, a change to one says it all itself.
          if (asks || update || on) void start();
          else ask.start(own);
        }}
        className="flex min-w-0 flex-col gap-8"
      >
        <section>
          <label htmlFor="idea" className="text-display block text-[1.45rem] leading-tight font-black text-fg">
            {on ? on.half ? (de ? `Mit „${on.title}“ weiterbauen` : `Go on with “${on.title}”`) : (de ? `„${on.title}“ ändern` : `Change “${on.title}”`) : de ? "Deine Idee" : "Your idea"}
          </label>
          <p className="mt-1.5 mb-3.5 text-[14.5px] leading-relaxed text-muted">{on ? on.half ? (de ? "Risebrick macht dort weiter, wo der Bau aufgehört hat. Alles, was du dir gewünscht hast, bleibt auf der Liste. Lass das Feld leer oder schreib dazu, was dir noch wichtig ist." : "Risebrick picks up where the build stopped. Everything you asked for stays on the list. Leave the field empty or add what else matters to you.") : (de ? "Das Spiel bleibt, wie es ist, bis auf das, was du hier schreibst." : "The game stays as it is, apart from what you write here.") : de ? "Was macht man, wo spielt es, was ist besonders. Je genauer, desto näher kommt das Spiel an deine Idee." : "Describe what players do, the setting and what makes it special. The more detail you give, the closer the game will be to your idea."}</p>
          <TypingField
            maxLength={live ? longestIdea : undefined}
            paused={run !== null}
            id="idea"
            value={idea}
            onChange={setIdea}
            examples={update || on ? CHANGES[de ? "de" : "en"] : EXAMPLES}
            focusHint={de ? "Was macht man, wo spielt es, was ist der Twist?" : "What do players do? Where? What’s the twist?"}
            rows={3}
            bar={
              <Button type="submit" disabled={!ok || busy} className="min-w-[136px]">
                {on ? (de ? "Bauen" : "Build") : de ? "Weiter" : "Next"}
              </Button>
            }
          />
          <p role={refused ? "alert" : undefined} className={cn("mt-2.5 text-[13.5px]", refused ? "font-semibold text-danger" : "text-subtle")}>{refused ?? (on?.half ? (de ? "Nichts von deiner Idee fällt weg." : "Nothing of your idea is dropped.") : update || on ? (de ? "Sag, was an deinem Spiel anders werden soll." : "Say what should change about your game.") : ok ? asks ? (de ? "Was noch offen ist, fragt Risebrick dich gleich. Hast du alles beschrieben, fragt es nichts." : "Risebrick asks about what is still open. If you described everything, it asks nothing.") : (de ? "Risebrick stellt dir noch ein paar Fragen, mit Vorschlägen zum Antippen." : "Risebrick asks a few questions next, with answers to pick from.") : (de ? "Ein Satz mit ein paar Wörtern reicht." : "One short sentence is enough."))}</p>
        </section>

        {!on && <section>
          <div className="mb-3.5 flex items-baseline justify-between gap-4">
            <h2 className="text-display text-[1.1rem] font-black text-fg">Genre</h2>
            <p className="text-[13.5px] text-muted">{de ? "Optional, sonst erkennt es Risebrick" : "Optional. Risebrick can detect it for you."}</p>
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
        </section>}
      </form>
      )}
      </div>

      <div ref={panel} className="scroll-mt-20 xl:sticky xl:top-6">
        <BuildPanel
          key={run?.id ?? "idle"}
          run={run}
          follow={follow}
          steps={STEPS}
          preview={art}
          idleHint={ok ? ask.active ? (de ? "Beantworte die Fragen oder bau direkt." : "Answer the questions or build right away.") : (de ? "Drück auf Weiter." : "Press Next.") : (de ? "Schreib deine Idee." : "Describe your idea.")}
          summary={[
            ["Genre", genre === (de ? "Automatisch" : "Automatic") ? (de ? "erkennt Risebrick" : "detected by Risebrick") : genre],
            [(de ? "Idee" : "Idea"), ok ? idea.trim() : null],
          ]}
          onReset={reset}
          real={live}
        />
      </div>
    </div>
  );
}
