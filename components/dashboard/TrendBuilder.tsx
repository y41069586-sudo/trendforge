"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useBuildRun } from "@/components/dashboard/useBuildRun";
import { TalkPanel } from "@/components/dashboard/TalkPanel";
import { BuildBudget } from "@/components/dashboard/BuildBudget";
import { BuildPanel } from "@/components/dashboard/BuildPanel";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Interview } from "@/components/dashboard/Interview";
import { useInterview } from "@/components/dashboard/useInterview";
import { TypingField } from "@/components/dashboard/TypingField";
import { gameArt } from "@/components/dashboard/verdict";
import { Button } from "@/components/ui/Button";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconCheck, IconSparkle, IconUsers } from "@/components/ui/icons";
import type { Credits, Mechanic } from "@/lib/types";
import { cn, formatNumber as formatNumberByLanguage } from "@/lib/utils";

/** The real Roblox game a mechanic was analyzed from. */
export interface MechanicSource {
  name: string;
  genre: string;
  icon_url: string | null;
  playing: number;
  rank_now: number | null;
}

const STEPSByLanguage = localized((de) => ([
  (de ? "Mechanik übernommen" : "Mechanic selected"),
  (de ? "Eigene Welt und Items gebaut" : "Custom world and items built"),
  (de ? "Skripte geschrieben und getestet" : "Scripts written and tested"),
  (de ? "Ähnlichkeits-Check: keine Kopie" : "Similarity check passed"),
  (de ? "Icon und Thumbnails aus Screenshots" : "Icon and thumbnails from screenshots"),
  (de ? "Spiel angeschaut und geprüft" : "Game reviewed and tested"),
]));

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

/** What differs from the original, whatever the twist is. */
const ALWAYS_NEWByLanguage = localized((de) => ([
  ["Name"],
  [(de ? "Welt und Map" : "World and map")],
  [(de ? "Items, Preise und Menüs" : "Items, prices and menus")],
  [(de ? "Code, komplett neu geschrieben" : "Code written from scratch")],
  [(de ? "Icon und Thumbnails aus Screenshots deines Spiels" : "Icon and thumbnails from screenshots of your game")],
] as const));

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
  const STEPS = STEPSByLanguage[locale];
  const EXAMPLES = EXAMPLESByLanguage[locale];
  const PROPOSALS = PROPOSALSByLanguage[locale];
  const ALWAYS_NEW = ALWAYS_NEWByLanguage[locale];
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

  if (!mechanic) return <p className="text-muted">{de ? "Gerade ist kein analysierter Trend verfügbar." : "No analyzed trends are available right now."}</p>;

  const twistText = twist.trim();
  const name = src?.name ?? mechanic.mechanic_tag;

  function propose() {
    setTwist(PROPOSALS[(seedOf(mechanic!.id) + proposal) % PROPOSALS.length]);
    setProposal((p) => p + 1);
    setError(null);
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

  return (
    <>
      <BuildSteps steps={[(de ? "Trend wählen" : "Choose a trend"), (de ? "Dein Dreh" : "Your twist"), (de ? "Bauen" : "Build")]} current={run ? 2 : 1} className="mb-7" />
      <PageHeader
        title={
          <>
            {kind} {de ? "mit" : "with"} <span className="text-accent">{de ? "deinem Dreh" : "your twist"}</span>
          </>
        }
        sub={de ? "Die Mechanik, die gerade steigt, übernimmst du. Alles andere wird neu und deins." : "Keep the trending mechanic. Everything else is new and yours."}
      />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] xl:items-start">
        <div className="min-w-0">
        {budget && <BuildBudget {...budget} />}
        {asks && run?.build ? (
          <TalkPanel key={run.id} build={follow.build} idea={twistText} />
        ) : ask.active ? (
          <Interview on={ask} idea={twistText} busy={busy} refused={refused} onBuild={start} />
        ) : (
        <form onSubmit={questions} className="flex min-w-0 flex-col gap-7" noValidate>
          {/* The original, small: it is only the starting point */}
          <div className="tile-dark flex items-center gap-3.5 !rounded-[16px] p-3 pr-4">
            <GameIcon src={src?.icon_url ?? null} name={name} size={48} eager />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-muted">{de ? "Vorbild auf Roblox" : "Inspiration on Roblox"}</p>
              <p className="text-display truncate text-[17px] font-black text-fg">{name}</p>
            </div>
            {src && (
              <p className="hidden shrink-0 items-center gap-1.5 text-[14px] font-semibold text-accent tabular-nums sm:flex">
                <IconUsers className="size-3.5" />
                {formatNumber(src.playing)} {de ? "spielen gerade" : "playing now"}
              </p>
            )}
            <Link
              href={de ? "/de/dashboard/trends" : "/en/dashboard/trends"}
              className="btn-game-dark shrink-0 rounded-[10px] border-[1.5px] border-white/10 bg-[linear-gradient(180deg,#22272e,#191d23)] px-3 py-1.5 text-[13.5px] font-semibold text-fg-2 hover:text-fg"
            >
              {de ? "Wechseln" : "Change"}
            </Link>
          </div>

          {/* The twist: required, the one thing you decide */}
          <section>
            <label htmlFor="twist" className="text-display block text-[1.45rem] leading-tight font-black text-fg">
              {de ? "Was ist dein Dreh?" : "What’s your twist?"}
            </label>
            <p className="mt-1.5 mb-3.5 text-[14.5px] leading-relaxed text-muted">{de ? "Ein Satz: wo es spielt und was anders läuft." : "One sentence about the setting and what makes it different."}</p>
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
              bar={
                <>
                  <button
                    type="button"
                    onClick={propose}
                    className="btn-game-dark inline-flex h-10 items-center gap-2 rounded-[10px] border-[1.5px] border-white/10 bg-[linear-gradient(180deg,#22272e,#191d23)] px-3.5 text-[14px] font-semibold text-fg"
                  >
                    <IconSparkle className="size-4 text-accent" />
                    {proposal === 0 ? (de ? "Vorschlag" : "Suggestion") : (de ? "Noch einer" : "Another one")}
                  </button>
                  <Button type="submit" disabled={busy} className="min-w-[112px]">
                    {de ? "Weiter" : "Next"}
                  </Button>
                </>
              }
            />
            <p role={error || refused ? "alert" : undefined} className={cn("mt-2.5 text-[13.5px]", error || refused ? "font-semibold text-danger" : "text-subtle")}>
              {error ?? refused ?? (de ? "Veröffentlicht wird erst, wenn du es freigibst." : "Nothing goes live until you approve it.")}
            </p>
          </section>

          {/* What stays, what is new */}
          <section className="card-game grid overflow-hidden !rounded-[18px] sm:grid-cols-2">
            <div className="p-5 sm:p-6">
              <h2 className="text-display text-[15px] font-extrabold text-fg">{de ? "Bleibt: die Mechanik" : "What stays the same"}</h2>
              <dl className="mt-3.5 grid gap-3.5 text-[14px] leading-relaxed">
                <div>
                  <dt className="font-semibold text-fg-2">{de ? "So spielt es sich" : "How it plays"}</dt>
                  <dd className="mt-0.5 text-muted">{mechanic.core_loop}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-fg-2">{de ? "So verdient es Geld" : "How it makes money"}</dt>
                  <dd className="mt-0.5 text-muted">{mechanic.monetization}</dd>
                </div>
              </dl>
            </div>
            <div className="border-t border-white/[0.07] bg-white/[0.015] p-5 sm:border-t-0 sm:border-l sm:p-6">
              <h2 className="text-display text-[15px] font-extrabold text-fg">
                {de ? "Wird" : "Built"} <span className="text-accent">{de ? "neu" : "from scratch"}</span>
              </h2>
              <ul className="mt-3.5 grid gap-2.5 text-[14px]">
                <Row done={twistText.length >= 4} delay={0}>
                  {twistText.length >= 4 ? <span className="line-clamp-2 text-fg">{twistText}</span> : <span className="text-subtle">{de ? "Dein Dreh" : "Your twist"}</span>}
                </Row>
                {ALWAYS_NEW.slice(0, live ? -1 : undefined).map(([label], i) => (
                  <Row key={label} delay={0.12 + i * 0.08}>
                    {label}
                  </Row>
                ))}
              </ul>
            </div>
            <p className="border-t border-white/[0.07] px-5 py-3.5 text-[13px] leading-relaxed text-muted sm:col-span-2 sm:px-6">
              {de ? "Vor dem Veröffentlichen prüft Risebrick, ob Titel, Bilder oder Aufbau dem Vorbild zu ähnlich sind, und bessert nach." : "Before publishing, Risebrick checks the title, images and layout for similarities to the original and revises them if needed."}
            </p>
          </section>
        </form>
        )}
        </div>

        <div ref={panel} className="scroll-mt-20 xl:sticky xl:top-6">
          <BuildPanel
            key={run?.id ?? "idle"}
            run={run}
            follow={follow}
            steps={STEPS}
            preview={gameArt(ask.active ? ask.text : twistText)}
            idleHint={twistText ? ask.active ? (de ? "Beantworte die Fragen oder bau direkt." : "Answer the questions or build right away.") : (de ? "Drück auf Weiter." : "Press Next.") : (de ? "Schreib deinen Dreh." : "Describe your twist.")}
            summary={[
              [(de ? "Mechanik" : "Mechanic"), mechanic.mechanic_tag],
              [(de ? "Dein Dreh" : "Your twist"), twistText || null],
            ]}
            onReset={reset}
          real={live}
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
