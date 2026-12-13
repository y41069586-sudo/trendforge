import { Reveal } from "@/components/ui/Reveal";
import { latest, TRENDS_TAKEN_AT, trendRisers } from "@/lib/data/trends";
import { displayName } from "@/lib/roblox/format";
import { MechanicLab, type LabMechanic } from "./MechanicLab";
import { SectionHeading } from "./SectionHeading";

/** Real tycoon mechanics from the Up-and-Coming chart (the generator starts with Tycoon). */
const LAB_IDS = [10776692342, 10776505075, 10775691788, 10772162465];

function labItems(): LabMechanic[] {
  const out: LabMechanic[] = [];
  for (const id of LAB_IDS) {
    const r = trendRisers.find((x) => x.game.universe_id === id);
    if (!r?.mechanic) continue;
    out.push({
      id: r.mechanic.id,
      name: displayName(r.game.name),
      icon_url: r.game.icon_url,
      rank: r.rank_now ?? 0,
      playing: latest(r).playing,
      tag: r.mechanic.mechanic_tag,
      monetization: r.mechanic.monetization,
      loop: r.mechanic.core_loop.split("→").map((s) => s.trim()).filter(Boolean).slice(0, 6),
    });
  }
  return out;
}

const STEPS = [
  {
    n: "01",
    title: "Trend erkennen",
    text: "Alle drei Stunden misst Trendforge Wachstum und Rang-Sprung in den Roblox-Charts und zerlegt jeden Aufsteiger in seine Mechanik.",
    where: "In der Demo unten",
    href: "#labor",
  },
  {
    n: "02",
    title: "Spiel generieren",
    text: "Mechanik plus dein Theme: Claude schreibt Skripte, Module und Map, Trendforge prüft den Luau-Code und veröffentlicht in dein Universe.",
    where: "In der Demo unten",
    href: "#labor",
  },
  {
    n: "03",
    title: "Wöchentlich optimieren",
    text: "Jeden Montag pro Spiel eine klare Empfehlung mit Begründung: updaten, behalten oder einstellen.",
    where: "Zum Wochenreport",
    href: "#dashboard",
  },
];

/**
 * "So funktioniert's": three steps in one slim row, then the interactive
 * demo (Mechanik-Labor) that shows steps 01 and 02 with real chart data.
 */
export function HowItWorks() {
  const items = labItems();
  return (
    <section id="so-gehts" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          align="left"
          eyebrow="So funktioniert's"
          title={
            <>
              Vom Chart-Aufsteiger <br className="hidden sm:block" />
              zum eigenen Spiel
            </>
          }
          sub="Probier es direkt aus: Wähl eine Mechanik, die gerade in den Roblox-Charts steigt, und dein Theme."
        />

        <Reveal>
          <ol className="mb-10 grid gap-px overflow-hidden rounded-[12px] border border-line bg-line sm:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="flex flex-col gap-2 bg-bg p-5 sm:p-6">
                <span className="flex items-center gap-2.5">
                  <span className="grid h-6 min-w-6 place-items-center rounded-[4px] bg-accent/12 px-1 font-mono text-[11px] text-accent shadow-[inset_0_-2px_0_rgb(0_0_0/0.35)]">{s.n}</span>
                  <span className="text-[16px] font-semibold tracking-[-0.02em] text-fg">{s.title}</span>
                </span>
                <span className="text-[13.5px] leading-relaxed text-muted">{s.text}</span>
                <a href={s.href} className="mt-auto pt-1 text-[12.5px] text-accent/90 transition-colors hover:text-accent">
                  {s.where} {s.href === "#labor" ? "↓" : "→"}
                </a>
              </li>
            ))}
          </ol>
        </Reveal>

        <div id="labor" className="scroll-mt-24">
          <Reveal>
            <MechanicLab items={items} takenAt={TRENDS_TAKEN_AT} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
