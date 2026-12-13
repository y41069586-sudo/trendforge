import { Reveal } from "@/components/ui/Reveal";
import { userGames } from "@/lib/mock/games";
import { formatNumber, formatPercent } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";
import { type Scenario, VerdictSimulator } from "./VerdictSimulator";

const CHOICE: Record<Scenario["id"], string> = {
  update: "Spieler steigen",
  keep: "Spieler bleiben gleich",
  kill: "Spieler hauen ab",
};

/**
 * After the launch: the Monday verdict as one big answer with the player curve
 * underneath. Plays by itself. Example numbers (mock games).
 */
export function DashboardPreview() {
  const scenarios: Scenario[] = (["update", "keep", "kill"] as const).flatMap((id) => {
    const g = userGames.find((x) => x.recommendation?.action === id);
    if (!g) return [];
    const values = g.snapshots.map((s) => s.playing);
    const n = values.length;
    const prev = values[Math.max(0, n - 8)];
    return [{ id, choice: CHOICE[id], game: g.generation.theme, players: formatNumber(values[n - 1]), delta: formatPercent(prev ? values[n - 1] / prev - 1 : 0), values }];
  });

  return (
    <section id="dashboard" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          title={
            <>
              Jeden Montag eine <span className="text-accent">klare Ansage</span>
            </>
          }
          sub="Nach dem Launch musst du nicht raten, ob sich dein Spiel noch lohnt. Je nachdem, wie deine Woche lief, sagt dir Trendforge genau eins: updaten, behalten oder einstellen."
        />
        <Reveal>
          <VerdictSimulator scenarios={scenarios} />
        </Reveal>
        <p className="mt-5 text-center text-[13px] text-subtle">
          <span className="text-warn">Beispiel</span>: Zahlen von erfundenen Spielen.
        </p>
      </div>
    </section>
  );
}
