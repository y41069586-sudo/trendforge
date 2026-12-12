"use client";

import { m, useScroll, useSpring } from "framer-motion";
import { useRef } from "react";
import { GlowCard } from "@/components/ui/GlowCard";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Sparkline } from "@/components/ui/Sparkline";
import { SectionHeading } from "./SectionHeading";

const TREND = [12, 14, 13, 17, 19, 18, 24, 29, 33, 41, 52, 61];
const CODE = [
  ["local", " Dropper = {}"],
  ["function", " Dropper.spawn(plot)"],
  ["  local", " ore = Instance.new(\"Part\")"],
  ["  ", "ore.Size = Vector3.new(1, 1, 1)"],
  ["  ", "ore.Parent = plot.Drops"],
  ["end", ""],
];

const STEPS = [
  {
    n: "01",
    title: "Trend erkennen",
    text: "Alle drei Stunden scannt Trendforge die Charts, misst das CCU-Wachstum über 24 und 72 Stunden und zerlegt die Aufsteiger in ihre Kernmechanik.",
    visual: (
      <div className="flex items-end justify-between gap-4">
        <Sparkline id="how-trend" values={TREND} width={150} height={56} />
        <span className="rounded-full border border-accent/25 bg-accent/10 px-2.5 py-1 font-mono text-xs text-accent">Dropper-Tycoon</span>
      </div>
    ),
  },
  {
    n: "02",
    title: "Spiel generieren",
    text: "Du wählst die Mechanik und dein Theme. Claude schreibt Skripte, Module und die Map, Trendforge prüft den Code und veröffentlicht direkt in dein Universe.",
    visual: (
      <RevealGroup as="ol" stagger={0.09} className="font-mono text-[11.5px] leading-[1.7]">
        {CODE.map(([kw, rest], i) => (
          <RevealItem as="li" key={i} className="flex gap-3 whitespace-pre">
            <span className="w-3 text-right text-subtle">{i + 1}</span>
            <span>
              <span className="text-accent-2">{kw}</span>
              <span className="text-fg/80">{rest}</span>
            </span>
          </RevealItem>
        ))}
      </RevealGroup>
    ),
  },
  {
    n: "03",
    title: "Wöchentlich optimieren",
    text: "Jeden Montag bekommst du pro Spiel eine klare Empfehlung mit Begründung: updaten, behalten oder einstellen. Ein Klick erzeugt das Update.",
    visual: (
      <div className="flex flex-wrap gap-2">
        <span className="rounded-full border border-accent/25 bg-accent/10 px-2.5 py-1 text-xs text-accent">update</span>
        <span className="rounded-full border border-info/25 bg-info/10 px-2.5 py-1 text-xs text-info">keep</span>
        <span className="rounded-full border border-danger/25 bg-danger/10 px-2.5 py-1 text-xs text-danger">kill</span>
      </div>
    ),
  },
];

export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.55"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });

  return (
    <section id="so-gehts" className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="So funktioniert's"
          title="Vom Chart-Aufsteiger zum eigenen Spiel"
          sub="Drei Schritte, die sonst Wochen dauern. Du entscheidest das Theme, Trendforge erledigt den Rest."
        />

        <div ref={ref} className="relative">
          {/* Scroll-linked progress line (scaleX / scaleY only) */}
          <div aria-hidden className="absolute top-0 left-0 hidden h-px w-full bg-line md:block">
            <m.div className="h-full w-full origin-left bg-gradient-to-r from-accent to-accent-2" style={{ scaleX: progress }} />
          </div>
          <div aria-hidden className="absolute top-0 left-[19px] h-full w-px bg-line md:hidden">
            <m.div className="h-full w-full origin-top bg-gradient-to-b from-accent to-accent-2" style={{ scaleY: progress }} />
          </div>

          <RevealGroup as="ol" stagger={0.14} className="grid gap-5 pl-12 md:grid-cols-3 md:pt-10 md:pl-0">
            {STEPS.map((s) => (
              <RevealItem as="li" key={s.n}>
                <GlowCard className="flex h-full flex-col gap-6 p-6 sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-accent">{s.n}</span>
                  </div>
                  <div className="min-h-[96px] rounded-xl border border-line bg-black/30 p-4">{s.visual}</div>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xl font-semibold tracking-[-0.03em] text-fg">{s.title}</h3>
                    <p className="text-[15px] leading-relaxed text-muted">{s.text}</p>
                  </div>
                </GlowCard>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </section>
  );
}
