"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/use-language";
import s from "./skill.module.css";

/** The one sentence to type, with a copy button. */
export function Copy({ text }: { text: string }) {
  const de = useLanguage() === "de";
  const [done, setDone] = useState(false);
  return (
    <div className={s.copy}>
      <span>{text}</span>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          } catch {}
        }}
      >
        <span aria-live="polite">{done ? (de ? "Kopiert" : "Copied") : de ? "Kopieren" : "Copy"}</span>
      </button>
    </div>
  );
}
