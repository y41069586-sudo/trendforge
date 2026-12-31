"use client";

import { useEffect, useRef, useState } from "react";
import { BlockPile, type P3 } from "@/components/blocks/iso";
import { Button } from "@/components/ui/Button";
import { IconCheck, IconUsers } from "@/components/ui/icons";
import type { Question } from "@/engine/src/interview";
import { useLanguage } from "@/lib/use-language";
import { cn, formatNumber as formatNumberByLanguage } from "@/lib/utils";
import type { Interviewing } from "./useInterview";

/** Worlds and moods are easier to pick by colour. */
const COLORS: Record<string, string> = {
  "world/candy": "#ff8ac4",
  "world/island": "#ffd27a",
  "world/space": "#8f86ff",
  "world/snow": "#cfeaff",
  "world/magic": "#b06cff",
  "world/lava": "#ff6a3d",
  "world/city": "#35e0ff",
  "world/farm": "#8fd14f",
  "mood/fun": "#ffc24d",
  "mood/calm": "#8ecfa8",
  "mood/fast": "#ff5c6c",
  "mood/dark": "#5b6070",
  "mood/future": "#3df2c9",
  "mood/old": "#b98a5a",
};
const PILE: P3[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** Other words for the end of the questions. */
interface Ends {
  /** Empty when there is nothing to skip. */
  skip: string;
  title: string;
  button: string;
}

/** One question at a time, then a summary. Every answer changes the game. */
export function Interview({ on, idea, busy, refused, onBuild, ends }: { on: Interviewing; idea: string; busy: boolean; refused: string | null; onBuild: () => void; ends?: Ends }) {
  const de = useLanguage() === "de";
  const head = useRef<HTMLHeadingElement>(null);
  const key = on.current?.id ?? "done";
  const last = on.trail[on.at - 1];
  const changed = last && on.effect?.(last);
  // Keyboard and screen reader follow to the next question.
  useEffect(() => head.current?.focus({ preventScroll: true }), [key]);

  return (
    <section className="card-game !rounded-[20px]" aria-live="polite">
      <div className="flex items-center gap-4 border-b border-white/[0.07] px-5 py-3.5 sm:px-6">
        <div className="flex flex-1 items-center gap-1" role="img" aria-label={de ? `${on.at} von ${on.count} Fragen beantwortet` : `${on.at} of ${on.count} questions answered`}>
          {Array.from({ length: on.count }, (_, i) => (
            <span key={i} className={cn("h-2.5 max-w-9 flex-1 rounded-[3px] transition-colors duration-300", i < on.at || on.done ? "bg-accent shadow-[0_2px_0_#3f8a12]" : i === on.at ? "bg-white/45" : "bg-white/10")} />
          ))}
        </div>
        {!on.done && ends?.skip !== "" && (
          <button type="button" onClick={onBuild} disabled={busy} className="shrink-0 text-[13.5px] font-semibold text-muted hover:text-fg">
            {ends?.skip ?? (de ? "Direkt bauen" : "Build right away")}
          </button>
        )}
      </div>

      <div className="px-5 pt-5 pb-6 sm:px-6">
        <p className="line-clamp-2 text-[14px] leading-relaxed text-muted">{idea}</p>
        {on.current && changed && (
          <p className="mt-2 text-[14px] leading-relaxed font-semibold text-fg-2">
            {de ? "Damit ändert sich: " : "That changes: "}
            {changed}
          </p>
        )}
        <div key={key} className="ask-in mt-4">
          <h2 ref={head} tabIndex={-1} className="text-display text-[1.45rem] leading-tight font-black text-fg outline-none sm:text-[1.6rem]">
            {on.current ? on.current.ask : (ends?.title ?? (de ? "Alles klar, das bauen wir" : "Got it, this is what we build"))}
          </h2>
          {on.current ? <Ask key={key} on={on} q={on.current} /> : <Summary on={on} busy={busy} onBuild={onBuild} button={ends?.button ?? (de ? "Spiel bauen" : "Build game")} />}
        </div>
      </div>
      {refused && (
        <p role="alert" className="border-t border-white/[0.07] px-5 py-4 text-[14px] font-semibold text-danger sm:px-6">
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
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{q.why}</p>
      <div role="group" aria-label={q.ask} className={cn("mt-5 grid gap-2.5 sm:grid-cols-2", q.id === "world" && "grid-cols-2")}>
        {q.options.map((o) => {
          const active = picks.includes(o.id);
          const color = COLORS[`${q.id}/${o.id}`];
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={active}
              onClick={() => pick(o.id)}
              className={cn(
                "flex min-h-[58px] items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-left sm:px-4",
                active ? "btn-game bg-[linear-gradient(180deg,#b9ff70,#9cf242)] text-[#0a1404]" : "btn-game-dark border-[1.5px] border-white/12 bg-[linear-gradient(180deg,#22272e,#191d23)] text-fg hover:border-white/25",
              )}
            >
              {color && (
                <span className="flex h-9 w-9 shrink-0 items-end justify-center">
                  <BlockPile cubes={PILE} color={color} size={36} maxHeight={34} />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="text-display block text-[15px] leading-snug font-bold">{o.label}</span>
                {o.hits && games > 0 ? (
                  <span className={cn("mt-0.5 block text-[12.5px]", active ? "text-[#274008]" : "text-accent")}>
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
      <label htmlFor={"own-" + q.id} className="mt-5 block text-[14px] font-semibold text-fg-2">
        {de ? "Oder in deinen Worten" : "Or in your own words"}
      </label>
      <input id={"own-" + q.id} value={own} maxLength={600} onChange={(e) => setOwn(e.target.value)} placeholder={q.own} autoComplete="off" className="input-game mt-2 h-12 w-full px-4 text-[16px] text-fg placeholder:text-subtle" />
      <div className="mt-5 flex items-center gap-3">
        {on.canBack !== false && (
          <Button type="button" variant="secondary" onClick={on.back}>
            {de ? "Zurück" : "Back"}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={() => on.answer(q, [])}>
          {de ? "Entscheide du" : "You decide"}
        </Button>
        <Button type="submit" disabled={!own.trim() && !(q.many && picks.length)} className="ml-auto min-w-[104px]">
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
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{de ? "Tippe auf eine Zeile, wenn du etwas ändern willst." : "Tap a line to change it."}</p>
      <ul className="mt-4 divide-y divide-white/[0.07] border-y border-white/[0.07]">
        {on.trail.map((q) => {
          const a = on.answers[q.id];
          const said = [...q.options.filter((o) => a?.picks?.includes(o.id)).map((o) => o.label), a?.own?.trim()].filter(Boolean).join(", ");
          return (
            <li key={q.id}>
              <button type="button" onClick={() => on.edit(q.id)} className="group grid w-full gap-0.5 py-2.5 text-left sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-4">
                <span className="text-[14px] text-muted">{q.ask}</span>
                <span className={cn("text-[15px] font-semibold group-hover:text-accent", said ? "text-fg" : "text-subtle")}>{said || (de ? "Risebrick entscheidet" : "Risebrick decides")}</span>
                {said && on.effect?.(q) && <span className="text-[13.5px] leading-relaxed text-muted sm:col-start-2">{on.effect(q)}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex items-center gap-3">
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
  const locale = useLanguage();
  const de = locale === "de";
  const formatNumber = formatNumberByLanguage[locale];
  const games = on.looked?.games ?? [];
  if (!on.looking && !games.length) return null;
  return (
    <div className="border-t border-white/[0.07] px-5 py-4 sm:px-6">
      <p className="text-[13px] text-muted">
        {on.looking ? (de ? "Risebrick sieht sich passende Spiele auf Roblox an." : "Risebrick is looking at matching games on Roblox.") : on.looked?.reference ? (de ? "Dein Vorbild, auf Roblox angesehen" : "Your reference, studied on Roblox") : de ? "Gespielte Spiele dieser Art, die Risebrick angesehen hat" : "Popular games of this kind that Risebrick has studied"}
      </p>
      <ul className="mt-1.5 grid gap-1">
        {games.map((g) => (
          <li key={g.url} className="flex items-center justify-between gap-4 text-[14px]">
            <a href={g.url} target="_blank" rel="noreferrer" className="min-w-0 truncate font-semibold text-fg-2 underline-offset-4 hover:text-fg hover:underline">
              {g.name}
            </a>
            <span className="flex shrink-0 items-center gap-1.5 text-muted tabular-nums">
              <IconUsers className="size-3.5" />
              {formatNumber(g.playing)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
