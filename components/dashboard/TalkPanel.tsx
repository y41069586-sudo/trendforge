"use client";

import { useState, type ReactNode } from "react";
import { answerBuild } from "@/app/[lang]/dashboard/actions";
import { IconGamepad, IconPencil, IconPlay } from "@/components/ui/icons";
import { Button } from "@/components/ui/Button";
import type { Answers, Question, Round } from "@/engine/src/interview";
import type { Build, TalkAnswer } from "@/lib/types";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { Interview } from "./Interview";
import { PANEL } from "./stage/Stage";
import type { Interviewing } from "./useInterview";

/**
 * What Risebrick asks while the build waits. Only what the idea leaves open, so
 * whoever described everything gets no question. Then a few sentences about the
 * game, with everything we decided on our own marked as ours: each of it can be
 * refused, or put right in the customer's own words.
 */
export function TalkPanel({ build }: { build: Build | null }) {
  const de = useLanguage() === "de";
  const talk = build?.talk;
  // The answer is on its way until the next poll no longer shows this round.
  const [sent, setSent] = useState(0);
  const [failed, setFailed] = useState(false);
  if (build && talk && talk.round > sent) {
    const send = async (answer: TalkAnswer) => {
      setFailed(false);
      try {
        if (!(await answerBuild(build.id, talk.round, answer))) { setFailed(true); return; }
        setSent(talk.round);
      } catch {
        setFailed(true);
      }
    };
    const refused = failed ? (de ? "Keine Verbindung. Versuch es gleich noch einmal." : "No connection. Please try again in a moment.") : null;
    return talk.sentences ? <Outline key={talk.round} talk={talk} refused={refused} onSend={send} /> : <Questions key={talk.round} talk={talk} refused={refused} onSend={send} />;
  }
  const over = build && build.status !== "queued" && build.status !== "running";
  return (
    <section className={PANEL} aria-live="polite">
      <h2 className="text-display text-[2rem] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-white sm:text-[2.6rem]">
        {over ? (de ? "Alles gefragt, der Bau ist zu Ende" : "All asked, the build is over") : sent ? (de ? "Danke, Risebrick denkt weiter" : "Thanks, Risebrick is thinking it through") : de ? "Risebrick liest deine Idee" : "Risebrick is reading your idea"}
      </h2>
      <p className="mt-3 max-w-[34rem] text-[16px] leading-relaxed text-fg-2">
        {over
          ? de
            ? "Was dabei herauskam, steht beim Bau. Unter Meine Spiele kannst du es später ändern lassen."
            : "The result is shown with the build. You can have it changed later under My games."
          : sent
          ? de
            ? "Wenn noch etwas offen ist oder du etwas bestätigen kannst, steht es hier."
            : "If anything is still open, or there is something for you to confirm, it will show up here."
          : de
            ? "Fehlt noch etwas Wichtiges, kommen gleich Fragen, die nur zu deiner Idee passen. Sonst liest du hier als Nächstes, was daraus wird."
            : "If something important is missing, you get questions that only fit your idea. Otherwise the next thing here is what it will become."}
      </p>
    </section>
  );
}

type Sending = { talk: Round; refused: string | null; onSend: (answer: TalkAnswer) => Promise<void> };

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

function Questions({ talk, refused, onSend }: Sending) {
  const de = useLanguage() === "de";
  const on = useRound(talk, false);
  const [busy, setBusy] = useState(false);
  const send = () => {
    setBusy(true);
    void onSend({ answers: on.answers }).finally(() => setBusy(false));
  };
  return (
    <div>
      <Interview
        on={on}
        busy={busy}
        refused={refused}
        onBuild={send}
        ends={{ skip: de ? "Rest überspringen" : "Skip remaining", title: de ? "Deine Auswahl" : "Your picks", button: de ? "Weiter" : "Next" }}
      />
      <Waiting minutes={talk.minutes} />
    </div>
  );
}

function Outline({ talk, refused, onSend }: Sending) {
  const de = useLanguage() === "de";
  const on = useRound(talk, true);
  const [turned, setTurned] = useState<Record<string, "more" | "less">>({});
  const [editing, setEditing] = useState(false);
  const [points, setPoints] = useState<Record<string, "yes" | "no">>({});
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);
  const other = Object.values(points).includes("no") || Object.keys(turned).length > 0 || say.trim() !== "";
  const send = (more: TalkAnswer = {}) => {
    setBusy(true);
    void onSend({ answers: on.answers, ...more }).finally(() => setBusy(false));
  };
  if (editing)
    return (
      <Interview on={on} busy={busy} refused={refused} onBuild={() => send()} ends={{ skip: "", title: de ? "Was soll anders sein?" : "What should be different?", button: de ? "Neu beschreiben" : "Describe again" }} />
    );
  return (
    <div>
      <section className={PANEL} aria-live="polite">
        <div>
          <h2 className="text-display text-[2rem] leading-tight font-extrabold tracking-[-0.03em] text-white sm:text-[2.4rem]">{de ? "Dein Spielplan" : "Your game plan"}</h2>
          <div className="mt-5 rounded-2xl border border-white/10 bg-linear-to-br from-accent/[0.07] to-white/[0.015] p-5">
            <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-fg-2"><IconGamepad className="size-5 text-accent" />{de ? "Spielidee" : "Game concept"}</div>
            <p className="text-[18px] leading-relaxed font-medium text-fg">{talk.sentences![0]}</p>
            {talk.sentences!.length > 1 && <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold text-fg-2 hover:text-fg">{de ? "Ganzen Ablauf lesen" : "Read the full story"}</summary>
              {talk.sentences!.slice(1).map((s, i) => <p key={i} className="mt-3 leading-relaxed text-fg-2">{s}</p>)}
            </details>}
          </div>
          <details className="mt-4 rounded-xl border border-white/10 px-4 open:pb-4">
            <summary className="flex min-h-14 cursor-pointer items-center gap-2 font-semibold text-fg"><IconPencil />{de ? "Spiel anpassen" : "Customize game"} <span className="ml-1 text-sm font-normal text-muted">{de ? "(optional)" : "(optional)"}</span></summary>
          {talk.questions.length > 0 && (
            <Button type="button" variant="ghost" className="mt-3 -ml-3" onClick={() => setEditing(true)}>
              {de ? "Antworten ändern" : "Change my answers"}
            </Button>
          )}

          {talk.points?.length ? (
            <>
              <h3 className="text-display mt-9 text-[1.3rem] font-black text-fg">{de ? "Vorschläge" : "Suggestions"}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{de ? "Ändere nur, was dir nicht passt." : "Only change what you want to."}</p>
              <ul className="mt-2 divide-y divide-white/[0.09] border-y border-white/[0.09]">
                {talk.points.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 py-3">
                    <div className="min-w-0 flex-1 basis-[240px]">
                      <p className="text-[15px] leading-snug font-semibold text-fg">{p.what}</p>
                      <details className="mt-1 text-sm text-muted"><summary className="cursor-pointer">{de ? "Warum?" : "Why?"}</summary>{p.because}</details>
                    </div>
                    <span role="group" aria-label={p.what} className="flex gap-2">
                      {(["no", "yes"] as const).map((w) => (
                        <Key key={w} on={points[p.id] === w} onClick={() => setPoints(({ [p.id]: before, ...rest }) => (before === w ? rest : { ...rest, [p.id]: w }))}>
                          {w === "yes" ? (de ? "Behalten" : "Keep") : de ? "Ändern" : "Change"}
                        </Key>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {talk.dials?.length ? <h3 className="text-display mt-9 text-[1.3rem] font-black text-fg">{de ? "Mehr oder weniger davon?" : "More or less of this?"}</h3> : null}
          <ul className={cn("mt-2 divide-y divide-white/[0.09]", !!talk.dials?.length && "border-y border-white/[0.09]")}>
            {talk.dials?.map((d) => {
              const way = turned[d.id];
              return (
                <li key={d.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                    <span className="text-[15px] font-semibold text-fg">{d.label}</span>
                    <span role="group" aria-label={d.label} className="flex gap-2">
                      {(["less", "more"] as const).map((w) => (
                        <Key key={w} on={way === w} onClick={() => setTurned(({ [d.id]: before, ...rest }) => (before === w ? rest : { ...rest, [d.id]: w }))}>
                          {w === "more" ? (de ? "Mehr" : "More") : de ? "Weniger" : "Less"}
                        </Key>
                      ))}
                    </span>
                  </div>
                  {way && <p className="mt-2 text-[14px] leading-relaxed text-muted">{d[way]}</p>}
                </li>
              );
            })}
          </ul>
          {talk.points && (
            <>
              <label htmlFor="say" className="mt-9 block text-[15px] font-semibold text-fg">
                {de ? "Stimmt noch etwas nicht?" : "Is anything else off?"}
              </label>
              <textarea id="say" rows={2} maxLength={2000} value={say} onChange={(e) => setSay(e.target.value)} placeholder={de ? "Sag es in deinen Worten" : "Say it in your own words"} className="input-game mt-2 w-full resize-y px-4 py-3 text-[16px] leading-relaxed text-fg placeholder:text-subtle" />
            </>
          )}
          </details>
          <Button type="button" size="lg" disabled={busy} className="mt-5 w-full" onClick={() => send({ turned, points, say: say.trim() || undefined })}>
            <IconPlay /> {other && talk.points ? (de ? "Neu denken" : "Rethink it") : de ? "Passt, so bauen" : "Yes, build this"}
          </Button>
        </div>
        {refused && (
          <p role="alert" className="mt-4 text-[15px] font-semibold text-danger">
            {refused}
          </p>
        )}
      </section>
      <Waiting minutes={talk.minutes} />
    </div>
  );
}

/** One of two keys. Pressing it again takes the choice back. */
function Key({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("min-h-11 min-w-[88px] rounded-[10px] px-4 text-[15px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.97]", on ? "bg-accent/10 text-accent ring-1 ring-accent/50" : "bg-white/[0.07] text-fg hover:bg-white/[0.12]")}
    >
      {children}
    </button>
  );
}

function Waiting({ minutes }: { minutes: number }) {
  const de = useLanguage() === "de";
  return <p className="mt-6 text-[14px] leading-relaxed text-muted">{de ? `Nach ${minutes} Min. ohne Antwort entscheidet Risebrick.` : `Risebrick decides after ${minutes} min without a reply.`}</p>;
}
