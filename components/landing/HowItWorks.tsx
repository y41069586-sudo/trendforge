import { localized } from "@/lib/language";
import { getLanguage } from "@/lib/server-language";
import Image from "next/image";
import { IconCheck, IconTrend } from "@/components/ui/icons";
import { InView } from "@/components/ui/InView";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { formatNumber as formatNumberByLanguage } from "@/lib/utils";
import { latest, trendingRisers as trendingRisersByLanguage } from "@/lib/data/trends";
import { SectionHeading } from "./SectionHeading";
import { ThemeShowcase } from "./ThemeShowcase";

const PIPELINEByLanguage = localized((de) => ([
  (de ? "Trend analysiert" : "Trend analyzed"),
  (de ? "Skripte generiert" : "Scripts generated"),
  (de ? "In Roblox veröffentlicht" : "Published to Roblox"),
]));

/**
 * "So funktioniert's": three image-led step cards, then one sentence turned
 * into a themed game (illustrations). Shared glass card everywhere.
 */
export async function HowItWorks() {
  const locale = await getLanguage();
  const de = locale === "de";
  const PIPELINE = PIPELINEByLanguage[locale];
  const trendingRisers = trendingRisersByLanguage[locale];
  const formatNumber = formatNumberByLanguage[locale];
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
                {de ? "Vom Trend zum eigenen Spiel in" : "From trend to your own game in"}{" "}
                <span className="text-accent">{de ? "3 Schritten" : "3 steps"}</span>
              </>
            }
            sub={de ? "Du suchst keine Ideen mehr. Risebrick zeigt dir, was gerade abgeht, baut dein Spiel und sagt dir jede Woche, wie es weitergeht." : "Skip the brainstorming. Risebrick shows you what’s trending, builds your game and recommends what to do next every week."}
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
                        className="iv-fan absolute top-8 left-1/2 aspect-video w-[62%] overflow-hidden rounded-[12px] border border-white/15 bg-bg shadow-[0_20px_40px_-15px_rgb(20_50_4/0.45)]"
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
                      {formatNumber(latest(center).playing)} {de ? "spielen gerade" : "playing now"}
                    </span>
                  )}
                </InView>
                <StepText
                  n={1}
                  title={de ? "Trend erkennen" : "Spot a trend"}
                  text={de ? "Risebrick scannt die Roblox-Charts und zeigt dir, welche Spielidee gerade steigt." : "Risebrick scans the Roblox charts to find game ideas that are taking off."}
                />
              </div>
            </RevealItem>

            {/* 2: Spiel generieren */}
            <RevealItem as="li" className="flex">
              <div className="card-game card-game-hover flex w-full flex-col overflow-hidden">
                <InView className="relative flex h-52 flex-col justify-center gap-3 overflow-hidden bg-[radial-gradient(80%_80%_at_50%_100%,rgb(166_255_77/0.12),transparent_70%)] px-5">
                  <div className="tile-dark flex items-center gap-2 py-1.5 pr-1.5 pl-4">
                    <span className="min-w-0 flex-1 truncate text-[13px] text-fg">
                      <span className="iv-type inline-block">
                        {de ? "Tycoon wie Platz 3, aber im Weltraum" : "A tycoon like the #3 trend, but in space"}
                      </span>
                    </span>
                    <span
                      style={{ "--d": "1.25s" } as React.CSSProperties}
                      className="iv-press btn-mini shrink-0 px-3 py-1 text-[12.5px]"
                    >
                      {de ? "Bauen" : "Build"}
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
                          className="iv-pop grid size-5 place-items-center rounded-[6px] bg-accent text-[#0a1404] shadow-[0_2px_0_#3f8a12]"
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
                  title={de ? "Spiel generieren" : "Generate a game"}
                  text={de ? "Ein Satz reicht: Risebrick baut die Mechanik mit deinem Theme und veröffentlicht sie in dein Universe." : "One sentence is enough. Risebrick builds the mechanic around your theme and publishes the game to your universe."}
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
                    className="iv-rise tile-dark text-display px-5 py-1.5 text-[14px] font-bold text-muted"
                  >
                    {de ? "Einstellen" : "Retire"}
                  </span>
                  <span
                    style={{ "--d": "0.3s" } as React.CSSProperties}
                    className="iv-rise tile-dark text-display px-5 py-1.5 text-[14px] font-bold text-muted"
                  >
                    {de ? "Behalten" : "Keep"}
                  </span>
                  <span
                    style={{ "--d": "0.85s" } as React.CSSProperties}
                    className="iv-pop btn-mini inline-flex items-center gap-2 px-6 py-2 text-[15px] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.55),0_4px_0_#3f8a12,0_14px_32px_-8px_rgb(166_255_77/0.7)]"
                  >
                    <IconCheck className="size-3.5" />
                    {de ? "Updaten" : "Update"}
                  </span>
                </InView>
                <StepText
                  n={3}
                  title={de ? "Wöchentlich optimieren" : "Improve every week"}
                  text={de ? "Jeden Montag sagt dir Risebrick, ob du dein Spiel updaten, behalten oder einstellen solltest." : "Every Monday, Risebrick recommends whether to update, keep or retire your game."}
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
                {de ? "Ein Satz." : "One sentence."} <span className="text-accent">{de ? "Dein Theme." : "Your theme."}</span>
              </>
            }
            sub={de ? "Du sagst, wie dein Spiel aussehen soll. Die Mechanik aus dem Trend bleibt, die Welt wird deine." : "Describe how you want your game to look. Keep the trending mechanic and make the world your own."}
          />
          {/* No Reveal fade here: the world builds itself from blocks on
              entry, and a fade on top would hide the start of the build. */}
          <ThemeShowcase />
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
        <span className="brick mt-1 h-7 w-9 text-[15px]">
          {n}
        </span>
        <h3 className="text-display text-[20px] font-extrabold text-fg">{title}</h3>
      </div>
      <p className="text-[15px] leading-relaxed text-fg-2">{text}</p>
    </div>
  );
}
