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

export function Showcase() {
  const items = labItems();
  return (
    <section id="labor" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          align="left"
          eyebrow="Mechanik-Labor"
          title={
            <>
              Echte Mechanik. Dein Theme.
              <br className="hidden sm:block" /> Dein Spiel.
            </>
          }
          sub="Wähl eine Mechanik, die gerade in den Roblox-Charts steigt, und ein Theme. So sieht der Bauplan aus, aus dem Trendforge dein Tycoon generiert."
        />

        <Reveal>
          <MechanicLab items={items} takenAt={TRENDS_TAKEN_AT} />
        </Reveal>

      </div>
    </section>
  );
}
