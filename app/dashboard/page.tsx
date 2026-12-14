import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { gameArt, VERDICT } from "@/components/dashboard/verdict";
import { GameIcon } from "@/components/ui/GameIcon";
import { IconArrow, IconClock, IconFlame, IconPencil, IconUsers } from "@/components/ui/icons";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Sparkline } from "@/components/ui/Sparkline";
import { latest, trendRisers } from "@/lib/data/trends";
import { mockProfile, userGames } from "@/lib/mock/games";
import { displayName } from "@/lib/roblox/format";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Start" };

const IDEAS = ["Horror", "Tycoon", "Obby", "Flugzeuge", "Kampf"];

export default function DashboardHome() {
  const top = trendRisers.filter((r) => r.mechanic).slice(0, 3);
  const first = (mockProfile.display_name ?? "").split(" ")[0];

  return (
    <>
      <div className="mb-10">
        <p className="text-[15px] text-muted">Hey {first || "du"}</p>
        <h1 className="text-display mt-1 text-[2.2rem] leading-[1.05] font-black text-fg sm:text-[3rem]">
          Was baust du <span className="text-accent">heute</span>?
        </h1>
      </div>

      {/* The two ways in */}
      <RevealGroup className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <RevealItem className="h-full">
          <ModeCard
            href="/dashboard/trends"
            icon={<IconFlame className="size-5" />}
            title="Trend nachbauen"
            text="Nimm die Idee eines Spiels, das gerade auf Roblox steigt. Risebrick baut daraus ein eigenes Spiel, ohne etwas zu kopieren."
            cta="Trend wählen"
          >
            <ul className="flex w-full max-w-[380px] flex-col gap-2.5">
              {top.map((r, i) => (
                <li
                  key={r.game.universe_id}
                  className="tile-dark flex items-center gap-3 p-2 pr-3.5 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-x-1"
                  style={{ transitionDelay: `${i * 40}ms`, opacity: 1 - i * 0.22 }}
                >
                  <GameIcon src={r.game.icon_url} name={r.game.name} size={40} eager />
                  <span className="min-w-0 flex-1">
                    <span className="text-display block truncate text-[14px] font-bold text-fg">{r.mechanic!.mechanic_tag}</span>
                    <span className="block truncate text-[12.5px] text-subtle">aus {displayName(r.game.name)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-accent tabular-nums">
                    <IconUsers className="size-3.5" />
                    {formatNumber(latest(r).playing)}
                  </span>
                </li>
              ))}
            </ul>
          </ModeCard>
        </RevealItem>
        <RevealItem className="h-full">
          <ModeCard
            href="/dashboard/idea"
            icon={<IconPencil className="size-5" />}
            title="Eigene Idee"
            text="Beschreib dein Spiel in einem Satz. Jedes Genre geht, von Horror mit Story bis Flugzeug."
            cta="Idee beschreiben"
          >
            <div className="flex w-full max-w-[380px] flex-col items-center gap-4">
              <div className="tile-dark flex w-full items-center gap-2 py-2 pr-2 pl-4">
                <span className="min-w-0 flex-1 truncate text-[14px] text-fg">
                  Horror-Story im Krankenhaus mit Cutscenes
                  <span aria-hidden className="ml-0.5 inline-block h-4 w-[2px] translate-y-[3px] bg-accent motion-safe:animate-pulse" />
                </span>
                <span className="btn-mini shrink-0 px-3 py-1.5 text-[12.5px] transition-transform duration-150 group-hover:translate-y-[2px]">Bauen</span>
              </div>
              <ul className="flex flex-wrap justify-center gap-1.5">
                {IDEAS.map((g, i) => (
                  <li
                    key={g}
                    className={
                      i === 0
                        ? "rounded-[9px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-[13px] text-fg"
                        : "rounded-[9px] border border-white/10 px-2.5 py-1 text-[13px] text-muted"
                    }
                  >
                    {g}
                  </li>
                ))}
              </ul>
            </div>
          </ModeCard>
        </RevealItem>
      </RevealGroup>

      {/* Your games, one line each */}
      <section className="mt-14">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-display text-[1.45rem] font-black text-fg">Deine Spiele</h2>
            <p className="mt-1 flex items-center gap-1.5 text-[13.5px] text-muted">
              <IconClock className="size-3.5" />
              Nächste Ansage am Montag um 9 Uhr
            </p>
          </div>
          <Link href="/dashboard/games" className="text-display flex items-center gap-1.5 text-[14px] font-bold text-fg-2 transition-colors hover:text-accent">
            Alle ansehen
            <IconArrow className="size-3.5" />
          </Link>
        </div>
        <RevealGroup className="card-game divide-y divide-white/[0.06] overflow-hidden rounded-[18px]">
          {userGames.map((g) => {
            const v = g.recommendation ? VERDICT[g.recommendation.action] : null;
            const values = g.snapshots.map((s) => s.playing);
            const a = gameArt(g.generation.theme);
            return (
              <RevealItem key={g.game.id}>
                <Link href="/dashboard/games" className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-4 px-4 py-3.5 transition-colors hover:bg-white/[0.03] sm:grid-cols-[72px_minmax(0,1fr)_140px_120px] sm:px-5">
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-[10px] border border-white/10 bg-white/[0.04]">
                    {a.src && <Image src={a.src} alt="" fill sizes="72px" className="object-cover" />}
                  </span>
                  <span className="min-w-0">
                    <span className="text-display block truncate text-[15.5px] font-extrabold text-fg">{g.generation.theme}</span>
                    <span className="block truncate text-[13px] text-muted">{g.mechanic_tag}</span>
                  </span>
                  <span className="hidden items-center justify-end gap-3 sm:flex">
                    <Sparkline id={`home-${g.game.id}`} values={values} width={80} height={28} tone={v?.tone ?? "muted"} surface="#15181d" />
                    <span className="w-12 text-right text-[14px] font-semibold text-fg tabular-nums">{formatNumber(values[values.length - 1])}</span>
                  </span>
                  {v && (
                    <span className="flex justify-end">
                      <span className={`text-display rounded-[9px] px-3 py-1 text-[13px] font-extrabold ${v.key}`}>{v.label}</span>
                    </span>
                  )}
                </Link>
              </RevealItem>
            );
          })}
        </RevealGroup>
        <p className="mt-3 text-[13px] text-subtle">Beispiel mit drei erfundenen Spielen. Bilder sind Illustrationen.</p>
      </section>
    </>
  );
}

function ModeCard({ href, icon, title, text, cta, children }: { href: string; icon: React.ReactNode; title: string; text: string; cta: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group card-game card-game-hover flex h-full flex-col overflow-hidden rounded-[20px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
      <div className="flex h-56 items-center justify-center bg-[radial-gradient(70%_85%_at_50%_100%,rgb(166_255_77/0.11),transparent_70%)] px-6 sm:h-60">{children}</div>
      <div className="flex flex-1 flex-col gap-3 border-t border-white/[0.06] px-6 pt-6 pb-7 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-[11px] bg-white/[0.06] text-accent">{icon}</span>
          <h2 className="text-display text-[23px] font-black text-fg">{title}</h2>
        </div>
        <p className="max-w-[420px] text-[15px] leading-relaxed text-fg-2">{text}</p>
        <span className="btn-game text-display mt-auto inline-flex h-11 w-fit items-center gap-2 rounded-[13px] bg-[linear-gradient(180deg,#b9ff70,#9cf242)] px-5 text-[14px] font-extrabold text-[#0a1404]">
          {cta}
        </span>
      </div>
    </Link>
  );
}
