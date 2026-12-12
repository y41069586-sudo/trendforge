import { CodeVisual, ReportVisual, ScanVisual } from "./HowVisuals";
import { type HowStep, HowSteps } from "./HowSteps";
import { SectionHeading } from "./SectionHeading";

const STEPS: HowStep[] = [
  {
    n: "01",
    title: "Trend erkennen",
    text: "Alle drei Stunden scannt Trendforge die Roblox-Charts, misst das CCU-Wachstum über 24 und 72 Stunden und zerlegt jeden Aufsteiger in seine Kernmechanik.",
    points: ["Trending und Up-and-Coming", "Score aus Wachstum und Rang-Sprung", "Mechanik, Core Loop, Monetarisierung"],
  },
  {
    n: "02",
    title: "Spiel generieren",
    text: "Du wählst die Mechanik und dein Theme. Claude schreibt Skripte, Module und die Map, Trendforge prüft den Luau-Code und veröffentlicht direkt in dein Universe.",
    points: ["Nur die Mechanik, nie fremder Code", "Syntax-Check mit Auto-Repair", ".rbxlx und Rojo-Projekt zum Download"],
  },
  {
    n: "03",
    title: "Wöchentlich optimieren",
    text: "Jeden Montag bekommst du pro Spiel eine klare Empfehlung mit Begründung: updaten, behalten oder einstellen. Ein Klick erzeugt das Update.",
    points: ["CCU und Besuche täglich erfasst", "Begründung statt Bauchgefühl", "Update mit einem Klick"],
  },
];

export function HowItWorks() {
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
          sub="Drei Schritte, die sonst Wochen dauern. Du entscheidest das Theme, Trendforge erledigt den Rest."
        />

        <HowSteps steps={STEPS} visuals={[<ScanVisual key="scan" />, <CodeVisual key="code" />, <ReportVisual key="report" />]} />
      </div>
    </section>
  );
}
