import { IconTrend } from "@/components/ui/icons";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { userGames } from "@/lib/mock/games";
import type { RecommendationAction } from "@/lib/types";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

const VERDICT: Record<RecommendationAction, { label: string; meaning: string; pill: string; text: string }> = {
  update: {
    label: "Updaten",
    meaning: "Dein Spiel wächst. Jetzt nachlegen, Trendforge baut das Update.",
    pill: "bg-accent text-[#0a0f04] shadow-[0_0_20px_-6px_rgb(166_255_77/0.8)]",
    text: "text-accent",
  },
  keep: {
    label: "Behalten",
    meaning: "Alles stabil. Du musst nichts tun.",
    pill: "bg-info text-[#04101f]",
    text: "text-info",
  },
  /** Neutral, not alarm red: a freed slot is a good outcome. */
  kill: {
    label: "Einstellen",
    meaning: "Der Trend ist vorbei. Starte mit dem nächsten.",
    pill: "bg-[#c9cdd3] text-[#111316]",
    text: "text-[#c9cdd3]",
  },
};
const ORDER: RecommendationAction[] = ["update", "keep", "kill"];

/**
 * After the launch: the question every developer has, answered by the one
 * thing Trendforge actually sends: the Monday message. Example games (mock).
 */
export function DashboardPreview() {
  const games = ORDER.map((a) => userGames.find((g) => g.recommendation?.action === a)).filter((g) => g !== undefined);
  const top = games[0];

  return (
    <section id="dashboard" className="relative py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        {/* The question, and the three possible answers */}
        <Reveal>
          <h2 className="text-display text-[2.2rem] leading-[1.06] font-bold text-balance text-fg sm:text-[3.1rem]">
            Weiterbauen oder <span className="text-accent">aufhören?</span>
          </h2>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-pretty text-muted sm:text-[17px]">
            Die meisten Spiele verlieren nach dem Launch leise ihre Spieler, und man merkt es zu spät. Trendforge schaut jeden Montag auf deine
            Zahlen und sagt dir pro Spiel, was zu tun ist.
          </p>
          <dl className="mt-8 flex flex-col gap-4">
            {ORDER.map((a) => (
              <div key={a} className="flex gap-3.5">
                <dt className={cn("text-display w-[6.5rem] shrink-0 text-[16px] font-bold", VERDICT[a].text)}>{VERDICT[a].label}</dt>
                <dd className="text-[15px] leading-relaxed text-fg-2">{VERDICT[a].meaning}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        {/* The Monday message itself */}
        <Reveal delay={0.1}>
          <figure>
            <div className="card-game !rounded-[24px] p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-[12px] bg-accent/15 text-accent">
                  <IconTrend className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-fg">Trendforge</p>
                  <p className="text-[13px] text-muted">an dich</p>
                </div>
                <p className="text-[13px] text-muted">Montag, 09:00</p>
              </div>

              <p className="text-display mt-6 text-[22px] font-bold text-fg sm:text-[24px]">Dein Montags-Check</p>
              <p className="mt-1 text-[15px] text-fg-2">So liefen deine Spiele letzte Woche:</p>

              <RevealGroup as="ul" className="mt-5 flex flex-col" stagger={0.12}>
                {games.map((g) => {
                  const v = VERDICT[g.recommendation!.action];
                  const values = g.snapshots.map((s) => s.playing);
                  const n = values.length;
                  const prev = values[Math.max(0, n - 8)];
                  const delta = prev ? values[n - 1] / prev - 1 : 0;
                  return (
                    <RevealItem as="li" key={g.game.id} className="flex items-center gap-4 border-t border-white/[0.07] py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-fg">{g.generation.theme}</p>
                        <p className="mt-0.5 text-[13px] text-muted tabular-nums">
                          {formatNumber(values[n - 1])} Spieler, <span className={v.text}>{formatPercent(delta)}</span>
                          <span className="sr-only"> zur Vorwoche</span>
                        </p>
                      </div>
                      <span className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold", v.pill)}>{v.label}</span>
                    </RevealItem>
                  );
                })}
              </RevealGroup>

              {top && (
                <div className="mt-2 rounded-[16px] border border-accent/25 bg-accent/[0.06] p-4 sm:p-5">
                  <p className="text-[13px] font-semibold text-accent">Vorschlag für {top.generation.theme}</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-fg">{top.recommendation!.suggested_changes[0]}, damit die Spieler länger bleiben.</p>
                  <span className="mt-4 inline-flex h-10 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-[#0a0f04] shadow-[0_10px_32px_-10px_rgb(166_255_77/0.7)]">
                    Update bauen
                  </span>
                </div>
              )}
            </div>
            <figcaption className="mt-4 text-center text-[13px] text-subtle">
              <span className="text-warn">Beispiel</span> mit erfundenen Spielen.
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
