import Image from "next/image";
import { BlockScene } from "@/components/pipeline/BlockScene";
import { IconTrend } from "@/components/ui/icons";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Sparkline } from "@/components/ui/Sparkline";
import { art } from "@/lib/config";
import { formatNumber } from "@/lib/utils";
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

const EXAMPLE_CCU = [22, 25, 24, 31, 38, 36, 52, 61, 74, 88, 104, 131, 168, 211];

/**
 * "So funktioniert's": three image-led step cards, then the hands-on demo.
 * Everything uses the shared glass card so the sections read as one piece.
 */
export function HowItWorks() {
  const items = labItems();
  const fan = trendingRisers.filter((r) => r.game.thumbnail_urls[0]).slice(0, 3);
  const first = items[0];

  return (
    <>
      <section id="so-gehts" className="relative scroll-mt-20 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHeading
            title={
              <>
                Vom Trend zum eigenen Spiel in <span className="text-accent">3 Schritten</span>
              </>
            }
            sub="Du suchst keine Ideen mehr. Trendforge zeigt dir, was gerade abgeht, baut dein Spiel und sagt dir jede Woche, wie es weitergeht."
          />
          <RevealGroup as="ol" className="grid gap-5 md:grid-cols-3" stagger={0.1}>
            {/* 1: Trend erkennen */}
            <RevealItem as="li" className="flex">
              <div className="card-game card-game-hover flex w-full flex-col overflow-hidden">
              <div className="relative h-52 overflow-hidden bg-[radial-gradient(80%_80%_at_50%_100%,rgb(166_255_77/0.14),transparent_70%)]">
                {fan.map((r, i) => (
                  <div
                    key={r.game.universe_id}
                    className="absolute top-8 left-1/2 aspect-video w-[62%] overflow-hidden rounded-[12px] border border-white/15 shadow-[0_20px_40px_-15px_rgb(0_0_0/0.9)]"
                    style={{ transform: `translateX(${-50 + (i - 1) * 26}%) rotate(${(i - 1) * 7}deg) translateY(${i === 1 ? -6 : 10}px)`, zIndex: i === 1 ? 3 : 1 }}
                  >
                    <Image src={r.game.thumbnail_urls[0]} alt="" fill unoptimized sizes="240px" className="object-cover" />
                  </div>
                ))}
                {first && (
                  <span className="pill-glass absolute bottom-4 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-accent">
                    <IconTrend className="size-3.5" />
                    {formatNumber(first.playing)} spielen gerade
                  </span>
                )}
              </div>
              <StepText n={1} title="Trend erkennen" text="Trendforge scannt die Roblox-Charts und zeigt dir, welche Spielidee gerade steigt." />
              </div>
            </RevealItem>

            {/* 2: Spiel generieren */}
            <RevealItem as="li" className="flex">
              <div className="card-game card-game-hover flex w-full flex-col overflow-hidden">
              <div className="relative h-52 overflow-hidden bg-[#070a0d]">
                {art.themeSpace ? (
                  <Image src={art.themeSpace} alt="" fill sizes="400px" className="object-cover" />
                ) : (
                  <BlockScene theme="space" className="size-full scale-110" />
                )}
                <span className="pill-glass absolute top-3 right-3 px-2.5 py-1 text-[12px] text-muted">Illustration</span>
                <div className="absolute inset-x-4 bottom-4 flex items-center gap-2 rounded-full border border-white/12 bg-black/70 py-1.5 pr-1.5 pl-4 backdrop-blur-md">
                  <span className="min-w-0 flex-1 truncate text-[13px] text-fg">Tycoon wie Platz 3, aber im Weltraum</span>
                  <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-[12px] font-bold text-[#0a0f04]">Bauen</span>
                </div>
              </div>
              <StepText n={2} title="Spiel generieren" text="Ein Satz reicht: Trendforge baut die Mechanik mit deinem Theme und veröffentlicht sie in dein Universe." />
              </div>
            </RevealItem>

            {/* 3: Wöchentlich optimieren */}
            <RevealItem as="li" className="flex">
              <div className="card-game card-game-hover flex w-full flex-col overflow-hidden">
              <div className="relative flex h-52 flex-col justify-end overflow-hidden bg-[radial-gradient(80%_80%_at_50%_100%,rgb(166_255_77/0.12),transparent_70%)] px-5 pb-5">
                <div className="mb-auto flex items-center justify-between pt-5">
                  <span className="text-display text-[26px] font-bold text-fg tabular-nums">+118 %</span>
                  <span className="rounded-full bg-accent px-3 py-1 text-[12px] font-bold text-[#0a0f04]">Updaten</span>
                </div>
                <Sparkline id="step3" values={EXAMPLE_CCU} width={320} height={90} surface="#0e1013" className="h-[90px] w-full" />
                <span className="mt-1 text-[12px] text-subtle">Beispiel: CCU der letzten 14 Tage</span>
              </div>
              <StepText n={3} title="Wöchentlich optimieren" text="Jeden Montag ein klares Urteil: updaten, behalten oder einstellen. Mit konkreten Vorschlägen." />
              </div>
            </RevealItem>
          </RevealGroup>
        </div>
      </section>

      <section id="labor" className="relative scroll-mt-20 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHeading
            title={
              <>
                Probier&apos;s aus: <span className="text-accent">dein Spiel</span> aus dem Trend von heute
              </>
            }
            sub="Links ein echtes Spiel aus den Charts, rechts deine Version. Wähl ein Theme und sieh zu."
          />
          <Reveal>
            <MechanicLab items={items} />
          </Reveal>
        </div>
      </section>
    </>
  );
}

function StepText({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <div className="flex flex-1 flex-col gap-2 border-t border-white/[0.06] p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="text-display grid size-8 place-items-center rounded-full bg-accent text-[14px] font-bold text-[#0a0f04] shadow-[0_6px_20px_-6px_rgb(166_255_77/0.7)]">
          {n}
        </span>
        <h3 className="text-display text-[20px] font-bold text-fg">{title}</h3>
      </div>
      <p className="text-[15px] leading-relaxed text-fg-2">{text}</p>
    </div>
  );
}
