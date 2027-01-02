"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/icons";
import type { Question } from "@/engine/src/interview";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { LINK, PANEL } from "./stage/Stage";
import type { Interviewing } from "./useInterview";

/** Other words for the end of the questions. */
interface Ends {
  /** Empty when there is nothing to skip. */
  skip: string;
  title: string;
  button: string;
}

/** One question at a time, then a summary. Every answer changes the game. */
export function Interview({ on, busy, refused, onBuild, ends }: { on: Interviewing; busy: boolean; refused: string | null; onBuild: () => void; ends?: Ends }) {
  const de = useLanguage() === "de";
  const head = useRef<HTMLHeadingElement>(null);
  const key = on.current?.id ?? "done";
  const last = on.trail[on.at - 1];
  const changed = last && on.effect?.(last);
  // Keyboard and screen reader follow to the next question.
  useEffect(() => head.current?.focus({ preventScroll: true }), [key]);

  return (
    <section className={PANEL} aria-live="polite">
      <div className="flex items-baseline justify-between gap-4 text-[15px]">
        <p className="text-muted">{on.done ? (de ? "Deine Antworten" : "Your answers") : de ? `Frage ${on.at + 1} von ${on.count}` : `Question ${on.at + 1} of ${on.count}`}</p>
        {!on.done && ends?.skip !== "" && (
          <button type="button" onClick={onBuild} disabled={busy} className={cn(LINK, "shrink-0")}>
            {ends?.skip ?? (de ? "Direkt bauen" : "Build right away")}
          </button>
        )}
      </div>

      {on.current && on.count > 0 && (
        <div aria-hidden className="mt-3 flex gap-1.5">
          {Array.from({ length: on.count }, (_, i) => <span key={i} className={cn("h-1 flex-1 rounded-full", i <= on.at ? "bg-accent" : "bg-white/10")} />)}
        </div>
      )}
      <div>
        {on.current && changed && (
          <p className="mt-2 text-[14px] leading-relaxed font-semibold text-fg-2">
            {de ? "Damit ändert sich: " : "That changes: "}
            {changed}
          </p>
        )}
        <div key={key} className="ask-in mt-5">
          <h2 ref={head} tabIndex={-1} className="text-display text-[2rem] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-white outline-none sm:text-[2.6rem]">
            {on.current ? on.current.ask : (ends?.title ?? (de ? "Alles klar, das bauen wir" : "Got it, this is what we build"))}
          </h2>
          {on.current ? <Ask key={key} on={on} q={on.current} /> : <Summary on={on} busy={busy} onBuild={onBuild} button={ends?.button ?? (de ? "Spiel bauen" : "Build game")} />}
        </div>
      </div>
      {refused && (
        <p role="alert" className="mt-4 text-[15px] font-semibold text-danger">
          {refused}
        </p>
      )}
      <Looked on={on} />
    </section>
  );
}

function Ask({ on, q }: { on: Interviewing; q: Question }) {
  const de = useLanguage() === "de";
  const before = on.answers[q.id];
  const [picks, setPicks] = useState<string[]>(before?.picks ?? []);
  const [own, setOwn] = useState(before?.own ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const games = on.looked?.games.length ?? 0;

  function pick(id: string) {
    if (!q.many) {
      setPicks([id]);
      clearTimeout(timer.current);
      // Long enough to see the key go down.
      timer.current = setTimeout(() => on.answer(q, [id]), 260);
      return;
    }
    // An answer without a wish, like "everything may stay", stands alone.
    const empty = (x: string) => !q.options.find((o) => o.id === x)?.say;
    setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : empty(id) ? [id] : [...p.filter((x) => !empty(x)), id]));
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        on.answer(q, own.trim() && !q.many ? [] : picks, own);
      }}
    >
      {q.why && <details className="mt-3 text-sm text-muted"><summary className="cursor-pointer hover:text-fg">{de ? "Warum diese Frage?" : "Why this question?"}</summary><p className="mt-2">{q.why}</p></details>}
      <div role="group" aria-label={q.ask} className={cn("mt-6 grid gap-2 sm:grid-cols-2", q.id === "world" && "grid-cols-2")}>
        {q.options.map((o) => {
          const active = picks.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={active}
              onClick={() => pick(o.id)}
              className={cn(
                "flex min-h-[60px] items-center gap-3 rounded-[12px] px-4 py-2.5 text-left transition-[background-color,color,transform] duration-150 active:scale-[0.98]",
                active ? "bg-accent/10 text-fg ring-1 ring-accent/60" : "bg-white/[0.045] text-fg ring-1 ring-white/10 hover:bg-white/[0.09]",
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] leading-snug font-semibold">{o.label}</span>
                {o.hits && games > 0 ? (
                  <span className={cn("mt-0.5 block text-[13px]", active ? "text-accent" : "text-muted")}>
                    {de ? o.hits === 1 ? "Gibt es in einem gespielten Spiel dieser Art" : `Gibt es in ${o.hits} gespielten Spielen dieser Art` : o.hits === 1 ? "In one popular game like this" : `In ${o.hits} popular games like this`}
                  </span>
                ) : null}
              </span>
              {q.many && (
                <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-[6px]", active ? "bg-[#0a1404] text-accent" : "border-2 border-white/20")}>
                  {active && <IconCheck className="size-3" />}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <details className="mt-5" open={Boolean(before?.own) || !q.options.length}>
        <summary className="cursor-pointer text-sm font-medium text-fg-2 hover:text-fg">{de ? "Eigene Antwort schreiben" : "Write my own answer"}</summary>
      <label htmlFor={"own-" + q.id} className="sr-only">
        {de ? "Oder in deinen Worten" : "Or in your own words"}
      </label>
      <input id={"own-" + q.id} value={own} maxLength={600} onChange={(e) => setOwn(e.target.value)} placeholder={q.own} autoComplete="off" className="input-game mt-2 h-[52px] w-full px-4 text-[16px] text-fg placeholder:text-subtle" />
      </details>
      <div className="mt-6 flex items-center gap-1 sm:gap-3">
        {on.canBack !== false && (
          <Button type="button" variant="secondary" onClick={on.back}>
            {de ? "Zurück" : "Back"}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={() => on.answer(q, [])}>
          {de ? "Entscheide du" : "You decide"}
        </Button>
        <Button type="submit" disabled={!own.trim() && !(q.many && picks.length)} className="ml-auto sm:min-w-[104px]">
          {de ? "Weiter" : "Next"}
        </Button>
      </div>
    </form>
  );
}

function Summary({ on, busy, onBuild, button }: { on: Interviewing; busy: boolean; onBuild: () => void; button: string }) {
  const de = useLanguage() === "de";
  return (
    <>
      <p className="mt-2.5 text-[16px] leading-relaxed text-fg-2">{de ? "Tippe auf eine Zeile, wenn du etwas ändern willst." : "Tap a line to change it."}</p>
      <ul className="mt-4 divide-y divide-white/[0.09] border-y border-white/[0.09]">
        {on.trail.map((q) => {
          const a = on.answers[q.id];
          const said = [...q.options.filter((o) => a?.picks?.includes(o.id)).map((o) => o.label), a?.own?.trim()].filter(Boolean).join(", ");
          return (
            <li key={q.id}>
              <button type="button" onClick={() => on.edit(q.id)} className="group grid w-full gap-0.5 py-3.5 text-left sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-4">
                <span className="text-[15px] text-muted">{q.ask}</span>
                <span className={cn("text-[15px] font-semibold group-hover:text-accent", said ? "text-fg" : "text-subtle")}>{said || (de ? "Risebrick entscheidet" : "Risebrick decides")}</span>
                {said && on.effect?.(q) && <span className="text-[13.5px] leading-relaxed text-muted sm:col-start-2">{on.effect(q)}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex items-center gap-1 sm:gap-3">
        <Button type="button" variant="secondary" onClick={on.back}>
          {de ? "Zurück" : "Back"}
        </Button>
        <Button type="button" size="lg" disabled={busy} onClick={onBuild} className="ml-auto">
          {button}
        </Button>
      </div>
    </>
  );
}

/** The real games that were read for this idea, with a link to each. */
function Looked({ on }: { on: Interviewing }) {
  const de = useLanguage() === "de";
  const games = on.looked?.games ?? [];
  if (!on.looking && !games.length) return null;
  return (
    <div className="mt-8">
      <p className="text-[14px] text-muted">
        {on.looking ? (de ? "Risebrick sieht sich passende Spiele auf Roblox an." : "Risebrick is looking at matching games on Roblox.") : on.looked?.reference ? (de ? "Dein Vorbild, auf Roblox angesehen" : "Your reference, studied on Roblox") : de ? "Gespielte Spiele dieser Art, die Risebrick angesehen hat" : "Popular games of this kind that Risebrick has studied"}
      </p>
      {games.length > 0 && (
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
          {games.map((g) => (
            <li key={g.url}>
              <a href={g.url} target="_blank" rel="noreferrer" className="font-semibold text-fg-2 underline decoration-white/25 decoration-2 underline-offset-[5px] hover:text-fg hover:decoration-white/60">
                {g.name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
