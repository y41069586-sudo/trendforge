"use client";

import { useState } from "react";
import { answerBuild } from "@/app/[lang]/dashboard/actions";
import { Button } from "@/components/ui/Button";
import type { Answers, Question } from "@/engine/src/interview";
import type { Round } from "@/engine/src/talk";
import type { Build } from "@/lib/types";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { Interview } from "./Interview";
import type { Interviewing } from "./useInterview";

/**
 * What Risebrick asks after it has read real games of this kind. The build
 * waits meanwhile. First the questions, then five sentences about the game
 * with things there can be more or less of.
 */
export function TalkPanel({ build, idea }: { build: Build | null; idea: string }) {
  const de = useLanguage() === "de";
  const talk = build?.talk;
  // The answer is on its way until the next poll no longer shows this round.
  const [sent, setSent] = useState(0);
  const [failed, setFailed] = useState(false);
  if (build && talk && talk.round > sent) {
    const send = async (answers: Answers, turned: Record<string, "more" | "less"> = {}) => {
      setFailed(false);
      try {
        await answerBuild(build.id, talk.round, { answers, turned });
        setSent(talk.round);
      } catch {
        setFailed(true);
      }
    };
    const refused = failed ? (de ? "Keine Verbindung. Versuch es gleich noch einmal." : "No connection. Please try again in a moment.") : null;
    return talk.sentences ? <Outline key={talk.round} talk={talk} idea={idea} refused={refused} onSend={send} /> : <Questions key={talk.round} talk={talk} idea={idea} refused={refused} onSend={send} />;
  }
  return (
    <section className="card-game !rounded-[20px] px-5 py-6 sm:px-6" aria-live="polite">
      <p className="line-clamp-2 text-[14px] leading-relaxed text-muted">{idea}</p>
      <h2 className="text-display mt-4 text-[1.45rem] leading-tight font-black text-fg sm:text-[1.6rem]">
        {sent ? (de ? "Danke, jetzt wird gebaut" : "Thanks, building now") : de ? "Risebrick sieht sich echte Spiele an" : "Risebrick is looking at real games"}
      </h2>
      <p className="mt-1.5 max-w-[52ch] text-[14.5px] leading-relaxed text-muted">
        {sent
          ? de
            ? "Aus deinen Antworten entsteht zuerst der Kern des Spiels. Wenn noch etwas offen ist, steht es hier."
            : "Your answers become the core of the game first. If anything is still open, it will show up here."
          : de
            ? "Mindestens sechs Spiele dieser Art. Danach kommen ein paar Fragen, die nur zu deiner Idee passen."
            : "At least six games of this kind. After that come a few questions that only fit your idea."}
      </p>
    </section>
  );
}

type Sending = { talk: Round; idea: string; refused: string | null; onSend: (answers: Answers, turned?: Record<string, "more" | "less">) => Promise<void> };

/** Same steps as the questions before a build, only that these come from the engine. */
function useRound(talk: Round, answered: boolean): Interviewing & { answers: Answers } {
  const { questions } = talk;
  const [answers, setAnswers] = useState<Answers>(talk.answers);
  const [at, setAt] = useState(answered ? questions.length : 0);
  const [editing, setEditing] = useState<string | null>(null);
  const current = editing ? questions.find((q) => q.id === editing) : questions[at];
  const place = editing ? questions.findIndex((q) => q.id === editing) : at;
  return {
    done: !current,
    current,
    at: place,
    count: questions.length,
    trail: questions.slice(0, at),
    answers,
    looked: null,
    looking: false,
    canBack: place > 0,
    answer(q: Question, picks: string[], own = "") {
      setAnswers((a) => ({ ...a, [q.id]: { picks, own } }));
      if (!editing) setAt((n) => n + 1);
      setEditing(null);
    },
    back: () => (editing ? setEditing(null) : setAt((n) => Math.max(0, n - 1))),
    edit: setEditing,
    effect: (q) => {
      const a = answers[q.id];
      return a?.own?.trim() ? undefined : questions.find((x) => x.id === q.id)?.changed[a?.picks?.[0] ?? ""];
    },
  };
}

function Questions({ talk, idea, refused, onSend }: Sending) {
  const de = useLanguage() === "de";
  const on = useRound(talk, false);
  const [busy, setBusy] = useState(false);
  const send = () => {
    setBusy(true);
    void onSend(on.answers).finally(() => setBusy(false));
  };
  return (
    <div>
      <Interview
        on={on}
        idea={idea}
        busy={busy}
        refused={refused}
        onBuild={send}
        ends={{ skip: de ? "Rest entscheidest du" : "You decide the rest", title: de ? "Das hast du entschieden" : "This is what you decided", button: de ? "Weiter" : "Next" }}
      />
      <Waiting minutes={talk.minutes} />
    </div>
  );
}

function Outline({ talk, idea, refused, onSend }: Sending) {
  const de = useLanguage() === "de";
  const on = useRound(talk, true);
  const [turned, setTurned] = useState<Record<string, "more" | "less">>({});
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const send = (answers: Answers, dials = {}) => {
    setBusy(true);
    void onSend(answers, dials).finally(() => setBusy(false));
  };
  if (editing)
    return (
      <Interview on={on} idea={idea} busy={busy} refused={refused} onBuild={() => send(on.answers)} ends={{ skip: "", title: de ? "Was soll anders sein?" : "What should be different?", button: de ? "Neu beschreiben" : "Describe again" }} />
    );
  return (
    <div>
      <section className="card-game !rounded-[20px]" aria-live="polite">
        <div className="px-5 pt-5 pb-6 sm:px-6">
          <p className="line-clamp-2 text-[14px] leading-relaxed text-muted">{idea}</p>
          <h2 className="text-display mt-4 text-[1.45rem] leading-tight font-black text-fg sm:text-[1.6rem]">{de ? "Das wird dein Spiel" : "This will be your game"}</h2>
          <div className="mt-3 grid max-w-[62ch] gap-2.5 text-[15.5px] leading-relaxed text-fg-2">
            {talk.sentences!.map((s) => (
              <p key={s}>{s}</p>
            ))}
          </div>
          <Button type="button" variant="ghost" className="mt-3 -ml-3" onClick={() => setEditing(true)}>
            {de ? "Antworten ändern" : "Change my answers"}
          </Button>

          <h3 className="text-display mt-5 text-[1.1rem] font-black text-fg">{de ? "Mehr oder weniger davon?" : "More or less of this?"}</h3>
          <ul className="mt-2 divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {talk.dials!.map((d) => {
              const way = turned[d.id];
              return (
                <li key={d.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                    <span className="text-[15px] font-semibold text-fg">{d.label}</span>
                    <span role="group" aria-label={d.label} className="flex gap-2">
                      {(["less", "more"] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          aria-pressed={way === w}
                          onClick={() => setTurned(({ [d.id]: before, ...rest }) => (before === w ? rest : { ...rest, [d.id]: w }))}
                          className={cn("text-display min-h-11 min-w-[92px] rounded-[12px] px-3.5 text-[14px] font-bold", way === w ? "btn-game bg-[linear-gradient(180deg,#b9ff70,#9cf242)] text-[#0a1404]" : "btn-game-dark border-[1.5px] border-white/12 bg-[linear-gradient(180deg,#22272e,#191d23)] text-fg hover:border-white/25")}
                        >
                          {w === "more" ? (de ? "Mehr" : "More") : de ? "Weniger" : "Less"}
                        </button>
                      ))}
                    </span>
                  </div>
                  {way && <p className="mt-2 text-[14px] leading-relaxed text-muted">{d[way]}</p>}
                </li>
              );
            })}
          </ul>
          <Button type="button" size="lg" disabled={busy} className="mt-5 ml-auto flex" onClick={() => send(on.answers, turned)}>
            {de ? "Passt, so bauen" : "Yes, build this"}
          </Button>
        </div>
        {refused && (
          <p role="alert" className="border-t border-white/[0.07] px-5 py-4 text-[14px] font-semibold text-danger sm:px-6">
            {refused}
          </p>
        )}
      </section>
      <Waiting minutes={talk.minutes} />
    </div>
  );
}

function Waiting({ minutes }: { minutes: number }) {
  const de = useLanguage() === "de";
  return <p className="mt-3.5 text-[13px] leading-relaxed text-subtle">{de ? `Der Bau wartet auf dich. Nach ${minutes} Minuten ohne Antwort entscheidet Risebrick selbst. Du findest die Fragen auch unter Meine Spiele.` : `The build is waiting for you. After ${minutes} minutes without an answer, Risebrick decides on its own. You’ll also find the questions under My games.`}</p>;
}
