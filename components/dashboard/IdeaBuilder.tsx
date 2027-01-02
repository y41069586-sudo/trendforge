"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { useRef, useState } from "react";
import { useBuildRun } from "@/components/dashboard/useBuildRun";
import { TalkPanel } from "@/components/dashboard/TalkPanel";
import { BuildBudget } from "@/components/dashboard/BuildBudget";
import { BuildPanel } from "@/components/dashboard/BuildPanel";
import { Stage } from "@/components/dashboard/stage/Stage";
import { Interview } from "@/components/dashboard/Interview";
import { useInterview } from "@/components/dashboard/useInterview";
import { TypingField } from "@/components/dashboard/TypingField";
import { Button } from "@/components/ui/Button";
import { longestIdea } from "@/lib/config";
import type { Credits } from "@/lib/types";

const EXAMPLESByLanguage = localized((de) => ([
  (de ? "Horror im alten Krankenhaus mit Story und Cutscenes" : "Horror in an old hospital with a story and cutscenes"),
  (de ? "Pizza-Tycoon auf dem Mars mit Lieferdrohnen" : "Pizza tycoon on Mars with delivery drones"),
  (de ? "Zombie-Überleben in einer Kleinstadt, nachts wird es schwerer" : "Small-town zombie survival that gets harder at night"),
  (de ? "Obby durch einen Vulkan, der langsam ausbricht" : "An obby through a slowly erupting volcano"),
  (de ? "Flugzeug-Rennen über schwebende Inseln" : "Plane racing over floating islands"),
  (de ? "Arena-Kampf mit Klassen und Fähigkeiten" : "Arena combat with classes and abilities"),
]));

/** Only a hint for the engine. It is never taught genres one by one. */
const GENRESByLanguage = localized((de) => ["Horror", "Tycoon", "Obby", de ? "Fahrzeuge" : "Vehicles", de ? "Kampf" : "Combat", "Simulator"]);

const CHANGES = {
  de: ["Mach die Karte größer und setz einen Hafen hinein", "Die Gegner sind zu schnell am Anfang", "Der Laden soll nach einem alten Kiosk aussehen"],
  en: ["Make the map bigger and add a harbor", "The enemies are too fast at the start", "Make the shop look like an old kiosk"],
};

export function IdeaBuilder({ live = false, asks = false, initial = "", update, on, credits = null }: { live?: boolean; asks?: boolean; initial?: string; update?: string; /** A build of theirs to go on with. half: it was never finished. */ on?: { id: string; title: string; half: boolean }; credits?: Credits | null }) {
  const locale = useLanguage();
  const de = locale === "de";
  const EXAMPLES = EXAMPLESByLanguage[locale];
  const GENRES = GENRESByLanguage[locale];
  const [idea, setIdea] = useState(initial);
  const [genre, setGenre] = useState("");
  const { run, follow, start: begin, reset, busy, error: refused, budget } = useBuildRun(live, credits, Boolean(update || on));
  const panel = useRef<HTMLDivElement>(null);
  const ask = useInterview();
  const [progress, setProgress] = useState(0);
  // Going on needs no new words.
  const ok = idea.trim().length >= 8 || Boolean(on?.half && !idea.trim());
  const own = genre ? `${idea.trim()}\nGenre: ${genre}` : idea.trim();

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

  const status = follow.build?.status;
  const ended = status === "done" || status === "failed" || status === "cancelled";
  // Once planning moves into implementation, let the actual build animation take over.
  // A new question always takes priority, even if it arrives later.
  const talking = Boolean(asks && run?.build && !ended && (follow.build?.talk || (follow.build?.progress ?? 0) < 12));
  const mood = !run ? (ask.active ? "ask" : "idle") : status === "done" || (!run.build && progress >= 1) ? "done" : ended ? "idle" : talking ? "ask" : run.build && status !== "running" ? "idle" : "build";
  const fresh = !run && !ask.active;
  const title = on ? (on.half ? (de ? `Mit „${on.title}“ weiterbauen` : `Go on with “${on.title}”`) : de ? `„${on.title}“ ändern` : `Change “${on.title}”`) : de ? "Was willst du bauen?" : "What do you want to build?";
  const lead = on
    ? on.half
      ? de
        ? "Risebrick macht dort weiter, wo der Bau aufgehört hat. Alles, was du dir gewünscht hast, bleibt auf der Liste. Lass das Feld leer oder schreib dazu, was dir noch wichtig ist."
        : "Risebrick picks up where the build stopped. Everything you asked for stays on the list. Leave the field empty or add what else matters to you."
      : de
        ? "Das Spiel bleibt, wie es ist, bis auf das, was du hier schreibst."
        : "The game stays as it is, apart from what you write here."
    : de
      ? "Ein Satz reicht. Was noch offen ist, fragt Risebrick dich danach."
      : "One sentence is enough. Risebrick asks about anything that’s still open.";
  return (
    <div ref={panel} className="scroll-mt-20">
      <Stage
        mood={mood}
        progress={progress} title={run ? run.title : ask.active ? (de ? "Noch ein paar Fragen" : "A few quick questions") : <label htmlFor="idea">{title}</label>} lead={fresh && lead}>
        {run ? (
          <div className="grid gap-12">
            {talking && <TalkPanel key={run.id} build={follow.build} />}
            <BuildPanel key={"build" + run.id} run={run} follow={follow} onReset={() => (setProgress(0), reset())} onProgress={setProgress} />
          </div>
        ) : ask.active ? (
          <Interview on={ask} busy={busy} refused={refused} onBuild={start} />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ok) return;
              // The questions are about a new game, a change to one says it all itself.
              if (asks || update || on) void start();
              else ask.start(own);
            }}
          >
          <TypingField
            maxLength={live ? longestIdea : undefined}
            paused={run !== null}
            id="idea"
            value={idea}
            onChange={setIdea}
            examples={update || on ? CHANGES[de ? "de" : "en"] : EXAMPLES}
            focusHint={de ? "Was macht man, wo spielt es, was ist besonders?" : "What do players do? Where? What makes it special?"}
            rows={2}
            side={
              !on && (
                <span className="relative flex min-w-0 items-center text-muted hover:text-fg">
                  <select aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)} className="h-10 min-w-0 cursor-pointer appearance-none rounded-[6px] bg-transparent pr-6 text-[15px] font-semibold outline-offset-4 [&>option]:bg-[#171a20] [&>option]:text-fg">
                    <option value="">{de ? "Jedes Genre" : "Any genre"}</option>
                    {GENRES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                  <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute right-0 size-4 fill-none stroke-current stroke-2">
                    <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )
            }
            bar={
              <Button type="submit" size="lg" disabled={!ok || busy}>
                {on ? (de ? "Bauen" : "Build") : de ? "Weiter" : "Next"}
              </Button>
            }
          />
          {refused && (
            <p role="alert" className="mt-3 text-center text-[15px] font-semibold text-danger">
              {refused}
            </p>
          )}
          </form>
        )}
        {!run && budget && <BuildBudget {...budget} />}
      </Stage>
    </div>
  );
}
