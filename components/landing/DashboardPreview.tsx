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
 * After the launch: the Monday verdict as a lock-screen notification. The
 * phone stays while the three answers scroll past. Example numbers.
 */
export function DashboardPreview() {
  const scenarios: Scenario[] = (["update", "keep", "kill"] as const).flatMap(
    (id) => {
      const g = userGames.find((x) => x.recommendation?.action === id);
      if (!g) return [];
      const values = g.snapshots.map((s) => s.playing);
      const n = values.length;
      const prev = values[Math.max(0, n - 8)];
      return [
        {
          id,
          choice: CHOICE[id],
          game: g.generation.theme,
          players: formatNumber(values[n - 1]),
          delta: formatPercent(prev ? values[n - 1] / prev - 1 : 0),
          values,
        },
      ];
    },
  );

  return (
    <section id="dashboard" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <VerdictSimulator
          scenarios={scenarios}
          intro={
            <SectionHeading
              align="left"
              className="mb-0"
              title={
                <>
                  Jeden Montag eine{" "}
                  <span className="text-accent">klare Ansage</span>
                </>
              }
              sub="Nach dem Launch musst du nicht raten, ob sich dein Spiel noch lohnt. Trendforge schaut sich deine Woche an und sagt dir genau eins."
            />
          }
        />
        <p className="mt-6 text-[13px] text-subtle max-lg:text-center">
          <span className="text-warn">Beispiel</span>: Zahlen von erfundenen
          Spielen.
        </p>
      </div>
    </section>
  );
}
