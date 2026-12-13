import Image from "next/image";
import { IconCheck, IconTrend } from "@/components/ui/icons";
import { InView } from "@/components/ui/InView";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { formatNumber } from "@/lib/utils";
import { latest, trendingRisers } from "@/lib/data/trends";
import { SectionHeading } from "./SectionHeading";
import { ThemeShowcase } from "./ThemeShowcase";

const PIPELINE = [
  "Trend analysiert",
  "Skripte generiert",
  "In Roblox veröffentlicht",
];

/**
 * "So funktioniert's": three image-led step cards, then one sentence turned
 * into a themed game (illustrations). Shared glass card everywhere.
 */
export function HowItWorks() {
  const fan = trendingRisers
    .filter((r) => r.game.thumbnail_urls[0])
    .slice(0, 3);
  const center = fan[1] ?? fan[0];

  return (
    <>
      <section id="so-gehts" className="relative scroll-mt-20 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHeading
            title={
              <>
                Vom Trend zum eigenen Spiel in{" "}
                <span className="text-accent">3 Schritten</span>
              </>
            }
            sub="Du suchst keine Ideen mehr. Trendforge zeigt dir, was gerade abgeht, baut dein Spiel und sagt dir jede Woche, wie es weitergeht."
          />
          <RevealGroup
            as="ol"
            className="grid gap-5 md:grid-cols-3"
            stagger={0.1}
          >
            {/* 1: Trend erkennen */}
            <RevealItem as="li" className="flex">
              <div className="card-game card-game-hover flex w-full flex-col overflow-hidden">
                <InView className="relative h-52 overflow-hidden bg-[radial-gradient(80%_80%_at_50%_100%,rgb(166_255_77/0.14),transparent_70%)]">
                  {fan.map((r, i) => {
                    const to = `translateX(${-50 + (i - 1) * 26}%) rotate(${(i - 1) * 7}deg) translateY(${i === 1 ? -6 : 10}px)`;
                    return (
                      <div
                        key={r.game.universe_id}
                        className="iv-fan absolute top-8 left-1/2 aspect-video w-[62%] overflow-hidden rounded-[12px] border border-white/15 shadow-[0_20px_40px_-15px_rgb(0_0_0/0.9)]"
                        style={
                          {
                            transform: to,
                            "--to": to,
                            "--d": `${i === 1 ? 0 : 0.18}s`,
                            zIndex: i === 1 ? 3 : 1,
                          } as React.CSSProperties
                        }
                      >
                        <Image
                          src={r.game.thumbnail_urls[0]}
                          alt=""
                          fill
                          unoptimized
                          sizes="240px"
                          className="object-cover"
                        />
                      </div>
                    );
                  })}
                  {center && (
                    <span
                      style={{ "--d": "0.75s" } as React.CSSProperties}
                      className="iv-pop pill-glass absolute bottom-4 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-accent"
                    >
                      <IconTrend className="size-3.5" />
                      {formatNumber(latest(center).playing)} spielen gerade
                    </span>
                  )}
                </InView>
                <StepText
                  n={1}
                  title="Trend erkennen"
                  text="Trendforge scannt die Roblox-Charts und zeigt dir, welche Spielidee gerade steigt."
                />
              </div>
            </RevealItem>

            {/* 2: Spiel generieren */}
            <RevealItem as="li" className="flex">
              <div className="card-game card-game-hover flex w-full flex-col overflow-hidden">
                <InView className="relative flex h-52 flex-col justify-center gap-3 overflow-hidden bg-[radial-gradient(80%_80%_at_50%_100%,rgb(166_255_77/0.12),transparent_70%)] px-5">
                  <div className="flex items-center gap-2 rounded-full border border-white/12 bg-black/50 py-1.5 pr-1.5 pl-4">
                    <span className="min-w-0 flex-1 truncate text-[13px] text-fg">
                      <span className="iv-type inline-block">
                        Tycoon wie Platz 3, aber im Weltraum
                      </span>
                    </span>
                    <span
                      style={{ "--d": "1.25s" } as React.CSSProperties}
                      className="iv-press shrink-0 rounded-full bg-accent px-3 py-1 text-[12px] font-bold text-[#0a0f04]"
                    >
                      Bauen
                    </span>
                  </div>
                  <ul className="flex flex-col gap-2 pl-1">
                    {PIPELINE.map((step, i) => (
                      <li
                        key={step}
                        style={
                          { "--d": `${1.6 + i * 0.45}s` } as React.CSSProperties
                        }
                        className="iv-rise flex items-center gap-2.5 text-[13.5px] text-fg-2"
                      >
                        <span
                          style={
                            {
                              "--d": `${1.75 + i * 0.45}s`,
                            } as React.CSSProperties
                          }
                          className="iv-pop grid size-5 place-items-center rounded-full bg-accent/15 text-accent"
                        >
                          <IconCheck className="size-3" />
                        </span>
                        {step}
                      </li>
                    ))}
                  </ul>
                </InView>
                <StepText
                  n={2}
                  title="Spiel generieren"
                  text="Ein Satz reicht: Trendforge baut die Mechanik mit deinem Theme und veröffentlicht sie in dein Universe."
                />
              </div>
            </RevealItem>

            {/* 3: Wöchentlich optimieren */}
            <RevealItem as="li" className="flex">
              <div className="card-game card-game-hover flex w-full flex-col overflow-hidden">
                <InView className="relative flex h-52 flex-col items-center justify-center gap-2.5 overflow-hidden bg-[radial-gradient(80%_80%_at_50%_100%,rgb(166_255_77/0.12),transparent_70%)] px-5">
                  {/* The three possible verdicts, one of them chosen */}
                  <span
                    style={{ "--d": "0.1s" } as React.CSSProperties}
                    className="iv-rise rounded-full border border-white/10 px-5 py-1.5 text-[14px] font-semibold text-muted"
                  >
                    Einstellen
                  </span>
                  <span
                    style={{ "--d": "0.3s" } as React.CSSProperties}
                    className="iv-rise rounded-full border border-white/10 px-5 py-1.5 text-[14px] font-semibold text-muted"
                  >
                    Behalten
                  </span>
                  <span
                    style={{ "--d": "0.85s" } as React.CSSProperties}
                    className="iv-pop inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2 text-[15px] font-bold text-[#0a0f04] shadow-[0_0_32px_-6px_rgb(166_255_77/0.8)]"
                  >
                    <IconCheck className="size-3.5" />
                    Updaten
                  </span>
                </InView>
                <StepText
                  n={3}
                  title="Wöchentlich optimieren"
                  text="Jeden Montag sagt dir Trendforge, ob du dein Spiel updaten, behalten oder einstellen solltest."
                />
              </div>
            </RevealItem>
          </RevealGroup>
        </div>
      </section>

      <section id="themes" className="relative scroll-mt-20 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHeading
            title={
              <>
                Ein Satz. <span className="text-accent">Dein Theme.</span>
              </>
            }
            sub="Du sagst, wie dein Spiel aussehen soll. Die Mechanik aus dem Trend bleibt, die Welt wird deine."
          />
          <Reveal>
            <ThemeShowcase />
          </Reveal>
        </div>
      </section>
    </>
  );
}

function StepText({
  n,
  title,
  text,
}: {
  n: number;
  title: string;
  text: string;
}) {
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
