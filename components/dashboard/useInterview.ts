"use client";

import { useRef, useState } from "react";
import { look } from "@/app/[lang]/dashboard/actions";
import { interview, withAnswers, type Answers, type Context, type Question } from "@/engine/src/interview";
import type { Looked } from "@/lib/backend/look";
import { useLanguage } from "@/lib/use-language";

/**
 * The questions Risebrick asks before it builds. They come from the idea and,
 * once the page answered, from real games of the same kind. The next question
 * is worked out after every answer, because an answer can settle or open one.
 */
export function useInterview() {
  const language = useLanguage() === "de" ? "de" : "en";
  /** The idea the questions belong to. Null before they start. */
  const [idea, setIdea] = useState<string | null>(null);
  /** What the reference does. Read for the questions, not part of the wish. */
  const [basis, setBasis] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  /** Questions that were shown, in order. */
  const [trail, setTrail] = useState<Question[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [seen, setSeen] = useState<Looked | null>(null);
  const [looking, setLooking] = useState(false);
  const round = useRef(0);

  const context: Context = seen?.context ?? {};
  const full = idea === null ? "" : withAnswers(basis + idea, answers, language, context);
  const text = full.slice(basis.length);
  const open = idea === null ? [] : interview(full, language, context).filter((q) => !trail.some((t) => t.id === q.id));
  const current = editing ? trail.find((q) => q.id === editing) : open[0];

  function start(next: string, from?: { universe: number; loop: string }) {
    const mine = ++round.current;
    setIdea(next.trim());
    setBasis(from ? from.loop.trim() + "\n" : "");
    setAnswers({});
    setTrail([]);
    setEditing(null);
    setSeen(null);
    setLooking(true);
    look({ idea: next, universe: from?.universe })
      .catch(() => null)
      .then((found) => {
        if (mine !== round.current) return;
        setSeen(found);
        setLooking(false);
      });
  }
  /** No picks and no own words means: decide for me. */
  function answer(q: Question, picks: string[], own = "") {
    setAnswers((a) => ({ ...a, [q.id]: { picks, own } }));
    setTrail((t) => (t.some((x) => x.id === q.id) ? t : [...t, q]));
    setEditing(null);
  }
  const back = () => {
    const at = editing ? trail.findIndex((q) => q.id === editing) : trail.length;
    if (at > 0) setEditing(trail[at - 1].id);
    else stop();
  };
  const stop = () => {
    round.current++;
    setIdea(null);
  };
  return {
    active: idea !== null,
    done: idea !== null && !current,
    /** What gets built. */
    text,
    current,
    at: editing ? trail.findIndex((q) => q.id === editing) : trail.length,
    count: trail.length + open.length,
    trail,
    answers,
    looked: seen,
    looking,
    start,
    answer,
    back,
    stop,
    edit: setEditing,
  };
}
export type Interviewing = Omit<ReturnType<typeof useInterview>, "start" | "stop" | "text" | "active"> & {
  /** What an answer changes, in one sentence. */
  effect?: (q: Question) => string | undefined;
  /** False at the very first question of a running build. */
  canBack?: boolean;
};
