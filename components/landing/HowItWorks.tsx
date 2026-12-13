import { Reveal } from "@/components/ui/Reveal";
import { latest, likeRatio, TRENDS_TAKEN_AT, trendingRisers, trendRisers } from "@/lib/data/trends";
import { displayName } from "@/lib/roblox/format";
import { MechanicLab, type LabMechanic } from "./MechanicLab";
import { SectionHeading } from "./SectionHeading";

/** Real tycoon mechanics from the Up-and-Coming chart (the generator starts with Tycoon). */
const LAB_IDS = [10776692342, 10776505075, 10775691788, 10772162465];
const DAY = 86_400_000;

function labItems(): LabMechanic[] {
  const out: LabMechanic[] = [];
  for (const id of LAB_IDS) {
    const r = trendRisers.find((x) => x.game.universe_id === id);
    if (!r?.mechanic) continue;
    const s = latest(r);
    const trending = trendingRisers.find((x) => x.game.universe_id === id);
    const created = r.game.roblox_created_at ? Date.parse(r.game.roblox_created_at) : null;
    out.push({
      id: r.mechanic.id,
      name: displayName(r.game.name),
      icon_url: r.game.icon_url,
      thumb_url: r.game.thumbnail_urls[0] ?? null,
      place_url: `https://www.roblox.com/games/${r.game.root_place_id}`,
      creator: r.game.creator,
      rank: r.rank_now ?? 0,
      rank_trending: trending?.rank_now ?? null,
      age_days: created ? Math.max(1, Math.round((Date.parse(TRENDS_TAKEN_AT) - created) / DAY)) : null,
      like_ratio: likeRatio(s),
      playing: s.playing,
      tag: r.mechanic.mechanic_tag,
      monetization: r.mechanic.monetization,
      loop: r.mechanic.core_loop.split("→").map((x) => x.trim()).filter(Boolean).slice(0, 6),
    });
  }
  return out;
}

const dateLong = (iso: string) =>
  new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", timeZone: "Europe/Berlin" }).format(new Date(iso));

/**
 * "So funktioniert's": no step cards. The three steps are the state rail of
 * one working demo (Mechanik-Labor) fed with real chart data.
 */
export function HowItWorks() {
  const items = labItems();
  return (
    <section id="so-gehts" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          align="left"
          className="mb-12"
          eyebrow="So funktioniert's"
          title={
            <>
              Vom Chart-Aufsteiger zum <br className="hidden sm:block" />
              eigenen Tycoon, bevor der Trend kippt
            </>
          }
          sub={`${items.length} echte Tycoon-Mechaniken aus den Roblox-Charts vom ${dateLong(TRENDS_TAKEN_AT)}. Wähl eine und dein Theme – Trendforge macht daraus einen Bauplan.`}
        />

        <div id="labor" className="scroll-mt-24">
          <Reveal>
            <MechanicLab items={items} takenAt={TRENDS_TAKEN_AT} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
