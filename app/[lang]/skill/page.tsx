import type { Metadata } from "next";
import { Suspense } from "react";
import { SkillForm } from "@/components/skill/SkillForm";
import { Footer } from "@/components/landing/Footer";
import { Logo } from "@/components/ui/Logo";
import { getLanguage } from "@/lib/server-language";

export async function generateMetadata(): Promise<Metadata> {
  const de = (await getLanguage()) === "de";
  return {
    title: de ? "Kostenloser Roblox-Skill für Claude" : "Free Roblox game skill for Claude",
    description: de
      ? "Eine Datei für Claude: erst die Idee, dann das Spiel in kleinen Schritten, jeder Schritt getestet."
      : "One file for Claude: the idea first, then the game in small steps, every step tested.",
  };
}

/** Free skill file, linked from the YouTube videos (risebrick.com/skill?v=cake). Email = waitlist signup. */
export default async function SkillPage() {
  const de = (await getLanguage()) === "de";
  const rules = de
    ? [["Erst die Idee", "Claude gibt dir zehn Spielideen: eine kleine Sache, die du immer wieder tust, und eine Überraschung."], ["Ein Teil nach dem anderen", "Straße, Ofen, ein Kuchen. Nichts Großes auf einmal."], ["Spielen, dann weiterbauen", "Nach jedem Teil wird getestet. Du sagst nur, was du siehst."]]
    : [["The idea first", "Claude gives you ten game ideas: one small thing you do again and again, plus one surprise."], ["One piece at a time", "The street, the oven, one cake. Never everything at once."], ["Play it, then build more", "Every piece gets tested. You only say what you see."]];
  const steps = de
    ? ["Öffne Claude am Computer.", "Geh auf Customize, dann Skills.", "Lade die ZIP-Datei hoch und schreib: make me a Roblox game."]
    : ["Open Claude on your computer.", "Go to Customize, then Skills.", "Upload the ZIP file and write: make me a Roblox game."];
  return (
    <div className="relative min-h-dvh bg-bg">
      <div aria-hidden className="page-world" />
      <header className="relative mx-auto flex max-w-6xl px-5 py-6 sm:px-8">
        <Logo />
      </header>
      <main className="relative mx-auto max-w-6xl px-5 pt-8 pb-24 sm:px-8 sm:pt-14">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div>
            <h1 className="text-display text-[2.7rem] leading-[1.02] font-black tracking-[-0.045em] text-fg text-balance sm:text-[4.2rem]">
              {de ? "Der Roblox-Skill für Claude," : "The Roblox skill for Claude,"} <span className="text-accent">{de ? "kostenlos" : "free"}</span>
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-fg-2">
              {de ? "Eine Datei, die Claude zeigt, wie man ein kleines Roblox-Spiel plant, baut und testet. Du brauchst Claude, Roblox Studio und keine einzige Zeile Code." : "One file that shows Claude how to plan, build and test a small Roblox game. You need Claude, Roblox Studio and not a single line of code."}
            </p>
          </div>
          <div className="card-game card-game-accent !rounded-[22px] p-6 sm:p-8">
            <Suspense fallback={<div className="h-[260px]" />}>
              <SkillForm />
            </Suspense>
          </div>
        </div>

        <div className="mt-20 grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <section>
            <h2 className="text-display text-[1.75rem] font-black text-fg">{de ? "Drei Regeln stecken drin" : "Three rules inside"}</h2>
            <dl className="mt-6 flex flex-col divide-y divide-white/10">
              {rules.map(([t, d]) => (
                <div key={t} className="py-5 first:pt-0">
                  <dt className="text-display text-[19px] font-extrabold text-fg">{t}</dt>
                  <dd className="mt-1.5 max-w-lg text-[15.5px] leading-relaxed text-fg-2">{d}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h2 className="text-display text-[1.75rem] font-black text-fg">{de ? "So benutzt du ihn" : "How to use it"}</h2>
            <ol className="mt-6 flex flex-col gap-5">
              {steps.map((s, i) => (
                <li key={s} className="flex items-start gap-4 text-[15.5px] leading-relaxed text-fg-2">
                  <span className="brick size-8 shrink-0 text-[14px]">{i + 1}</span>
                  <span className="pt-1">{s}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <p className="mt-16 max-w-2xl text-[13px] leading-relaxed text-muted">
          {de ? "Risebrick gehört nicht zu Roblox oder Anthropic. Der Skill hilft beim Bauen, er verspricht keine Spielerzahlen und keine Einnahmen." : "Risebrick is not affiliated with Roblox or Anthropic. The skill helps you build. It doesn’t promise players or money."}
        </p>
      </main>
      <Suspense>
        <Footer home={de ? "/de" : "/en"} />
      </Suspense>
    </div>
  );
}
