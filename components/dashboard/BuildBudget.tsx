"use client";

import { useLanguage } from "@/lib/use-language";
import type { Credits } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

/** The most a build may cost. Stands above every way to start one, so nobody pays without having said a number. */
export function BuildBudget({ credits: c, change, value, onChange }: { credits: Credits; change: boolean; value: string; onChange: (v: string) => void }) {
  const locale = useLanguage();
  const de = locale === "de";
  const count = formatNumber[locale];
  const usual = change ? c.usual.change : c.usual.build;
  return (
    <section className="tile-dark mb-7 !rounded-[16px] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <label htmlFor="budget" className="text-display text-[1.05rem] font-black text-fg">
          {de ? "So viele Credits darf der Bau höchstens nutzen" : "The most credits this build may use"}
        </label>
        <input
          id="budget"
          type="number"
          inputMode="numeric"
          min={c.least}
          max={Math.min(c.most, c.available)}
          step={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby="budget-more"
          className="input-game w-[132px] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none px-3.5 py-2 text-right text-[16px] font-semibold text-fg tabular-nums"
        />
      </div>
      <p id="budget-more" className="mt-2.5 text-[13.5px] leading-relaxed text-muted">
        {de ? `Frei sind ${count(c.available)}. Mindestens ${count(c.least)}. ` : `${count(c.available)} available. At least ${count(c.least)}. `}
        {usual
          ? de
            ? `Die letzten ${count(usual.builds)} fertigen ${change ? "Änderungen" : "Spiele"} brauchten meist um ${count(usual.typical)}, neun von zehn höchstens ${count(usual.high)}. `
            : `The last ${count(usual.builds)} finished ${change ? "changes" : "games"} mostly took about ${count(usual.typical)}, nine out of ten at most ${count(usual.high)}. `
          : de
            ? "Wie viel ein Bau braucht, können wir noch nicht sagen, dafür fehlen Messungen. "
            : "We can’t say yet how much a build takes because we haven’t measured enough of them. "}
        {de ? "Reicht es nicht, hält der Bau an, alles bleibt gespeichert und du kannst weiterbauen." : "If it isn’t enough, the build stops, everything is saved and you can go on later."}
      </p>
    </section>
  );
}
