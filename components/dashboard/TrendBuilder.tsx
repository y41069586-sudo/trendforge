"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { useBuildRun } from "@/components/dashboard/useBuildRun";
import { TalkPanel } from "@/components/dashboard/TalkPanel";
import { BuildBudget } from "@/components/dashboard/BuildBudget";
import { BuildPanel } from "@/components/dashboard/BuildPanel";
import { Stage } from "@/components/dashboard/stage/Stage";
import { Interview } from "@/components/dashboard/Interview";
import { useInterview } from "@/components/dashboard/useInterview";
import { TypingField } from "@/components/dashboard/TypingField";
import { Button } from "@/components/ui/Button";
import type { Credits, Mechanic } from "@/lib/types";
import { formatNumber as formatNumberByLanguage } from "@/lib/utils";

/** The real Roblox game a mechanic was analyzed from. */
export interface MechanicSource {
  name: string;
  genre: string;
  icon_url: string | null;
  playing: number;
  rank_now: number | null;
}

/** Examples that type themselves into the empty field. */
const EXAMPLESByLanguage = localized((de) => ([(de ? "Im Weltraum statt auf der Erde" : "In space instead of on Earth"), (de ? "Mit Koop für vier Spieler" : "With four-player co-op"), (de ? "Düsterer, mit einer kleinen Story" : "Darker, with a short story"), (de ? "Mit Rennen gegen die Zeit" : "With a race against time")]));

/** Full twists Risebrick proposes on request ("Vorschlag"). Each one changes world and play. */
const PROPOSALSByLanguage = localized((de) => ([
  (de ? "Auf einer Raumstation, mit Koop für vier Spieler" : "On a space station with four-player co-op"),
  (de ? "In einer Stadt unter Wasser, jede Runde steigt das Wasser" : "In an underwater city where the water rises each round"),
  (de ? "In einem Tempel im Dschungel, düsterer und mit kleiner Story" : "In a jungle temple with a darker story"),
  (de ? "Im Weltraum, mit Rennen gegen die Zeit" : "In space, racing against time"),
  (de ? "Unter Wasser, mit einem Boss am Ende jeder Zone" : "Underwater, with a boss at the end of each zone"),
  (de ? "Im Dschungel, zwei Teams treten gegeneinander an" : "In the jungle, with two competing teams"),
]));

/** Short name of the game type, e.g. "Fang-Tycoon mit Gehege" → "Fang-Tycoon". */
const kindOf = (tag: string) => tag.split(/ mit | im | auf /)[0];

/** Stable first proposal per trend, so not every trend starts in space. */
const seedOf = (id: string) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0);

/** Worlds that have cover art; used for the working title. */
const WORLD_NAMESByLanguage = localized((de): Array<[RegExp, string]> => ([
  [/weltraum|raumstation|space/i, (de ? "Weltraum" : "Space")],
  [/under ?water|unter ?wasser|ozean|meer/i, (de ? "Unterwasser" : "Underwater")],
  [/dschungel|jungle/i, (de ? "Dschungel" : "Jungle")],
]));

export function TrendBuilder({ mechanics, sources, live = false, asks = false, credits = null }: { credits?: Credits | null; mechanics: Mechanic[]; sources: Record<string, MechanicSource>; live?: boolean; asks?: boolean }) {
  const locale = useLanguage();
  const de = locale === "de";
  const EXAMPLES = EXAMPLESByLanguage[locale];
  const PROPOSALS = PROPOSALSByLanguage[locale];
  const WORLD_NAMES = WORLD_NAMESByLanguage[locale];
  const formatNumber = formatNumberByLanguage[locale];
  const params = useSearchParams();
  const mechanic = mechanics.find((x) => x.id === params.get("mechanic")) ?? mechanics[0];
  const src = mechanic ? sources[mechanic.id] : undefined;
  const kind = mechanic ? kindOf(mechanic.mechanic_tag) : (de ? "Spiel" : "Game");
  const [twist, setTwist] = useState("");
  const [proposal, setProposal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { run, follow, start: begin, reset, busy, error: refused, budget } = useBuildRun(live, credits);
  const panel = useRef<HTMLDivElement>(null);
  const ask = useInterview();
  const [progress, setProgress] = useState(0);

  // The bricks need the picture from our own address, the CDN does not lend it to a canvas.
  const icon = useMemo(() => (src?.icon_url ? getImageProps({ src: src.icon_url, alt: "", width: 128, height: 128 }).props.src : null), [src?.icon_url]);

  if (!mechanic) return <p className="text-muted">{de ? "Gerade ist kein analysierter Trend verfügbar." : "No analyzed trends are available right now."}</p>;

  const twistText = twist.trim();
  const name = src?.name ?? mechanic.mechanic_tag;

  function propose() {
    setTwist(PROPOSALS[(seedOf(mechanic!.id) + proposal) % PROPOSALS.length]);
    setProposal((p) => p + 1);
    setError(null);
  }

  /** The next original into his hands. The own twist stays. */
  function turn(by: number) {
    const i = mechanics.indexOf(mechanic!);
    const next = mechanics[(i + by + mechanics.length) % mechanics.length];
    window.history.replaceState(null, "", `?mechanic=${encodeURIComponent(next.id)}`);
    setProposal(0);
  }

  function questions(e: React.FormEvent) {
    e.preventDefault();
    if (twistText.length < 4) return setError((de ? "Schreib kurz deinen Dreh oder hol dir einen Vorschlag." : "Describe your twist or try a suggestion."));
    setError(null);
    if (asks) return void start();
    ask.start(twistText, { universe: mechanic!.universe_id, loop: mechanic!.core_loop });
  }
  async function start() {
    if (busy) return;
    // Working title: a known world, else the twist's setting, else the game type.
    const world = WORLD_NAMES.find(([re]) => re.test(twistText))?.[1];
    const place = twistText.match(/(?:im|in einem|in einer|auf dem|auf der)\s+([A-ZÄÖÜ][\wÄÖÜäöüß-]+)/)?.[1];
    if (!(await begin({ title: world ? `${kind}: ${world}` : place ? `${kind}: ${place}` : kind, text: ask.active ? ask.text : twistText, mechanic: mechanic!.id }))) return;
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
  return (
    <div ref={panel} className="scroll-mt-20">
      <Stage
        mood={mood}
        progress={progress}
        original={icon}
        twist={Math.min(1, twistText.length / 45)}
        title={run ? run.title : ask.active ? (de ? "Noch ein paar Fragen" : "A few quick questions") : <label htmlFor="twist">{de ? "Was ist dein Dreh?" : "What’s your twist?"}</label>}
        lead={fresh && (de ? "Ein Satz reicht: wo es spielt und was anders läuft." : "One sentence is enough: where it takes place and what’s different.")}
        above={
          fresh && (
            <div className="flex items-center gap-2 text-white sm:gap-4">
              <Turn back label={de ? "Voriger Trend" : "Previous trend"} onClick={() => turn(-1)} />
              <div className="w-[230px] text-[15px] leading-snug sm:w-[300px]" aria-live="polite">
                <p className="truncate font-semibold">{name}</p>
                <p className="text-white/85 tabular-nums">
                  {src && (de ? `${formatNumber(src.playing)} spielen gerade` : `${formatNumber(src.playing)} playing now`)}
                  <Link href={de ? "/de/dashboard/trends" : "/en/dashboard/trends"} className="ml-3 rounded-[4px] font-semibold text-white underline decoration-white/50 decoration-2 underline-offset-4 hover:decoration-white">
                    {de ? "Alle" : "All"}
                  </Link>
                </p>
              </div>
              <Turn label={de ? "Nächster Trend" : "Next trend"} onClick={() => turn(1)} />
            </div>
          )
        }
      >
        {run ? (
          <div className="grid gap-12">
            {talking && <TalkPanel key={run.id} build={follow.build} />}
            <BuildPanel key={"build" + run.id} run={run} follow={follow} onReset={() => (setProgress(0), reset())} onProgress={setProgress} />
          </div>
        ) : ask.active ? (
          <Interview on={ask} busy={busy} refused={refused} onBuild={start} />
        ) : (
          <form onSubmit={questions} noValidate>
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
            focusHint={de ? "Wo spielt es, was läuft anders?" : "Where does it take place? What’s different?"}
            rows={2}
            side={
              <button type="button" onClick={propose} className="rounded-[4px] py-2 text-[15px] font-semibold text-muted hover:text-fg">
                {proposal === 0 ? (de ? "Gib mir eine Idee" : "Give me an idea") : de ? "Noch eine Idee" : "Another idea"}
              </button>
            }
            bar={
              <Button type="submit" size="lg" disabled={busy}>
                {de ? "Weiter" : "Next"}
              </Button>
            }
          />
          {(error || refused) && (
            <p role="alert" className="mt-3 text-center text-[15px] font-semibold text-danger">
              {error ?? refused}
            </p>
          )}
          </form>
        )}
        {fresh && (
          <details className="mt-5 text-center text-[15px] leading-relaxed text-muted">
            <summary className="mx-auto w-fit cursor-pointer list-none rounded-[4px] font-semibold text-fg-2 hover:text-fg">{de ? "Was bleibt, was wird neu?" : "What stays, what’s new?"}</summary>
            <p className="mx-auto mt-3 max-w-[60ch]">
              {de ? "Das bleibt: " : "What stays: "}
              {asSentence(mechanic.core_loop)}
            </p>
            <p className="mx-auto mt-2 max-w-[60ch]">
              {de ? "Das wird neu: Name, Welt, Figuren, Items, Preise und Code. Vor dem Veröffentlichen prüft Risebrick, ob es dem Vorbild zu ähnlich ist." : "What’s new: name, world, characters, items, prices and code. Before publishing, Risebrick checks that it isn’t too close to the original."}
            </p>
          </details>
        )}
        {!run && budget && <BuildBudget {...budget} />}
      </Stage>
    </div>
  );
}

/** "Catch → sell → upgrade" reads as "Catch, sell, upgrade." */
const asSentence = (loop: string) => loop.replace(/\s*→\s*/g, ", ").replace(/([^.!?])$/, "$1.");

function Turn({ back = false, label, onClick }: { back?: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid size-11 shrink-0 place-items-center rounded-[10px] text-fg-2 transition-[color,transform] duration-150 hover:text-accent active:scale-90">
      <svg viewBox="0 0 24 24" className={back ? "size-7 rotate-180" : "size-7"} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" aria-hidden>
        <path d="m9 5 7 7-7 7" />
      </svg>
    </button>
  );
}
