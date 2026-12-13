import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Sparkline } from "@/components/ui/Sparkline";
import { userGames } from "@/lib/mock/games";
import type { RecommendationAction } from "@/lib/types";
import { cn, formatNumber, formatPercent } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";

/** What each verdict means for the user, in plain words. Order = how a game usually goes. */
const VERDICTS: {
  action: RecommendationAction;
  label: string;
  when: string;
  then: string;
  pill: string;
  text: string;
  tone: "accent" | "info" | "muted";
}[] = [
  {
    action: "update",
    label: "Updaten",
    when: "Wenn dein Spiel wächst.",
    then: "Trendforge schlägt dir das passende Update vor und baut es auf Knopfdruck.",
    pill: "bg-accent text-[#0a0f04] shadow-[0_0_24px_-6px_rgb(166_255_77/0.7)]",
    text: "text-accent",
    tone: "accent",
  },
  {
    action: "keep",
    label: "Behalten",
    when: "Wenn die Zahlen stabil sind.",
    then: "Du musst nichts tun. Trendforge schaut nächste Woche wieder drauf.",
    pill: "bg-info text-[#04101f]",
    text: "text-info",
    tone: "info",
  },
  {
    action: "kill",
    label: "Einstellen",
    when: "Wenn kaum noch jemand spielt.",
    then: "Keine Zeit mehr verschwenden: Du startest mit dem nächsten Trend neu.",
    /** Neutral, not alarm red: a freed slot is a good outcome. */
    pill: "bg-[#c9cdd3] text-[#111316]",
    text: "text-[#c9cdd3]",
    tone: "muted",
  },
];

/**
 * The Monday report from the user's side: what the three verdicts mean and
 * what happens next. Each card carries one example game (mock data, labelled).
 */
export function DashboardPreview() {
  return (
    <section id="dashboard" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          title={
            <>
              Dein Spiel ist live. <span className="text-accent">Und jetzt?</span>
            </>
          }
          sub="Trendforge zählt jeden Tag, wie viele Leute dein Spiel spielen. Jeden Montag bekommst du eine klare Ansage, was du tun solltest."
        />
        <RevealGroup as="ul" className="grid gap-5 md:grid-cols-3" stagger={0.1}>
          {VERDICTS.map((v) => {
            const g = userGames.find((x) => x.recommendation?.action === v.action);
            const values = g?.snapshots.map((s) => s.playing) ?? [];
            const n = values.length;
            const last = values[n - 1] ?? 0;
            const prev = values[Math.max(0, n - 8)];
            const delta = prev ? last / prev - 1 : 0;
            return (
              <RevealItem as="li" key={v.action} className="flex">
                <div className="card-game card-game-hover flex w-full flex-col overflow-hidden">
                  {/* Example: one game's last 14 days */}
                  {g && (
                    <div className="relative bg-[radial-gradient(90%_90%_at_50%_100%,rgb(255_255_255/0.04),transparent_70%)] px-5 pt-5 sm:px-6 sm:pt-6">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium text-fg-2">{g.generation.theme}</p>
                          <p className="mt-1.5 flex items-baseline gap-2">
                            <span className="text-display text-[24px] leading-none font-bold text-fg tabular-nums">{formatNumber(last)}</span>
                            <span className="text-[13px] text-muted">Spieler</span>
                            <span className={cn("text-[14px] font-semibold tabular-nums", v.text)}>
                              {formatPercent(delta)}
                              <span className="sr-only"> zur Vorwoche</span>
                            </span>
                          </p>
                        </div>
                        <span className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold", v.pill)}>{v.label}</span>
                      </div>
                      <Sparkline
                        id={`verdict-${v.action}`}
                        values={values}
                        tone={v.tone}
                        width={320}
                        height={96}
                        surface="#121417"
                        className="mt-4 h-24 w-full"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col gap-2 border-t border-white/[0.06] p-5 sm:p-6">
                    <h3 className="text-display text-[20px] font-bold text-fg">{v.when}</h3>
                    <p className="text-[15px] leading-relaxed text-fg-2">{v.then}</p>
                  </div>
                </div>
              </RevealItem>
            );
          })}
        </RevealGroup>
        <p className="mt-6 text-center text-[13px] text-subtle">
          <span className="text-warn">Beispiel</span>: Spielerzahlen der letzten 14 Tage von drei erfundenen Spielen.
        </p>
      </div>
    </section>
  );
}
