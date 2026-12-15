import Image from "next/image";
import { facesFrom, iso, IsoBox, isoPts, IsoStuds, type P3 } from "@/components/blocks/iso";
import { BlockScene } from "@/components/pipeline/BlockScene";
import { IconFlame, IconSparkle, IconUsers } from "@/components/ui/icons";
import { LoopStage } from "@/components/ui/LoopStage";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { latest, trendRisers } from "@/lib/data/trends";
import { formatNumber } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";

/** Short name of the game type, e.g. "Fang-Tycoon mit Gehege" → "Fang-Tycoon". */
const kindOf = (tag: string) => tag.split(/ mit | im | auf /)[0];

/**
 * Two ways in, as two game-mode cards. Each card runs one calm storyboard
 * (CSS only, see `.ms-*`): trend → your twist → your game, and
 * sentence → blocks → your game. Finished frame without motion.
 */
export function GameModesSection() {
  const top = trendRisers.find((r) => r.mechanic && r.game.icon_url);
  const kind = top ? kindOf(top.mechanic!.mechanic_tag) : "Tycoon";

  return (
    <section id="modi" className="relative scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          title={
            <>
              Trend oder <span className="text-accent">eigene Idee</span>
            </>
          }
          sub="Zwei Wege zu deinem Spiel. Du wählst den Start, den Rest baut Risebrick."
        />

        <RevealGroup className="relative grid gap-5 md:grid-cols-2 md:gap-6">
          <RevealItem className="h-full min-w-0">
            <ModeCard
              icon={<IconFlame className="size-5" />}
              title="Aus einem Trend bauen"
              text="Nimm die Mechanik eines Spiels, das gerade steigt, und gib ihr deinen Dreh. Vom Original wird nichts kopiert."
            >
              {/* Trend → twist → your game */}
              {top && (
                <div className="flex w-full max-w-[360px] flex-col items-stretch">
                  <div className="ms-a tile-dark flex items-center gap-3 p-2.5 pr-3.5">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-[10px] bg-white/5">
                      <Image src={top.game.icon_url!} alt="" fill unoptimized sizes="48px" className="object-cover" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[12.5px] text-muted">Steigt gerade</span>
                      <span className="text-display truncate text-[15px] font-bold text-fg">{top.mechanic!.mechanic_tag}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <span aria-hidden className="flex h-5 items-end gap-[3px]">
                        {[0.35, 0.55, 0.75, 1].map((h, i) => (
                          <span
                            key={i}
                            className={`ms-${"abcd"[i]} ms-grow w-[5px] rounded-[1.5px] ${i === 3 ? "bg-accent" : "bg-accent/45"}`}
                            style={{ height: `${h * 100}%` }}
                          />
                        ))}
                      </span>
                      <span className="flex items-center gap-1 text-[12px] font-semibold text-accent tabular-nums">
                        <IconUsers className="size-3" />
                        {formatNumber(latest(top).playing)}
                      </span>
                    </span>
                  </div>

                  <Connector beat="ms-b" />
                  <span className="ms-c ms-pop btn-mini mx-auto inline-flex items-center gap-2 px-3.5 py-1.5 text-[13.5px]">
                    <IconSparkle className="size-3.5" />
                    Dein Dreh: im Weltraum, mit Koop
                  </span>
                  <Connector beat="ms-d" />

                  <div className="ms-e ms-slide card-game-accent card-game flex items-center gap-3 rounded-[14px] p-2.5 pr-3.5">
                    <span className="relative h-14 w-[84px] shrink-0 overflow-hidden rounded-[10px] bg-[#0b0d10]">
                      <BlockScene theme="space" className="absolute inset-0 h-full w-full" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[12.5px] text-muted">Dein Spiel</span>
                      <span className="text-display truncate text-[15px] font-bold text-fg">{kind} im All</span>
                    </span>
                    <span className="ms-f ms-pop text-display rounded-[7px] bg-accent/15 px-2 py-0.5 text-[12px] font-bold text-accent">Neu</span>
                  </div>
                </div>
              )}
            </ModeCard>
          </RevealItem>

          <RevealItem className="h-full min-w-0">
            <ModeCard
              icon={<IconSparkle className="size-5" />}
              title="Eigene Idee"
              text="Beschreib dein Spiel in einem Satz. Horror mit Story, Tycoon, Obby oder Flugzeuge: jedes Genre geht."
            >
              {/* Sentence → blocks → your game */}
              <div className="flex w-full max-w-[360px] flex-col items-stretch">
                <div className="ms-a tile-dark flex items-center gap-2 py-1.5 pr-1.5 pl-4">
                  <span className="min-w-0 flex-1 truncate text-[14px] text-fg">
                    <span className="ms-type inline-block">Horror im alten Krankenhaus, mit Story</span>
                  </span>
                  <span className="ms-press btn-mini shrink-0 px-3 py-1 text-[12.5px]">Bauen</span>
                </div>

                <Connector beat="ms-c" />
                <div className="flex h-[100px] items-end justify-center">
                  <Tower />
                </div>
                <Connector beat="ms-f" short />

                <div className="ms-f ms-slide card-game-accent card-game flex items-center gap-3 rounded-[14px] p-2.5 pr-3.5">
                  <span className="grid h-14 w-[84px] shrink-0 place-items-center rounded-[10px] bg-[#0f1216]">
                    <Tower small />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-[12.5px] text-muted">Dein Spiel</span>
                    <span className="text-display truncate text-[15px] font-bold text-fg">Krankenhaus-Horror</span>
                  </span>
                  <span className="ms-g ms-pop text-display rounded-[7px] bg-accent/15 px-2 py-0.5 text-[12px] font-bold text-accent">Neu</span>
                </div>
              </div>
            </ModeCard>
          </RevealItem>

          {/* "oder" between the cards */}
          <span
            aria-hidden
            className="text-display pointer-events-none absolute top-[150px] left-1/2 z-10 hidden -translate-x-1/2 rounded-[10px] border-2 border-[#0a0b0d] bg-[#1a1e24] px-3 py-1.5 text-[14px] font-extrabold text-fg shadow-[0_4px_0_#050608] md:block"
          >
            oder
          </span>
        </RevealGroup>

        <Reveal>
          <p className="mt-6 text-center text-[13px] text-subtle">Beispiel. Die Vorschaubilder sind Illustrationen, keine echten Spiele.</p>
        </Reveal>
      </div>
    </section>
  );
}

function ModeCard({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="card-game flex h-full flex-col overflow-hidden rounded-[20px]">
      <LoopStage className="relative flex h-[320px] items-center justify-center overflow-hidden border-b border-white/[0.07] bg-[radial-gradient(75%_70%_at_50%_100%,rgb(166_255_77/0.11),transparent_70%)] px-5 sm:px-8">
        <div aria-hidden className="dash-plate absolute inset-0" />
        <div className="relative flex w-full justify-center">{children}</div>
      </LoopStage>
      <div className="flex flex-col gap-2.5 px-6 pt-6 pb-7 sm:px-8 sm:pb-8">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-[10px] bg-white/[0.06] text-accent">{icon}</span>
          <h3 className="text-display text-[21px] font-extrabold text-fg">{title}</h3>
        </div>
        <p className="max-w-[440px] text-[15px] leading-relaxed text-fg-2">{text}</p>
      </div>
    </div>
  );
}

/** Short vertical link between two steps of a storyboard. */
function Connector({ beat, short = false }: { beat: string; short?: boolean }) {
  return <span aria-hidden className={`${beat} ms-grow mx-auto block w-[3px] rounded-full bg-accent/40 ${short ? "h-3" : "h-5"}`} />;
}

/** A small block build that drops in layer by layer. */
const TOWER: Array<{ p: P3; color: string; beat: string }> = [
  { p: [0, 0, 0], color: "#5d6b80", beat: "ms-c" },
  { p: [1, 0, 0], color: "#5d6b80", beat: "ms-c" },
  { p: [2, 0, 0], color: "#5d6b80", beat: "ms-c" },
  { p: [0, 1, 0], color: "#5d6b80", beat: "ms-c" },
  { p: [1, 1, 0], color: "#5d6b80", beat: "ms-d" },
  { p: [2, 1, 0], color: "#5d6b80", beat: "ms-d" },
  { p: [0, 0, 1], color: "#8a919c", beat: "ms-d" },
  { p: [1, 0, 1], color: "#8a919c", beat: "ms-e" },
  { p: [0, 1, 1], color: "#8a919c", beat: "ms-e" },
  { p: [0, 0, 2], color: "#a6ff4d", beat: "ms-e" },
];

function Tower({ small = false }: { small?: boolean }) {
  const S = 26;
  const sorted = [...TOWER].sort((a, b) => a.p[2] - b.p[2] || a.p[0] + a.p[1] - (b.p[0] + b.p[1]));
  const pts = TOWER.flatMap(({ p: [x, y, z] }) =>
    [[x, y + 1, z], [x + 1, y, z], [x + 1, y + 1, z], [x, y, z + 1.15], [x + 1, y, z + 1.15], [x, y + 1, z + 1.15]].map((q) => iso(q as P3, S)),
  );
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const vb = [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) - Math.min(...xs) + 2, Math.max(...ys) - Math.min(...ys) + 2];
  const h = small ? 40 : 96;
  return (
    <svg viewBox={vb.map((v) => v.toFixed(2)).join(" ")} height={h} width={(h * vb[2]) / vb[3]} className="overflow-visible" aria-hidden>
      {sorted.map(({ p: [x, y, z], color, beat }) => {
        const f = facesFrom(color);
        return (
          <g key={`${x}-${y}-${z}`} className={small ? undefined : `${beat} ms-drop`}>
            <IsoBox x={x} y={y} z={z} w={1} d={1} h={1} s={S} faces={f} />
            <IsoStuds x={x} y={y} z={z + 1} w={1} d={1} n={2} m={2} s={S} top={f.top} side={f.right} />
            <polyline points={isoPts([[x, y + 1, z + 1], [x, y, z + 1], [x + 1, y, z + 1]], S)} fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1" />
          </g>
        );
      })}
    </svg>
  );
}
