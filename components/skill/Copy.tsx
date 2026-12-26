"use client";

import { useState } from "react";
import s from "./skill.module.css";

/** Copies the one sentence to type. */
export function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={s.copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {}
      }}
    >
      <span aria-live="polite">{done ? "Copied" : `Copy “${text}”`}</span>
    </button>
  );
}
