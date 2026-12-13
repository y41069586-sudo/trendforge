import { Reveal } from "@/components/ui/Reveal";
import { latest, likeRatio, TRENDS_TAKEN_AT, trendingRisers, trendRisers } from "@/lib/data/trends";
import { PromptDemo } from "./PromptDemo";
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

/**
 * "So funktioniert's" in two calm beats: what happens (a chart game becomes
 * your game) and how you start it (one sentence).
 */
export function HowItWorks() {
  const items = labItems();
  return (
    <>
      <section id="so-gehts" className="relative scroll-mt-16 py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHeading
            className="mb-12"
            title="Was in den Charts abgeht, wird dein Spiel"
            sub="Trendforge nimmt die Spielidee eines Aufsteigers und baut daraus dein eigenes Spiel. Das Theme wählst du."
          />
          <div id="labor" className="scroll-mt-24">
            <Reveal>
              <MechanicLab items={items} />
            </Reveal>
          </div>
        </div>
      </section>

      <section aria-labelledby="ein-satz" className="relative pb-24 sm:pb-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHeading className="mb-10" title={<span id="ein-satz">Ein Satz reicht</span>} sub="Du beschreibst dein Spiel. Trendforge erledigt den Rest, bis es in deinem Universe live ist." />
          <Reveal>
            <PromptDemo />
          </Reveal>
        </div>
      </section>
    </>
  );
}
