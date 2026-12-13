import Image from "next/image";
import { BlockScene, type BlockSceneTheme } from "@/components/pipeline/BlockScene";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Sparkline } from "@/components/ui/Sparkline";
import { art } from "@/lib/config";
import { userGames } from "@/lib/mock/games";
import type { RecommendationAction } from "@/lib/types";
import { cn, formatNumber, formatPercent } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";

const VERDICT: Record<RecommendationAction, { label: string; pill: string; text: string; tone: "accent" | "info" | "muted" }> = {
  update: { label: "Updaten", pill: "bg-accent text-[#0a0f04] shadow-[0_0_24px_-6px_rgb(166_255_77/0.7)]", text: "text-accent", tone: "accent" },
  keep: { label: "Behalten", pill: "bg-info text-[#04101f]", text: "text-info", tone: "info" },
  /** Kill is neutral, not alarm red: a freed slot is a good outcome. */
  kill: { label: "Einstellen", pill: "bg-[#c9cdd3] text-[#111316]", text: "text-[#c9cdd3]", tone: "muted" },
};

/** One short sentence per example game; the full reasoning lives in the dashboard. */
const SHORT: Record<string, string> = {
  "ug-1": "Wächst seit 9 Tagen. Ein neues Stockwerk hält die Spieler länger.",
  "ug-2": "Stabil, aber ohne Trend. Nächste Woche neu bewerten.",
  "ug-3": "Kaum noch Spieler. Den Platz für einen neuen Trend nutzen.",
};

const ART: { theme: BlockSceneTheme; src: string | null }[] = [
  { theme: "space", src: art.themeSpace },
  { theme: "ocean", src: art.themeOcean },
  { theme: "jungle", src: art.themeJungle },
];

/**
 * The Monday report, reduced to what it decides: one word per game.
 * Example games (mock data) with illustrations, labelled as such.
 */
export function DashboardPreview() {
  const games = userGames.filter((g) => g.recommendation).slice(0, 3);

  return (
    <section id="dashboard" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          title={
            <>
              Jeden Montag ein <span className="text-accent">klares Urteil</span>
            </>
          }
          sub="Trendforge schaut sich die Spielerzahlen deiner Spiele an und sagt dir in einem Wort, was zu tun ist."
        />
        <RevealGroup as="ul" className="grid gap-5 md:grid-cols-3" stagger={0.1}>
          {games.map((g, i) => {
            const values = g.snapshots.map((s) => s.playing);
            const n = values.length;
            const last = values[n - 1];
            const prev = values[Math.max(0, n - 8)];
            const delta = prev ? last / prev - 1 : 0;
            const v = VERDICT[g.recommendation!.action];
            const a = ART[i % ART.length];
            return (
              <RevealItem as="li" key={g.game.id} className="flex">
                <div className="card-game card-game-hover flex w-full flex-col overflow-hidden">
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#070a0d]">
                    {a.src ? (
                      <Image src={a.src} alt="" fill sizes="(min-width: 768px) 360px, 100vw" className="object-cover" />
                    ) : (
                      <BlockScene theme={a.theme} className="size-full" />
                    )}
                    <span className={cn("absolute top-3 left-3 rounded-full px-3.5 py-1.5 text-[13px] font-bold", v.pill)}>{v.label}</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
                    <div>
                      <h3 className="text-display text-[20px] font-bold text-fg">{g.generation.theme}</h3>
                      <p className="mt-0.5 text-[14px] text-muted">{g.mechanic_tag}</p>
                    </div>
                    <div className="flex items-end justify-between gap-4">
                      <p className="flex flex-col">
                        <span className="flex items-baseline gap-2.5">
                          <span className="text-display text-[28px] leading-none font-bold text-fg tabular-nums">{formatNumber(last)}</span>
                          <span className={cn("text-[15px] font-semibold tabular-nums", v.text)}>{formatPercent(delta)}<span className="sr-only"> zur Vorwoche</span></span>
                        </span>
                        <span className="mt-1.5 text-[13px] text-muted">Spieler gerade</span>
                      </p>
                      <Sparkline id={`report-${g.game.id}`} values={values} tone={v.tone} width={110} height={40} surface="#121417" className="h-10 w-[110px] shrink-0" />
                    </div>
                    <p className="text-[15px] leading-relaxed text-fg-2">{SHORT[g.game.id] ?? g.recommendation!.reasoning}</p>
                  </div>
                </div>
              </RevealItem>
            );
          })}
        </RevealGroup>
        <p className="mt-6 text-center text-[13px] text-subtle">
          <span className="text-warn">Beispiel</span> mit drei erfundenen Spielen, Bilder sind Illustrationen.
        </p>
      </div>
    </section>
  );
}
