import Image from "next/image";
import { IconCheck, IconFlame, IconSparkle, IconUsers } from "@/components/ui/icons";
import { InView } from "@/components/ui/InView";
import { Reveal } from "@/components/ui/Reveal";
import { latest, trendRisers } from "@/lib/data/trends";
import { formatNumber } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";

const GENRES = ["Horror", "Tycoon", "Obby", "Flugzeuge"];

/**
 * Two ways in, side by side: rebuild a rising chart game's mechanic, or
 * start from your own sentence. One panel, one sentence per side.
 */
export function GameModesSection() {
  const top = trendRisers.find((r) => r.mechanic && r.game.icon_url);

  return (
    <section id="modi" className="relative scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          title={
            <>
              Aus einem Trend bauen oder{" "}
              <span className="text-accent">eigene Idee</span>
            </>
          }
          sub="Du entscheidest, wie du startest. Den Rest baut Risebrick."
        />
        <Reveal>
          <div className="card-game relative grid overflow-hidden rounded-[20px] md:grid-cols-2">
            {/* Left: viral trend */}
            <Side
              icon={<IconFlame className="size-5" />}
              title="Aus einem Trend bauen"
              text="Nimm die Mechanik eines Spiels, das gerade steigt, und gib ihr deinen Dreh. Name, Bilder und Code des Originals bleiben draußen."
            >
              {top && (
                <div className="flex w-full max-w-[340px] flex-col items-center gap-3">
                  <div className="iv-rise tile-dark flex w-full items-center gap-3 p-2.5 pr-4">
                    <span className="relative size-11 shrink-0 overflow-hidden rounded-[9px] bg-white/5">
                      <Image
                        src={top.game.icon_url!}
                        alt=""
                        fill
                        unoptimized
                        sizes="44px"
                        className="object-cover"
                      />
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-display truncate text-[14.5px] font-bold text-fg">
                        {top.mechanic!.mechanic_tag}
                      </span>
                      <span className="flex items-center gap-1.5 text-[12.5px] text-muted">
                        <IconUsers className="size-3.5" />
                        <span className="tabular-nums">
                          {formatNumber(latest(top).playing)}
                        </span>
                        spielen gerade
                      </span>
                    </span>
                  </div>
                  <span
                    style={{ "--d": "0.55s" } as React.CSSProperties}
                    className="iv-pop btn-mini inline-flex items-center gap-2 px-4 py-1.5 text-[13.5px]"
                  >
                    <IconCheck className="size-3.5" />
                    Mechanik übernommen
                  </span>
                </div>
              )}
            </Side>

            {/* The "oder" between both sides */}
            <span
              aria-hidden
              className="tile-dark text-display absolute top-1/2 left-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 px-3.5 py-1.5 text-[14px] font-extrabold text-fg md:block"
            >
              oder
            </span>

            {/* Right: own idea */}
            <Side
              className="border-t border-white/[0.07] md:border-t-0 md:border-l"
              icon={<IconSparkle className="size-5" />}
              title="Eigene Idee"
              text="Beschreib dein Spiel in einem Satz. Horror mit Story, Tycoon, Obby oder Flugzeuge: jedes Genre geht."
            >
              <div className="flex w-full max-w-[340px] flex-col items-center gap-3">
                <div className="tile-dark flex w-full items-center gap-2 py-1.5 pr-1.5 pl-4">
                  <span className="min-w-0 flex-1 truncate text-[13.5px] text-fg">
                    <span className="iv-type inline-block">
                      Horror-Story mit Cutscenes
                    </span>
                  </span>
                  <span
                    style={{ "--d": "1.25s" } as React.CSSProperties}
                    className="iv-press btn-mini shrink-0 px-3 py-1 text-[12.5px]"
                  >
                    Bauen
                  </span>
                </div>
                <ul className="flex flex-wrap justify-center gap-1.5">
                  {GENRES.map((g, i) => (
                    <li
                      key={g}
                      style={{ "--d": `${1.5 + i * 0.12}s` } as React.CSSProperties}
                      className={
                        i === 0
                          ? "iv-rise rounded-[8px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[12.5px] text-fg"
                          : "iv-rise rounded-[8px] border border-white/10 px-2.5 py-1 text-[12.5px] text-muted"
                      }
                    >
                      {g}
                    </li>
                  ))}
                </ul>
              </div>
            </Side>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Side({
  icon,
  title,
  text,
  children,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col ${className ?? ""}`}>
      <InView className="flex h-48 items-center justify-center bg-[radial-gradient(70%_80%_at_50%_100%,rgb(166_255_77/0.1),transparent_70%)] px-6 sm:h-52">
        {children}
      </InView>
      <div className="flex flex-col gap-2.5 px-6 pt-2 pb-7 sm:px-8 sm:pb-8">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-[10px] bg-white/[0.06] text-accent">
            {icon}
          </span>
          <h3 className="text-display text-[21px] font-extrabold text-fg">
            {title}
          </h3>
        </div>
        <p className="max-w-[440px] text-[15px] leading-relaxed text-fg-2">
          {text}
        </p>
      </div>
    </div>
  );
}
