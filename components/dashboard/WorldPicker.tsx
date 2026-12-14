"use client";

import Image from "next/image";
import { art } from "@/lib/config";
import { cn } from "@/lib/utils";

export const WORLDS = [
  { name: "Weltraum", src: art.themeSpace },
  { name: "Unterwasser", src: art.themeOcean },
  { name: "Dschungel-Tempel", src: art.themeJungle },
] as const;
const MORE = ["Cyberpunk-Stadt", "Süßigkeiten-Fabrik", "Wikinger-Dorf", "Geisterschiff"];

/** "Deine Welt": three rendered worlds as big tiles, or type your own. */
export function WorldPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const custom = !WORLDS.some((w) => w.name === value);
  return (
    <div>
      <fieldset>
        <legend className="sr-only">Welt</legend>
        <div className="grid grid-cols-3 gap-3">
          {WORLDS.map((w) => {
            const active = value === w.name;
            return (
              <label
                key={w.name}
                className={cn(
                  "group relative cursor-pointer overflow-hidden rounded-[14px] border-2 transition-[border-color,transform,box-shadow] duration-200",
                  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                  active ? "-translate-y-1 border-accent shadow-[0_6px_0_#2c5c0f]" : "border-white/10 shadow-[0_4px_0_#050608] hover:-translate-y-0.5 hover:border-white/25",
                )}
              >
                <input type="radio" name="world" checked={active} onChange={() => onChange(w.name)} className="sr-only" />
                <span className="relative block aspect-[4/3] bg-white/[0.04]">
                  {w.src && <Image src={w.src} alt="" fill sizes="(min-width: 1280px) 200px, 30vw" className={cn("object-cover transition-opacity duration-300", active ? "opacity-100" : "opacity-70 group-hover:opacity-90")} />}
                  <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 to-transparent" />
                </span>
                <span className="text-display absolute inset-x-0 bottom-0 px-3 pb-2.5 text-[14px] font-extrabold text-fg sm:text-[15px]">{w.name}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-4">
        <label htmlFor="world-own" className="text-[13.5px] text-muted">
          Oder deine eigene Welt
        </label>
        <input
          id="world-own"
          value={custom ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="z. B. Mittelalter-Burg"
          maxLength={40}
          autoComplete="off"
          className="input-game mt-2 h-12 w-full px-4 text-[15px]"
        />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {MORE.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onChange(t)}
              aria-pressed={value === t}
              className={cn(
                "rounded-[9px] border px-3 py-1.5 text-[13px] transition-colors",
                value === t ? "border-accent/60 bg-accent/10 text-fg" : "border-white/10 text-muted hover:border-white/25 hover:text-fg",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
